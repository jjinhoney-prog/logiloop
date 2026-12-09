'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { communityIndustries, communityRegionFilters, communityTemperatures } from '@/lib/community';
export default function CommunityFilters({values}:{values:Record<string,string>}) {
 const [input, setInput] = useState(values);
 const [previous, setPrevious] = useState(values);
 if (previous !== values) {setPrevious(values);setInput(values);}
 const router = useRouter(); const [pending,startTransition] = useTransition();
 const count = ['industry','region','temperature','q'].filter(k => values[k]).length;
 function update(form:HTMLFormElement) {
  const params = new URLSearchParams();
  new FormData(form).forEach((v,k) => { if (typeof v === 'string' && v) params.set(k,v); });
  startTransition(() => router.replace(`/community?${params}`,{scroll:false}));
 }
 return <details className="community-filter-toggle"><summary>필터 (적용 {count})</summary><form action="/community" className="community-filters" aria-busy={pending} onChange={e => {const target=e.target; if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return; setInput(current=>({...current,[target.name]:target.value})); update(e.currentTarget);}} onSubmit={e => {e.preventDefault();update(e.currentTarget);}}>
 <input type="hidden" name="tab" value={values.tab === 'news' ? 'news' : 'questions'}/>
 {([['industry','업종',communityIndustries],['region','지역',communityRegionFilters],['temperature','온도대',communityTemperatures]] as const).filter(([k])=> values.tab !== 'news' || k !== 'industry').map(([key,label,options])=><div className="community-field" key={key}><label htmlFor={`filter-${key}`}>{label}</label><select id={`filter-${key}`} name={key} value={input[key] ?? ''} onChange={()=>{}}><option value="">전체</option>{options.map(v=><option key={v}>{v}</option>)}</select></div>)}
 <div className="community-field"><label htmlFor="filter-q">검색어</label><input id="filter-q" name="q" type="search" value={input.q ?? ''} onChange={()=>{}} placeholder="제목·본문 검색"/></div>
 {values.tab !== 'news' && <div className="community-field"><label htmlFor="filter-sort">정렬</label><select id="filter-sort" name="sort" value={input.sort || 'latest'} onChange={()=>{}}><option value="latest">최신</option><option value="unanswered">답변 대기 먼저</option></select></div>}
 <noscript><button className="button button-outline">조건 적용</button></noscript><span role="status">{pending ? '결과 불러오는 중' : ''}</span>
 </form></details>;
}
