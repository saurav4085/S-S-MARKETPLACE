'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ShoppingBag, Store, UserRound } from 'lucide-react';
import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CategoryNavigation } from './customer/categories';
import { StorefrontContext } from './customer/storefront';
import { api, field, FurniturePhoto, messageOf, Modal, Notice, type PaymentMode, type Product, type User } from './client';
import { ProfileForm } from './customer/profile-form';
import { VendorDashboard, type VendorTab } from './vendor-dashboard';

type Cart = Record<string, number>;
type ModalName = 'profile' | null;
const cartKey = 'treepat.cart';

function brandHome(user?: User | null) {
  if (user?.role === 'CUSTOMER') return '/customer';
  if (user?.role === 'VENDOR') return '/vendor';
  return '/';
}

export function Brand({ user, onHome, linked = true }: { user?: User | null; onHome?: () => void; linked?: boolean }) {
  const router = useRouter();
  const logo = <img src="/treepat-logo.jpeg" alt="Treepat" />;
  if (!linked) return <span className="brand">{logo}</span>;
  return <Link className="brand" href={brandHome(user)} aria-label="Treepat home" onNavigate={event => {
    onHome?.();
    // The public landing page and headers still loading their session have no account yet.
    if (user === undefined) {
      event.preventDefault();
      void api<User>('me').catch(() => null).then(account => router.push(brandHome(account)));
    }
  }}>
    {logo}
  </Link>;
}

export function Marketplace({ vendorPage = false, children }: { vendorPage?: boolean; children?: ReactNode }) {
  const pathname = usePathname();
  const [mostOrderedIds, setMostOrderedIds] = useState<string[]>([]);
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('disabled');
  const [user, setUser] = useState<User | null>(null);
  const [signedInResolved, setSignedInResolved] = useState(false);
  const [modal, setModal] = useState<ModalName>(null);
  const [vendorTab, setVendorTab] = useState<VendorTab>('Overview');
  const [cart, setCart] = useState<Cart>({});
  const [cartReady, setCartReady] = useState(false);
  const [cartOwner, setCartOwner] = useState<string | null>(null);
  const cartSave = useRef<Promise<unknown>>(Promise.resolve());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [checkoutMessage, setCheckoutMessage] = useState('');


  useEffect(() => {
    if (vendorPage || !signedInResolved) return;
    let active = true;
    setCartReady(false);
    const owner = user?.role === 'CUSTOMER' ? user.id : 'guest';
    async function restore() {
      try {
        let saved: Cart = {};
        if (owner !== 'guest') {
          await cartSave.current.catch(() => undefined);
          saved = await api<Cart>('cart');
          const guest: Cart = JSON.parse(sessionStorage.getItem(cartKey) ?? '{}');
          const validGuest = Object.entries(guest).filter(([,qty])=>Number.isInteger(qty)&&qty>0&&qty<=20);
          if (validGuest.length) {
            for (const [id,qty] of validGuest) saved[id] = Math.max(saved[id] ?? 0, qty);
            await api('cart', 'PATCH', saved);
            sessionStorage.removeItem(cartKey);
          }
        } else saved = JSON.parse(sessionStorage.getItem(cartKey) ?? '{}');
        if (!active) return;
        setCart(Object.fromEntries(Object.entries(saved).filter(([,qty])=>Number.isInteger(qty)&&qty>0&&qty<=20)));
        setCartOwner(owner);
        setCartReady(true);
      } catch {
        if (active) setFeedback('Could not restore your cart. Refresh the page to try again.');
      }
    }
    void restore();
    return () => { active = false; };
  }, [vendorPage, signedInResolved, user?.id]);

  useEffect(() => {
    if (!cartReady || vendorPage || cartOwner !== (user?.id ?? 'guest')) return;
    if (cartOwner !== 'guest') {
      cartSave.current = cartSave.current.catch(() => undefined).then(() => api('cart','PATCH',cart))
        .catch(() => { setFeedback('Your cart could not be saved. Please try again.'); });
    } else {
      try {
        if (Object.keys(cart).length) sessionStorage.setItem(cartKey, JSON.stringify(cart));
        else sessionStorage.removeItem(cartKey);
      } catch { /* The cart can still be used if browser storage is unavailable. */ }
    }
  }, [cart, cartReady, cartOwner, vendorPage, user?.id]);

  const refreshCatalogue = useCallback(async () => {
    try {
      const catalogue = await api<{ products: Product[]; mostOrderedIds: string[]; paymentMode: PaymentMode }>('catalogue');
      setProducts(catalogue.products);
      setMostOrderedIds(catalogue.mostOrderedIds ?? []);
      setPaymentMode(catalogue.paymentMode);
      setLoadError('');
    } catch (error) { setLoadError(messageOf(error)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    void refreshCatalogue();
    api<User>('me').then(setUser).catch(() => setUser(null)).finally(() => setSignedInResolved(true));
  }, [refreshCatalogue]);
  useEffect(() => {
    if (!signedInResolved || !user) return;
    const destination = user.role === 'ADMIN' ? '/admin' : user.role === 'VENDOR' ? '/vendor' : '/customer';
    const allowed = vendorPage ? user.role === 'VENDOR' : user.role === 'CUSTOMER';
    if (!allowed) router.replace(destination);
  }, [router, signedInResolved, user, vendorPage]);
  useEffect(() => {
    if (!feedback) return;
    const timeout = setTimeout(() => setFeedback(''), 3200);
    return () => clearTimeout(timeout);
  }, [feedback]);

  useEffect(() => {
    setModal(null);
    setFeedback('');
  }, [pathname]);

  const cartItems = products.filter(product => !!cart[product.id]);
  const cartCount = cartItems.reduce((sum, item) => sum + cart[item.id], 0);

  function changeQuantity(product: Product, delta: number) {
    if (!cartReady || cartOwner !== (user?.id ?? 'guest')) {
      setFeedback('Your cart is loading. Please try again in a moment.');
      return;
    }
    if (!products.some(item => item.id === product.id)) setProducts(previous => [...previous, product]);
    setCart(previous => {
      const next = { ...previous };
      const quantity = Math.min(20, (previous[product.id] ?? 0) + delta);
      if (quantity > 0) next[product.id] = quantity;
      else delete next[product.id];
      return next;
    });
  }

  function completeCheckout(message: string) {
    setCart({});
    setCheckoutMessage(message);
    void refreshCatalogue();
    router.push('/customer/orders');
  }

  async function signOut() {
    try {
      if (!vendorPage && user?.role === 'CUSTOMER' && cartReady) {
        await cartSave.current;
        await api('cart', 'PATCH', cart);
      }
      setCartReady(false);
      await api('auth/logout', 'POST');
      setUser(null);
      setVendorTab('Overview');
      setModal(null);
      setCheckoutMessage('');
      setCart({});
      if (!vendorPage) router.replace('/customer');
    } catch (error) { setFeedback(messageOf(error)); }
  }

  function signIn() {
    router.push('/sign-in?portal=' + (vendorPage ? 'vendor' : 'customer') + '&next=' + encodeURIComponent(pathname));
  }

  const wrongPortal = signedInResolved && user && (vendorPage ? user.role !== 'VENDOR' : user.role !== 'CUSTOMER');
  if (wrongPortal) return <main className="portal-redirect"><p className="empty">Taking you to your portal…</p></main>;

  const overSlideshow = pathname === '/customer' && !loadError && products.length > 0;
  const productCategory = pathname.startsWith('/customer/products/')
    ? products.find(product => pathname === '/customer/products/' + product.id)?.category : undefined;

  return <>
    <header className={overSlideshow ? 'site-header over-slideshow' : 'site-header'}>
      <div className={vendorPage ? 'header-inner vendor-header' : 'header-inner customer-header'}>
        <Brand user={signedInResolved ? user : undefined} onHome={() => setVendorTab('Overview')} />
        {!vendorPage && <Suspense>
          <CategoryNavigation key={pathname} productCategory={productCategory} />
        </Suspense>}
        <div className="header-actions">
          {!vendorPage && user ? <Link className="icon-button account-trigger" href="/customer/profile" aria-label="Your profile" aria-current={pathname === '/customer/profile' ? 'page' : undefined}><UserRound size={21} /></Link> :
            <button className="icon-button account-trigger" aria-label={user ? 'Your account' : 'Sign in'} onClick={() => user ? setModal('profile') : signIn()}>
              <UserRound size={21} />{!vendorPage && signedInResolved && <span>Sign in</span>}
            </button>}
          {!vendorPage && <Link className="icon-button bag-trigger" href="/customer/cart"
            aria-current={pathname === '/customer/cart' ? 'page' : undefined}
            aria-label={'Shopping cart, ' + cartCount + (cartCount === 1 ? ' item' : ' items')}>
            <ShoppingBag size={21} /><span>{cartCount}</span>
          </Link>}
        </div>
      </div>
    </header>

    {vendorPage ? <main className="vendor-main">
      {user?.role === 'VENDOR' ? <VendorDashboard user={user} tab={vendorTab} setTab={setVendorTab} onCatalogueChange={refreshCatalogue} /> :
        <div className="vendor-entry">
          <div className="vendor-entry-copy">
            <Store size={30} strokeWidth={1.5} /><p className="eyebrow">Vendor portal</p>
            <h1>Your studio,<br /> all in one place.</h1>
            <p>Manage your listings, take walk-in bookings, and keep customers up to date as each product comes together.</p>
            {signedInResolved && <button className="button solid" onClick={signIn}>{user ? 'Switch to a vendor account' : 'Sign in or register'}</button>}
          </div>
          <FurniturePhoto src="/furniture/hero.jpg" alt="A living room furnished with wood and soft textiles" eager />
        </div>}
    </main> : <main>
      <StorefrontContext.Provider value={{
        products, mostOrderedIds, cart, cartItems, changeQuantity, completeCheckout, refreshCatalogue, user, signedInResolved, signIn,
        saveUser: setUser, signOut, paymentMode, checkoutMessage
      }}>
        {pathname === '/customer' || pathname === '/customer/browse' || pathname === '/customer/cart' ? (
          loading ? <p className="empty">Loading the collection…</p> : loadError ?
            <div className="empty"><Notice text={loadError} error /><button className="button outline" onClick={refreshCatalogue}>Retry</button></div> : children
        ) : children}
      </StorefrontContext.Provider>
    </main>}

    {feedback && <div className="toast" role="status">{feedback}</div>}
    {modal === 'profile' && user && <Modal title="Your account" close={() => setModal(null)}>
      <ProfileForm user={user} save={setUser} signOut={signOut} />
    </Modal>}
  </>;
}
