import { Suspense } from 'react';
import { AuthPage } from '../auth-form';
export const metadata = { title: 'Sign in | Treepat' };
export default function Page() { return <Suspense fallback={<p className="empty">Loading?</p>}><AuthPage /></Suspense>; }
