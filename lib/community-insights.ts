import { normalizeTags } from './community-phase2.ts';
export const insightTypes = ['시장 인사이트', '네트워크 소식', '실무 팁'] as const;
export interface InsightSource { name: string; url: string }
export interface InsightInput { title: string; summary: string; content: string; insight_type: string; tags: string[]; sources: InsightSource[]; related_listing_id: string | null }
export interface PublicInsight extends InsightInput { id: string; kind: 'insight'; author: 'operator'; created_at: string; published_at: string }
function text(value: unknown, max: number, label: string, required = true) {
 if (typeof value !== 'string' || (required && !value.trim()) || value.trim().length > max) throw new Error(`${label} 입력과 길이를 확인하세요.`);
 return value.trim();
}
export function normalizeInsight(input: Record<string, unknown>, author: unknown): InsightInput {
 if (author !== 'operator') throw new Error('운영팀만 인사이트를 게시할 수 있습니다.');
 const title = text(input.title,120,'제목'), summary = text(input.summary ?? '',120,'요약',false), content = text(input.content,3000,'본문');
 if (content.length < 300) throw new Error('본문은 300~3000자로 작성하세요.');
 if (!insightTypes.includes(input.insight_type as typeof insightTypes[number])) throw new Error('인사이트 종류를 선택하세요.');
 if (/\d/.test(content.normalize('NFKC')) && (!Array.isArray(input.sources) || !input.sources.length)) throw new Error('숫자가 포함된 본문에는 출처가 필요합니다.');
 if (!Array.isArray(input.sources) || !input.sources.length) throw new Error('출처는 최소 1개 필요합니다.');
 const sources = input.sources.map((source: unknown) => {
  if (!source || typeof source !== 'object') throw new Error('출처 형식을 확인하세요.');
  const s = source as Record<string,unknown>;
  const name = text(s.name,200,'출처 이름'), url = text(s.url,2048,'출처 URL');
  let parsed: URL; try { parsed = new URL(url); } catch { throw new Error('출처 URL을 확인하세요.'); }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error('출처는 https URL만 사용할 수 있습니다.');
  return {name,url};
 });
 const related_listing_id = input.related_listing_id == null || input.related_listing_id === '' ? null : text(input.related_listing_id,200,'관련 업체');
 return {title,summary,content,insight_type:String(input.insight_type),tags:normalizeTags(input.tags),sources,related_listing_id};
}
export function hasRecentInsight(title: string, rows: {title:string;created_at:string}[], now = Date.now()) {
 return rows.some(row => row.title.trim() === title.trim() && Date.parse(row.created_at) >= now - 30*86400000);
}
export function parseInsightSources(value: string): InsightSource[] {
 return value.split(/\r?\n/).filter(line=>line.trim()).map(line=>{
  const split = line.indexOf('|');
  if(split < 1) throw new Error('출처는 한 줄에 name | https://주소 형식으로 입력하세요.');
  return {name:line.slice(0,split).trim(),url:line.slice(split+1).trim()};
 });
}
export function insightSchema(post: PublicInsight) {
 return {'@context':'https://schema.org','@type':'Article',headline:post.title,datePublished:post.published_at,author:{'@type':'Organization',name:'로지루프 운영팀'},publisher:{'@type':'Organization',name:'로지루프'}};
}
