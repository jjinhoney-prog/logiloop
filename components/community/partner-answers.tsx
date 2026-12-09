'use client';
import { useId, useState } from 'react';
import { communityVisitContext } from '@/lib/funnel-client';
import type { PublicPost } from '@/lib/community';
export default function PartnerAnswers({ credentials }: { credentials: { id: number; token: string } }) {
 const formId = useId();
 const [posts, setPosts] = useState<PublicPost[]>([]), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
 async function send(input: Record<string, unknown>) { const response = await fetch('/api/community/answer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...credentials, ...input, funnel: communityVisitContext() }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error); return result; }
 return <section><h2>물류 문답 답변하기</h2><button className="button button-outline" disabled={busy} onClick={async () => { setBusy(true); try { const result = await send({ action: 'load' }); setPosts(result.posts); setMessage(result.posts.length ? '' : '아직 등록된 질문이 없습니다'); } catch (error) { setMessage((error as Error).message); } finally { setBusy(false); } }}>공개 질문 불러오기</button>
 {posts.length > 0 && <form className="community-form" onSubmit={async e => { e.preventDefault(); const form = e.currentTarget; setBusy(true); try { await send(Object.fromEntries(new FormData(form))); form.reset(); setMessage('답변이 접수되었습니다. 운영팀 확인 후 게시됩니다.'); } catch (error) { setMessage((error as Error).message); } finally { setBusy(false); } }}>
 <div className="community-field"><label htmlFor={`${formId}-question`}>질문</label><select id={`${formId}-question`} name="post_id" aria-describedby={`${formId}-questions`}>{posts.map(p => <option value={p.id} key={p.id}>{p.title}</option>)}</select></div>
 <details id={`${formId}-questions`}><summary>질문 내용 확인</summary>{posts.map(p => <article key={p.id}><h3>{p.title}</h3><p className="community-content">{p.content}</p></article>)}</details>
 <div className="community-field"><label htmlFor={`${formId}-answer`}>답변</label><textarea id={`${formId}-answer`} required name="content" maxLength={5000} rows={6} /></div><button className="button button-yellow" disabled={busy}>답변 접수</button></form>}
 <p role="status">{message}</p></section>;
}
