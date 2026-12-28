'use client';

import { BarChart3, ClipboardList, Hammer, LayoutGrid, PackageOpen, Plus, ShieldCheck, Store } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { categories, sellingPrice, stageLabels, stages } from '../shared/catalog';
import { api, documentPayload, field, FurniturePhoto, messageOf, Modal, money, niceDate, Notice, shortOrder, type Order, type Stage, type User } from './client';
import { OrderSummary, OrderTimeline } from './orders';
import { Dropdown } from './dropdown';

type Status = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ARCHIVED';
type Listing = { id: string; name: string; category: string; description: string; wood: string; materials: string | null; dimensions: string;
  basePrice: number; buildDays: number; images: string[]; status: Status };
type Dashboard = {
  vendor: { id: string; studio: string; city: string; status: Status; kyc: { createdAt: string } | null };
  products: Listing[]; orders: Order[]; metrics: { gross: number; orders: number; active: number };
};
const tabs = [{ label: 'Overview', icon: BarChart3 }, { label: 'Listings', icon: LayoutGrid }, { label: 'Orders', icon: ClipboardList }, { label: 'Verification', icon: ShieldCheck }] as const;
export type VendorTab = (typeof tabs)[number]['label'];
const statuses = { PENDING: 'Pending review', APPROVED: 'Approved', REJECTED: 'Changes requested', ARCHIVED: 'Archived' };
const buildActions: Partial<Record<Stage, string>> = {
  BUILDING: 'Start build', BUILT: 'Complete build', READY: 'Mark ready for dispatch', DISPATCHED: 'Mark dispatched'
};

export function VendorDashboard({ user, tab, setTab, onCatalogueChange }: {
  user: User; tab: VendorTab; setTab: (tab: VendorTab) => void; onCatalogueChange: () => Promise<void>;
}) {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  useEffect(() => { setFeedback(''); }, [tab]);
  const [editor, setEditor] = useState<Listing | 'new' | null>(null);
  const [archive, setArchive] = useState<Listing | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState('');
  const [booking, setBooking] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [orderError, setOrderError] = useState('');
  const order = data?.orders.find(item => item.id === selected);
  const load = useCallback(async () => {
    try { setData(await api<Dashboard>('vendor')); setError(''); }
    catch (failure) { setError(messageOf(failure)); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const studio = data?.vendor;
  const approved = studio?.status === 'APPROVED';
  const available = data?.products.filter(product => product.status === 'APPROVED') ?? [];
  const next = order ? stages[stages.indexOf(order.stage) + 1] : undefined;

  async function catalogueChanged(message: string) {
    setEditor(null); setArchive(null); setFeedback(message);
    await Promise.all([load(), onCatalogueChange()]);
  }
  async function archiveListing() {
    if (!archive) return;
    setArchiving(true); setArchiveError('');
    try {
      await api('vendor/products/' + archive.id + '/archive', 'POST');
      await catalogueChanged('Listing archived.');
    } catch (failure) { setArchiveError(messageOf(failure)); }
    finally { setArchiving(false); }
  }
  async function move(stage: Stage) {
    if (!order) return;
    setUpdating(true); setOrderError('');
    try {
      await api('vendor/orders/' + order.id + '/stage', 'PATCH', { stage });
      await load();
    } catch (failure) { setOrderError(messageOf(failure)); }
    finally { setUpdating(false); }
  }
  if (!data || !studio) return <div className="empty">{error ? <><Notice text={error} error /><button className="button outline" onClick={load}>Retry</button></> : 'Loading your studio…'}</div>;

  return <div className="dashboard">
    <aside className="sidebar">
      <div className="studio-id"><span><Store size={21} /></span><div><strong>{studio.studio}</strong><small>{studio.city}</small></div></div>
      <nav aria-label="Vendor navigation">{tabs.map(item => <button key={item.label} aria-current={tab === item.label ? 'page' : undefined} onClick={() => setTab(item.label)}>
        <item.icon size={19} />{item.label}
      </button>)}</nav>
    </aside>
    <div className="dashboard-content">
      <div className="collection-heading">
        <div><p className="eyebrow">Studio workspace</p><h1>{tab === 'Overview' ? 'Studio overview' : tab}</h1></div>
      </div>
      <Notice text={feedback} /><Notice text={error} error />
      {!approved && tab !== 'Verification' && <p className="notice">Complete studio verification before listing products or booking orders. <button onClick={() => setTab('Verification')} className="text-button">Open verification</button></p>}
      {tab === 'Overview' && <>
        <p className="muted">Welcome, {user.name.split(' ')[0]}.</p>
        <div className="metric-grid">
          <div className="metric"><BarChart3 size={21} /><span>Gross order value</span><strong>{money(data.metrics.gross)}</strong></div>
          <div className="metric"><ClipboardList size={21} /><span>Confirmed orders</span><strong>{data.metrics.orders}</strong></div>
          <div className="metric"><Hammer size={21} /><span>In progress</span><strong>{data.metrics.active}</strong></div>
        </div>
        <div className="section-heading"><h2>Recent orders</h2><button className="text-button" onClick={() => setTab('Orders')}>View all orders</button></div>
        <VendorOrders orders={data.orders.slice(0, 4)} open={id => { setOrderError(''); setSelected(id); }} />
      </>}
      {tab === 'Listings' && <>
        <div className="section-heading"><p className="muted">New and edited listings go through approval before appearing in the shop.</p><button className="button solid" disabled={!approved} onClick={() => setEditor('new')}><Plus size={17} /> New listing</button></div>
        {data.products.length === 0 && <p className="empty">No listings yet.</p>}
        <div className="order-list">{data.products.map(product => <article className="record listing-record" key={product.id}>
          <FurniturePhoto src={product.images[0]} alt={product.name} />
          <div><strong>{product.name}</strong><p className="muted small">{product.category} · {money(sellingPrice(product.basePrice))}</p></div>
          <span className={'badge ' + product.status.toLowerCase()}>{statuses[product.status]}</span>
          {product.status !== 'ARCHIVED' && <div className="button-row"><button className="button outline" disabled={!approved} onClick={() => setEditor(product)}>Edit</button>
            <button className="text-button" disabled={!approved} onClick={() => { setArchiveError(''); setArchive(product); }}>Archive</button></div>}
        </article>)}</div>
      </>}
      {tab === 'Orders' && <>
        <div className="section-heading"><p className="muted">Manage online orders and record sales made at your studio.</p><button className="button solid" disabled={!approved || !available.length} onClick={() => setBooking(true)}><Plus size={17} /> Walk-in booking</button></div>
        <VendorOrders orders={data.orders} open={id => { setOrderError(''); setSelected(id); }} />
      </>}
      {tab === 'Verification' && <Verification vendor={studio} onSave={load} />}
    </div>
    {editor && <ListingEditor listing={editor === 'new' ? null : editor} close={() => setEditor(null)} onSave={() => catalogueChanged('Listing submitted for review.')} />}
    {archive && <Modal title="Archive listing?" close={() => { if (!archiving) setArchive(null); }}>
      <p>{archive.name} will be removed from the shop. Existing orders keep their item details.</p>
      <Notice text={archiveError} error />
      <button className="button solid" disabled={archiving} onClick={archiveListing}>Archive listing</button>
    </Modal>}
    {booking && <Booking products={available} close={() => setBooking(false)} saved={async () => {
      setBooking(false); setFeedback('Walk-in order recorded.'); await load();
    }} />}
    {order && <Modal title={'Order ' + shortOrder(order.id)} close={() => setSelected(null)}>
      <OrderSummary order={order} />
      <dl className="facts"><dt>Customer</dt><dd>{order.customerName}</dd><dt>Phone</dt><dd>{order.customerPhone}</dd><dt>Address</dt><dd>{order.shippingAddress}</dd><dt>Sale channel</dt><dd>{order.channel === 'WALK_IN' ? 'Walk-in' : 'Online'}</dd><dt>Order total</dt><dd>{money(order.total)}</dd></dl>
      {order.channel === 'WALK_IN' && <p className="small">Share this booking code with the customer so they can track the order. <code className="booking-code">{order.id}</code></p>}
      <h3>Build and delivery history</h3><OrderTimeline order={order} />
      {next && buildActions[next] && <button className="button solid" disabled={!approved || updating} onClick={() => move(next)}>{buildActions[next]}</button>}
      {order.stage === 'DISPATCHED' && <p className="muted">Delivery operations will record the next milestone.</p>}
      <Notice text={orderError} error />
    </Modal>}
  </div>;
}

function VendorOrders({ orders, open }: { orders: Order[]; open: (id: string) => void }) {
  return orders.length ? <div className="order-list">{orders.map(order => <article className="record order-record" key={order.id}>
    <OrderSummary order={order} /><div className="order-right"><span className="badge approved">{stageLabels[order.stage]}</span><strong>{money(order.total)}</strong></div>
    <button className="button outline" onClick={() => open(order.id)}>View order</button>
  </article>)}</div> : <div className="empty"><PackageOpen size={28} /><p>No orders to show.</p></div>;
}

function Verification({ vendor, onSave }: { vendor: Dashboard['vendor']; onSave: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = new FormData(event.currentTarget).get('document');
    setError(''); setBusy(true);
    try {
      await api('vendor/kyc', 'POST', await documentPayload(file));
      await onSave();
    } catch (failure) { setError(messageOf(failure)); }
    finally { setBusy(false); }
  }
  return <section className="surface">
    <div className="section-heading"><h2>Studio identity</h2><span className={'badge ' + vendor.status.toLowerCase()}>{statuses[vendor.status]}</span></div>
    <p>{vendor.studio} · {vendor.city}</p>
    {vendor.kyc && <p className="muted">Document submitted on {niceDate(vendor.kyc.createdAt)}.</p>}
    {['PENDING', 'REJECTED'].includes(vendor.status) && <form className="stack" onSubmit={submit}>
      <label>Business verification document<input type="file" name="document" accept=".jpg,.jpeg,.png,.pdf" required /></label>
      <small className="muted">JPEG, PNG or PDF, up to 2 MB. Use sample documents in the local demo.</small>
      <Notice text={error} error /><button className="button solid" disabled={busy}>{busy ? 'Uploading…' : vendor.kyc ? 'Replace document' : 'Submit document'}</button>
    </form>}
  </section>;
}

type ListingInput = Omit<Listing, 'id' | 'status'>;

export function ListingEditor({ listing, close, onSave, fields, persist }: {
  listing: Listing | null; close: () => void; onSave: () => Promise<void>;
  fields?: ReactNode; persist?: (data: ListingInput, form: FormData) => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [base, setBase] = useState(listing ? String(listing.basePrice / 100) : '');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = {
      name: field(form, 'name'), category: field(form, 'category'), wood: field(form, 'wood'), dimensions: field(form, 'dimensions'),
      materials: field(form, 'materials').trim() || null,
      description: field(form, 'description'), buildDays: Number(field(form, 'buildDays')), basePrice: Math.round(Number(base) * 100),
      images: field(form, 'images').split(/\r?\n/).map(value => value.trim()).filter(Boolean)
    };
    setBusy(true); setError('');
    try {
      if (persist) await persist(data, form);
      else await api(listing ? 'vendor/products/' + listing.id : 'vendor/products', listing ? 'PATCH' : 'POST', data);
      await onSave();
    } catch (failure) { setError(messageOf(failure)); }
    finally { setBusy(false); }
  }
  return <Modal title={listing ? 'Edit listing' : 'New listing'} close={close} wide>
    <form className="stack" onSubmit={submit}>
      {fields}
      <div className="form-grid">
        <label>Product name<input name="name" defaultValue={listing?.name} required minLength={2} /></label>
        <Dropdown label="Category" name="category" defaultValue={listing?.category}
          options={categories.map(category => ({ id: category, label: category }))} />
        <label>Wood or material<input name="wood" defaultValue={listing?.wood} required minLength={2} /></label>
        <label>Dimensions<input name="dimensions" placeholder="Width × depth × height, in cm" defaultValue={listing?.dimensions} required minLength={2} /></label>
        <label>Base price (₹)<input type="number" min="1" max="80000" step=".01" value={base} onChange={event => setBase(event.target.value)} required /></label>
        <label>Build time (days)<input type="number" name="buildDays" defaultValue={listing?.buildDays ?? 14} min="1" max="180" required /></label>
      </div>
      <p className="muted small">Customer price with 20% markup: {money(sellingPrice(Math.round(Number(base || 0) * 100)))}</p>
      <label>Additional materials (optional)<input name="materials" defaultValue={listing?.materials ?? ''} maxLength={500} placeholder="e.g. Linen upholstery, brass fittings" /></label>
      <label>Description<textarea name="description" defaultValue={listing?.description} minLength={10} maxLength={2000} required /></label>
      <label>Product photo URLs<textarea name="images" placeholder="One HTTPS image URL per line, in viewing order" defaultValue={listing?.images.join('\n')} /></label>
      <Notice text={error} error /><button className="button solid" disabled={busy}>Submit for approval</button>
    </form>
  </Modal>;
}

function Booking({ products, close, saved }: { products: Listing[]; close: () => void; saved: () => Promise<void> }) {
  const [requestId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError('');
    try {
      await api('vendor/bookings', 'POST', {
        requestId, customerName: field(form, 'name'), customerPhone: field(form, 'phone'), shippingAddress: field(form, 'address'),
        items: [{ productId: field(form, 'product'), quantity: Number(field(form, 'quantity')) }]
      });
      await saved();
    } catch (failure) { setError(messageOf(failure)); }
    finally { setBusy(false); }
  }
  return <Modal title="Walk-in booking" close={close}>
    <p className="muted">Use this form for an order paid at the studio.</p>
    <form className="stack" onSubmit={submit}>
      <Dropdown label="Product" name="product" options={products.map(product => ({
        id: product.id, label: product.name + ' · ' + money(sellingPrice(product.basePrice))
      }))} />
      <label>Quantity<input type="number" name="quantity" min="1" max="20" defaultValue="1" required /></label>
      <label>Customer name<input name="name" required /></label>
      <label>Customer mobile number<input type="tel" name="phone" required /></label>
      <label>Delivery address<textarea name="address" minLength={8} maxLength={400} required /></label>
      <Notice text={error} error /><button className="button solid" disabled={busy}>Record paid walk-in order</button>
    </form>
  </Modal>;
}
