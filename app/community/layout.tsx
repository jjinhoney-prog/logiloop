import { isCommunityPublic } from '@/lib/community-public';
export const dynamic = 'force-dynamic';
export function generateMetadata() { return { robots: { index: isCommunityPublic(), follow: true } }; }
import { CommunityVisit } from '@/components/community/analytics';
export default function Layout({ children }: { children: React.ReactNode }) { return <><CommunityVisit />{children}</>; }
