import InsightForm from '@/components/community/insight-form';
import Phase2Admin from '@/components/community/phase2-admin';
import { networkPartners, partnerPostRows, communityRooms } from '@/lib/partner-post-store';
import { requireAdmin } from '@/lib/auth';
import { communityAdminRows } from '@/lib/community-store';
import CommunityAdmin from '@/components/community/admin';
import { pageMetadata } from '@/lib/page-metadata';
export const metadata = { ...pageMetadata('물류 문답 관리', '질문과 답변을 검토합니다.', '/admin/community'), robots: { index: false, follow: false } };
export default async function Page() {
 await requireAdmin();
 const [result, news, rooms, partners] = await Promise.all([communityAdminRows().catch(() => null), partnerPostRows(), communityRooms(), networkPartners()]);
 if (!result) return <div className="page"><h1>물류 문답 관리</h1><p role="alert">저장소를 연결하지 못했습니다. 011_community.sql 적용 상태를 확인하세요.</p></div>;
 const { posts, answers } = result;

 return <><InsightForm partners={partners.map(({id,name})=>({id,name}))}/><Phase2Admin news={news} rooms={rooms}/><CommunityAdmin posts={posts.map(({ id, kind, revision, state, title, content, tags, wanted_responder }) => ({ id, kind, revision, state, title, content, tags, wanted_responder }))} answers={answers.map(({ id, revision, state, content, post_id, listing_id, author }) => ({ id, revision, state, content, post_id, listing_id, author }))} /></>;
}
