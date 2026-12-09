import { notFound } from 'next/navigation';
import { publicPosts, publicAnswers } from '@/lib/community-store';
import { topicTags } from '@/lib/community-phase2';
import { QuestionCard } from '@/components/community/cards';
import { pageMetadata } from '@/lib/page-metadata';
function decodeSlug(value:string){try{return decodeURIComponent(value);}catch{return value;}}
async function tagPosts(raw:string) { const slug=decodeSlug(raw); if(!topicTags.includes(slug)) notFound(); const posts = (await publicPosts()).filter(p => p.tags?.includes(slug)); if(!posts.length) notFound(); return posts; }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}) {const {slug:raw}=await params;const slug=decodeSlug(raw);await tagPosts(slug); return pageMetadata(`#${slug} 물류 문답`,`${slug}에 관한 질문과 답변`,`/community/tag/${encodeURIComponent(slug)}`);}
export default async function Page({params}:{params:Promise<{slug:string}>}) {const {slug:raw}=await params;const slug=decodeSlug(raw);const [posts,answers]=await Promise.all([tagPosts(slug),publicAnswers()]);return <div className="page"><h1>#{slug} 물류 문답</h1>{posts.map(p => <QuestionCard key={p.id} post={p} count={answers.filter(a=>a.post_id===p.id).length}/>)}</div>;}
