import { funnelContext } from '@/lib/funnel';
import { recordFunnelEvent } from '@/lib/funnel-server';
import { partnerBody, partnerJson } from '@/lib/partner-http';
import { answerAccess, createAnswer, publicPosts } from '@/lib/community-store';
export async function POST(request: Request) {
 const parsed = await partnerBody(request, 'manage'); if (parsed.response) return parsed.response;
 try {
  const body = parsed.body!;
  if (body.action === 'load') { await answerAccess(body.id, body.token); return partnerJson({ posts: await publicPosts() }); }
  await createAnswer(body); const context = funnelContext(body.funnel); if (context) recordFunnelEvent('answer_submitted', context.visitId, 'form'); return partnerJson({ ok: true });
 } catch (error) { return partnerJson({ error: error instanceof Error ? error.message : '답변을 저장하지 못했습니다.' }, 400); }
}
