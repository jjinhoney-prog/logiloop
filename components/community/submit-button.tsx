'use client';
import { useFormStatus } from 'react-dom';
export default function SubmitButton({children}:{children:React.ReactNode}) {
 const {pending} = useFormStatus();
 return <button className="button button-yellow" disabled={pending}>{pending ? '보내는 중' : children}</button>;
}
