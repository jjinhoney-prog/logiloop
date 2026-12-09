import { funnelContext } from '@/lib/funnel';
import { recordFunnelEvent } from '@/lib/funnel-server';
import { Resend } from 'resend';
import { partnerBody, partnerJson } from '@/lib/partner-http';
import { createPost } from '@/lib/community-store';
export async function POST(request: Request) {
 const parsed = await partnerBody(request, 'create'); if (parsed.response) return parsed.response;
 const body = parsed.body!; if (body.website) return partnerJson({ ok: true });
 try {
  const { id, token } = await createPost(body);
  const context = funnelContext(body.funnel); if (context) recordFunnelEvent('question_submitted', context.visitId, 'form');
  const key = process.env.RESEND_API_KEY, to = process.env.INQUIRY_TO_EMAIL;
  if (key && to) { try { await new Resend(key).emails.send({ from: '로지루프 <onboarding@resend.dev>', to: to.split(',').map(x => x.trim()), subject: '[로지루프 물류 문답] 질문 접수', text: `질문 ${id}이 접수되었습니다. 관리자 물류 문답 화면에서 검토해 주세요.` }); } catch { /* Submission survives notification failure. */ } }
  return partnerJson({ ok: true, token });
 } catch (error) { return partnerJson({ error: error instanceof Error ? error.message : '접수하지 못했습니다.' }, 400); }
}
