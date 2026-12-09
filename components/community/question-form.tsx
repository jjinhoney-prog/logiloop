'use client';
import TopicFields from './topic-fields';
import { useId, useState, useRef } from 'react';
import { communityRegions, communityTemperatures, normalizePost } from '@/lib/community';
import { trackCommunityAction, communityVisitContext } from '@/lib/funnel-client';
export default function QuestionForm({ submit }: { submit?: (input: Record<string, unknown>) => Promise<{ error?: string }> }) {
 const [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
 const formId = useId();
 const started = useRef(false);
 const [address, setAddress] = useState('');
 const emailId = `${formId}-email`;
 return <form className="community-form" onChange={() => { if (!submit && !started.current) { started.current = true; trackCommunityAction('question_started'); } }} onSubmit={async e => {
  e.preventDefault(); const form = e.currentTarget; setBusy(true); setMessage('');
  try { const data = new FormData(form); const input = { ...Object.fromEntries(data), tags: data.getAll('tags') }; normalizePost(input); const result = submit ? await submit(input) : await (await fetch('/api/community', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...input, funnel: communityVisitContext() }) })).json(); if (result.error) throw new Error(result.error); if ('token' in result && typeof result.token === 'string') setAddress(`${window.location.origin}/community/mine#${result.token}`); form.reset(); setMessage('접수되었습니다. 운영팀 확인 후 게시됩니다.'); } catch (error) { setMessage(error instanceof Error ? error.message : '접수하지 못했습니다.'); } finally { setBusy(false); }
 }}>
 <p id={`${formId}-privacy`}>제목과 내용에는 이름·전화번호·이메일 등 개인정보를 적지 말아 주세요.</p>
 <div className="community-field"><label htmlFor={`${formId}-title`}>제목</label><input id={`${formId}-title`} aria-describedby={`${formId}-privacy`} name="title" required maxLength={120} /></div>
 <div className="community-field"><label htmlFor={`${formId}-content`}>내용</label><textarea id={`${formId}-content`} aria-describedby={`${formId}-privacy`} name="content" required maxLength={5000} rows={7} /></div>
 <div className="community-field"><label htmlFor={`${formId}-industry`}>업종</label><input id={`${formId}-industry`} name="industry" required maxLength={80} /></div>
 <div className="community-field"><label htmlFor={`${formId}-region`}>지역</label><select id={`${formId}-region`} name="region">{communityRegions.map(x => <option key={x}>{x}</option>)}</select></div>
 <div className="community-field"><label htmlFor={`${formId}-volume`}>물량 구간</label><input id={`${formId}-volume`} name="volume" required maxLength={80} placeholder="예: 월 출고량 구간 또는 미정" /></div>
 <div className="community-field"><label htmlFor={`${formId}-temperature`}>온도대</label><select id={`${formId}-temperature`} name="temperature">{communityTemperatures.map(x => <option key={x}>{x}</option>)}</select></div>
 <TopicFields />
 {!submit && <div className="community-field"><label htmlFor={emailId}>답변 알림 이메일 (선택)</label><input id={emailId} name="notification_email" type="email" maxLength={254} aria-describedby={`${emailId}-help`} /><small id={`${emailId}-help`}>비공개로 보관합니다. 이번 단계에서는 알림 메일을 보내지 않습니다.</small></div>}
 <div hidden><div className="community-field"><label htmlFor={`${formId}-website`}>웹사이트</label><input id={`${formId}-website`} name="website" tabIndex={-1} autoComplete="off" /></div></div>
 <button className="button button-yellow" disabled={busy}>{busy ? '접수 중입니다' : '질문 접수'}</button><p role="status">{message}</p>
 {address && <section><label htmlFor={`${formId}-address`}>내 질문 확인 주소</label><input id={`${formId}-address`} readOnly value={address} /><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(address); setMessage('확인 주소를 복사했습니다.'); } catch { setMessage('주소를 선택해 직접 복사해 주세요.'); } }}>주소 복사</button><p>이 주소를 저장해 두세요. 다시 보여 드리지 않습니다.</p><a href={address} referrerPolicy="no-referrer">내 질문 확인</a></section>}
 </form>;
}
