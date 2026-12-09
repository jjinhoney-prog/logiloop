'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Menu, X } from 'lucide-react';
import { ComparisonDock } from '@/components/catalog/comparison-dock';
import { Footer } from './footer';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

export default function Shell({ children, communityPublic = false }: { children: ReactNode; communityPublic?: boolean }) {
  const pathname = usePathname();
  const isCommunity = pathname === '/community' || pathname.startsWith('/community/') || pathname === '/network';
  const showConsultation = !['/consultation', '/partnership', '/admin', '/compare', '/quote', '/agreements', '/requests/approve'].some((path) => pathname === path || pathname.startsWith(`${path}/`));
  // 상담·제휴 폼과 관리자 화면, 비교함 자체에서는 비교 바를 띄우지 않는다
  const showDock = !isCommunity && showConsultation && pathname !== '/compare';
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className={`app-shell${showConsultation ? ' has-mobile-consultation' : ''}`}>
      <a className="skip-link" href="#main">
        본문으로 이동
      </a>
      <button className="mobile-menu" aria-label={open ? '메뉴 닫기' : '메뉴 열기'} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <X /> : <Menu />}
      </button>
      {open && <button aria-label="메뉴 닫기" className="nav-backdrop" onClick={close} />}
      <Sidebar communityPublic={communityPublic} open={open} onNavigate={close} />
      <div className="main-wrap">
        <Topbar />
        <main id="main" tabIndex={-1}>
          {children}
          {showDock && <ComparisonDock />}
        </main>
        <Footer />
        {showConsultation && !open && <div className="mobile-consultation">
          {isCommunity ? <Link className="button button-yellow" href="/community/ask">질문하기</Link> : <><Link className="button button-dark" href="/consultation">물류사·창고 찾기<ArrowRight size={15} /></Link>
          <Link className="button button-outline" href="/partnership/warehouse">창고 임대 등록</Link>
          <Link className="button button-yellow" href="/partnership">3PL 업체 등록</Link></>}
        </div>}
      </div>
    </div>
  );
}
