'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, Pencil, ShoppingBag, Trash2 } from 'lucide-react';
import { useContext, useState, type FormEvent } from 'react';
import { api, field, FurniturePhoto, messageOf, Modal, money, Notice, type Order } from '../../client';
import { pay } from '../../checkout';
import { CartControl, StorefrontContext } from '../storefront';
import styles from './cart.module.css';

export default function CartPage() {
  const { cart, cartItems, changeQuantity, user, signedInResolved, signIn, paymentMode, completeCheckout } = useContext(StorefrontContext)!;
  const [requestId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [delivery, setDelivery] = useState<{ phone: string; address: string } | null>(null);
  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState('');
  const phone = delivery?.phone ?? user?.phone ?? '';
  const address = delivery?.address ?? user?.address ?? '';
  const count = cartItems.reduce((sum, item) => sum + cart[item.id], 0);
  const total = cartItems.reduce((sum, item) => sum + item.price * cart[item.id], 0);

  function saveDelivery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const phone = field(form, 'phone').trim();
    const address = field(form, 'address').trim();
    if (!/^\+?[0-9 ()-]{8,20}$/.test(phone) || phone.replace(/\D/g, '').length < 8) {
      return setEditError('Enter a valid contact number with at least 8 digits.');
    }
    if (address.length < 8) return setEditError('Enter an address with at least 8 characters.');
    setDelivery({ phone, address });
    setEditing(false);
    setError('');
  }

  async function submit() {
    if (busy || !user) return;
    setBusy(true);
    setError('');
    try {
      const order = await api<Order>('orders', 'POST', {
        requestId, customerName: user.name, customerPhone: phone, shippingAddress: address,
        items: cartItems.map(product => ({ productId: product.id, quantity: cart[product.id] }))
      });
      try {
        await pay(order);
        completeCheckout(paymentMode === 'demo' ? 'Demo order placed. No payment was collected.' : 'Test payment recorded.');
      } catch (failure) { completeCheckout('Order saved. ' + messageOf(failure)); }
    } catch (failure) {
      setError(messageOf(failure));
      setBusy(false);
    }
  }

  if (!count) return <section className={'account-main ' + styles.empty}>
    <ShoppingBag size={44} strokeWidth={1.4} />
    <h1>Your cart is empty</h1>
    <Link className="button solid" href="/customer/browse">Browse products <ArrowRight size={17} /></Link>
  </section>;

  return <section className="account-main">
    <div className="collection-heading">
      <h1>Your cart</h1>
      <Link className="browse-all" href="/customer/browse"><ArrowLeft size={17} /> Continue shopping</Link>
    </div>
    <div className={styles.layout}>
      <ul className={styles.items} aria-label="Cart items" inert={busy}>
        {cartItems.map(product => {
          const href = '/customer/products/' + product.id;
          const quantity = cart[product.id];
          return <li className={styles.item} key={product.id}>
            <Link href={href} className={styles.picture} aria-label={'View ' + product.name}>
              <FurniturePhoto src={product.images[0]} alt={product.name} />
            </Link>
            <div className={styles.details}>
              <Link className="product-name" href={href}>{product.name}</Link>
              <p>{product.vendor.studio} · {product.wood}</p>
              <span>{money(product.price)} each</span>
            </div>
            <div className={styles.actions}>
              <CartControl product={product} />
              <button className="icon-button" aria-label={'Remove ' + product.name} title="Remove from cart"
                onClick={() => changeQuantity(product, -quantity)}><Trash2 size={17} /></button>
            </div>
            <strong className={styles.amount}>{money(product.price * quantity)}</strong>
          </li>;
        })}
      </ul>
      <aside className={styles.summary} aria-label="Order summary">
        <h2>Order summary</h2>
        <div className={styles.total} aria-live="polite" aria-atomic="true">
          <span>Total ({count} {count === 1 ? 'item' : 'items'})</span><strong>{money(total)}</strong>
        </div>
        {!signedInResolved ? <span role="status">Loading checkout…</span> : !user ?
          <button className="button solid" onClick={signIn}>Sign in to check out <ArrowRight size={17} /></button> :
          <div className="stack" aria-busy={busy}>
            <div className={styles.deliveryHeading}>
              <h3>Delivery details</h3>
              <button className={styles.edit} disabled={busy} aria-haspopup="dialog"
                onClick={() => { setEditError(''); setEditing(true); }}>
                <Pencil size={15} aria-hidden="true" /> Edit
              </button>
            </div>
            <dl className={styles.delivery} aria-live="polite">
              <dt>Name</dt><dd>{user.name}</dd>
              <dt>Contact number</dt><dd>{phone}</dd>
              <dt>Delivery address</dt><dd>{address}</dd>
            </dl>
            <Notice text={error} error />
            <button className="button solid" onClick={submit} disabled={busy || paymentMode === 'disabled'}>
              {busy ? 'Processing…' : paymentMode === 'demo' ? 'Place demo order' : paymentMode === 'razorpay' ? 'Pay with Razorpay test checkout' : 'Checkout unavailable'}
            </button>
          </div>}
      </aside>
    </div>
    {editing && user && <Modal title="Edit delivery details" close={() => setEditing(false)}>
      <p className="muted small">Changes apply to this order only.</p>
      <form className="stack" onSubmit={saveDelivery}>
        <label>Contact number<input name="phone" type="tel" autoComplete="tel" defaultValue={phone} required maxLength={21} /></label>
        <label>Delivery address<textarea name="address" autoComplete="street-address" defaultValue={address}
          required minLength={8} maxLength={400} rows={3} /></label>
        <Notice text={editError} error />
        <div className="button-row">
          <button className="button solid">Save changes</button>
          <button className="button outline" type="button" onClick={() => setEditing(false)}>Cancel</button>
        </div>
      </form>
    </Modal>}
  </section>;
}
