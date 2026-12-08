import Link from 'next/link';
import { notFound } from 'next/navigation';
import { publicPosts, publicAnswers } from '@/lib/community-store';
import { questionSchema } from '@/lib/community';
import { pageMetadata } from '@/lib/page-metadata';
import { PageHeading, SectionTitle } from '@/components/ui';
import { warehouseRegions } from '@/lib/warehouse-regions';
export const dynamic = 'force-dynamic';
export async function generateMetadata(props: PageProps<'/community/[id]'>) {
 const { id } = await props.params; const post = (await publicPosts()).find(p => p.id === id); if (!post) notFound();
 return pageMetadata(post.title, post.content.slice(0, 150), `/community/${id}`);
}
export default async function Page(props: PageProps<'/community/[id]'>) {
 const { id } = await props.params; const post = (await publicPosts()).find(p => p.id === id); if (!post) notFound();
 const answers = (await publicAnswers()).filter(a => a.post_id === id);
 const region = warehouseRegions.find(r => r.name === post.region)?.requestRegion ?? post.region;
 return <div className="page"><PageHeading eyebrow="물류 문답" title={post.title} />
 {post.author === 'operator' && <p>로지루프 운영팀이 상담에서 자주 받은 질문</p>}
 <p>{post.industry} · {post.region} · {post.volume} · {post.temperature}</p><p className="community-content">{post.content}</p>
 <SectionTitle title={`답변 ${answers.length}건`} />
 {answers.map(a => <article id={`answer-${a.id}`} className="community-card" key={a.id}><h3><Link href={`/partners/${a.listing_id}`}>{a.company}</Link></h3><p className="community-content">{a.content}</p><Link className="button button-outline" href={`/quote/request?target=${encodeURIComponent(a.listing_id)}&region=${encodeURIComponent(region)}&temperature=${encodeURIComponent(post.temperature)}`}>이 업체에 견적 요청</Link></article>)}
 <p>등록 업체는 보관하신 업체 전용 링크에서 답변을 작성할 수 있습니다.</p><Link href="/community">문답 목록</Link>
 {answers.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(questionSchema(post, answers)).replace(/</g, '\\u003c') }} />}
 </div>;
}
