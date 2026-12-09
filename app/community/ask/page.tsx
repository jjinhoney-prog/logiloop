import { PageHeading } from '@/components/ui';
import QuestionForm from '@/components/community/question-form';
import { pageMetadata } from '@/lib/page-metadata';
export const metadata = pageMetadata('물류 질문하기', '가입 없이 물류 고민을 남겨 주세요. 운영팀 확인 후 공개됩니다.', '/community/ask');
export default function Page() { return <div className="page"><PageHeading eyebrow="" title="물류 질문하기" /><QuestionForm /></div>; }
