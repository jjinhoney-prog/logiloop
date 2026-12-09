import { beforeEach, expect, test, vi } from 'vitest';
const memory = vi.hoisted(() => ({ tables: {} as Record<string, Record<string, unknown>[]>, partner: vi.fn(), listing: vi.fn() }));
vi.mock('@/lib/supabase', () => ({
 isDbConfigured: () => true,
 db: () => ({ from: (table: string) => {
  const filters: [string, unknown][] = [];
  let patch: Record<string, unknown> | undefined;
  const resolve = () => { const rows = (memory.tables[table] ?? []).filter(row => filters.every(([key, value]) => row[key] === value)); if (patch) rows.forEach(row => Object.assign(row, patch)); return { data: rows, error: null }; };
  const query = {
   select: () => query, eq: (key: string, value: unknown) => { filters.push([key, value]); return query; }, order: () => query,
   maybeSingle: async () => ({ ...resolve(), data: resolve().data[0] ?? null }),
   update: (value: Record<string, unknown>) => { patch = value; return query; },
   insert: async (value: Record<string, unknown>) => { (memory.tables[table] ??= []).push({ created_at: new Date().toISOString(), published_at: null, ...value }); return { error: null }; },
   then: (done: (result: ReturnType<typeof resolve>) => unknown) => Promise.resolve(resolve()).then(done),
  }; return query;
 } }),
}));
vi.mock('@/lib/partner-store', () => ({ readPartner: memory.partner }));
vi.mock('@/lib/listings', () => ({ getPublicListing: memory.listing }));
vi.mock('@/lib/auth', () => ({ assertAdmin: async () => {} }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
import { createPost, createAnswer, publicPosts, publicAnswers, myQuestion } from '@/lib/community-store';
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
