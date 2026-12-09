import { publicPosts, publicAnswers } from '@/lib/community-store';
import { networkPartners, publicPartnerPosts } from '@/lib/partner-post-store';
import { responseMetrics } from '@/lib/community-phase2';
import { SavedItems } from '@/components/community/interactions';
import { QuestionCard, NetworkCard } from '@/components/community/cards';
export const metadata = {title:'저장한 질문·업체',robots:{index:false,follow:false}};
export default async function Page() {const [posts,answers,partners,news] = await Promise.all([publicPosts(),publicAnswers(),networkPartners(),publicPartnerPosts()]);const items = [...posts.map(p=>({path:`/community/${p.id}`,node:<QuestionCard post={p} count={answers.filter(a=>a.post_id===p.id).length}/>})),...partners.map(p=>{const m=responseMetrics(posts,answers,p.id);return {path:`/partners/${p.id}`,node:<NetworkCard item={p} count={m.count} average={m.averageHours} news={news.find(n=>n.listing_id===p.id)?.content}/>};})];return <div className="page"><h1>저장한 질문·업체</h1><SavedItems items={items}/></div>;}
