import { expect, test } from 'vitest';
import { containsContact, normalizePost, contactWarning, communityRequestContext, communityRegions, communityTemperatures, communityRegionGroup } from '@/lib/community';
import { parseRequestContext } from '@/lib/search-params';
const blocked = ['1234567890', '0507-1234-5678', '01012345678', '010-1234-5678', '010 1234 5678', '010.1234.5678', '02-123-4567', '051 123 4567', '055.1234.5678', '070-1234-5678', '0641234567', 'a.b+sales@example.co.kr', '123-45-67890', '123 45 67890', '123.45.67890', '０１０－１２３４－５６７８'];
const allowed = ['면적 1,200평', '팔레트 300개', '2026-12-09', '영하 18도', '월 100건', '1,000㎡', '층고 10.5m', '보증금 5000만원', '월세 300만원', '입고 09:00', '출고 18:30', '20~30개', '2026.12.09', '전력 300kW'];
test.each(blocked)('blocks contact: %s', value => {
 expect(containsContact(value)).toBe(true);
 const base = { title: '보관 문의', content: '물량을 검토합니다', industry: '식품', volume: '300개', region: '김해', temperature: '냉장' };
 for (const key of ['title', 'content']) expect(() => normalizePost({ ...base, [key]: value })).toThrow(contactWarning);
});
test.each(allowed)('allows logistics quantity: %s', value => expect(containsContact(value)).toBe(false));
test('every region and temperature survives request context validation', () => {
 for (const region of communityRegions) for (const temperature of communityTemperatures) {
  const context = communityRequestContext(region, temperature);
  expect(parseRequestContext(context)).toMatchObject(context);
 }
 expect(communityRegionGroup('진해')).toBe('창원/진해');
 expect(communityRegionGroup('울산')).toBe('그 밖의 지역');
});
