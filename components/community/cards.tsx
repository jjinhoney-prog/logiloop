import Link from 'next/link';
import type { Listing } from '@/lib/types';
import type { PublicPost } from '@/lib/community';
import { partnerCategories, partnerRegions } from '@/lib/community-phase2';
import PartnerLogo from './partner-logo';
import { CardActions } from './interactions';
export function TopicBadges({post}:{post:PublicPost}) { return <div className="community-tags">{post.wanted_responder && <span className="community-badge">{post.wanted_responder} 답변 원함</span>}{post.tags?.map(t => <Link className="community-badge" key={t} href={`/community/tag/${encodeURIComponent(t)}`}>#{t}</Link>)}</div>; }
export function QuestionCard({post,count}:{post:PublicPost;count:number}) {
 const temperatureClass = ({상온:'ambient',냉장:'chilled',냉동:'frozen',복합:'mixed'} as Record<string,string>)[post.temperature];
 return <article className="community-card community-question-card"><Link className="community-question-title" href={`/community/${post.id}`}><h2>{post.title}</h2></Link><p>{post.industry} · {post.region} · <time dateTime={post.created_at}>{post.created_at.slice(0,10)}</time></p><div className="community-tags"><span className="community-badge">{count ? `답변 ${count}` : '답변 대기'}</span><span className={temperatureClass ? `temp-chip temp-${temperatureClass}` : 'community-badge'}>{post.temperature}</span></div><TopicBadges post={post}/><CardActions path={`/community/${post.id}`} title={post.title}/></article>;
}
export function PartnerIdentity({item}:{item:Listing}) { return <div className="community-identity"><PartnerLogo id={item.id} name={item.name} imageUrl={item.imageUrl}/><div><h3><Link href={`/partners/${item.id}`}>{item.name}</Link></h3><span className="community-badge">로지루프 등록 업체</span><div className="community-tags">{[...partnerCategories(item),...partnerRegions(item)].map(x => <span className="community-badge" key={x}>{x}</span>)}</div></div></div>; }
export function ResponseMetric({average}:{average:number|null}) { return average === null ? null : <p>평균 첫 답변 시간 {average < 1 ? '1시간 미만' : `${Math.round(average)}시간`}</p>; }
export function NetworkCard({item,count,average,news}:{item:Listing;count:number;average:number|null;news?:string}) {return <article className="community-card"><PartnerIdentity item={item}/><p>운영 권역: {partnerRegions(item).join(' · ')} · {item.temperature}</p><p>답변 {count}건</p><ResponseMetric average={average}/>{news && <p className="community-news-line">최근 소식: {news}</p>}<CardActions path={`/partners/${item.id}`} title={item.name}/></article>;}
export function NewsCard({post,company}:{post:{id:string;listing_id:string;kind:string;region:string;temperature:string;available_from:string;content:string};company:string}) {return <article className="community-card"><h3><Link href={`/partners/${post.listing_id}`}>{company}</Link></h3><p>{post.kind} · {post.region} · {post.temperature} · 가능 시점: {post.available_from}</p><p className="community-content">{post.content}</p></article>;}
