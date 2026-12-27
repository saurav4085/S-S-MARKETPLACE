'use client';

import { useRouter } from 'next/navigation';
import { BarChart3, ClipboardList, LayoutGrid, LogOut, ShieldCheck, Store, Truck, Users } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { sellingPrice, stageLabels } from '../../shared/catalog';
import { api, documentPayload, field, FurniturePhoto, messageOf, Modal, money, niceDate, Notice, shortOrder, type Stage, type User } from '../client';
import { Brand } from '../marketplace';
import { ListingEditor } from '../vendor-dashboard';
import { Analytics } from './analytics';

type Status = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ARCHIVED';
type Vendor = { id: string; studio: string; city: string; status: Status; blockedAt: string | null; kyc: { createdAt: string } | null;
  user: { name: string; email: string; phone: string; address: string }; _count: { products: number; orders: number } };
type Partner = { id: string; name: string; email: string; phone: string; city: string; vehicle: string; status: Status; blockedAt: string | null;
  kycType: string | null; _count: { assignments: number } };
type Product = { id: string; name: string; vendorId: string; category: string; wood: string; materials: string | null; dimensions: string; description: string;
  basePrice: number; buildDays: number; images: string[]; status: Status; updatedAt: string; vendor: { studio: string; status: Status; blockedAt: string | null } };
type Customer = { id: string; name: string; email: string; phone: string; createdAt: string; _count: { orders: number } };
type Order = { id: string; customerName: string; shippingAddress: string; stage: Stage; total: number; channel: 'WALK_IN' | 'ONLINE';
  paymentState: string; createdAt: string; vendor: { studio: string }; items: { name: string; quantity: number }[];
  assignment: { partner: { id: string; name: string; blockedAt: string | null } } | null;
  support: { id: string; type: string; message: string; status: string }[] };
type Option = { id: string; label: string };
type Page<T> = { rows: T[]; more: boolean };
const sections = [
  { id: 'analytics', name: 'Analytics', icon: BarChart3 },
  { id: 'vendors', name: 'Vendors', icon: Store },
  { id: 'products', name: 'Catalogue', icon: LayoutGrid },
  { id: 'partners', name: 'Delivery partners', icon: Truck },
  { id: 'orders', name: 'Orders & support', icon: ClipboardList },
  { id: 'customers', name: 'Customers', icon: Users }
] as const;
type Section = (typeof sections)[number]['id'];
const statusLabels: Record<Status, string> = { APPROVED: 'Approved', PENDING: 'Pending review', REJECTED: 'Changes requested', ARCHIVED: 'Archived' };

export function AdminPortal() {
  const router = useRouter();
  const [account, setAccount] = useState<User | null | undefined>(undefined);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  useEffect(() => { api<User>('me').then(setAccount).catch(() => setAccount(null)); }, []);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true); setError('');
    try {
      const user = await api<User>('auth/login', 'POST', { email: field(data, 'email').trim(), password: field(data, 'password') });
      setAccount(user);
      if (user.role !== 'ADMIN') setError('This account does not have administrator access.');
    } catch (failure) { setError(messageOf(failure)); }
    finally { setBusy(false); }
  }
  async function logout() {
    try { await api('auth/logout', 'POST'); setAccount(null); setError(''); }
    catch (failure) { setError(messageOf(failure)); }
  }
  useEffect(() => {
    if (!account || account.role === 'ADMIN') return;
    router.replace(account.role === 'VENDOR' ? '/vendor' : '/customer');
  }, [account, router]);
  return <>
    <header className="site-header"><div className="header-inner admin-header">
      <Brand linked={false} /><span className="admin-title">Marketplace admin</span>
      <div className="header-actions">
        {account?.role === 'ADMIN' && <button className="button outline" onClick={logout}><LogOut size={16} /> Sign out</button>}</div>
    </div></header>
    <main className="vendor-main">
      {account === undefined ? <p className="empty">Checking your session…</p> : account?.role === 'ADMIN' ? <>
        <Notice text={error} error /><Workspace />
      </> : <section className="treepat-admin">
        <div className="treepat-intro">
          <ShieldCheck size={28} aria-hidden="true" />
          <p className="eyebrow">Treepat admin</p>
          <h1>Marketplace operations</h1>
          <p>Review studios and listings, manage deliveries, and help customers with their orders.</p>
        </div>
        <div className="surface admin-sign-in">
        <h2>Admin sign-in</h2>
        {account && !error && <Notice text="Sign in with an administrator account to open this workspace." error />}
        <form className="stack" onSubmit={login}>
          <label>Email<input name="email" type="email" autoComplete="username" required /></label>
          <div className="password-field">
            <label>Password<input name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required /></label>
            <button className="text-button" type="button" onClick={() => setShowPassword(visible => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button>
          </div>
          <Notice text={error} error /><button className="button solid" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        </div>
      </section>}
    </main>
  </>;
}

function Workspace() {
  const [section, setSection] = useState<Section>('analytics');
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [rows, setRows] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (section === 'analytics') return;
    let current = true;
    api<Page<unknown>>('admin/records/' + section + '?page=' + page).then(result => {
      if (!current) return;
      setRows(result.rows); setMore(result.more);
      setError('');
    }).catch(failure => { if (current) setError(messageOf(failure)); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [section, page, revision]);
  const refresh = useCallback(() => { setLoading(true); setRevision(value => value + 1); }, []);
  const saved = useCallback((message: string) => { setFeedback(message); refresh(); }, [refresh]);
  function select(next: Section) {
    if (next === section) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    setSection(next); setPage(1); setLoading(true); setError(''); setFeedback('');
  }
  return <div className="dashboard admin-dashboard">
    <aside className="sidebar">
      <div className="studio-id"><span><ShieldCheck size={21} /></span><div><strong>Operations</strong><small>Treepat</small></div></div>
      <nav aria-label="Admin navigation">{sections.map(item =>
        <button key={item.id} aria-current={section === item.id ? 'page' : undefined} onClick={() => select(item.id)}><item.icon size={18} />{item.name}</button>)}</nav>
    </aside>
    <div className="dashboard-content">
      {section === 'analytics' ? <Analytics select={select} /> : <>
      <div className="collection-heading"><div><p className="eyebrow">Marketplace admin</p><h1>{sections.find(item => item.id === section)?.name}</h1></div>
      </div>
      <Notice text={error} error /><Notice text={feedback} />
      {loading ? <p className="empty">Loading records…</p> : !error && <>
        {section === 'vendors' && <Vendors rows={rows as Vendor[]} saved={saved} />}
        {section === 'partners' && <Partners rows={rows as Partner[]} saved={saved} />}
        {section === 'products' && <Products rows={rows as Product[]} saved={saved} />}
        {section === 'orders' && <Orders rows={rows as Order[]} saved={saved} />}
        {section === 'customers' && <Records rows={rows as Customer[]} empty="No customer accounts yet." render={item =>
          <><div><strong>{item.name}</strong><p className="muted">{item.email} · {item.phone}</p></div><span>{item._count.orders} orders · Joined {niceDate(item.createdAt)}</span></>} />}
        {(page > 1 || more) && <div className="button-row admin-pagination">
          <button className="button outline" disabled={page === 1} onClick={() => { setLoading(true); setPage(value => value - 1); }}>Previous</button>
          <span>Page {page}</span>
          <button className="button outline" disabled={!more} onClick={() => { setLoading(true); setPage(value => value + 1); }}>Next</button>
        </div>}
      </>}
      </>}
    </div>
  </div>;
}

function Badge({ status, blocked }: { status: Status; blocked?: string | null }) {
  return <span className={'badge ' + (blocked ? 'rejected' : status.toLowerCase())}>{blocked ? 'Blocked' : statusLabels[status]}</span>;
}
function Records<T extends { id: string }>({ rows, empty, render }: { rows: T[]; empty: string; render: (item: T) => ReactNode }) {
  return rows.length ? <div className="order-list">{rows.map(item => <article className="record admin-record" key={item.id}>{render(item)}</article>)}</div> :
    <p className="empty">{empty}</p>;
}

type Action = { label: string; path: string; payload: unknown; feedback: string; confirmation?: string };
type Saved = (message: string) => void;
function Actions({ actions, saved }: { actions: Action[]; saved: Saved }) {
  const [pending, setPending] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(action: Action) {
    setBusy(true); setError('');
    try { await api('admin/' + action.path, 'PATCH', action.payload); setPending(null); saved(action.feedback); }
    catch (failure) { setError(messageOf(failure)); }
    finally { setBusy(false); }
  }
  return <>
    <div className="button-row">{actions.map(action => <button key={action.label} className="button outline" disabled={busy}
      onClick={() => { setError(''); if (action.confirmation) setPending(action); else void run(action); }}>{action.label}</button>)}</div>
    {pending ? <Modal title={pending.label} close={() => { if (!busy) setPending(null); }}>
      <p>{pending.confirmation}</p><Notice text={error} error />
      <button className="button solid" disabled={busy} onClick={() => run(pending)}>{pending.label}</button>
    </Modal> : <Notice text={error} error />}
  </>;
}

function accountActions(kind: 'vendors' | 'partners', item: Vendor | Partner): Action[] {
  const path = kind + '/' + item.id;
  const isPartner = 'kycType' in item;
  const name = isPartner ? 'partner' : 'vendor';
  const reviewDate = !isPartner && item.kyc?.createdAt;
  const actions: Action[] = [];
  if (item.status === 'PENDING' && !item.blockedAt && (isPartner ? item.kycType : reviewDate)) {
    for (const [label, decision] of [['Approve', 'APPROVED'], ['Request changes', 'REJECTED']]) {
      actions.push({ label, path: path + '/review', payload: { decision, ...(reviewDate ? { reviewedAt: reviewDate } : {}) },
        feedback: label === 'Approve' ? 'Application approved.' : 'Application marked for changes.' });
    }
  }
  actions.push({
    label: item.blockedAt ? 'Unblock' : 'Block', path: path + '/block',
    payload: { blocked: !item.blockedAt }, feedback: item.blockedAt ? 'Account unblocked.' : 'Account blocked.',
    confirmation: item.blockedAt ? undefined : 'Block this ' + name + '? ' +
      (isPartner ? 'Reassign any open deliveries before progressing them.' : 'The studio loses access and its listings are hidden from the storefront.')
  });
  return actions;
}

function Vendors({ rows, saved }: { rows: Vendor[]; saved: Saved }) {
  return <Records rows={rows} empty="No vendors yet." render={item => <>
    <div><strong>{item.studio}</strong><p>{item.city} · {item.user.name}</p><p className="muted">{item.user.email} · {item.user.phone}</p>
      <p className="muted">{item.user.address}</p><p className="small muted">{item._count.products} listings · {item._count.orders} orders</p></div>
    <div className="admin-record-actions"><Badge status={item.status} blocked={item.blockedAt} />
      {item.kyc ? <a className="text-button" href={'/api/admin/kyc/vendors/' + item.id} download>Download KYC</a> :
        item.status === 'PENDING' && <span className="muted">Awaiting document</span>}
      <Actions actions={accountActions('vendors', item)} saved={saved} />
    </div>
  </>} />;
}

function Partners({ rows, saved }: { rows: Partner[]; saved: Saved }) {
  const [form, setForm] = useState<Partner | 'new' | null>(null);
  return <>
    <div className="section-heading"><p className="muted">Onboard partners and manage eligibility for dispatch assignments.</p>
      <button className="button solid" onClick={() => setForm('new')}>Add partner</button></div>
    <Records rows={rows} empty="No delivery partners yet." render={item => <>
      <div><strong>{item.name}</strong><p>{item.city} · {item.vehicle}</p><p className="muted">{item.email} · {item.phone} · {item._count.assignments} assignments</p></div>
      <div className="admin-record-actions"><Badge status={item.status} blocked={item.blockedAt} />
        {item.kycType && <a className="text-button" href={'/api/admin/kyc/partners/' + item.id} download>Download KYC</a>}
        {['PENDING', 'REJECTED'].includes(item.status) && !item.blockedAt && <button className="text-button" onClick={() => setForm(item)}>{item.kycType ? 'Replace KYC' : 'Upload KYC'}</button>}
        <Actions actions={accountActions('partners', item)} saved={saved} />
      </div>
    </>} />
    {form && <PartnerForm partner={form === 'new' ? null : form} close={() => setForm(null)} saved={message => { setForm(null); saved(message); }} />}
  </>;
}

function PartnerForm({ partner, close, saved }: { partner: Partner | null; close: () => void; saved: Saved }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(''); setBusy(true);
    try {
      const file = data.get('document');
      if (partner) await api('admin/partners/' + partner.id + '/kyc', 'PATCH', await documentPayload(file));
      else await api('admin/partners', 'POST', {
        name: field(data, 'name'), email: field(data, 'email').trim(), phone: field(data, 'phone'),
        city: field(data, 'city'), vehicle: field(data, 'vehicle'), document: file instanceof File && file.size ? await documentPayload(file) : undefined
      });
      saved(partner ? 'Verification document submitted.' : 'Delivery partner added for review.');
    } catch (failure) { setError(messageOf(failure)); }
    finally { setBusy(false); }
  }
  return <Modal title={partner ? 'Upload partner KYC' : 'Add delivery partner'} close={close}>
    <form className="stack" onSubmit={submit}>
      {!partner && <><label>Full name<input name="name" minLength={2} required /></label>
        <label>Email<input name="email" type="email" required /></label><label>Phone<input name="phone" type="tel" required /></label>
        <div className="form-grid"><label>City<input name="city" minLength={2} required /></label>
          <label>Vehicle<input name="vehicle" minLength={2} required /></label></div></>}
      <label>Verification document<input name="document" type="file" accept=".jpg,.jpeg,.png,.pdf" required={!!partner} /></label>
      <p className="small muted">JPEG, PNG or PDF, up to 2 MB. Required for approval.</p>
      <Notice text={error} error /><button className="button solid" disabled={busy}>{partner ? 'Submit document' : 'Add partner'}</button>
    </form>
  </Modal>;
}

async function listOptions(entity: 'vendors' | 'partners') {
  const list: Option[] = [];
  for (let page = 1; ; page++) {
    const options = await api<Page<Option>>('admin/options/' + entity + '?page=' + page);
    list.push(...options.rows);
    if (!options.more) return list;
  }
}

function Products({ rows, saved }: { rows: Product[]; saved: Saved }) {
  const [editor, setEditor] = useState<Product | 'new' | null>(null);
  const [detail, setDetail] = useState<Product | null>(null);
  const [options, setOptions] = useState<Option[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function newProduct() {
    setLoading(true); setError('');
    try {
      const vendors = await listOptions('vendors');
      if (vendors.length) { setOptions(vendors); setEditor('new'); }
      else setError('Approve an active studio before creating its listing.');
    } catch (failure) { setError(messageOf(failure)); }
    finally { setLoading(false); }
  }
  const productActions = (item: Product): Action[] => {
    const make = (label: string, status: Status, confirmation?: string) => ({
      label, path: 'products/' + item.id + '/status', payload: { status, updatedAt: item.updatedAt },
      feedback: 'Listing moved to ' + statusLabels[status].toLowerCase() + '.', confirmation
    });
    if (item.status === 'ARCHIVED') return [make('Restore to review', 'PENDING')];
    const archive = make('Archive', 'ARCHIVED', 'Archive this listing? It disappears from the storefront and remains in order history.');
    if (item.status !== 'PENDING') return [archive];
    return [
      ...(item.vendor.status === 'APPROVED' && !item.vendor.blockedAt ? [make('Approve', 'APPROVED')] : []),
      make('Request changes', 'REJECTED'), archive
    ];
  };
  return <>
    <div className="section-heading"><p className="muted">Review listings, edit product details and archive discontinued products.</p>
      <button className="button solid" disabled={loading} onClick={newProduct}>New listing</button></div>
    <Notice text={error} error />
    <Records rows={rows} empty="No listings yet." render={item => <>
      <div className="admin-product"><FurniturePhoto src={item.images[0]} alt={item.name} /><div><strong>{item.name}</strong>
        <p>{item.vendor.studio} · {item.category}</p><p className="muted">{money(sellingPrice(item.basePrice))} · {item.wood}</p></div></div>
      <div className="admin-record-actions"><Badge status={item.status} blocked={item.vendor.blockedAt} />
        <div className="button-row"><button className="text-button" onClick={() => setDetail(item)}>View details</button>
          {item.status !== 'ARCHIVED' && <button className="text-button" onClick={() => setEditor(item)}>Edit</button>}</div>
        <Actions actions={productActions(item)} saved={saved} />
      </div>
    </>} />
    {detail && <Modal title={detail.name} close={() => setDetail(null)} wide>
      <p>{detail.description}</p>
      <p className="muted">{detail.dimensions} · {detail.wood} · Build time {detail.buildDays} days</p>
      {detail.materials && <p>Additional materials: {detail.materials}</p>}
      <div className="admin-gallery">{detail.images.map((src, index) => <FurniturePhoto key={index} src={src} alt={detail.name + ', view ' + (index + 1)} />)}</div>
    </Modal>}
    {editor && <ListingEditor listing={editor === 'new' ? null : editor} close={() => setEditor(null)}
      fields={editor === 'new' && <label>Approved vendor<select name="vendorId" required>{options.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label>}
      persist={(data, form) => editor === 'new'
        ? api('admin/products', 'POST', { ...data, vendorId: field(form, 'vendorId') })
        : api('admin/products/' + editor.id, 'PATCH', { ...data, updatedAt: editor.updatedAt })}
      onSave={async () => { setEditor(null); saved('Listing saved for review.'); }} />}
  </>;
}

function Orders({ rows, saved }: { rows: Order[]; saved: Saved }) {
  const [selected, setSelected] = useState<Order | null>(null);
  const [details, setDetails] = useState<Order | null>(null);
  const [options, setOptions] = useState<Option[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function openAssignment(order: Order) {
    setBusy(true); setError('');
    try {
      const partners = await listOptions('partners');
      if (partners.length) { setOptions(partners); setSelected(order); }
      else setError('Approve an active delivery partner before assigning an order.');
    } catch (failure) { setError(messageOf(failure)); }
    finally { setBusy(false); }
  }
  async function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const partnerId = field(new FormData(event.currentTarget), 'partnerId');
    setBusy(true); setError('');
    try {
      await api('admin/orders/' + selected.id + '/assignment', 'PATCH', { partnerId });
      setSelected(null); saved('Delivery partner assigned.');
    } catch (failure) { setError(messageOf(failure)); }
    finally { setBusy(false); }
  }
  return <>
    {!selected && <Notice text={error} error />}
    <Records rows={rows} empty="No orders yet." render={item => {
      const dispatched = item.stage === 'DISPATCHED' || item.stage === 'OUT_FOR_DELIVERY';
      const active = item.assignment && !item.assignment.partner.blockedAt;
      const next = item.stage === 'DISPATCHED' ? 'OUT_FOR_DELIVERY' : 'DELIVERED';
      return <>
        <div><strong>{shortOrder(item.id)} · {item.customerName}</strong><p>{item.items.map(product => product.quantity + ' × ' + product.name).join(' · ')}</p>
          <p className="muted">{item.vendor.studio} · {niceDate(item.createdAt)} · {money(item.total)}</p>
          {item.assignment && <p className="small muted">Partner {item.assignment.partner.name}{item.assignment.partner.blockedAt ? ' (blocked)' : ''}</p>}</div>
        <div className="admin-record-actions"><span className={'badge ' + (item.paymentState === 'PENDING' ? 'pending' : 'approved')}>
          {item.paymentState === 'PENDING' ? 'Awaiting payment' : stageLabels[item.stage]}</span>
          <div className="button-row"><button className="text-button" onClick={() => setDetails(item)}>Order details{item.support.length ? ' · ' + item.support.length + ' support' : ''}</button>
            {dispatched && <button className="button outline" disabled={busy} onClick={() => openAssignment(item)}>{item.assignment ? 'Reassign' : 'Assign partner'}</button>}</div>
          {dispatched && active && <Actions actions={[{ label: next === 'DELIVERED' ? 'Mark delivered' : 'Mark out for delivery',
            path: 'orders/' + item.id + '/stage', payload: { stage: next }, feedback: 'Delivery milestone saved.' }]} saved={saved} />}
        </div>
      </>;
    }} />
    {selected && <Modal title={'Assign ' + shortOrder(selected.id)} close={() => { setSelected(null); setError(''); }}>
      <p className="muted">{selected.shippingAddress}</p>
      <form className="stack" onSubmit={assign}>
        <label>Delivery partner<select name="partnerId" defaultValue={selected.assignment?.partner.id}>{options.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label>
        <Notice text={error} error /><button className="button solid" disabled={busy}>Save assignment</button>
      </form>
    </Modal>}
    {details && <Modal title={'Order ' + shortOrder(details.id)} close={() => setDetails(null)}>
      <p>{details.customerName} · {details.shippingAddress}</p>
      <p className="muted">{details.channel === 'WALK_IN' ? 'Walk-in' : 'Online'} · {stageLabels[details.stage]} · {money(details.total)}</p>
      <h3>Support requests</h3>{!details.support.length && <p className="muted">No requests for this order.</p>}
      {details.support.map(request => <div className="support-box" key={request.id}>
        <strong>{request.type}</strong> <span className="badge">{request.status.replaceAll('_', ' ')}</span><p>{request.message}</p>
        {request.status !== 'CLOSED' && <Actions actions={[
          ...(request.status === 'OPEN' ? [{ label: 'Start review', path: 'support/' + request.id, payload: { status: 'IN_REVIEW' }, feedback: 'Support request in review.' }] : []),
          { label: 'Close request', path: 'support/' + request.id, payload: { status: 'CLOSED' }, feedback: 'Support request closed.' }
        ]} saved={message => { setDetails(null); saved(message); }} />}
      </div>)}
    </Modal>}
  </>;
}
