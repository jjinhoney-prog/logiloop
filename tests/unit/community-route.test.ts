import { beforeEach, expect, test, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ create: vi.fn(), send: vi.fn() }));
vi.mock('@/lib/community-store', () => ({ createPost: mocks.create }));
vi.mock('resend', () => ({ Resend: class { emails = { send: mocks.send }; } }));
import { POST } from '@/app/api/community/route';
let ip = 0;
const request = (body: unknown, origin = 'https://logiloop.test') => new Request('https://logiloop.test/api/community', { method: 'POST', headers: { origin, 'Content-Type': 'application/json', 'x-forwarded-for': `192.0.2.${++ip}` }, body: JSON.stringify(body) });
beforeEach(() => { vi.resetAllMocks(); vi.stubEnv('RESEND_API_KEY', ''); vi.stubEnv('INQUIRY_TO_EMAIL', ''); });
test('honeypot and foreign origin do not store or notify', async () => {
 expect((await POST(request({ website: 'spam' }))).status).toBe(200);
 expect((await POST(request({}, 'https://other.test'))).status).toBe(403);
 expect(mocks.create).not.toHaveBeenCalled(); expect(mocks.send).not.toHaveBeenCalled();
});
test('notification is skipped without a key and uses only internal recipients with a key', async () => {
 mocks.create.mockResolvedValue({ id: 'test-id', token: 'a'.repeat(64) });
 expect((await POST(request({ notification_email: 'shipper@example.test' }))).status).toBe(200); expect(mocks.send).not.toHaveBeenCalled();
 vi.stubEnv('RESEND_API_KEY', 'test-key'); vi.stubEnv('INQUIRY_TO_EMAIL', 'internal@example.test'); mocks.send.mockRejectedValue(new Error('mail failed'));
 const response = await POST(request({ notification_email: 'shipper@example.test' })); expect(response.status).toBe(200);
 expect(mocks.send.mock.calls[0][0].to).toEqual(['internal@example.test']); expect(JSON.stringify(mocks.send.mock.calls)).not.toContain('shipper@example.test');
});
test('failed storage never triggers notification or reports success', async () => {
 mocks.create.mockRejectedValue(new Error('저장 실패')); expect((await POST(request({}))).status).toBe(400); expect(mocks.send).not.toHaveBeenCalled();
});
