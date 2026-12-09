import { expect, test } from 'vitest';
import { normalizeTags, normalizeWanted, responseMetrics, validRoomUrl, containsMobile, visiblePartnerPost } from '@/lib/community-phase2';
import type { PublicPost, PublicAnswer } from '@/lib/community';
test('tags and wanted responders accept only the vocabulary, at most three unique tags',()=>{
 expect(normalizeTags(['냉동냉장','3PL','도크'])).toHaveLength(3);
 for(const x of [['냉동냉장','3PL','도크','랙'],['없는 태그'],['3PL','3PL'],'3PL',null]) expect(()=>normalizeTags(x)).toThrow();
 expect(normalizeWanted('냉동냉장 창고')).toBe('냉동냉장 창고');expect(()=>normalizeWanted('아무나')).toThrow();
});
test('response metric uses one earliest published answer per question, requires three questions',()=>{
 const posts=['a','b','c'].map(id=>({id,published_at:'2026-12-01T00:00:00Z'})) as PublicPost[];
 const answers=posts.map((p,i)=>({id:p.id,post_id:p.id,listing_id:'partner',published_at:`2026-12-01T0${i+1}:00:00Z`})) as PublicAnswer[];
 expect(responseMetrics(posts,answers.slice(0,2),'partner').averageHours).toBeNull();
 const result=responseMetrics(posts,[...answers,{...answers[0],id:'later',published_at:'2026-12-01T10:00:00Z'},{...answers[0],listing_id:'other'}],'partner');
 expect(result).toEqual({count:4,averageHours:2});
 expect(responseMetrics(posts,[{...answers[0],published_at:'invalid'}],'partner').averageHours).toBeNull();
});
test('room URL requires exact https open.kakao.com host without credentials',()=>{
 expect(validRoomUrl('https://open.kakao.com/o/example')).toBe(true);
 for(const x of ['http://open.kakao.com/o/x','https://open.kakao.com.evil/o/x','https://open.kakao.com@evil/o/x','javascript:alert(1)','https://open.kakao.com:444/o/x','https://open.kakao.com/ x']) expect(validRoomUrl(x)).toBe(false);
});
test('partner news permits business contacts but rejects 010 including fullwidth',()=>{
 for(const x of ['01012345678','010-1234-5678','０１０ １２３４ ５６７８']) expect(containsMobile(x)).toBe(true);
 for(const x of ['051-123-4567','team@example.com','300PLT, 2026-12-09']) expect(containsMobile(x)).toBe(false);
});
test('news disappears at exact expiry and pending, rejected, future or missing dates stay hidden',()=>{
 const row={state:'published',published_at:'2026-12-01T00:00:00Z',expires_at:'2026-12-31T00:00:00Z'};
 expect(visiblePartnerPost(row,Date.parse(row.expires_at)-1)).toBe(true);
 expect(visiblePartnerPost(row,Date.parse(row.expires_at))).toBe(false);
 for(const patch of [{state:'pending'},{state:'rejected'},{expires_at:null},{published_at:null},{published_at:'2027-01-01'}])expect(visiblePartnerPost({...row,...patch},Date.parse('2026-12-10'))).toBe(false);
});
