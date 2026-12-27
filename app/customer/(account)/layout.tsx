'use client';

import { useContext, type ReactNode } from 'react';
import { StorefrontContext } from '../storefront';

export default function AccountLayout({ children }: { children: ReactNode }) {
  const { user, signedInResolved, signIn } = useContext(StorefrontContext)!;
  if (!signedInResolved) return <p className="empty">Checking your session…</p>;
  if (!user) return <section className="account-main">
    <h1>Sign in to view your account</h1>
    <button className="button solid" onClick={signIn}>Sign in</button>
  </section>;
  return children;
}
