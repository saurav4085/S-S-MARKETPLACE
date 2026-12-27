'use client';

import { useEffect, useState, type PointerEvent } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, Download, IndianRupee, Package, ShoppingBag, Wallet } from 'lucide-react';
import { periods, totals, type Channel, type Day, type Period, type Sales, type SalesReport } from '../../shared/analytics';
import { stages, stageLabels } from '../../shared/catalog';
import { api, messageOf, money, Notice } from '../client';
import styles from './analytics.module.css';

const metrics = [
  { key: 'gross', name: 'Gross sales', icon: IndianRupee },
  { key: 'orders', name: 'Orders', icon: ShoppingBag },
  { key: 'average', name: 'Avg. order value', icon: Wallet },
  { key: 'units', name: 'Units sold', icon: Package }
] as const;
type Metric = (typeof metrics)[number]['key'];
const value = (row: Sales, key: Metric) => key === 'average' ? row.orders ? Math.round(row.gross / row.orders) : 0 : row[key];
const format = (amount: number, key: Metric) => key === 'gross' || key === 'average' ? money(amount) : amount.toLocaleString('en-IN');
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const date = (iso: string) => dateFormat.format(new Date(iso));
const percent = (n: number, total: number) => total ? Math.round(1000 * n / total) / 10 : 0;
const periodLabel = (days: Period) => days === 84 ? 'Last 12 weeks' : 'Last ' + days + ' days';
type SelectSection = (section: 'vendors' | 'products' | 'partners' | 'orders' | 'customers') => void;

function download(report: SalesReport) {
  const lines = ['Date (IST),Period,Channel,Gross sales (INR),Orders,Average order value (INR),Units sold'];
  report.daily.forEach((row, i) => lines.push([
    row.date, i < report.period ? 'Previous' : 'Selected', report.channel,
    (row.gross / 100).toFixed(2), row.orders, row.orders ? (value(row, 'average') / 100).toFixed(2) : '', row.units
  ].join(',')));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  link.download = 'treepat-sales-' + report.channel + '-' + report.period + 'd-' + report.daily.at(-1)!.date + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function useReport<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setError('');
    api<T>(path).then(result => { if (active) setData(result); })
      .catch(reason => { if (active) setError(messageOf(reason)); });
    return () => { active = false; };
  }, [path, attempt]);
  const failure = error && <div><Notice error text={error} />
    <button className="button outline" onClick={() => setAttempt(n => n + 1)}>Retry</button></div>;
  return { data, failure };
}

export function Analytics({ select }: { select: SelectSection }) {
  const [period, setPeriod] = useState<Period>(84);
  const [channel, setChannel] = useState<Channel>('ALL');
  const [metric, setMetric] = useState<Metric>('gross');
  const { data, failure } = useReport<SalesReport>('admin/analytics?period=' + period + '&channel=' + channel);
  const loading = data?.period !== period || data.channel !== channel;
  return <div className={styles.analytics}>
    <div className={styles.toolbar}>
      <h1>Analytics</h1>
      <div className={styles.controls}>
        <label>
          <select aria-label="Sales channel" value={channel} onChange={e => setChannel(e.target.value as Channel)}>
            <option value="ALL">All channels</option><option value="ONLINE">Online</option><option value="WALK_IN">Walk-in</option>
          </select><ChevronDown size={15} />
        </label>
        <label>
          <CalendarDays size={16} />
          <select aria-label="Date range" value={period} onChange={e => setPeriod(Number(e.target.value) as Period)}>
            {periods.map(n => <option key={n} value={n}>{periodLabel(n)}</option>)}
          </select><ChevronDown size={15} />
        </label>
        <button className="button solid" disabled={loading || !!failure} onClick={() => data && download(data)}
          aria-label="Export daily sales as CSV" title="Export daily sales as CSV"><Download size={16} /><span>Export CSV</span></button>
      </div>
    </div>
    {failure || <div className={styles.report} aria-busy={loading}>
      {data ? <SalesPanels data={data} metric={metric} setMetric={setMetric} /> :
        <p className={styles.loading} role="status">Loading sales data…</p>}
    </div>}
    <Operations select={select} />
  </div>;
}

function SalesPanels({ data, metric, setMetric }: { data: SalesReport; metric: Metric; setMetric: (metric: Metric) => void }) {
  const current = data.daily.slice(data.period);
  const previous = data.daily.slice(0, data.period);
  const sales = totals(current);
  const prior = totals(previous);
  return <>
    <p className={styles.caption}>
      {date(current[0].date)} – {date(current.at(-1)!.date)} {current.at(-1)!.date.slice(0, 4)} · Confirmed orders by booking date, IST · Compared with the previous {data.period === 84 ? '12 weeks' : data.period + ' days'}
    </p>
    <div className={styles.metrics} role="group" aria-label="Choose a metric to chart">
      {metrics.map(({ key, name, icon: Icon }) => {
        const number = value(sales, key);
        const before = value(prior, key);
        const change = percent(number - before, before);
        return <button key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}>
          <span>{name}<Icon size={17} /></span>
          <strong>{key === 'average' && !sales.orders ? '—' : format(number, key)}</strong>
          <small>
            {before > 0 && change !== 0 && (key !== 'average' || sales.orders > 0) && <b data-down={change < 0}>
              {change < 0 ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}
              {change > 0 ? '+' : ''}{change}%</b>}
            {key === 'average' && !prior.orders ? 'No prior orders' : 'Prev. ' + format(before, key)}
          </small>
        </button>;
      })}
    </div>
    <div className={styles.charts}>
      <Trend key={metric + data.period + data.channel} current={current} previous={previous} metric={metric} />
      <CategoryChart data={data} total={sales.gross} />
    </div>
    <Rankings data={data} total={sales.gross} />
    <div className={styles.split}>
      <section className={styles.panel}>
        <h2>Order progress</h2>
        <p className={styles.caption}>{sales.orders ? percent(data.stages.DELIVERED ?? 0, sales.orders) + '% delivered' : 'No confirmed orders'}</p>
        {stages.map(stage => {
          const count = data.stages[stage] ?? 0;
          return <div className={styles.bar} key={stage}>
            <span>{stageLabels[stage]}</span><div><i style={{ width: percent(count, sales.orders) + '%' }} /></div><b>{count}</b>
          </div>;
        })}
      </section>
      <section className={styles.panel}>
        <h2>Sales by channel</h2>
        {(['ONLINE', 'WALK_IN'] as const).filter(key => data.channel === 'ALL' || data.channel === key).map(key => {
          const row = data.channels[key];
          return <div className={styles.channel} key={key}>
            <div><strong>{key === 'ONLINE' ? 'Online' : 'Walk-in'}</strong><strong>{money(row.gross)}</strong></div>
            <div className={styles.track}><i style={{ width: percent(row.gross, sales.gross) + '%' }} /></div>
            <div><span>{row.orders} {row.orders === 1 ? 'order' : 'orders'} · {row.units} {row.units === 1 ? 'unit' : 'units'}</span><span>{percent(row.gross, sales.gross)}% of sales</span></div>
          </div>;
        })}
      </section>
    </div>
  </>;
}

function buckets(days: Day[], metric: Metric) {
  const size = days.length === 84 ? 7 : 1;
  return Array.from({ length: days.length / size }, (_, i) => {
    const rows = days.slice(i * size, (i + 1) * size);
    const label = date(rows[0].date);
    const sum = totals(rows);
    const amount = value(sum, metric);
    const missing = metric === 'average' && !sum.orders;
    return { label, range: size === 1 ? label : label + ' – ' + date(rows.at(-1)!.date),
      value: amount, missing, display: missing ? 'No orders' : format(amount, metric) };
  });
}

function Trend({ current, previous, metric }: { current: Day[]; previous: Day[]; metric: Metric }) {
  const [index, setIndex] = useState<number | null>(null);
  const points = buckets(current, metric);
  const prior = buckets(previous, metric);
  const last = points.length - 1;
  const peak = Math.max(...points.concat(prior).map(point => point.value));
  const price = metric === 'gross' || metric === 'average';
  const step = Math.max(1, Math.ceil(peak / (price ? 400 : 4))) * (price ? 100 : 1);
  const x = (i: number) => i / last * 600;
  const y = (amount: number) => 200 - amount / (4 * step) * 200;
  const line = (series: typeof points) => series.map((item, i) => {
    if (item.missing) return '';
    if (!i || series[i - 1].missing) return 'M' + x(i) + ' ' + y(item.value);
    const mid = x(i - .5);
    return 'C' + mid + ' ' + y(series[i - 1].value) + ' ' + mid + ' ' + y(item.value) + ' ' + x(i) + ' ' + y(item.value);
  }).join(' ');
  const selected = index ?? last;
  const title = metrics.find(item => item.key === metric)!.name;
  function inspect(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    setIndex(Math.max(0, Math.min(last, Math.round((e.clientX - rect.left) * last / rect.width))));
  }
  return <section className={styles.panel}>
    <h2>{title} trend</h2>
    <div className={styles.legend}><span>{current.length === 84 ? 'Weekly' : 'Daily'}</span><span>Previous period</span></div>
    {!peak ? <div className={styles.noData}>No confirmed orders in either period.</div> :
      <div className={styles.chart}>
        <div className={styles.axis}>{[4, 3, 2, 1, 0].map(n => <span key={n}>{format(n * step, metric)}</span>)}</div>
        <div className={styles.plot} role="slider" tabIndex={0} aria-label={title + ' by ' + (current.length === 84 ? 'week' : 'day')}
          aria-valuemin={1} aria-valuemax={points.length} aria-valuenow={selected + 1}
          aria-valuetext={points[selected].range + ', ' + points[selected].display + ', previous ' + prior[selected].display}
          onPointerMove={inspect} onPointerDown={inspect}
          onPointerLeave={e => { if (e.pointerType === 'mouse') setIndex(null); }}
          onFocus={() => setIndex(i => i ?? last)} onBlur={() => setIndex(null)}
          onKeyDown={e => {
            if (e.key === 'Escape') return setIndex(null);
            if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
            e.preventDefault();
            const next = selected + (e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1);
            setIndex(e.key === 'Home' ? 0 : e.key === 'End' ? last : Math.min(last, Math.max(0, next)));
          }}>
          <svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="sales-fill" x2="0" y2="1"><stop stopColor="#26956b" stopOpacity=".28" /><stop offset="1" stopColor="#26956b" stopOpacity=".02" /></linearGradient></defs>
            {[0, 50, 100, 150, 200].map(h => <line key={h} x2="600" y1={h} y2={h} stroke="#e6e6dc" strokeDasharray="4 4" />)}
            {metric !== 'average' && <path d={line(points) + 'L600 200H0Z'} fill="url(#sales-fill)" />}
            <path d={line(prior)} stroke="#c18a45" fill="none" strokeDasharray="5 5" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <path d={line(points)} stroke="#147456" fill="none" strokeWidth="2.6" vectorEffect="non-scaling-stroke" />
          </svg>
          {metric === 'average' && [prior, points].map((series, s) => series.map((item, i) =>
            !item.missing && <i key={i} className={styles.point}
              style={{ left: x(i) / 6 + '%', top: y(item.value) / 2 + '%', background: s ? '#147456' : '#c18a45' }} />))}
          {[0, .25, .5, .75, 1].map(fraction => {
            const i = Math.round(last * fraction);
            return <span className={styles.tick} key={i} style={{ left: x(i) / 6 + '%' }}>{points[i].label}</span>;
          })}
          {index !== null && <>
            <div className={styles.marker} style={{ left: x(index) / 6 + '%' }}>{!points[index].missing && <i style={{ top: y(points[index].value) / 2 + '%' }} />}</div>
            <div className={styles.tooltip} style={index < last / 2 ? { right: 0 } : { left: 0 }}>
              {points[index].range}<strong>{points[index].display}</strong>
              {prior[index].range}<strong>{prior[index].display}</strong>
            </div>
          </>}
        </div>
      </div>}
  </section>;
}

const palette = ['#115844', '#43a67a', '#d09a55', '#98b5c3', '#8780ae', '#9c7154'];

function CategoryChart({ data, total }: { data: SalesReport; total: number }) {
  const [highlight, setHighlight] = useState<string | null>(null);
  const active = data.categories.find(row => row.name === highlight);
  return <section className={styles.panel}>
    <h2>Sales by category</h2>
    {!total ? <div className={styles.noData}>No sales in this period.</div> : <>
      <div className={styles.ring}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {data.categories.map(({ name, gross }, i) => {
            const offset = data.categories.slice(0, i).reduce((n, item) => n + item.gross, 0);
            return <circle key={name} cx="60" cy="60" r="50" fill="none" pathLength="100"
              stroke={palette[i % palette.length]} strokeWidth={highlight === name ? 17 : 13}
              strokeDasharray={100 * gross / total + ' 100'} strokeDashoffset={-100 * offset / total}
              opacity={active && highlight !== name ? .45 : 1}
              onPointerEnter={() => setHighlight(name)} onPointerLeave={() => setHighlight(null)} />;
          })}
        </svg>
        <div><span>{active?.name ?? 'Gross sales'}</span><strong>{money(active?.gross ?? total)}</strong></div>
      </div>
      <ul className={styles.categories}>
        {data.categories.map(({ name, gross }, i) => <li key={name} tabIndex={0}
          onFocus={() => setHighlight(name)} onBlur={() => setHighlight(null)}
          onPointerEnter={() => setHighlight(name)} onPointerLeave={() => setHighlight(null)}>
          <i style={{ background: palette[i % palette.length] }} />{name}
          <span>{money(gross)}</span><strong>{percent(gross, total)}%</strong>
        </li>)}
      </ul>
    </>}
  </section>;
}

const columns = [['orders', 'Orders'], ['units', 'Units'], ['gross', 'Sales']] as const;
function Rankings({ data, total }: { data: SalesReport; total: number }) {
  const [group, setGroup] = useState<'products' | 'studios'>('products');
  const [sort, setSort] = useState<keyof Sales>('gross');
  const [descending, setDescending] = useState(true);
  const rows = [...data[group]].sort((a, b) => (b[sort] - a[sort]) * (descending ? 1 : -1));
  return <section className={styles.panel}>
    <div className={styles.rankHeader}>
      <h2>Top performers</h2>
      <div className={styles.switcher} role="group" aria-label="Rank by">
        {(['products', 'studios'] as const).map(key => <button key={key} aria-pressed={key === group}
          onClick={() => setGroup(key)}>{key === 'products' ? 'Products' : 'Studios'}</button>)}
      </div>
    </div>
    {!rows.length ? <p className={styles.noData}>No sales to rank in this period.</p> :
      <div className={styles.tableWrap}>
        <table>
          <caption className="sr-only">Top ten {group} by gross sales</caption>
          <thead><tr>
            <th scope="col">{group === 'products' ? 'Product' : 'Studio'}</th>
            {columns.map(([key, label]) => <th key={key} scope="col" aria-sort={sort === key ? descending ? 'descending' : 'ascending' : undefined}>
              <button onClick={() => { setSort(key); setDescending(key !== sort || !descending); }}>
                {label}{key === sort && <ChevronDown size={14} style={{ transform: descending ? undefined : 'rotate(180deg)' }} />}
              </button>
            </th>)}
            <th scope="col">Sales share</th>
          </tr></thead>
          <tbody>{rows.map(row => <tr key={row.id}>
            <th scope="row">{row.name}<small>{row.detail}</small></th>
            <td>{row.orders}</td><td>{row.units}</td><td><strong>{money(row.gross)}</strong></td>
            <td><div className={styles.share}><div className={styles.track}><i style={{ width: percent(row.gross, total) + '%' }} /></div>
              {percent(row.gross, total)}%</div></td>
          </tr>)}</tbody>
        </table>
      </div>}
  </section>;
}

type Accounts = { pending: number; active: number; blocked: number };
type Snapshot = {
  customers: number; vendors: Accounts; partners: Accounts; listings: { status: string; _count: number }[];
  openSupport: number; assigned: number; delivered: number;
};
function Operations({ select }: { select: SelectSection }) {
  const { data, failure } = useReport<Snapshot>('admin/overview');
  if (!data) return failure || null;
  const listings = (status: string) => data.listings.find(row => row.status === status)?._count ?? 0;
  const rows = [
    ['vendors', 'Studios', data.vendors.active + ' active · ' + data.vendors.blocked + ' blocked', data.vendors.pending + ' pending'],
    ['products', 'Catalogue', listings('APPROVED') + ' approved', listings('PENDING') + ' pending'],
    ['partners', 'Delivery partners', data.partners.active + ' active · ' + data.partners.blocked + ' blocked', data.partners.pending + ' pending'],
    ['orders', 'Deliveries', data.delivered + ' delivered by partners', data.assigned + ' assigned'],
    ['orders', 'Support', 'Customer requests', data.openSupport + ' open'],
    ['customers', 'Customers', 'Registered accounts', data.customers + ' total']
  ] as const;
  return <section className={styles.panel}>
    <h2>Marketplace operations</h2>
    <p className={styles.caption}>Current totals across all dates and channels</p>
    <div className={styles.operations}>
      {rows.map(([key, label, detail, count]) => <button key={label} onClick={() => select(key)}>
        <span><strong>{label}</strong><small>{detail}</small></span><b>{count}</b><ArrowRight size={16} />
      </button>)}
    </div>
  </section>;
}
