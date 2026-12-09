'use client';
import { useState, useId, useRef } from 'react';
import { communityAction } from '@/app/admin/community/actions';
import SubmitButton from './submit-button';
export default function OperatorAnswer({postId}:{postId:string}) {
 const succeeded = useRef(false);
 const id = useId(); const [message,setMessage] = useState('');
 return <form className="community-form" onReset={e=>{if(!succeeded.current)e.preventDefault();}} action={async data => {
  succeeded.current = false;
  try { const result = await communityAction({action:'operator-answer',post_id:postId,content:data.get('content')}); succeeded.current = !result.error; setMessage(result.error ?? '운영팀 답변이 게시되었습니다.'); } catch { setMessage('답변을 저장하지 못했습니다. 다시 시도해 주세요.'); }
 }}><label htmlFor={id}>운영팀 답변 달기</label><textarea id={id} name="content" required maxLength={5000} rows={4}/><SubmitButton>운영팀 답변 게시</SubmitButton><p role="status">{message}</p></form>;
}
