import { beforeEach, expect, test, vi } from 'vitest';
const memory = vi.hoisted(() => ({ tables: {} as Record<string, Record<string, unknown>[]>, partner: vi.fn(), listing: vi.fn(), listings: vi.fn(), admin: vi.fn() }));
vi.mock('@/lib/supabase', () => ({
 isDbConfigured: () => true,
 db: () => ({ from: (table: string) => {
  const filters: [string, unknown][] = [];
  const lower: [string,string][] = [];
  let patch: Record<string, unknown> | undefined;
  let deleting = false;
  const resolve = () => { const rows = (memory.tables[table] ?? []).filter(row => filters.every(([key, value]) => row[key] === value) && lower.every(([key,value])=>String(row[key])>=value)); if (patch) rows.forEach(row => Object.assign(row, patch)); if(deleting) memory.tables[table] = (memory.tables[table] ?? []).filter(r=>!rows.includes(r)); return { data: rows, error: null }; };
  const query = {
   select: () => query, gte: (key:string,value:string)=>{lower.push([key,value]);return query;}, eq: (key: string, value: unknown) => { filters.push([key, value]); return query; }, order: () => query,
   maybeSingle: async () => ({ ...resolve(), data: resolve().data[0] ?? null }),
   update: (value: Record<string, unknown>) => { patch = value; return query; },
   delete: () => {deleting=true;return query;},
   upsert: async (value:Record<string,unknown>) => { const rows=memory.tables[table]??=[];const row=rows.find(r=>r.region===value.region);if(row)Object.assign(row,value);else rows.push(value);return {error:null}; },
   insert: async (value: Record<string, unknown>) => { (memory.tables[table] ??= []).push({ created_at: new Date().toISOString(), published_at: null, ...value }); return { error: null }; },
   then: (done: (result: ReturnType<typeof resolve>) => unknown) => Promise.resolve(resolve()).then(done),
  }; return query;
 } }),
}));
vi.mock('@/lib/partner-store', () => ({ readPartner: memory.partner }));
vi.mock('@/lib/listings', () => ({ getPublicListing: memory.listing, getPublicListings: memory.listings }));
vi.mock('@/lib/auth', () => ({ assertAdmin: memory.admin }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
import { createInsight, publicInsights, createPost, createOperatorAnswer, createAnswer, publicPosts, publicAnswers, myQuestion } from '@/lib/community-store';
import { communityAction } from '@/app/admin/community/actions';
import { hashPartnerToken } from '@/lib/partner-document';
beforeEach(() => { memory.tables = {}; vi.resetAllMocks(); });
test('real store and moderation functions complete pending → published → answered → hidden in an isolated DB', async () => {
 const email = 'private@example.test';
 const { id } = await createPost({ title: '가상 DB 질문', content: '테스트 질문 내용', industry: '제조업', region: '경남', temperature: '상온', volume: '미정', notification_email: email });
 expect(await publicPosts()).toEqual([]);
 const post = memory.tables.community_posts[0];
 expect(await communityAction({ type: 'post', id, revision: post.revision, title: post.title, content: post.content, state: 'published' })).toEqual({});
 expect(await publicPosts()).toHaveLength(1); expect(JSON.stringify(await publicPosts())).not.toContain(email);
 const token = 'd'.repeat(64), doc = { accessHash: hashPartnerToken(token), expiresAt: Date.now() + 60000, approval: { listingId: 'test-partner' } };
 memory.partner.mockResolvedValue({ doc }); memory.listing.mockResolvedValue({ id: 'test-partner', name: '가상 DB 업체' });
 const input = { id: 1, token, post_id: id, content: '테스트 답변' };
 await createAnswer(input); expect(await publicAnswers()).toEqual([]);
 const answer = memory.tables.community_answers[0];
 expect(await communityAction({ type: 'answer', id: answer.id, revision: answer.revision, content: answer.content, state: 'published' })).toEqual({});
 expect(await publicAnswers()).toHaveLength(1); expect((await publicAnswers())[0].listing_id).toBe('test-partner');
 await expect(createAnswer({ ...input, token: 'e'.repeat(64) })).rejects.toThrow();
 doc.expiresAt = 1; await expect(createAnswer(input)).rejects.toThrow();
 memory.listing.mockResolvedValue(null); expect(await publicAnswers()).toEqual([]); memory.listing.mockResolvedValue({ name: '가상 DB 업체' });
 await communityAction({ type: 'answer', id: answer.id, revision: answer.revision, content: answer.content, state: 'rejected' }); expect(await publicAnswers()).toEqual([]);
 await communityAction({ type: 'answer', id: answer.id, revision: answer.revision, content: answer.content, state: 'published' });
 await communityAction({ type: 'post', id, revision: post.revision, title: post.title, content: post.content, state: 'archived' }); expect(await publicPosts()).toEqual([]); expect(await publicAnswers()).toEqual([]);
});

test('private question capability stores only a hash and exposes no other question', async () => {
 const { id, token } = await createPost({ title: '내 질문', content: '보관 질문입니다', industry: '식품', volume: '300개', region: '김해', temperature: '냉장' });
 const row = memory.tables.community_posts[0];
 expect(row.access_hash).toBe(hashPartnerToken(token));
 expect(JSON.stringify(memory.tables)).not.toContain(token);
 expect(await myQuestion('b'.repeat(64))).toBeNull();
 expect(await myQuestion('invalid')).toBeNull();
 expect(await myQuestion(token)).toMatchObject({ post: { id }, state: '검토 중', answers: [] });
 row.state = 'published'; expect((await myQuestion(token))?.state).toBe('게시됨');
 row.state = 'rejected'; expect((await myQuestion(token))?.state).toBe('반려됨');
 expect(JSON.stringify(await myQuestion(token))).not.toContain('access_hash');
});


test('partner news capability → moderation → public expiry, revision safety and rooms', async () => {
 const {createPartnerPost,publicPartnerPosts,normalizePartnerPost,communityRooms} = await import('@/lib/partner-post-store');
 const token='c'.repeat(64), listingId='registered-partner-1';
 const doc={accessHash:hashPartnerToken(token),expiresAt:Date.now()+60000,approval:{listingId}};
 memory.partner.mockResolvedValue({doc});memory.listing.mockResolvedValue({id:listingId});memory.listings.mockResolvedValue([{id:listingId,isExample:false}]);
 const input={id:1,token,kind:'여유 캐파',region:'김해',temperature:'냉장',available_from:'1월',content:'200PLT 가능 · 051-123-4567'};
 await expect(createPartnerPost({...input,token:'x'})).rejects.toThrow();
 for(const content of ['010-1234-5678','x'.repeat(301),'']) expect(()=>normalizePartnerPost({...input,content})).toThrow();
 await createPartnerPost(input);expect(await publicPartnerPosts()).toEqual([]);
 const row=memory.tables.partner_posts[0];const pendingRevision=row.revision;
 expect(await communityAction({...input,id:row.id,revision:pendingRevision,action:'news',state:'published'})).toEqual({});
 expect(Date.parse(String(row.expires_at))-Date.parse(String(row.published_at))).toBe(30*86400000);
 const publicRows=await publicPartnerPosts();expect(publicRows).toHaveLength(1);expect(JSON.stringify(publicRows)).not.toContain('revision');expect(JSON.stringify(publicRows)).not.toContain('inquiry_id');
 expect(await communityAction({...input,id:row.id,revision:pendingRevision,action:'news',state:'rejected'})).toHaveProperty('error');
 memory.listings.mockResolvedValue([]);expect(await publicPartnerPosts()).toEqual([]);memory.listings.mockResolvedValue([{id:listingId,isExample:false}]);
 row.expires_at=new Date(Date.now()-1).toISOString();expect(await publicPartnerPosts()).toEqual([]);
 expect(await communityAction({action:'room',region:'김해',url:'https://evil.test'})).toHaveProperty('error');
 expect(await communityAction({action:'room',region:'김해',url:'https://open.kakao.com/o/one'})).toEqual({});
 expect(await communityAction({action:'room',region:'김해',url:'https://open.kakao.com/o/two'})).toEqual({});
 expect(await communityRooms()).toEqual([{region:'김해',url:'https://open.kakao.com/o/two',updated_at:expect.any(String)}]);
 expect(await communityAction({action:'room',region:'김해',url:''})).toEqual({});expect(await communityRooms()).toEqual([]);
});


test('operator answers require admin, publish without a listing, moderate and hide with their question', async () => {
 memory.admin.mockRejectedValueOnce(new Error('Unauthorized'));
 await expect(createOperatorAnswer('missing', '답변')).rejects.toThrow('Unauthorized');
 expect(memory.tables.community_answers).toBeUndefined();
 await expect(createOperatorAnswer('missing','답변')).rejects.toThrow('공개된 질문');
 const {id} = await createPost({title:'공개 질문',content:'보관 조건',industry:'식품',volume:'미정',region:'김해',temperature:'냉장'});
 const post = memory.tables.community_posts[0]; post.state = 'published';
 await expect(createOperatorAnswer(id,' ')).rejects.toThrow();
 await createOperatorAnswer(id,'운영팀 안내입니다.');
 const answer = memory.tables.community_answers[0];
 expect(answer).toMatchObject({author:'operator',state:'published',inquiry_id:null,listing_id:null});
 expect(await publicAnswers()).toEqual([expect.objectContaining({company:'로지루프 운영팀',author:'operator',listing_id:null,content:'운영팀 안내입니다.'})]);
 expect(memory.listing).not.toHaveBeenCalled();
 expect(await communityAction({type:'answer',id:answer.id,revision:answer.revision,content:'수정한 안내',state:'published'})).toEqual({});
 expect((await publicAnswers())[0].content).toBe('수정한 안내');
 post.state = 'archived'; expect(await publicAnswers()).toEqual([]);
});


test('insights publish only for admins, reject duplicate titles, stay out of questions, validate moderation and archive',async()=>{
 const input={title:'출처 있는 인사이트',summary:'목록 요약',content:'가'.repeat(300),insight_type:'시장 인사이트',tags:['3PL'],sources:[{name:'출처',url:'https://example.com/report'}]};
 memory.admin.mockRejectedValueOnce(new Error('Unauthorized'));
 await expect(createInsight(input)).rejects.toThrow('Unauthorized');
 expect(memory.tables.community_posts).toBeUndefined();
 const id=await createInsight(input);
 expect(await publicPosts()).toEqual([]);
 expect(await publicInsights()).toMatchObject([{id,kind:'insight',author:'operator',summary:'목록 요약'}]);
 expect(JSON.stringify(await publicInsights())).not.toContain('revision');
 await expect(createInsight(input)).rejects.toThrow('30일');
 const row=memory.tables.community_posts[0];
 expect(await communityAction({...input,type:'post',id,revision:row.revision,state:'published',content:'짧은 본문'})).toHaveProperty('error');
 expect(await communityAction({...input,type:'post',id,revision:row.revision,state:'archived'})).toEqual({});
 expect(await publicInsights()).toEqual([]);
});
