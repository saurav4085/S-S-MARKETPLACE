'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useContext } from 'react';
import { ProfileForm } from '../../profile-form';
import { StorefrontContext } from '../../storefront';

export default function ProfilePage() {
  const { user, saveUser } = useContext(StorefrontContext)!;
  if (!user) return null;
  return <section className="account-main profile-page">
    <div className="profile-heading">
      <p className="eyebrow">Your account</p>
      <h1>Profile</h1>
      <p>Keep your contact details and default delivery address up to date for checkout.</p>
      <Link href="/customer/orders" className="browse-all">My orders <ArrowRight size={17} /></Link>
    </div>
    <div className="profile-fields">
      <ProfileForm key={user.id} user={user} save={saveUser} />
    </div>
  </section>;
}
