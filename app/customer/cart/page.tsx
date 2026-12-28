'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, ChevronDown, ShoppingBag, Trash2 } from 'lucide-react';
import { useContext, useEffect, useState } from 'react';
import { api, FurniturePhoto, messageOf, money, Notice, type Order } from '../../client';
import { pay } from '../../checkout';
import { AddressBook, addressText, type Address } from '../addresses';
import { CartControl, StorefrontContext } from '../storefront';
import styles from './cart.module.css';

export default function CartPage() {
  const { cart, cartItems, changeQuantity, user, signedInResolved, signIn, paymentMode } = useContext(StorefrontContext)!;
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [chosen, setChosen] = useState<Address | null>(null);
  const [confirmed, setConfirmed] = useState<Order[]>([]);
  const [requestIds] = useState(() => new Map<string, string>());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const count = cartItems.reduce((sum, item) => sum + cart[item.id], 0);
  const total = cartItems.reduce((sum, item) => sum + item.price * cart[item.id], 0);
  const subtotal = Math.round(total / 1.18);
  const gst = total - subtotal;


  const [restoredFor, setRestoredFor] = useState<string | null>(null);
  const storageKey = user ? 'treepat.checkout.' + user.id : null;
  useEffect(() => {
    if (!signedInResolved) return;
    setStep(0); setChosen(null); setConfirmed([]); requestIds.clear();
    if (storageKey) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
        if (saved && saved.step !== 3) {
          setChosen(saved.chosen ?? null);
          setStep(saved.step === 2 && saved.chosen ? 2 : saved.step === 1 ? 1 : 0);
          setSummaryOpen(!!saved.summaryOpen);
          for (const [vendor, id] of saved.requestIds ?? []) requestIds.set(vendor, id);
        }
      } catch { /* Continue with a fresh checkout when storage is unavailable. */ }
    }
    setRestoredFor(storageKey ?? 'guest');
  }, [storageKey, signedInResolved, requestIds]);

  function persistProgress() {
    if (!storageKey) return;
    try {
      if (step === 3) sessionStorage.removeItem(storageKey);
      else sessionStorage.setItem(storageKey, JSON.stringify({ step, chosen, summaryOpen, requestIds: [...requestIds] }));
    }
    catch { /* Checkout still works when browser storage is unavailable. */ }
  }
  useEffect(() => {
    if (restoredFor === storageKey) persistProgress();
  }, [restoredFor, storageKey, step, chosen, confirmed, summaryOpen]);

  async function submit() {
    if (busy || !user || !chosen) return;
    setBusy(true);
    setError('');
    try {
      const groups = new Map<string, typeof cartItems>();
      for (const product of cartItems) {
        groups.set(product.vendor.id, [...(groups.get(product.vendor.id) ?? []), product]);
      }
      const orders: Order[] = [];
      for (const [vendorId, products] of groups) {
        if (!requestIds.has(vendorId)) requestIds.set(vendorId, crypto.randomUUID());
        persistProgress();
        orders.push(await api<Order>('orders', 'POST', {
          requestId: requestIds.get(vendorId), customerName: chosen.firstName + ' ' + chosen.lastName, customerPhone: chosen.phone, shippingAddress: addressText(chosen),
          items: products.map(product => ({ productId: product.id, quantity: cart[product.id] }))
        }));
      }
      try {
        for (const order of orders) await pay(order);
        setConfirmed(orders);
        setStep(3);
        for (const product of cartItems) changeQuantity(product, -cart[product.id]);
        setBusy(false);
      } catch (failure) { setError('Payment is incomplete. ' + messageOf(failure)); setBusy(false); }
    } catch (failure) {
      setError(messageOf(failure));
      setBusy(false);
    }
  }

  if (!signedInResolved || restoredFor !== (storageKey ?? 'guest')) return <p className="empty">Restoring checkout?</p>;

  if (!count && step !== 3) return <section className={'account-main ' + styles.empty}>
    <ShoppingBag size={44} strokeWidth={1.4} />
    <h1>Your cart is empty</h1>
    <Link className="button solid" href="/customer/browse">Browse products <ArrowRight size={17} /></Link>
  </section>;

  return <section className="account-main">
    <nav className={styles.tracker} aria-label="Checkout progress">
      {['Cart','Address','Checkout','Confirmation'].map((label,index)=><button key={label} disabled={index>step || busy || step===3}
        aria-current={index===step?'step':undefined} data-complete={index<step} onClick={()=>setStep(index)}><span />{label}</button>)}
    </nav>
    {step===3 ? <section className="surface stack"><h1>Order confirmed</h1>
      <p>{paymentMode==='demo'?'Your demo order is confirmed. No payment was collected.':'Your payment is complete.'}</p>
      {confirmed.map(order=><p key={order.id}>Order #{order.id.slice(0,8).toUpperCase()} ? {money(order.total)}</p>)}
      <Link className="button solid" href="/customer/orders">View my orders</Link>
      <Link className="browse-all" href="/customer/browse">Continue shopping</Link>
    </section> : <>
    <div className="collection-heading">
      {step === 0 ? <Link className="browse-all" href="/customer/browse"><ArrowLeft size={17} /> Continue shopping</Link> :
        <button type="button" className="browse-all" disabled={busy} onClick={() => setStep(step - 1)}
          style={{ background: 'none', border: 0, cursor: 'pointer' }}>
          <ArrowLeft size={17} />{step === 1 ? 'Cart' : 'Address'}
        </button>}
    </div>
    <div className={styles.layout}>
      {step===1 && user && <div className="stack"><h1>Delivery address</h1><AddressBook initialSelected={chosen?.id} onSelect={setChosen} /></div>}
      {step===2 && <section className="surface stack"><h1>Checkout</h1>{cartItems.map(p=><p key={p.id}>{p.name} ? {cart[p.id]} ? {money(p.price*cart[p.id])}</p>)}<p>{paymentMode==='demo'?'This is a demo checkout. No money will be collected.':'Complete payment to confirm your order.'}</p></section>}
      <ul hidden={step!==0} className={styles.items} aria-label="Cart items" inert={busy}>
        {cartItems.map(product => {
          const href = '/customer/products/' + product.id;
          const quantity = cart[product.id];
          return <li className={styles.item} key={product.id}>
            <Link href={href} className={styles.picture} aria-label={'View ' + product.name}>
              <FurniturePhoto src={product.images[0]} alt={product.name} />
            </Link>
            <div className={styles.details}>
              <Link className="product-name" href={href}>{product.name}</Link>
              <span>{money(product.price)} each</span>
            </div>
            <div className={styles.lineEnd}>
              <strong className={styles.amount}>{money(product.price * quantity)}</strong>
            <div className={styles.actions}>
              <CartControl product={product} />
              <button className="icon-button" aria-label={'Remove ' + product.name} title="Remove from cart"
                onClick={() => changeQuantity(product, -quantity)}><Trash2 size={17} /></button>
            </div>
            </div>
          </li>;
        })}
      </ul>
      <aside className={styles.summary} aria-label="Order summary">
        {step === 1 ? <button type="button" className={styles.summaryToggle} aria-expanded={summaryOpen}
          aria-controls="cart-price-breakdown" onClick={() => setSummaryOpen(!summaryOpen)}>
          <span>Order summary</span><span>{money(total)} <ChevronDown size={18} /></span>
        </button> : <h2>Order summary</h2>}
        <div id="cart-price-breakdown" className={styles.summaryCollapse} data-open={step !== 1 || summaryOpen}
          inert={step === 1 && !summaryOpen}><div className={styles.summaryContent}>
        <dl className={styles.breakdown}>
          {cartItems.map(product => <div key={product.id}>
            <dt>{product.name} × {cart[product.id]}</dt>
            <dd>{money(product.price * cart[product.id])}</dd>
          </div>)}
          <div><dt>Subtotal before GST</dt><dd>{money(subtotal)}</dd></div>
          <div><dt>GST (18%)</dt><dd>{money(gst)}</dd></div>
        </dl>
        <div className={styles.total} aria-live="polite" aria-atomic="true">
          <span>Total</span><strong>{money(total)}</strong>
        </div>
        </div></div>
        <Notice text={error} error />
        {!signedInResolved ? <p>Loading checkout?</p> : !user ? <button className="button solid" onClick={signIn}>Sign in to continue</button> :
          step===0 ? <button className="button solid" onClick={()=>setStep(1)}>Continue to address</button> :
          step===1 ? <button className="button solid" disabled={!chosen} onClick={()=>setStep(2)}>Continue to checkout</button> :
          <div className="stack">
            <h3>Delivery details</h3>
            <p>{chosen?.firstName} {chosen?.lastName}<br />{chosen && addressText(chosen)}<br />{chosen?.phone}</p>
            <button className="text-button" disabled={busy} onClick={()=>setStep(1)}>Change address</button>
            <button className="button solid" onClick={submit} disabled={busy || paymentMode==='disabled'}>
              {busy?'Processing?':paymentMode==='demo'?'Place demo order':'Pay now'}
            </button>
          </div>}
      </aside>
    </div>
    </>}
  </section>;
}
