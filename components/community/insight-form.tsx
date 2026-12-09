'use client';
import { useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { communityAction } from '@/app/admin/community/actions';
import { insightTypes, parseInsightSources } from '@/lib/community-insights';
import { topicTags } from '@/lib/community-phase2';
import SubmitButton from './submit-button';
export default function InsightForm({partners}:{partners:{id:string;name:string}[]}) {
 const id = useId(), succeeded = useRef(false), router = useRouter();
 const [message,setMessage] = useState('');
 return <details className="page"><summary>인사이트 올리기</summary><form className="community-form" onReset={e=>{if(!succeeded.current)e.preventDefault();}} action={async data=>{
  succeeded.current = false;
  try {
   const result = await communityAction({...Object.fromEntries(data),tags:data.getAll('tags'),sources:parseInsightSources(String(data.get('sources'))),action:'insight'});
   if(result.error) {setMessage(result.error);return;}
   succeeded.current = true; setMessage('인사이트가 게시되었습니다.'); router.refresh();
  } catch(error) {setMessage(error instanceof Error ? error.message : '저장하지 못했습니다.');}
 }}>
 {([['title','제목',120],['summary','요약',120],['content','본문',3000]] as const).map(([name,label,max])=><div className="community-field" key={name}><label htmlFor={`${id}-${name}`}>{label}</label>{name === 'content' ? <textarea id={`${id}-${name}`} name={name} minLength={300} maxLength={max} required rows={12}/> : <input id={`${id}-${name}`} name={name} maxLength={max} required/>}</div>)}
 <div className="community-field"><label htmlFor={`${id}-type`}>종류</label><select id={`${id}-type`} name="insight_type">{insightTypes.map(t=><option key={t}>{t}</option>)}</select></div>
 <fieldset><legend>태그 (최대 3개)</legend>{topicTags.map(t=><label key={t}><input type="checkbox" name="tags" value={t}/>{t}</label>)}</fieldset>
 <div className="community-field"><label htmlFor={`${id}-sources`}>출처</label><textarea id={`${id}-sources`} name="sources" required rows={4} placeholder="국토교통부 | https://www.molit.go.kr" aria-describedby={`${id}-help`}/><p id={`${id}-help`}>한 줄에 출처 이름 | https://주소 형식으로 작성하세요.</p></div>
 <div className="community-field"><label htmlFor={`${id}-partner`}>관련 업체</label><select id={`${id}-partner`} name="related_listing_id"><option value="">선택 안 함</option>{partners.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
 <SubmitButton>인사이트 게시</SubmitButton><p role="status">{message}</p>
 </form></details>;
}
