import Link from 'next/link';
import { isCommunityPublic } from '@/lib/community-public';
import { publicPartnerPosts, communityRooms, networkPartners } from '@/lib/partner-post-store';
import { QuestionCard, NewsCard } from '@/components/community/cards';
import { RoomLinks } from '@/components/community/interactions';
import { Empty, PageHeading } from '@/components/ui';
import { publicPosts, publicAnswers } from '@/lib/community-store';
import { pageMetadata } from '@/lib/page-metadata';
import { filterCommunityPosts } from '@/lib/community';
import CommunityNav from '@/components/community/nav';
import CommunityFilters from '@/components/community/filters';
export const dynamic = 'force-dynamic';
export const metadata = pageMetadata('물류 문답', '화주가 묻고 등록 업체가 답하는 물류 문답입니다.', '/community');
export default async function Page(props: PageProps<'/community'>) {
 const params = await props.searchParams;
 const [posts, answers, news, rooms, partners] = await Promise.all([publicPosts(), publicAnswers(), publicPartnerPosts(),communityRooms(),networkPartners()]);
 const filteredNews = news.filter(n => (!params.region || n.region === params.region) && (!params.temperature || n.temperature === params.temperature) && (!params.q || n.content.toLocaleLowerCase().includes(String(params.q).toLocaleLowerCase())));
 const filtered = filterCommunityPosts(posts, answers, params);
 const values = Object.fromEntries(['industry','region','temperature','tab','q','sort'].map(k=>[k,typeof params[k] === 'string' ? params[k] : '']));
 return <div className="page community-page"><PageHeading eyebrow="" title="물류 문답" description="연락처를 공개하지 않고 물류 고민을 물어보세요."><Link className="button button-yellow" href="/community/ask">질문하기</Link></PageHeading>
 <CommunityNav active={params.tab === 'news' ? 'news' : 'questions'}/>
 <CommunityFilters values={values}/>
 <p role="status">결과 {params.tab === 'news' ? filteredNews.length : filtered.length}건 · <Link href={params.tab === 'news' ? '/community?tab=news' : '/community'}>초기화</Link></p>
 {params.tab !== 'news' && <p className="community-list-note">운영팀이 상담에서 자주 받은 질문도 함께 소개합니다.</p>}
 {isCommunityPublic() && <RoomLinks rooms={rooms}/>}
 {params.tab === 'news' ? <section><h2>업체 소식</h2>{filteredNews.map(n=><NewsCard key={n.id} post={n} company={partners.find(p=>p.id===n.listing_id)?.name ?? ''}/>)}{!filteredNews.length && <p>{news.length ? '조건에 맞는 업체 소식이 없습니다.' : '아직 등록된 업체 소식이 없습니다.'}</p>}</section> : filtered.length ? filtered.map(p => <QuestionCard key={p.id} post={p} count={answers.filter(a=>a.post_id===p.id).length}/>) : <Empty title={posts.length ? '조건에 맞는 질문이 없습니다' : '아직 등록된 질문이 없습니다'} description=""><Link className="button button-yellow" href="/community/ask">질문하기</Link></Empty>}

 </div>;
}
