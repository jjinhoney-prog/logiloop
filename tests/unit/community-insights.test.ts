import {expect,test} from 'vitest';
import { normalizeInsight, hasRecentInsight, parseInsightSources, insightSchema } from '@/lib/community-insights';
const input={title:'물류 인사이트',summary:'요약',content:'가'.repeat(300),insight_type:'시장 인사이트',tags:['3PL'],sources:[{name:'통계청',url:'https://example.com/report'}]};
test('operator, length bounds, type, summary and tag validation',()=>{
 expect(normalizeInsight(input,'operator').related_listing_id).toBeNull();
 expect(()=>normalizeInsight(input,'shipper')).toThrow('운영팀');
 for(const content of ['가'.repeat(299),'가'.repeat(3001)]) expect(()=>normalizeInsight({...input,content},'operator')).toThrow();
 expect(normalizeInsight({...input,content:'가'.repeat(3000),summary:'가'.repeat(120)},'operator')).toBeTruthy();
 expect(()=>normalizeInsight({...input,summary:'가'.repeat(121)},'operator')).toThrow();
 expect(()=>normalizeInsight({...input,insight_type:'광고'},'operator')).toThrow();
 expect(()=>normalizeInsight({...input,tags:['없는 태그']},'operator')).toThrow();
});
test('sources are always mandatory, including linked network news; digits without source fail explicitly',()=>{
 expect(()=>normalizeInsight({...input,sources:[]},'operator')).toThrow('최소 1개');
 expect(()=>normalizeInsight({...input,content:input.content+'300PLT',sources:[]},'operator')).toThrow('숫자');
 expect(()=>normalizeInsight({...input,content:input.content+'３００',sources:[]},'operator')).toThrow('숫자');
 expect(()=>normalizeInsight({...input,insight_type:'네트워크 소식',related_listing_id:'partner',sources:[]},'operator')).toThrow();
 expect(normalizeInsight({...input,insight_type:'네트워크 소식'},'operator')).toBeTruthy();
});
test.each(['http://example.com','javascript:alert(1)','not-url','https://user:secret@example.com'])('reject unsafe source %s',url=>{
 expect(()=>normalizeInsight({...input,sources:[{name:'출처',url}]},'operator')).toThrow();
});
test('source textarea supports multiple lines and rejects malformed lines',()=>{
 expect(parseInsightSources('기관 | https://example.com/a\n보고서 | https://example.com/b')).toHaveLength(2);
 expect(()=>parseInsightSources('출처 주소')).toThrow();
 expect(()=>normalizeInsight({...input,sources:[{name:'',url:'https://example.com'}]},'operator')).toThrow();
});
test('duplicate window includes exactly 30 days and excludes older titles',()=>{
 const now=Date.parse('2026-12-10T00:00:00Z');
 const row={title:input.title,created_at:new Date(now-30*86400000).toISOString()};
 expect(hasRecentInsight(input.title,[row],now)).toBe(true);
 expect(hasRecentInsight(input.title,[{...row,created_at:new Date(now-30*86400000-1).toISOString()}],now)).toBe(false);
 expect(hasRecentInsight('다른 제목',[row],now)).toBe(false);
});
test('Article has required publisher and author',()=>{
 expect(insightSchema({...normalizeInsight(input,'operator'),id:'test',kind:'insight',author:'operator',created_at:'2026-12-10',published_at:'2026-12-10'})).toMatchObject({'@type':'Article',headline:input.title,datePublished:'2026-12-10',author:{name:'로지루프 운영팀'},publisher:{name:'로지루프'}});
});
