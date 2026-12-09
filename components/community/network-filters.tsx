'use client';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { communityRegionFilters, communityTemperatures } from '@/lib/community';
import { responders } from '@/lib/community-phase2';
const fields = [['region','권역',communityRegionFilters],['category','분류',responders],['temperature','온도대',communityTemperatures]] as const;
export default function NetworkFilters({values}:{values:Record<string,string>}) {
 const router = useRouter(); const [pending,startTransition] = useTransition();
 const count = fields.filter(([k]) => values[k]).length;
 function update(form:HTMLFormElement) {
  const params = new URLSearchParams();
  new FormData(form).forEach((v,k) => { if (typeof v === 'string' && v) params.set(k,v); });
  startTransition(() => router.replace(`/network?${params}`,{scroll:false}));
 }
 return <details className="community-filter-toggle"><summary>필터 (적용 {count})</summary><form action="/network" className="community-filters" aria-busy={pending} onChange={e => update(e.currentTarget)} onSubmit={e => {e.preventDefault();update(e.currentTarget);}}>
  {fields.map(([key,label,options]) => <div className="community-field" key={key}><label htmlFor={`network-${key}`}>{label}</label><select id={`network-${key}`} name={key} defaultValue={values[key] ?? ''}><option value="">전체</option>{options.map(v => <option key={v}>{v}</option>)}</select></div>)}
  <noscript><button className="button button-outline">조건 적용</button></noscript><span role="status">{pending ? '결과 불러오는 중' : ''}</span>
 </form></details>;
}
