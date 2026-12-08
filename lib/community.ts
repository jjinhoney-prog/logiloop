import { warehouseRegions } from './warehouse-regions';
export const communityRegions = [...warehouseRegions.map(r => r.name), '부산', '울산', '경남', '기타', '미정'];
export const communityTemperatures = ['상온', '냉장', '냉동', '복합', '미정'];
export interface PublicPost { id: string; title: string; content: string; industry: string; region: string; volume: string; temperature: string; author: 'shipper' | 'operator'; created_at: string; published_at: string | null }
export interface PublicAnswer { id: string; post_id: string; listing_id: string; content: string; company: string; published_at: string | null }
export function textField(value: unknown, max: number) {
 if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new Error('필수 항목과 입력 길이를 확인해 주세요.');
 return value.trim();
}
export function normalizePost(input: Record<string, unknown>) {
 const title = textField(input.title, 120), content = textField(input.content, 5000), industry = textField(input.industry, 80), volume = textField(input.volume, 80);
 const region = textField(input.region, 40), temperature = textField(input.temperature, 20);
 if (!communityRegions.includes(region) || !communityTemperatures.includes(temperature)) throw new Error('지역과 온도대를 선택해 주세요.');
 const notification_email = typeof input.notification_email === 'string' ? input.notification_email.trim() : '';
 if (notification_email && (notification_email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notification_email))) throw new Error('이메일을 확인해 주세요.');
 return { title, content, industry, volume, region, temperature, notification_email };
}
// Whitelist at both query and return boundaries: never spread a database row publicly.
export function publicPost(row: PublicPost): PublicPost {
 const { id, title, content, industry, region, volume, temperature, author, created_at, published_at } = row;
 return { id, title, content, industry, region, volume, temperature, author, created_at, published_at };
}
export function questionSchema(post: PublicPost, answers: PublicAnswer[]) {
 return { '@context': 'https://schema.org', '@type': 'QAPage', mainEntity: { '@type': 'Question', name: post.title, text: post.content, answerCount: answers.length, suggestedAnswer: answers.map(a => ({ '@type': 'Answer', text: a.content, url: `https://logiloop.co.kr/community/${post.id}#answer-${a.id}`, author: { '@type': 'Organization', name: a.company, url: `https://logiloop.co.kr/partners/${a.listing_id}` } })) } };
}
