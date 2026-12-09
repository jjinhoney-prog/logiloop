import InsightDetail from '@/components/community/insight-detail';
import Link from 'next/link';
import { partnerRegions } from '@/lib/community-phase2';
import { networkPartners } from '@/lib/partner-post-store';
import { PartnerIdentity, TopicBadges } from '@/components/community/cards';
import { CardActions } from '@/components/community/interactions';
import { notFound } from 'next/navigation';
import { publicInsights, publicPosts, publicAnswers } from '@/lib/community-store';
import { communityRegionGroup, questionSchema } from '@/lib/community';
import { pageMetadata } from '@/lib/page-metadata';
import { PageHeading, SectionTitle } from '@/components/ui';
import { communityRequestContext } from '@/lib/community';
import { CommunityQuoteLink } from '@/components/community/analytics';
export const dynamic = 'force-dynamic';
export async function generateMetadata(props: PageProps<'/community/[id]'>) {
 const { id } = await props.params; const post = (await Promise.all([publicPosts(),publicInsights()])).flat().find(p => p.id === id); if (!post) notFound();
 return pageMetadata(post.title, post.content.slice(0, 150), `/community/${id}`);
}
export default async function Page(props: PageProps<'/community/[id]'>) {
 const { id } = await props.params;
 const [posts, allAnswers, partners, insights] = await Promise.all([publicPosts(), publicAnswers(), networkPartners(), publicInsights()]);
 const insight = insights.find(p=>p.id === id);
 if(insight) return <InsightDetail post={insight} partner={partners.find(p=>p.id===insight.related_listing_id)} questions={posts.filter(p=>p.tags?.some(t=>insight.tags.includes(t))).slice(0,3).map(post=>({post,count:allAnswers.filter(a=>a.post_id===post.id).length}))}/>;
 const post = posts.find(p => p.id === id); if (!post) notFound();
 const answers = allAnswers.filter(a => a.post_id === id);
 const matches = partners.filter(p => partnerRegions(p).includes(communityRegionGroup(post.region)) && (post.temperature === '미정' || p.temperature.includes('복수') || (post.temperature === '복합' ? p.temperature.includes('복합') || ['상온','냉장','냉동'].filter(t=>p.temperature.includes(t)).length > 1 : p.temperature.includes(post.temperature)))).slice(0,3);
 const context = communityRequestContext(post.region, post.temperature);
 return <div className="page community-page community-detail"><Link className="community-back" href="/community">← 문답 목록</Link><PageHeading eyebrow="" title={post.title} />
 {post.author === 'operator' && <p className="community-badge">로지루프 운영팀이 상담에서 자주 받은 질문</p>}
 <p>{post.industry} · {post.region} · {post.volume} · {post.temperature}</p><p className="community-content">{post.content}</p>
 <TopicBadges post={post}/><CardActions path={`/community/${post.id}`} title={post.title}/>
 <SectionTitle title={`답변 ${answers.length}건`} />
 {answers.map(a => {
 const partner = partners.find(p=>p.id===a.listing_id);
 return <article id={`answer-${a.id}`} className="community-card" key={a.id}>{a.author === 'operator' ? <div className="community-identity"><div className="community-logo" aria-hidden="true">로지루프</div><div><h3>로지루프 운영팀</h3><span className="community-badge">운영팀 답변</span></div></div> : partner ? <PartnerIdentity item={partner}/> : <h3><Link href={`/partners/${a.listing_id}`}>{a.company}</Link></h3>}<p className="community-content">{a.content}</p><CardActions path={`/community/${post.id}#answer-${a.id}`} title={post.title} save={false}/>{a.listing_id && <CommunityQuoteLink href={`/quote/request?${new URLSearchParams({ target: a.listing_id, ...context, source: 'community', post: post.id, answer: a.id })}`} />}</article>;
 })}
 <section className="community-recommendations">
 {!answers.some(a=>a.author !== 'operator') && <p>아직 등록 업체 답변이 없습니다</p>}
 <SectionTitle title="조건 맞는 업체"/><p>{post.region} · {post.temperature} 조건의 공개 등록 업체입니다.</p>
 <div className="community-network">{matches.map(item=><article key={item.id} className="community-card"><PartnerIdentity item={item}/><p>{item.temperature}</p><CommunityQuoteLink href={`/quote/request?${new URLSearchParams({target:item.id,...context,source:'community',post:post.id})}`}/></article>)}</div>
 {!matches.length && <p>현재 이 조건에 맞는 공개 등록 업체가 없습니다. 견적 요청으로 필요한 조건을 알려 주세요.</p>}
 <Link className="button button-outline" href={`/quote/request?${new URLSearchParams({...context,source:'community',post:post.id})}`}>비슷한 조건으로 견적 요청</Link>
 </section>
 <details className="community-partner-help"><summary>등록 업체 답변 안내</summary><p>등록 업체는 보관하신 업체 전용 링크에서 답변을 작성할 수 있습니다.</p></details>
 {answers.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(questionSchema(post, answers)).replace(/</g, '\\u003c') }} />}
 </div>;
}
