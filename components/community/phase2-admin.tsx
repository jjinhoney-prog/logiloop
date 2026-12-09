'use client';
import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { communityAction } from '@/app/admin/community/actions';
import { communityRegionFilters } from '@/lib/community';
import type { PartnerPost } from '@/lib/partner-post-store';
import NewsFields from './news-fields';
export default function Phase2Admin({news,rooms}:{news:PartnerPost[];rooms:{region:string;url:string}[]}) {
 const id=useId(),router=useRouter();const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 async function save(input:Record<string,unknown>) {setBusy(true);try{const result=await communityAction(input);setMessage(result.error??'저장되었습니다.');router.refresh();}catch{setMessage('저장하지 못했습니다.');}finally{setBusy(false);}}
 return <section className="page"><h2>권역별 물류 카톡방</h2><p>주소를 비우고 저장하면 삭제됩니다.</p>{communityRegionFilters.map((region,i)=><form className="community-form" key={region} onSubmit={e=>{e.preventDefault();void save({...Object.fromEntries(new FormData(e.currentTarget)),action:'room',region});}}><label htmlFor={`${id}-${i}`}>{region} 오픈채팅 URL</label><input id={`${id}-${i}`} type="url" name="url" defaultValue={rooms.find(r=>r.region===region)?.url??''} placeholder="https://open.kakao.com/"/><button className="button button-outline" disabled={busy}>카톡방 저장</button></form>)}<h2>업체 소식 검토</h2><p role="status">{message}</p>{news.map(row=><form key={row.id} data-testid={`news-${row.id}`} className="community-form community-card" onSubmit={e=>{e.preventDefault();const button=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;void save({...Object.fromEntries(new FormData(e.currentTarget)),action:'news',id:row.id,revision:row.revision,state:button.value});}}><p>업체: {row.listing_id} · 상태: {row.state}</p><NewsFields row={row}/><div className="community-tabs"><button className="button button-yellow" disabled={busy} value="published">수정 후 승인</button><button className="button button-outline" disabled={busy} value="rejected">반려</button></div></form>)}</section>;
}
