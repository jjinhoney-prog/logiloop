import { isCommunityPublic } from '@/lib/community-public';
import Link from 'next/link';
import { publicPartnerPosts } from '@/lib/partner-post-store';
import { responseMetrics } from '@/lib/community-phase2';
import { NewsCard, ResponseMetric } from '@/components/community/cards';
import { CardActions } from '@/components/community/interactions';
import { publicPosts, publicAnswers } from '@/lib/community-store';
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Detail from '@/components/detail/detail';
import { getPublicListing } from '@/lib/listings';
import { listingMetadata } from '@/lib/listing-seo';

// 공개(published) 매물만 조회한다. 비공개·보관 매물은 URL을 직접 입력해도 404.
export const dynamic = 'force-dynamic';

const find = cache((id: string) => getPublicListing(id, 'partner'));

export async function generateMetadata(props: PageProps<'/partners/[id]'>): Promise<Metadata> {
  const { id } = await props.params;
  const item = await find(id);
  if (!item) notFound();
  return listingMetadata(item);
}

export default async function Page(props: PageProps<'/partners/[id]'>) {
  const { id } = await props.params;
  const item = await find(id);
  if (!item) notFound();
  if (!isCommunityPublic()) return <Detail item={item} />;
  const [allAnswers, posts, news] = await Promise.all([publicAnswers(),publicPosts(),publicPartnerPosts()]);
  const answers = allAnswers.filter(a => a.author !== 'operator' && a.listing_id === id);
  const metrics = responseMetrics(posts,answers,id);
  return <><Detail item={item} /><section className="page"><CardActions path={`/partners/${id}`} title={item.name}/><h2>최근 소식</h2>{news.filter(n=>n.listing_id===id).map(n=><NewsCard key={n.id} post={n} company={item.name}/>)}{!news.some(n=>n.listing_id===id) && <p>최근 소식이 없습니다.</p>}<h2>답변 {answers.length}건</h2><ResponseMetric average={metrics.averageHours}/><p>질문 공개부터 업체 첫 답변 공개까지의 평균 · 서로 다른 질문 3건 이상일 때 표시</p>{answers.map(a => <article className="community-card" key={a.id}><p className="community-content">{a.content}</p><Link href={`/community/${a.post_id}`}>{posts.find(p=>p.id===a.post_id)?.title ?? '질문과 답변 보기'}</Link></article>)}</section></>;
}
