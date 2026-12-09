import Link from 'next/link';
import { isCommunityPublic } from '@/lib/community-public';
import { publicPartnerPosts, communityRooms, networkPartners } from '@/lib/partner-post-store';
import { QuestionCard, NewsCard } from '@/components/community/cards';
import { RoomLinks } from '@/components/community/interactions';
import { Empty, PageHeading } from '@/components/ui';
import { publicPosts, publicAnswers } from '@/lib/community-store';
import { pageMetadata } from '@/lib/page-metadata';
import { communityRegionFilters, communityRegionGroup } from '@/lib/community';
export const dynamic = 'force-dynamic';
export const metadata = pageMetadata('물류 문답', '화주가 묻고 등록 업체가 답하는 물류 문답입니다.', '/community');
export default async function Page(props: PageProps<'/community'>) {
 const params = await props.searchParams;
 const [posts, answers] = await Promise.all([publicPosts(), publicAnswers()]);
 const [news, rooms, partners] = await Promise.all([publicPartnerPosts(),communityRooms(),networkPartners()]);
 const filteredNews = news.filter(n => (!params.region || n.region === params.region) && (!params.temperature || n.temperature === params.temperature));
 const filtered = posts.filter(p => (['industry', 'region', 'temperature'] as const).every(k => !params[k] || (k === 'region' ? communityRegionGroup(p.region) === communityRegionGroup(String(params[k])) : p[k] === params[k])));
 return <div className="page"><PageHeading eyebrow="" title="물류 문답" description="연락처를 공개하지 않고 물류 고민을 물어보세요."><Link className="button button-yellow" href="/community/ask">질문하기</Link></PageHeading>
 <nav className="community-tabs" aria-label="문답 메뉴"><Link href="/community" aria-current={params.tab !== 'news' ? 'page' : undefined}>묻고 답하기</Link>{isCommunityPublic() && <Link href="/community?tab=news" aria-current={params.tab === 'news' ? 'page' : undefined}>업체 소식</Link>}{isCommunityPublic() && <><Link href="/network">물류 네트워크</Link><Link href="/community/saved">저장한 질문·업체</Link></>}<Link href="/requests">진행 중인 화주 요청</Link></nav>
 {<form className="community-filters"><input type="hidden" name="tab" value={params.tab === 'news' ? 'news' : 'questions'}/>{([['industry', '업종'], ['region', '지역'], ['temperature', '온도대']] as const).filter(([k]) => params.tab !== 'news' || k !== 'industry').map(([k, label]) => <div className="community-field" key={k}><label htmlFor={`community-filter-${k}`}>{label}</label><select id={`community-filter-${k}`} name={k} defaultValue={typeof params[k] === 'string' ? params[k] : ''}><option value="">전체</option>{(k === 'region' ? communityRegionFilters : [...new Set((params.tab === 'news' && k === 'temperature') ? news.map(n=>n.temperature) : posts.map(p => p[k]))]).map(v => <option key={v}>{v}</option>)}</select></div>)}<button className="button button-outline">조건 적용</button></form>}
 {isCommunityPublic() && <RoomLinks rooms={rooms}/>}
 {params.tab === 'news' ? <section><h2>업체 소식</h2>{filteredNews.map(n=><NewsCard key={n.id} post={n} company={partners.find(p=>p.id===n.listing_id)?.name ?? ''}/>)}{!filteredNews.length && <p>{news.length ? '조건에 맞는 업체 소식이 없습니다.' : '아직 등록된 업체 소식이 없습니다.'}</p>}</section> : filtered.length ? filtered.map(p => <QuestionCard key={p.id} post={p} count={answers.filter(a=>a.post_id===p.id).length}/>) : <Empty title={posts.length ? '조건에 맞는 질문이 없습니다' : '아직 등록된 질문이 없습니다'} description=""><Link className="button button-yellow" href="/community/ask">질문하기</Link></Empty>}

 </div>;
}
