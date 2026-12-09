'use client';
import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { partnerLogoUrl } from '@/lib/partner-logo';
export default function PartnerLogo({id,name,imageUrl}:{id:string;name:string;imageUrl?:string}) {
 const [failed,setFailed] = useState<string>(); const url = partnerLogoUrl({id,imageUrl});
 return <div className="community-logo">{url && failed !== url ? (
 // eslint-disable-next-line @next/next/no-img-element
 <img src={url} alt={`${name} 로고`} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(url)} />
 ) : <><Building2 aria-hidden="true" /><small>로고 미등록</small></>}</div>;
}
