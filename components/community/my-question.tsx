 'use client';
import { useEffect, useState } from 'react';
import type { PublicPost, PublicAnswer } from '@/lib/community';
export default function MyQuestion() {
 const [result, setResult] = useState<{ post: PublicPost; state: string; answers: PublicAnswer[] }>();
 const [message, setMessage] = useState('질문을 불러오는 중입니다.');
 useEffect(() => {
  const token = window.location.hash.slice(1);
  // Fragment is never sent in the HTTP request URL or Referer. Keep it for reloads.
  let active = true;
  void fetch('/api/community/mine', { method: 'POST', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) }).then(async r => { const data = await r.json(); if (!active) return; if (!r.ok) setMessage(data.error); else setResult(data); }).catch(() => { if (active) setMessage('질문을 불러오지 못했습니다.'); });
  return () => { active = false; };
 }, []);
 return <div className="page"><h1>내 질문 확인</h1>{result ? <><p>상태: {result.state}</p><h2>{result.post.title}</h2><p className="community-content">{result.post.content}</p><h2>답변 {result.answers.length}건</h2>{result.answers.map(a => <article key={a.id}><h3>{a.company}</h3>{a.author === 'operator' && <span className="community-badge">운영팀 답변</span>}<p className="community-content">{a.content}</p></article>)}</> : <p role="status">{message}</p>}</div>;
}
