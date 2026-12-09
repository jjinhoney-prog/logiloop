import { afterEach, expect, test, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { isCommunityPublic } from '@/lib/community-public';
import { publicNavigation } from '@/components/shell/nav';
import { generateMetadata } from '@/app/community/layout';
import { metadata as mineMetadata } from '@/app/community/mine/page';
import { metadata as listMetadata } from '@/app/community/page';
import { generateMetadata as detailMetadata } from '@/app/community/[id]/page';
import { metadata as askMetadata } from '@/app/community/ask/page';
import PartnerPage from '@/app/partners/[id]/page';
import sitemap from '@/app/sitemap';
vi.mock('@/lib/partner-post-store', () => ({ publicPartnerPosts: async () => [], networkPartners: async () => [], communityRooms: async () => [] }));
vi.mock('@/components/detail/detail', () => ({ default: () => createElement('h1', null, '업체 상세') }));
vi.mock('@/lib/listings', () => ({ getPublicListing: async () => ({ id: 'partner-1' }), getPublicListings: async () => [] }));
vi.mock('@/lib/supabase', () => ({ isDbConfigured: () => true }));
vi.mock('@/lib/community-store', () => ({
 publicInsights: async () => [],
 publicPosts: async () => [{ id: 'question-1', title: '질문', content: '내용', tags:['냉동냉장'] }],
 publicAnswers: async () => [{ id: 'answer-1', post_id: 'question-1', listing_id: 'partner-1', content: '답변 내용' }],
}));
afterEach(() => vi.unstubAllEnvs());
test.each([undefined, '', '0', 'true', '1'])('COMMUNITY_PUBLIC=%s controls discovery, indexing and partner answers', async value => {
 vi.stubEnv('COMMUNITY_PUBLIC', value);
 const enabled = value === '1';
 expect(isCommunityPublic()).toBe(enabled);
 expect(publicNavigation(enabled).some(n=>n.href==='/network')).toBe(enabled);
 expect(publicNavigation(isCommunityPublic()).some(n => n.href === '/community')).toBe(enabled);
 const parent = generateMetadata();
 const detail = await detailMetadata({ params: Promise.resolve({ id: 'question-1' }) } as Parameters<typeof detailMetadata>[0]);
 for (const child of [listMetadata, detail, askMetadata]) {
  expect({ ...parent, ...child }.robots).toEqual({ index: enabled, follow: true });
 }
 expect({ ...parent, ...mineMetadata }.robots).toEqual({ index: false, follow: false });
 const urls = (await sitemap()).map(entry => entry.url);
 expect(urls.includes('https://logiloop.co.kr/community')).toBe(enabled);
 expect(urls.includes('https://logiloop.co.kr/network')).toBe(enabled);
 expect(urls.includes('https://logiloop.co.kr/community/tag/'+encodeURIComponent('냉동냉장'))).toBe(enabled);
 const { generateMetadata: networkMetadata } = await import('@/app/network/page');
 expect(networkMetadata().robots).toEqual({index:enabled,follow:true});
 expect(urls.includes('https://logiloop.co.kr/community/question-1')).toBe(enabled);
 expect(urls.some(url => /community\/(mine|ask)/.test(url))).toBe(false);
 const html = renderToStaticMarkup(await PartnerPage({ params: Promise.resolve({ id: 'partner-1' }) } as Parameters<typeof PartnerPage>[0]));
 expect(html).toContain('업체 상세');
 expect(html.includes('답변 1건')).toBe(enabled);
 expect(html.includes('/community/question-1')).toBe(enabled);
});
