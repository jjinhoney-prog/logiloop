'use client';

import { Analytics } from '@vercel/analytics/next';

// 방문자 수 집계(쿠키 없음). 주소의 ?뒤 값은 보내지 않고, 로그인 뒤·관리 화면은 세지 않는다. 2026-12-23 대표 지시
const PRIVATE = /^\/(admin|agreements)(\/|$)/;

export function VisitAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => {
        const url = new URL(event.url);
        if (PRIVATE.test(url.pathname)) return null;
        return { ...event, url: url.origin + url.pathname };
      }}
    />
  );
}
