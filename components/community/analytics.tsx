 'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { trackCommunityAction } from '@/lib/funnel-client';
export function CommunityVisit() { useEffect(() => { trackCommunityAction('community_visit'); }, []); return null; }
export function CommunityQuoteLink({ href }: { href: `/quote/request?${string}` }) { return <Link className="button button-outline" href={href} onClick={() => trackCommunityAction('community_quote_click')}>이 업체에 견적 요청</Link>; }
export function InsightVisit({id}:{id:string}) { useEffect(()=>{trackCommunityAction('insight_view');},[id]); return null; }
export function InsightQuoteLink({target}:{target:string|null}) { return <Link className="button button-outline" href={`/quote/request?${new URLSearchParams({source:'community',...(target ? {target} : {})})}`} onClick={()=>trackCommunityAction('insight_quote_click')}>이 조건으로 물류사·창고 찾기</Link>; }
