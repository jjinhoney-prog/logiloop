import Link from 'next/link';
import { isCommunityPublic } from '@/lib/community-public';
export default function CommunityNav({active}:{active:'questions'|'news'|'network'|'insights'}) {
 return <><nav className="community-tabs" aria-label="문답 메뉴"><Link href="/community" aria-current={active === 'questions' ? 'page' : undefined}>묻고 답하기</Link><Link href="/community?tab=insights" aria-current={active === 'insights' ? 'page' : undefined}>인사이트·소식</Link>{isCommunityPublic() && <><Link href="/community?tab=news" aria-current={active === 'news' ? 'page' : undefined}>업체 소식</Link><Link href="/network" aria-current={active === 'network' ? 'page' : undefined}>물류 네트워크</Link></>}</nav><div className="community-aux-links">{isCommunityPublic() && <Link href="/community/saved">저장한 질문·업체</Link>}<Link href="/requests">진행 중인 화주 요청</Link></div></>;
}
