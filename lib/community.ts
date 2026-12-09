import { normalizeTags, normalizeWanted } from './community-phase2';
import { warehouseRegions } from './warehouse-regions';
export const communityRegionFilters = ['강서/신항', '김해', '양산', '창원/진해', '부산 도심', '그 밖의 지역'];
export const communityRegions = [...new Set([...communityRegionFilters, ...warehouseRegions.map(r => r.name), '창원', '진해', '부산', '울산', '경남', '기타', '미정'])];
export function communityRegionGroup(region: string) {
 if (communityRegionFilters.includes(region)) return region;
 return ({ '부산 강서구': '강서/신항', 부산: '부산 도심', 창원: '창원/진해', 진해: '창원/진해' } as Record<string, string>)[region] ?? '그 밖의 지역';
}
export function communityRequestContext(region: string, temperature: string) {
 const mapped = ({ '강서/신항': '부산', '부산 강서구': '부산', '부산 도심': '부산', 김해: '경남', 양산: '경남', 창원: '경남', 진해: '경남', '창원/진해': '경남', '그 밖의 지역': '아직 모름', 기타: '아직 모름', 미정: '아직 모름' } as Record<string,string>)[region] ?? region;
 return { region: mapped, regionDetail: region, temperature: temperature === '복합' ? '복수 온도대 · 별도 확인' : temperature === '미정' ? '아직 모름' : temperature };
}
export const contactWarning = '연락처는 적지 말아 주세요. 답변은 이 화면과 확인 주소로 보실 수 있습니다.';
export function containsContact(value: string) {
 const text = value.normalize('NFKC');
 return /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text)
  || /(?<!\d)(?:01[016789]|02|0[3-6][1-5]|050[2-8]|070|080)[ .-]*\d{3,4}[ .-]*\d{4}(?!\d)/.test(text)
  || /(?<!\d)\d{3}[ .-]*\d{2}[ .-]*\d{5}(?!\d)/.test(text);
}

export const communityTemperatures = ['상온', '냉장', '냉동', '복합', '미정'];
export interface PublicPost { tags?: string[]; wanted_responder?: string; id: string; title: string; content: string; industry: string; region: string; volume: string; temperature: string; author: 'shipper' | 'operator'; created_at: string; published_at: string | null }
export interface PublicAnswer { id: string; post_id: string; listing_id: string | null; author?: 'partner' | 'operator'; content: string; company: string; published_at: string | null }
export function textField(value: unknown, max: number) {
 if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new Error('필수 항목과 입력 길이를 확인해 주세요.');
 return value.trim();
}
export function normalizePost(input: Record<string, unknown>) {
 const title = textField(input.title, 120), content = textField(input.content, 5000), industry = textField(input.industry, 80), volume = textField(input.volume, 80);
 if (containsContact(title) || containsContact(content)) throw new Error(contactWarning);
 const region = textField(input.region, 40), temperature = textField(input.temperature, 20);
 if (!communityRegions.includes(region) || !communityTemperatures.includes(temperature)) throw new Error('지역과 온도대를 선택해 주세요.');
 const notification_email = typeof input.notification_email === 'string' ? input.notification_email.trim() : '';
 if (notification_email && (notification_email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notification_email))) throw new Error('이메일을 확인해 주세요.');
 return { title, content, industry, volume, region, temperature, notification_email, tags: normalizeTags(input.tags), wanted_responder: normalizeWanted(input.wanted_responder) };
}
// Whitelist at both query and return boundaries: never spread a database row publicly.
export function publicPost(row: PublicPost): PublicPost {
 const { id, title, content, industry, region, volume, temperature, author, created_at, published_at } = row;
 return { id, title, content, industry, region, volume, temperature, author, created_at, published_at, tags: row.tags ?? [], wanted_responder: row.wanted_responder ?? '' };
}
export function questionSchema(post: PublicPost, answers: PublicAnswer[]) {
 return { '@context': 'https://schema.org', '@type': 'QAPage', mainEntity: { '@type': 'Question', name: post.title, text: post.content, answerCount: answers.length, suggestedAnswer: answers.map(a => ({ '@type': 'Answer', text: a.content, url: `https://logiloop.co.kr/community/${post.id}#answer-${a.id}`, author: { '@type': 'Organization', name: a.company, url: a.author === 'operator' ? 'https://logiloop.co.kr' : `https://logiloop.co.kr/partners/${a.listing_id}` } })) } };
}

export const communityIndustries = ['식품', '수산', '자동차·기계부품', '전자부품', '유통·이커머스', '기타'];
export function communityIndustryGroup(value: string) {
 if (/수산|해산|생선|어패|수출입수산/.test(value)) return '수산';
 if (/자동차|기계|금속/.test(value)) return '자동차·기계부품';
 if (/전자|전기|반도체/.test(value)) return '전자부품';
 if (/식품|식자재|음료|농산|축산|육류/.test(value)) return '식품';
 if (/유통|이커머스|커머스|온라인|쇼핑|소매|도매/.test(value)) return '유통·이커머스';
 return '기타';
}
export function filterCommunityPosts(posts: PublicPost[], answers: PublicAnswer[], params: Record<string, string | string[] | undefined>) {
 const q = String(params.q ?? '').trim().toLocaleLowerCase();
 const counts = new Map<string, number>();
 for (const a of answers) counts.set(a.post_id, (counts.get(a.post_id) ?? 0) + 1);
 return posts.filter(p => (!params.industry || communityIndustryGroup(p.industry) === communityIndustryGroup(String(params.industry))) && (!params.region || communityRegionGroup(p.region) === communityRegionGroup(String(params.region))) && (!params.temperature || p.temperature === params.temperature) && (!q || `${p.title} ${p.content}`.toLocaleLowerCase().includes(q))).sort((a,b) => {
  if (params.sort === 'unanswered') { const waiting = Number(!!counts.get(a.id)) - Number(!!counts.get(b.id)); if (waiting) return waiting; }
  return Date.parse(b.created_at) - Date.parse(a.created_at);
 });
}
