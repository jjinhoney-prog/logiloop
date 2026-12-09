import { expect, test, vi, beforeEach } from 'vitest';
import { normalizePost, publicPost, questionSchema } from '@/lib/community';
const mocks = vi.hoisted(() => ({ from: vi.fn(), partner: vi.fn(), listing: vi.fn(), admin: vi.fn(), revalidate: vi.fn() }));
vi.mock('@/lib/supabase', () => ({ db: () => ({ from: mocks.from }), isDbConfigured: () => true }));
vi.mock('@/lib/partner-store', () => ({ readPartner: mocks.partner }));
vi.mock('@/lib/listings', () => ({ getPublicListing: mocks.listing }));
vi.mock('@/lib/auth', () => ({ assertAdmin: mocks.admin }));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));
import { moderateCommunity, publicPosts, answerAccess } from '@/lib/community-store';
import { communityAction } from '@/app/admin/community/actions';
import { hashPartnerToken } from '@/lib/partner-document';
const input = { title: '전환 질문', content: '보관 조건 질문', industry: '식품', region: '김해', volume: '미정', temperature: '냉장', notification_email: 'private@example.test' };
beforeEach(() => vi.resetAllMocks());
test('public DTO and structured data omit private fields even if DB returns them', async () => {
 const row = { ...input, id: 'question-id', author: 'shipper' as const, created_at: '', published_at: '', phone: '01012345678' };
 const select = vi.fn().mockReturnValue({ eq: () => ({ eq: () => ({ order: async () => ({ data: [row] }) }) }) }); mocks.from.mockReturnValue({ select });
 const posts = await publicPosts();
 expect(select.mock.calls[0][0]).not.toContain('notification_email');
 for (const data of [publicPost(row), posts, questionSchema(posts[0], [])]) {
  expect(JSON.stringify(data)).not.toContain(input.notification_email); expect(JSON.stringify(data)).not.toContain(row.phone); expect(JSON.stringify(data)).not.toContain('notification_email');
 }
});
test('validates lengths, email and filter choices', () => {
 expect(normalizePost(input)).toEqual({...input,tags:[],wanted_responder:''});
 for (const patch of [{ title: '' }, { content: 'a'.repeat(5001) }, { notification_email: 'invalid' }, { region: 'invalid' }, { temperature: 'invalid' }]) expect(() => normalizePost({ ...input, ...patch })).toThrow();
});
test('moderation rejects stale revision and concurrent update without overwriting', async () => {
 const update = vi.fn(); mocks.from.mockReturnValue({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { revision: 'new' } }) }) }), update });
 await expect(moderateCommunity({ type: 'post', id: 'id', revision: 'old', state: 'published' })).rejects.toThrow('새로고침'); expect(update).not.toHaveBeenCalled();
 update.mockReturnValue({ eq: () => ({ eq: () => ({ select: async () => ({ data: [] }) }) }) });
 await expect(moderateCommunity({ type: 'post', id: 'id', revision: 'new', state: 'published', title: '제목', content: '본문' })).rejects.toThrow('새로고침');
});
test('every admin mutation requires authorization before touching DB', async () => {
 mocks.admin.mockRejectedValue(new Error('Unauthorized'));
 await expect(communityAction({ action: 'create', ...input })).rejects.toThrow('Unauthorized'); expect(mocks.from).not.toHaveBeenCalled();
});
test('partner access requires live capability and approved public listing', async () => {
 const token = 'a'.repeat(64), doc = { accessHash: hashPartnerToken(token), expiresAt: Date.now() + 60000, approval: { listingId: 'partner-1' } };
 mocks.partner.mockResolvedValue({ doc }); mocks.listing.mockResolvedValue({ id: 'partner-1' });
 await expect(answerAccess(1, token)).resolves.toEqual({ inquiry_id: 1, listing_id: 'partner-1' });
 await expect(answerAccess(1, 'b'.repeat(64))).rejects.toThrow();
 mocks.partner.mockResolvedValue({ doc: { ...doc, expiresAt: 1 } }); await expect(answerAccess(1, token)).rejects.toThrow();
 mocks.partner.mockResolvedValue({ doc }); mocks.listing.mockResolvedValue(null); await expect(answerAccess(1, token)).rejects.toThrow();
});

test('community replaces request navigation while preserving the request breadcrumb', async () => {
 const { navigation, currentLabel } = await import('@/components/shell/nav');
 expect(navigation.some(n => n.href === '/community' && n.title === '물류 문답')).toBe(true);
 expect(navigation.some(n => String(n.href) === '/requests')).toBe(false);
 expect(currentLabel('/requests/example')).toBe('진행 중인 화주 요청');
});
