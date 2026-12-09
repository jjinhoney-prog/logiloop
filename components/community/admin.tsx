'use client';
import TopicFields from './topic-fields';
import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { communityAction } from '@/app/admin/community/actions';
import dynamic from 'next/dynamic';
import OperatorAnswer from './operator-answer';
const QuestionForm = dynamic(() => import('./question-form')); 
interface Row { kind?: string; id: string; revision: string; state: string; content: string; title?: string; post_id?: string; listing_id?: string | null; author?: string; tags?: string[]; wanted_responder?: string }
export default function CommunityAdmin({ posts, answers }: { posts: Row[]; answers: Row[] }) {
 const formId = useId();
 const [createOpen, setCreateOpen] = useState(false);
 const router = useRouter(); const [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
 return <div className="page"><h1>물류 문답 관리</h1><p id={`${formId}-guidance`}>개인정보·과장 광고를 지운 뒤 승인해 주세요. 답변 내리기는 반려로 처리합니다.</p>
 <details onToggle={e => setCreateOpen(e.currentTarget.open)}><summary>운영팀 질문 작성</summary>{createOpen && <QuestionForm submit={async input => { const result = await communityAction({ ...input, action: 'create' }); router.refresh(); return result; }} />}</details>
 <p role="status">{message}</p>
 {([['post', posts, '질문'], ['answer', answers, '답변']] as const).map(([type, rows, label]) => <section key={type}><h2>{label} 검토</h2>{rows.map(row => <div key={row.id}><form className="community-form community-card" data-testid={`${type}-${row.id}`} onSubmit={async e => { e.preventDefault(); const form = e.currentTarget; const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement; setBusy(true); try { const result = await communityAction({ ...Object.fromEntries(new FormData(form)), tags: new FormData(form).getAll('tags'), type, id: row.id, revision: row.revision, state: submitter.value }); setMessage(result.error ?? '저장되었습니다.'); router.refresh(); } catch { setMessage('저장하지 못했습니다. 다시 시도해 주세요.'); } finally { setBusy(false); } }}>
 <p>상태: {row.state}</p>{row.post_id && <p>질문: {posts.find(p => p.id === row.post_id)?.title ?? row.post_id} · 작성자: {row.author === 'operator' ? '로지루프 운영팀' : row.listing_id}</p>}
 {type === 'post' && <div className="community-field"><label htmlFor={`${formId}-${type}-${row.id}-title`}>제목</label><input id={`${formId}-${type}-${row.id}-title`} aria-describedby={`${formId}-guidance`} name="title" defaultValue={row.title} required maxLength={120} /></div>}
 {type === 'post' && <TopicFields tags={row.tags} wanted={row.wanted_responder} />}
 <div className="community-field"><label htmlFor={`${formId}-${type}-${row.id}-content`}>본문</label><textarea id={`${formId}-${type}-${row.id}-content`} aria-describedby={`${formId}-guidance`} name="content" defaultValue={row.content} required maxLength={5000} rows={5} /></div>
 <div className="community-tabs"><button className="button button-yellow" value="published" disabled={busy}>{busy ? '저장 중' : '수정 후 승인'}</button><button className="button button-outline" value="rejected" disabled={busy}>반려</button>{type === 'post' && <button className="button button-outline" value="archived" disabled={busy}>내리기</button>}</div>
 </form>{type === 'post' && row.kind !== 'insight' && row.state === 'published' && <OperatorAnswer postId={row.id}/>}</div>)}</section>)}
 </div>;
}
