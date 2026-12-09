import { isCommunityPublic } from '@/lib/community-public';
import Link from 'next/link';
import { publicAnswers } from '@/lib/community-store';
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
  const answers = (await publicAnswers()).filter(a => a.listing_id === id);
  return <><Detail item={item} /><section className="page"><h2>답변 {answers.length}건</h2>{answers.map(a => <article className="community-card" key={a.id}><p className="community-content">{a.content}</p><Link href={`/community/${a.post_id}`}>질문과 답변 보기</Link></article>)}</section></>;
}
