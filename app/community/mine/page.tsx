import MyQuestion from '@/components/community/my-question';
export const metadata = { title: '내 질문 확인', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
export default function Page() { return <MyQuestion />; }
