import { partnerBody, partnerJson } from '@/lib/partner-http';
import { myQuestion } from '@/lib/community-store';
export async function POST(request: Request) {
 const parsed = await partnerBody(request, 'manage'); if (parsed.response) return parsed.response;
 try { const result = await myQuestion(parsed.body!.token); return partnerJson(result ?? { error: '확인 주소가 올바르지 않습니다.' }, result ? 200 : 404); }
 catch { return partnerJson({ error: '질문을 불러오지 못했습니다.' }, 503); }
}
