import { expect, test } from 'vitest';
import { communityIndustryGroup, filterCommunityPosts, questionSchema, type PublicPost, type PublicAnswer } from '@/lib/community';
import { responseMetrics } from '@/lib/community-phase2';
const posts: PublicPost[] = [
 {id:'a',title:'냉장 보관 문의',content:'수입 원료 보관',industry:'냉동 수산식품',region:'김해',temperature:'냉장',volume:'미정',author:'shipper',created_at:'2026-12-01',published_at:'2026-12-01'},
 {id:'b',title:'전자 창고',content:'반도체 부품',industry:'전자부품 제조',region:'양산',temperature:'상온',volume:'미정',author:'shipper',created_at:'2026-12-02',published_at:'2026-12-02'},
];
const operator: PublicAnswer = {id:'op',post_id:'b',listing_id:null,author:'operator',company:'로지루프 운영팀',content:'안내',published_at:'2026-12-02T01:00:00Z'};
test.each([['식자재 제조','식품'],['수산식품','수산'],['자동차 부품','자동차·기계부품'],['기계 가공','자동차·기계부품'],['반도체','전자부품'],['온라인 쇼핑몰','유통·이커머스'],['미정','기타']])('industry %s groups into %s',(value,expected)=>expect(communityIndustryGroup(value)).toBe(expected));
test('filters match category keywords and search title and body, sorted by latest or waiting',()=>{
 expect(filterCommunityPosts(posts,[],{industry:'수산'}).map(p=>p.id)).toEqual(['a']);
 expect(filterCommunityPosts(posts,[],{q:'원료'}).map(p=>p.id)).toEqual(['a']);
 expect(filterCommunityPosts(posts,[],{q:'전자'}).map(p=>p.id)).toEqual(['b']);
 expect(filterCommunityPosts(posts,[],{q:'없는 검색'})).toEqual([]);
 expect(filterCommunityPosts(posts,[],{}).map(p=>p.id)).toEqual(['b','a']);
 expect(filterCommunityPosts(posts,[operator],{sort:'unanswered'}).map(p=>p.id)).toEqual(['a','b']);
 expect(filterCommunityPosts(posts,[],{region:'김해',temperature:'상온'})).toEqual([]);
});
test('operator is counted publicly but excluded from partner counts and timing',()=>{
 const partner = {...operator,id:'partner',author:'partner' as const,listing_id:'listing',published_at:'2026-12-02T04:00:00Z'};
 expect(responseMetrics(posts,[operator,partner,{...operator,listing_id:'listing'}],'listing')).toEqual({count:1,averageHours:null});
 const schema = questionSchema(posts[1],[operator,partner]);
 expect(schema.mainEntity.answerCount).toBe(2);
 expect(schema.mainEntity.suggestedAnswer[0].author).toEqual({'@type':'Organization',name:'로지루프 운영팀',url:'https://logiloop.co.kr'});
});
