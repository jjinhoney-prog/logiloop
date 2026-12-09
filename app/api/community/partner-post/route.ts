import { partnerBody, partnerJson } from '@/lib/partner-http';
import { createPartnerPost } from '@/lib/partner-post-store';
import { funnelContext } from '@/lib/funnel';
import { recordFunnelEvent } from '@/lib/funnel-server';
export async function POST(request:Request) { const parsed=await partnerBody(request,'manage');if(parsed.response)return parsed.response;try{const body=parsed.body!;await createPartnerPost(body);const context=funnelContext(body.funnel);if(context)recordFunnelEvent('partner_post_submitted',context.visitId,'form');return partnerJson({ok:true});}catch(e){return partnerJson({error:e instanceof Error?e.message:'접수하지 못했습니다.'},400);}}
