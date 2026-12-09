import CommunityNav from '@/components/community/nav';
import { PageHeading } from '@/components/ui';
import { isCommunityPublic } from '@/lib/community-public';
import { pageMetadata } from '@/lib/page-metadata';
import { communityRegionFilters, communityTemperatures } from '@/lib/community';
import { responders, partnerCategories, partnerRegions, responseMetrics } from '@/lib/community-phase2';
import { networkPartners, publicPartnerPosts, communityRooms } from '@/lib/partner-post-store';
import { publicPosts, publicAnswers } from '@/lib/community-store';
import NetworkFilters from '@/components/community/network-filters';
import { NetworkCard } from '@/components/community/cards';
import { NetworkVisit, RoomLinks } from '@/components/community/interactions';
export const dynamic = 'force-dynamic';
export function generateMetadata() { return {...pageMetadata('물류 네트워크','공개 등록 물류 업체와 소식을 확인하세요.','/network'),robots:{index:isCommunityPublic(),follow:true}}; }
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const params = await searchParams;
 const [partners,posts,answers,news,rooms] = await Promise.all([networkPartners(),publicPosts(),publicAnswers(),publicPartnerPosts(),communityRooms()]);
 const filtered = partners.filter(p => (!params.region || partnerRegions(p).includes(String(params.region))) && (!params.category || partnerCategories(p).includes(String(params.category))) && (!params.temperature || p.temperature.includes(String(params.temperature))));
 return <div className="page community-page"><NetworkVisit/><PageHeading eyebrow="" title="물류 네트워크" description="공개 등록 업체의 서비스·권역·답변과 최근 소식"/><CommunityNav active="network"/>{isCommunityPublic() && <RoomLinks rooms={rooms}/>}<NetworkFilters values={{region:String(params.region??''),category:String(params.category??''),temperature:String(params.temperature??'')}}/><h2 className="sr-only">등록 업체 목록</h2><div className="community-network">{filtered.map(item => { const metrics = responseMetrics(posts,answers,item.id); return <NetworkCard key={item.id} item={item} count={metrics.count} average={metrics.averageHours} news={news.find(p => p.listing_id === item.id)?.content}/>; })}</div>{!filtered.length && <p>조건에 맞는 등록 업체가 없습니다.</p>}</div>;
}
