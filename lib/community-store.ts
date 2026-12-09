import 'server-only';
import { normalizeInsight, type PublicInsight } from './community-insights';
import { publishInsight } from './community-insight-publish';
import { assertAdmin } from './auth';
import { normalizeTags, normalizeWanted } from './community-phase2';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { db, isDbConfigured } from './supabase';
import { publicPost, normalizePost, textField, type PublicPost, type PublicAnswer } from './community';
import { readPartner } from './partner-store';
import { validPartnerAccess } from './partner-document';
import { getPublicListing } from './listings';
const postFields = 'tags,wanted_responder,id,title,content,industry,region,volume,temperature,author,created_at,published_at';
export async function publicPosts(): Promise<PublicPost[]> {
 if (!isDbConfigured()) return [];
 const { data, error } = await db().from('community_posts').select(postFields).eq('kind', 'question').eq('state', 'published').order('created_at', { ascending: false });
 if (error) throw new Error('질문을 불러오지 못했습니다.');
 return (data ?? []).map(publicPost);
}
export async function publicAnswers(): Promise<PublicAnswer[]> {
 if (!isDbConfigured()) return [];
 const [{ data, error }, publicQuestions] = await Promise.all([db().from('community_answers').select('id,post_id,listing_id,author,content,published_at').eq('state', 'published'), publicPosts()]);
 if (error) throw new Error('답변을 불러오지 못했습니다.');
 const posts = new Set(publicQuestions.map(p => p.id));
 const result = await Promise.all((data ?? []).filter(a => posts.has(a.post_id)).map(async a => {
  if (a.author === 'operator') return { id: a.id, post_id: a.post_id, listing_id: null, author: 'operator', content: a.content, published_at: a.published_at, company: '로지루프 운영팀' } as PublicAnswer;
  const listing = await getPublicListing(a.listing_id, 'partner');
  return listing ? { id: a.id, post_id: a.post_id, listing_id: a.listing_id, author: 'partner', content: a.content, published_at: a.published_at, company: listing.name } as PublicAnswer : null;
 }));
 return result.filter((a): a is PublicAnswer => a !== null);
}
export async function createPost(input: Record<string, unknown>, author: 'shipper' | 'operator' = 'shipper') {
 const id = randomUUID(), token = randomBytes(32).toString('hex');
 const { error } = await db().from('community_posts').insert({ ...normalizePost(input), access_hash: createHash('sha256').update(token).digest('hex'), id, kind: 'question', author, state: 'pending', revision: randomUUID() });
 if (error) throw new Error('질문을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.');
 return { id, token };
}
export async function answerAccess(id: unknown, token: unknown) {
 if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1 || typeof token !== 'string') throw new Error('유효한 업체 전용 링크로 접속해 주세요.');
 const partner = await readPartner(id);
 if (!partner || !validPartnerAccess(partner.doc, token)) throw new Error('업체 링크가 잘못되었거나 만료되었습니다.');
 const approval = partner.doc.approval;
 if (!approval || !await getPublicListing(approval.listingId, 'partner')) throw new Error('공개 등록된 업체만 답변할 수 있습니다.');
 return { inquiry_id: id, listing_id: approval.listingId };
}
export async function createAnswer(input: Record<string, unknown>) {
 const access = await answerAccess(input.id, input.token);
 if (!(await publicPosts()).some(p => p.id === input.post_id)) throw new Error('공개된 질문을 선택해 주세요.');
 const { error } = await db().from('community_answers').insert({ id: randomUUID(), ...access, post_id: input.post_id, content: textField(input.content, 5000), state: 'pending', revision: randomUUID() });
 if (error) throw new Error('답변을 저장하지 못했습니다.');
}
export async function communityAdminRows() {
 const [posts, answers] = await Promise.all([db().from('community_posts').select('*').order('created_at', { ascending: false }), db().from('community_answers').select('*').order('created_at', { ascending: false })]);
 if (posts.error || answers.error) throw new Error('011_community.sql 적용 상태를 확인하세요.');
 return { posts: posts.data ?? [], answers: answers.data ?? [] };
}
export async function moderateCommunity(input: Record<string, unknown>) {
 const table = input.type === 'post' ? 'community_posts' : input.type === 'answer' ? 'community_answers' : null;
 if (!table || !['published', 'rejected', ...(input.type === 'post' ? ['archived'] : [])].includes(String(input.state))) throw new Error('동작을 확인해 주세요.');
 const { data: row, error: readError } = await db().from(table).select('*').eq('id', input.id).maybeSingle();
 if (readError || !row || row.revision !== input.revision) throw new Error('정보가 변경되었습니다. 새로고침 후 다시 확인해 주세요.');
 if (input.type === 'answer' && input.state === 'published') {
  if (!(await publicPosts()).some(p => p.id === row.post_id) || (row.author !== 'operator' && !await getPublicListing(row.listing_id, 'partner'))) throw new Error('공개된 질문과 업체의 답변만 승인할 수 있습니다.');
 }
 if (row.kind === 'insight' && input.state === 'published') normalizeInsight({...row,...input},row.author);
 const patch = { content: textField(input.content, 5000), ...(input.type === 'post' ? { title: textField(input.title, 120), tags: normalizeTags(input.tags), wanted_responder: normalizeWanted(input.wanted_responder) } : {}), state: input.state, revision: randomUUID(), published_at: input.state === 'published' ? (row.published_at ?? new Date().toISOString()) : row.published_at };
 const { data, error } = await db().from(table).update(patch).eq('id', input.id).eq('revision', input.revision).select('id');
 if (error || !data?.length) throw new Error('정보가 변경되었습니다. 새로고침 후 다시 확인해 주세요.');
}

export async function myQuestion(token: unknown) {
 if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
 const { data, error } = await db().from('community_posts').select(`${postFields},state`).eq('access_hash', createHash('sha256').update(token).digest('hex')).maybeSingle();
 if (error || !data) return null;
 return { post: publicPost(data), state: data.state === 'published' ? '게시됨' : data.state === 'pending' ? '검토 중' : '반려됨', answers: (await publicAnswers()).filter(a => a.post_id === data.id) };
}

export async function createOperatorAnswer(post_id: unknown, content: unknown) {
 await assertAdmin();
 if (!(await publicPosts()).some(p => p.id === post_id)) throw new Error('공개된 질문을 선택해 주세요.');
 const { error } = await db().from('community_answers').insert({ id: randomUUID(), post_id, content: textField(content, 5000), author: 'operator', inquiry_id: null, listing_id: null, state: 'published', revision: randomUUID(), published_at: new Date().toISOString() });
 if (error) throw new Error('답변을 저장하지 못했습니다.');
}

export async function publicInsights(): Promise<PublicInsight[]> {
 if (!isDbConfigured()) return [];
 const {data,error} = await db().from('community_posts').select('id,title,summary,content,insight_type,tags,sources,related_listing_id,created_at,published_at').eq('kind','insight').eq('author','operator').eq('state','published').order('published_at',{ascending:false});
 if(error) throw new Error('인사이트를 불러오지 못했습니다.');
 return (data ?? []).map(({id,title,summary,content,insight_type,tags,sources,related_listing_id,created_at,published_at}) => ({id,title,summary,content,insight_type,tags,sources,related_listing_id,created_at,published_at,kind:'insight',author:'operator'}));
}
export async function createInsight(input: Record<string,unknown>) {
 await assertAdmin();
 return publishInsight(db(),input,'operator');
}
