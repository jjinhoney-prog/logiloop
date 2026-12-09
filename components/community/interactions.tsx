'use client';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { trackCommunityAction } from '@/lib/funnel-client';
const key = 'logiloop:community-saved';
function saved(): string[] { try { const x: unknown = JSON.parse(localStorage.getItem(key) ?? '[]'); return Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string').slice(0,500) : []; } catch { return []; } }
export function CardActions({ path, title, save = true }: { path:string; title:string; save?:boolean }) {
 const [active,setActive] = useState(false), [message,setMessage] = useState('');
 useEffect(() => { const sync = () => setActive(saved().includes(path)); sync(); window.addEventListener('storage',sync); window.addEventListener('community-save',sync); return () => { window.removeEventListener('storage',sync); window.removeEventListener('community-save',sync); }; },[path]);
 return <div className="community-tabs community-actions"><button className="button button-outline" type="button" onClick={async () => { trackCommunityAction('share_click'); try { const url = new URL(path,window.location.origin).href; if(navigator.share) await navigator.share({title,url}); else { await navigator.clipboard.writeText(url); setMessage('링크를 복사했습니다.'); } } catch(e) { if (!(e instanceof Error && e.name === 'AbortError')) setMessage('공유하지 못했습니다. 주소를 직접 복사해 주세요.'); } }}>공유</button>{save && <button className="button button-outline" type="button" aria-pressed={active} onClick={() => { setActive(current => !current); try { const list = saved(); const next = list.includes(path) ? list.filter(x => x !== path) : [...list,path].slice(-500); localStorage.setItem(key,JSON.stringify(next)); window.dispatchEvent(new Event('community-save')); trackCommunityAction('save_click'); setMessage(''); } catch { setActive(saved().includes(path)); setMessage('이 브라우저에서는 저장할 수 없습니다.'); } }}>{active ? '저장 해제' : '저장'}</button>}<span role="status">{message}</span></div>;
}
export function SavedItems({ items }: { items: {path:string;node:ReactNode}[] }) {
 const [paths,setPaths] = useState<string[]>([]);
 useEffect(() => { const sync = () => setPaths(saved()); sync(); window.addEventListener('community-save',sync); window.addEventListener('storage',sync); return () => {window.removeEventListener('community-save',sync);window.removeEventListener('storage',sync);}; },[]);
 const selected = items.filter(i => paths.includes(i.path));
 return <>{selected.length ? selected.map(i => <div key={i.path}>{i.node}</div>) : <p>저장한 공개 질문·업체가 없습니다.</p>}<p>이 브라우저에만 저장됩니다. 비공개로 전환된 글·업체는 표시하지 않습니다.</p></>;
}
export function RoomLinks({rooms}:{rooms:{region:string;url:string}[]}) { return <div className="community-tabs">{rooms.map(r => <a key={r.region} className="button button-outline" href={r.url} target="_blank" rel="noopener noreferrer" onClick={() => trackCommunityAction('kakao_room_click')}>{r.region} 물류 카톡방 참여</a>)}</div>; }
export function NetworkVisit() { useEffect(() => {trackCommunityAction('network_visit');},[]);return null; }
