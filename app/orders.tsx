'use client';

import { CircleCheck, Package } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { stageLabels } from '../shared/catalog';
import { api, field, messageOf, Modal, money, niceDate, Notice, shortOrder, StarRating, type Order, type PaymentMode } from './client';
import { pay } from './checkout';
import { Dropdown } from './dropdown';

export function OrderSummary({ order }: { order: Order }) {
  return <div>
    <p className="order-products">{order.items.map(item => item.quantity + ' × ' + item.name).join(' · ')}</p>
    <p className="muted small">{shortOrder(order.id)} · {niceDate(order.createdAt)}</p>
  </div>;
}

export function OrderTimeline({ order }: { order: Order }) {
  return <ol className="timeline" aria-label="Order tracking history">
    {order.events.map(event => <li key={event.stage}><CircleCheck size={17} /><span>{stageLabels[event.stage]}</span><time dateTime={event.createdAt}>{niceDate(event.createdAt)}</time></li>)}
  </ol>;
}

export function CustomerOrders({ onBrowse, message, mode }: { onBrowse: () => void; message: string; mode: PaymentMode }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [feedback, setFeedback] = useState(message);
  const [paying, setPaying] = useState(false);
  const order = orders.find(item => item.id === selected);

  const load = useCallback(async () => {
    try { setOrders(await api<Order[]>('orders')); setError(''); }
    catch (failure) { setError(messageOf(failure)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function retry(order: Order) {
    setPaying(true); setError('');
    try { await pay(order); setFeedback(mode === 'demo' ? 'Demo payment recorded.' : 'Test payment recorded.'); await load(); }
    catch (failure) { setError(messageOf(failure)); }
    finally { setPaying(false); }
  }
  return <section className="account-main">
    <div className="collection-heading"><h1>My orders</h1></div>
    <Notice text={feedback} /><Notice text={error} error />
    {loading ? <p className="empty">Loading orders…</p> : !orders.length && !error ? <div className="empty"><Package size={32} /><p>You haven’t placed an order yet.</p><button className="button solid" onClick={onBrowse}>Browse the collection</button></div> :
      <div className="order-list">{orders.map(item => <article className="record order-record" key={item.id}>
        <OrderSummary order={item} />
        <div className="order-right"><span className={'badge ' + (item.paymentState === 'PENDING' ? 'pending' : 'approved')}>{item.paymentState === 'PENDING' ? 'Awaiting payment' : stageLabels[item.stage]}</span><strong>{money(item.total)}</strong></div>
        <div className="button-row">
          <button className="button outline" onClick={() => setSelected(item.id)}>View order</button>
          {item.paymentState === 'PENDING' && mode !== 'disabled' && <button className="button solid" disabled={paying} onClick={() => retry(item)}>Continue payment</button>}
        </div>
      </article>)}</div>}
    {order && <CustomerOrderDetails key={order.id} order={order} close={() => setSelected(null)} refresh={load} />}
  </section>;
}

function CustomerOrderDetails({ order, close, refresh }: { order: Order; close: () => void; refresh: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  async function submit(path: string, data: object, success: string) {
    setBusy(true); setStatus('');
    try {
      await api('orders/' + order.id + '/' + path, 'POST', data);
      await refresh(); setError(false); setStatus(success);
      if (path === 'support') setShowSupport(false);
    } catch (failure) { setError(true); setStatus(messageOf(failure)); }
    finally { setBusy(false); }
  }
  function support(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void submit('support', { type: field(data, 'type'), message: field(data, 'message') }, 'Your support request was submitted.');
  }
  return <Modal title={'Order ' + shortOrder(order.id)} close={close}>
    <p className="muted">{order.vendor.studio}</p>
    <div className="detail-lines">{order.items.map(item => <div key={item.id}><span>{item.quantity} × {item.name}</span><strong>{money(item.unitPrice * item.quantity)}</strong></div>)}</div>
    <div className="cart-total"><span>Total</span><strong>{money(order.total)}</strong></div>
    <p className="small muted">{order.shippingAddress}</p>
    <h3>Tracking history</h3>
    <OrderTimeline order={order} />
    {order.paymentState === 'PENDING' && <p className="muted">Production starts once payment is confirmed.</p>}
    {order.stage === 'DELIVERED' && <form className="review-form" onSubmit={event => {
      event.preventDefault();
      void submit('review', { score: Number(field(new FormData(event.currentTarget), 'score')) }, 'Studio rating saved.');
    }}><StarRating label="Studio rating" initial={order.review?.score} />
      <button className="button outline" disabled={busy}>Save rating</button></form>}
    <div className="support-box">
      <h3>Order support</h3>
      {order.support.map(request => <div className="support-request" key={request.id}><span className="badge pending">{request.status}</span><strong>{request.type}</strong><p>{request.message}</p></div>)}
      {showSupport ? <form className="stack" onSubmit={support}>
        <Dropdown label="Request type" name="type" options={[
          { id: 'HELP', label: 'Order question' },
          ...(order.stage === 'DELIVERED' ? [{ id: 'RETURN', label: 'Return request' }] : []),
          ...(order.paymentState !== 'PENDING' ? [{ id: 'REFUND', label: 'Refund request' }] : [])
        ]} />
        <label>How can we help?<textarea name="message" required minLength={10} maxLength={1000} /></label>
        <div className="button-row"><button className="button solid" disabled={busy}>Submit request</button><button type="button" className="button outline" onClick={() => setShowSupport(false)}>Cancel</button></div>
      </form> : <button className="button outline" onClick={() => setShowSupport(true)}>Request help</button>}
    </div>
    <Notice text={status} error={error} />
  </Modal>;
}
