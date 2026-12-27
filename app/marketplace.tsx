'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, Menu, Package, ShoppingBag, Store, UserRound, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { StorefrontContext } from './customer/storefront';
import { api, field, FurniturePhoto, messageOf, Modal, Notice, type PaymentMode, type Product, type User } from './client';
import { ProfileForm } from './customer/profile-form';
import { VendorDashboard, type VendorTab } from './vendor-dashboard';

type Cart = Record<string, number>;
type ModalName = 'auth' | 'profile' | null;
const cartKey = 'treepat.cart';
const demoPassword = 'GrainDemo2026!';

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
  const [menuOpen, setMenuOpen] = useState(false);
  const [vendorTab, setVendorTab] = useState<VendorTab>('Overview');
  const [cart, setCart] = useState<Cart>({});
  const [cartReady, setCartReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [checkoutMessage, setCheckoutMessage] = useState('');

  useEffect(() => {
    if (vendorPage) return;
    try {
      const saved: Cart = JSON.parse(sessionStorage.getItem(cartKey) ?? '{}');
      setCart(Object.fromEntries(Object.entries(saved).filter(([, qty]) =>
        Number.isInteger(qty) && qty > 0 && qty <= 20)));
    } catch { /* Storage may be blocked or contain an invalid cart. */ }
    setCartReady(true);
  }, [vendorPage]);

  useEffect(() => {
    if (!cartReady || vendorPage) return;
    try {
      if (Object.keys(cart).length) sessionStorage.setItem(cartKey, JSON.stringify(cart));
      else sessionStorage.removeItem(cartKey);
    } catch { /* The in-memory cart still works without storage. */ }
  }, [cart, cartReady, vendorPage]);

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
    setMenuOpen(false);
    setModal(null);
    setFeedback('');
  }, [pathname]);

  const cartItems = products.filter(product => !!cart[product.id]);
  const cartCount = cartItems.reduce((sum, item) => sum + cart[item.id], 0);

  function changeQuantity(product: Product, delta: number) {
    if (cartItems.length && cartItems[0].vendor.id !== product.vendor.id) {
      setFeedback('Your cart contains products from ' + cartItems[0].vendor.studio + '. Check out or remove them before adding another studio.');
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
    setMenuOpen(false);
    setModal('auth');
  }

  const wrongPortal = signedInResolved && user && (vendorPage ? user.role !== 'VENDOR' : user.role !== 'CUSTOMER');
  if (wrongPortal) return <main className="portal-redirect"><p className="empty">Taking you to your portal…</p></main>;

  return <>
    <header className="site-header">
      <div className={vendorPage ? 'header-inner vendor-header' : 'header-inner'}>
        {!vendorPage && <button className="icon-button mobile-menu" aria-label="Toggle menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>}
        <Brand user={signedInResolved ? user : undefined} onHome={() => {
          setMenuOpen(false);
          setVendorTab('Overview');
        }} />
        {!vendorPage && <nav className={'main-nav' + (menuOpen ? ' open' : '')} aria-label="Main navigation">
          <Link href="/customer" onClick={() => setMenuOpen(false)} aria-current={pathname === '/customer' ? 'page' : undefined}>Highlights</Link>
          <Link href="/customer/browse" onClick={() => setMenuOpen(false)} aria-current={pathname === '/customer/browse' || pathname.startsWith('/customer/products/') ? 'page' : undefined}>Products</Link>
        </nav>}
        <div className="header-actions">
          {!vendorPage && user ? <AccountMenu key={pathname} signOut={signOut} /> :
            <button className="icon-button account-trigger" aria-label={user ? 'Your account' : 'Sign in'} onClick={() => user ? setModal('profile') : signIn()}>
              <UserRound size={21} />{!vendorPage && signedInResolved && <span>Sign in</span>}
            </button>}
          {!vendorPage && <Link className="icon-button bag-trigger" href="/customer/cart" onClick={() => setMenuOpen(false)}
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
            {signedInResolved && <button className="button solid" onClick={() => setModal('auth')}>{user ? 'Switch to a vendor account' : 'Sign in or register'}</button>}
          </div>
          <FurniturePhoto src="/furniture/hero.jpg" alt="A living room furnished with wood and soft textiles" eager />
        </div>}
    </main> : <main>
      <StorefrontContext.Provider value={{
        products, mostOrderedIds, cart, cartItems, changeQuantity, completeCheckout, refreshCatalogue, user, signedInResolved, signIn,
        saveUser: setUser, paymentMode, checkoutMessage
      }}>
        {pathname === '/customer' || pathname === '/customer/browse' || pathname === '/customer/cart' ? (
          loading ? <p className="empty">Loading the collection…</p> : loadError ?
            <div className="empty"><Notice text={loadError} error /><button className="button outline" onClick={refreshCatalogue}>Retry</button></div> : children
        ) : children}
      </StorefrontContext.Provider>
    </main>}

    {feedback && <div className="toast" role="status">{feedback}</div>}
    {modal === 'auth' && <AuthDialog vendorPage={vendorPage} demo={paymentMode === 'demo'} close={() => setModal(null)} onUser={account => {
      setUser(account);
      setModal(null);
    }} />}
    {modal === 'profile' && user && <Modal title="Your account" close={() => setModal(null)}>
      <ProfileForm user={user} save={setUser} signOut={signOut} />
    </Modal>}
  </>;
}

function AccountMenu({ signOut }: { signOut: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  return <div className="account-menu" ref={container}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
    <button ref={trigger} className="icon-button account-trigger" aria-label="Your account"
      aria-expanded={open} aria-controls="account-options" onClick={() => setOpen(!open)}>
      <UserRound size={21} />
    </button>
    {open && <nav id="account-options" aria-label="Your account" onClick={() => setOpen(false)}>
      <Link href="/customer/profile"><UserRound size={17} />Profile</Link>
      <Link href="/customer/orders"><Package size={17} />My orders</Link>
      <button onClick={signOut}><LogOut size={17} />Logout</button>
    </nav>}
  </div>;
}

function AuthDialog({ vendorPage, demo, onUser, close }: { vendorPage: boolean; demo: boolean; onUser: (user: User) => void; close: () => void }) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const defaultRole = vendorPage ? 'VENDOR' : 'CUSTOMER';
  async function submit(path: string, payload: object) {
    setBusy(true); setError('');
    try {
      const account = await api<User>(path, 'POST', payload);
      const expectedRole = vendorPage ? 'VENDOR' : 'CUSTOMER';
      if (account.role !== expectedRole) {
        await api('auth/logout', 'POST').catch(() => undefined);
        throw new Error(`This is a ${account.role.toLowerCase()} account. Please use the ${account.role.toLowerCase()} portal.`);
      }
      onUser(account);
    }
    catch (failure) { setError(messageOf(failure)); }
    finally { setBusy(false); }
  }
  function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = { email: field(form, 'email').trim(), password: field(form, 'password') };
    const profile = { name: field(form, 'name'), phone: field(form, 'phone'), address: field(form, 'address'), role: defaultRole };
    void submit(register ? 'auth/register' : 'auth/login', register ? {
      ...credentials, ...profile, ...(vendorPage ? { studio: field(form, 'studio'), city: field(form, 'city') } : {})
    } : credentials);
  }
  return <Modal title={register ? (vendorPage ? 'Register your studio' : 'Create an account') : 'Sign in'} close={close}>
    <form className="stack" onSubmit={handleAuth}>
      {register && <label>Full name<input name="name" required minLength={2} maxLength={120} autoComplete="name" /></label>}
      <label>Email<input type="email" name="email" required autoComplete="username" /></label>
      <label>Password<input type="password" name="password" required minLength={6} maxLength={128} autoComplete={register ? 'new-password' : 'current-password'} /></label>
      {register && <>
        <label>Mobile number<input type="tel" name="phone" required autoComplete="tel" /></label>
        <label>{vendorPage ? 'Studio address' : 'Default address'}<textarea name="address" minLength={8} maxLength={400} autoComplete="street-address" required /></label>
        {vendorPage && <div className="form-grid"><label>Studio name<input name="studio" required /></label><label>City<input name="city" required /></label></div>}
      </>}
      <Notice text={error} error />
      <button className="button solid" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
    </form>
    <div className="auth-options">
      <button className="text-button" onClick={() => { setRegister(!register); setError(''); }}>{register ? 'Already have an account? Sign in' : 'Create an account'}</button>
      {demo && !register && <button className="button outline" disabled={busy} onClick={() => submit('auth/login', { email: vendorPage ? 'vendor@grain.demo' : 'customer@grain.demo', password: demoPassword })}>Use demo {vendorPage ? 'vendor' : 'customer'}</button>}
    </div>
  </Modal>;
}
