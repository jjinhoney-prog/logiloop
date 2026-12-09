import Link from 'next/link';
import { Empty, PageHeading } from '@/components/ui';
import { publicPosts, publicAnswers } from '@/lib/community-store';
import { pageMetadata } from '@/lib/page-metadata';
import { communityRegionFilters, communityRegionGroup } from '@/lib/community';
export const dynamic = 'force-dynamic';
export const metadata = pageMetadata('물류 문답', '화주가 묻고 등록 업체가 답하는 물류 문답입니다.', '/community');
export default async function Page(props: PageProps<'/community'>) {
 const params = await props.searchParams;
 const [posts, answers] = await Promise.all([publicPosts(), publicAnswers()]);
 const filtered = posts.filter(p => (['industry', 'region', 'temperature'] as const).every(k => !params[k] || (k === 'region' ? communityRegionGroup(p.region) === communityRegionGroup(String(params[k])) : p[k] === params[k])));
 return <div className="page"><PageHeading eyebrow="" title="물류 문답" description="연락처를 공개하지 않고 물류 고민을 물어보세요."><Link className="button button-yellow" href="/community/ask">질문하기</Link></PageHeading>
 <nav className="community-tabs" aria-label="문답 메뉴"><Link href="/community" aria-current="page">묻고 답하기</Link><Link href="/requests">진행 중인 화주 요청</Link></nav>
 {<form className="community-filters">{([['industry', '업종'], ['region', '지역'], ['temperature', '온도대']] as const).map(([k, label]) => <div className="community-field" key={k}><label htmlFor={`community-filter-${k}`}>{label}</label><select id={`community-filter-${k}`} name={k} defaultValue={typeof params[k] === 'string' ? params[k] : ''}><option value="">전체</option>{(k === 'region' ? communityRegionFilters : [...new Set(posts.map(p => p[k]))]).map(v => <option key={v}>{v}</option>)}</select></div>)}<button className="button button-outline">조건 적용</button></form>}
 {filtered.length ? filtered.map(p => <article className="community-card" key={p.id}><Link href={`/community/${p.id}`}><h2>{p.title}</h2></Link>{p.author === 'operator' && <p className="community-badge">운영팀이 상담에서 자주 받은 질문</p>}<p>{p.industry} · {p.region} · {p.temperature}</p><p>답변 {answers.filter(a => a.post_id === p.id).length}건</p></article>) : <Empty title={posts.length ? '조건에 맞는 질문이 없습니다' : '아직 등록된 질문이 없습니다'} description=""><Link className="button button-yellow" href="/community/ask">질문하기</Link></Empty>}
 </div>;
}
