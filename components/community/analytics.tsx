 'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { trackCommunityAction } from '@/lib/funnel-client';
export function CommunityVisit() { useEffect(() => { trackCommunityAction('community_visit'); }, []); return null; }
export function CommunityQuoteLink({ href }: { href: `/quote/request?${string}` }) { return <Link className="button button-outline" href={href} onClick={() => trackCommunityAction('community_quote_click')}>이 업체에 견적 요청</Link>; }
