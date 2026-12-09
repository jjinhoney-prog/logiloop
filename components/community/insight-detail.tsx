import Link from 'next/link';
import { PageHeading } from '@/components/ui';
import { PartnerIdentity, QuestionCard } from './cards';
import { InsightVisit, InsightQuoteLink } from './analytics';
import { insightSchema, type PublicInsight } from '@/lib/community-insights';
import type { PublicPost } from '@/lib/community';
import type { Listing } from '@/lib/types';
export default function InsightDetail({post,partner,questions}:{post:PublicInsight;partner?:Listing;questions: {post:PublicPost;count:number}[]}) {
 return <div className="page community-page community-detail"><InsightVisit id={post.id}/><Link className="community-back" href="/community?tab=insights">← 인사이트·소식 목록</Link><span className="community-badge">{post.insight_type}</span><PageHeading eyebrow="" title={post.title}/><p>로지루프 운영팀 · <time dateTime={post.published_at}>{post.published_at.slice(0,10)}</time></p><p>{post.summary}</p><p className="community-content">{post.content}</p>
 <section><h2>출처</h2><ul>{post.sources.map((s,i)=><li key={i}><a href={s.url} target="_blank" rel="noopener nofollow">{s.name}</a></li>)}</ul></section>
 {partner && <article className="community-card"><PartnerIdentity item={partner}/></article>}
 <InsightQuoteLink target={partner?.id ?? null}/>
 <section><h2>관련 질문</h2>{questions.length ? questions.map(q=><QuestionCard key={q.post.id} post={q.post} count={q.count}/>) : <p>같은 태그의 질문이 아직 없습니다.</p>}</section>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(insightSchema(post)).replace(/</g,'\\u003c')}}/>
 </div>;
}
