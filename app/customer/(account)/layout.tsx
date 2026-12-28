'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserRound, Package, Heart, Headphones, MapPin, LogOut, Menu, X } from 'lucide-react';
import styles from './account.module.css';
import { useContext, useState, useEffect, useRef, type ReactNode } from 'react';
import { StorefrontContext } from '../storefront';

export default function AccountLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, signedInResolved, signIn, signOut } = useContext(StorefrontContext)!;
  const drawer = useRef<HTMLDialogElement>(null);
  const [menuOpen,setMenuOpen] = useState(false);
  useEffect(()=>{setMenuOpen(false);},[pathname]);
  useEffect(()=>{const d=drawer.current;if(menuOpen)d?.showModal();else d?.close();},[menuOpen]);
  const [loggingOut, setLoggingOut] = useState(false);
  if (!signedInResolved) return <p className="empty">Checking your session…</p>;
  if (!user) return <section className="account-main">
    <h1>Sign in to view your account</h1>
    <button className="button solid" onClick={signIn}>Sign in</button>
  </section>;
  const links = [
    {href:'/customer/profile',label:'Profile',icon:UserRound},
    {href:'/customer/orders',label:'My orders',icon:Package},
    {href:'/customer/saved',label:'Saved',icon:Heart},
    {href:'/customer/addresses',label:'Addresses',icon:MapPin},
    {href:'/customer/contact',label:'Contact us',icon:Headphones}
  ];
  const sidebar = <aside className={styles.sidebar}>
      <div className={styles.identity}><span className={styles.avatar}>{user.name.split(/\s+/).map(n=>n[0]).slice(0,2).join('').toUpperCase()}</span>
      <div><strong>{user.name}</strong><small>{user.email}</small></div></div>
      <nav aria-label="Account navigation">{links.map(item=><Link key={item.href} href={item.href} aria-current={pathname===item.href?'page':undefined}><item.icon size={18}/>{item.label}</Link>)}</nav>
      <div className={styles.logoutDivider} />
      <button className={styles.logout} disabled={loggingOut} onClick={async () => {
        setLoggingOut(true);
        try { await signOut(); } finally { setLoggingOut(false); }
      }}><LogOut size={18} />{loggingOut ? 'Logging out…' : 'Logout'}</button>
    </aside>;
  return <div className={styles.layout + ' profile-watermark-page'}>
    <div className="auth-watermark" aria-hidden="true"><img src="/treepat-mark.jpeg" alt="" /></div>
    <button className={'icon-button '+styles.menuToggle} aria-label="Open account sidebar" aria-expanded={menuOpen} aria-controls="account-drawer" onClick={()=>setMenuOpen(true)}><Menu size={23}/></button>
    <div className={styles.desktopSidebar}>{sidebar}</div>
    <dialog ref={drawer} id="account-drawer" className={styles.drawer} aria-label="Account navigation"
      onCancel={e=>{e.preventDefault();setMenuOpen(false);}}
      onClick={e=>{if(e.target===e.currentTarget)setMenuOpen(false);}}>
      <button className={'icon-button '+styles.closeDrawer} aria-label="Close account sidebar" onClick={()=>setMenuOpen(false)}><X size={22}/></button>
      <div onClick={e=>{if((e.target as Element).closest('a'))setMenuOpen(false);}}>{sidebar}</div>
    </dialog>
    <div className={styles.content}>{children}</div>
  </div>;
}
