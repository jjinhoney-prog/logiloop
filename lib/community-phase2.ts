import type { PublicPost, PublicAnswer } from './community';
import type { Listing } from './types';
export const topicTags = ['냉동냉장','소량보관','보관료','3PL','임대차','계약기간','분할임차','도크','랙','컨테이너','위험물','수입통관','풀필먼트','재계약','공용창고'];
export const responders = ['3PL','냉동냉장 창고','보관 창고','운송','포워더','관세사','기타'];
export const postKinds = ['여유 캐파','신규 센터','장비/인력','기타'];
export function normalizeTags(value: unknown): string[] {
 if (value === undefined) return [];
 if (!Array.isArray(value) || value.length > 3 || value.some(x => typeof x !== 'string' || !topicTags.includes(x)) || new Set(value).size !== value.length) throw new Error('주제 태그는 목록에서 최대 3개 선택하세요.');
 return value;
}
export function normalizeWanted(value: unknown) {
 if (value === undefined || value === '') return '';
 if (typeof value !== 'string' || !responders.includes(value)) throw new Error('원하는 답변자를 확인하세요.');
 return value;
}
export function validRoomUrl(value: string) {
 try { const u = new URL(value); return value.startsWith('https://open.kakao.com/') && u.hostname === 'open.kakao.com' && !u.username && !u.password && !u.port && !/\s/.test(value); } catch { return false; }
}
export function containsMobile(value: string) { return /(?<!\d)010[ .-]*\d{3,4}[ .-]*\d{4}(?!\d)/.test(value.normalize('NFKC')); }
export function visiblePartnerPost(row: { state: string; published_at: string | null; expires_at: string | null }, now = Date.now()) {
 return row.state === 'published' && !!row.published_at && Date.parse(row.published_at) <= now && !!row.expires_at && Date.parse(row.expires_at) > now;
}
export function responseMetrics(posts: PublicPost[], answers: PublicAnswer[], listingId: string) {
 const own = answers.filter(a => a.author !== 'operator' && a.listing_id === listingId);
 const durations = posts.flatMap(p => {
  const start = Date.parse(p.published_at ?? '');
  const times = own.filter(a => a.post_id === p.id).map(a => Date.parse(a.published_at ?? '')).filter(t => Number.isFinite(t) && t >= start);
  return Number.isFinite(start) && times.length ? [Math.min(...times) - start] : [];
 });
 return { count: own.length, averageHours: durations.length >= 3 ? durations.reduce((a,b) => a+b,0) / durations.length / 3600000 : null };
}
export function partnerCategories(item: Listing) {
 const text = `${item.service} ${item.temperature}`;
 const result = responders.filter(x => x !== '기타' && (x === '냉동냉장 창고' ? /냉동|냉장/.test(text) : x === '보관 창고' ? /보관|창고/.test(text) : text.includes(x)));
 return result.length ? result : ['기타'];
}
export function partnerRegions(item: Listing): string[] {
 const texts = item.operatingRegions?.length ? item.operatingRegions.map(r => `${r.province} ${r.district}`) : [`${item.region} ${item.district}`];
 return [...new Set(texts.map(t => /강서|신항/.test(t) ? '강서/신항' : /김해/.test(t) ? '김해' : /양산/.test(t) ? '양산' : /창원|진해/.test(t) ? '창원/진해' : /부산/.test(t) ? '부산 도심' : '그 밖의 지역'))];
}
