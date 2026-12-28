'use client';

import Link from 'next/link';
import { ArrowRight, Minus, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { createContext, memo, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { categories } from '../../shared/catalog';
import { FurniturePhoto, money, type PaymentMode, type User, type Product } from '../client';
import { Dropdown } from '../dropdown';
import { categoryUrl, useSelectedCategories } from './categories';

const productPath = (product: Product) => '/customer/products/' + product.id;

// Match the demo listing's cover so a vendor's replacement photo still takes precedence.
const highlightPhotos = new Map(['kesari', 'yara', 'neem', 'aaina'].map(name => [
  `/furniture/${name}-studio.webp`, `/furniture/${name}-wide.webp`
]));

type Storefront = {
  products: Product[];
  mostOrderedIds: string[];
  user: User | null;
  signedInResolved: boolean;
  saveUser: (user: User) => void;
  signIn: () => void;
  signOut: () => Promise<void>;
  paymentMode: PaymentMode;
  checkoutMessage: string;
  cart: Record<string, number>;
  cartItems: Product[];
  completeCheckout: (message: string) => void;
  changeQuantity: (product: Product, delta: number) => void;
  refreshCatalogue: () => Promise<void>;
};

export const StorefrontContext = createContext<Storefront | null>(null);

export function CustomerHome() {
  const { products, mostOrderedIds } = useContext(StorefrontContext)!;
  const popular = mostOrderedIds.map(id => products.find(product => product.id === id))
    .filter((product): product is Product => Boolean(product));
  const row = popular.length ? popular : products.slice(-4).reverse();
  const banners = products.filter(product => highlightPhotos.has(product.images[0]));
  const highlights = banners.length ? banners : categories.map(category => products.findLast(product => product.category === category))
    .filter((product): product is Product => Boolean(product))
    .sort((a, b) => Number(row.includes(a)) - Number(row.includes(b)));

  if (!products.length) return <p className="empty">No furniture is listed yet.</p>;

  return <>
    <ProductHighlights products={highlights.length ? highlights : products.slice(0, 1)} />
    <section className="collection">
      <div className="collection-heading">
        <h2>{popular.length ? 'Most ordered' : 'New arrivals'}</h2>
        <Link href="/customer/browse" className="browse-all">All products <ArrowRight size={17} /></Link>
      </div>
      <ProductGrid products={row} />
    </section>
  </>;
}

function ProductHighlights({ products }: { products: Product[] }) {
  const [{ index, direction }, setSlide] = useState({ index: 0, direction: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const view = useRef<HTMLAnchorElement>(null);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const count = products.length;
  const active = index % count;
  const outgoing = (active - direction + count) % count;

  const move = useCallback((step: 1 | -1) => {
    setSlide(current => ({ index: (current.index + step + count) % count, direction: step }));
  }, [count]);

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (count < 2 || reducedMotion) return;
    const timer = window.setInterval(() => {
      if (document.hidden || document.querySelector('dialog[open]')) return;
      if (swipe.current || view.current?.matches(':focus, :hover')) return;
      move(1);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [count, reducedMotion, move, active]);

  const featured = products[active];
  return <section className="spotlight" aria-label="Product highlights" aria-roledescription="carousel"
    onKeyDown={event => {
      if (count < 2 || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }}
    onPointerDown={event => {
      if (count < 2 || !event.isPrimary || event.button !== 0 || event.target === view.current) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }}
    onLostPointerCapture={() => { swipe.current = null; }}
    onPointerUp={event => {
      const start = swipe.current;
      if (start?.id !== event.pointerId) return;
      swipe.current = null;
      const dx = event.clientX - start.x;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(event.clientY - start.y)) move(dx < 0 ? 1 : -1);
    }}>
    <h1 className="sr-only">Product highlights</h1>
    {products.map((product, position) => {
      const current = position === active;
      const leaving = direction !== 0 && position === outgoing;
      return <div key={product.id} className="highlight-slide" inert={!current}
        data-motion={current && direction ? 'enter' : leaving ? 'exit' : undefined}
        data-direction={direction} role="group" aria-roledescription="slide" aria-label={`${position + 1} of ${count}`}>
        <FurniturePhoto src={highlightPhotos.get(product.images[0]) ?? product.images[0]} alt={product.name} eager />
      </div>;
    })}
    <Link ref={view} className="spotlight-view" href={productPath(featured)}
      aria-label={'View ' + featured.name} aria-keyshortcuts="ArrowLeft ArrowRight">View</Link>
  </section>;
}

export function BrowseProducts() {
  const { products } = useContext(StorefrontContext)!;
  const input = useRef<HTMLInputElement>(null);
  const types = useSelectedCategories();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filters = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [sort, setSort] = useState('featured');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const priceFloor = 0;
  const priceCeiling = products.length ? Math.ceil(Math.max(...products.map(p => p.price)) / 100) : 1;
  const lower = minPrice === '' ? priceFloor : Number(minPrice);
  const upper = maxPrice === '' ? priceCeiling : Number(maxPrice);
  const invalidRange = minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice);
  const [search, setSearch] = useState({ text: '', scope: '' });
  const query = search.scope === types.join() ? search.text : '';
  const deferredQuery = useDeferredValue(query);

  const filterCount = types.length + Number(sort !== 'featured') + Number(minPrice !== '' || maxPrice !== '');

  useEffect(() => {
    if (!filtersOpen) return;
    function dismiss(event: PointerEvent) {
      if (!filters.current?.contains(event.target as Node)) setFiltersOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [filtersOpen]);

  function setQuery(text: string, selected = types) {
    setSearch({ text, scope: selected.join() });
  }

  function setTypes(selected: string[]) {
    // Keep the search when refining filters, but start fresh on header navigation.
    setQuery(query, selected);
    window.history.replaceState(null, '', categoryUrl(selected));
  }

  function resetFilters() {
    setTypes([]);
    setSort('featured');
    setMinPrice('');
    setMaxPrice('');
  }

  const visible = useMemo(() => {
    const terms = deferredQuery.toLowerCase().trim().split(/\s+/);
    const filtered = products.filter(product => {
      if (types.length && !types.includes(product.category)) return false;
      if (!invalidRange && minPrice !== '' && product.price < Number(minPrice) * 100) return false;
      if (!invalidRange && maxPrice !== '' && product.price > Number(maxPrice) * 100) return false;
      const text = [product.name, product.category, product.wood, product.materials, product.vendor.studio,
        product.vendor.city, product.description].join(' ').toLowerCase();
      return terms.every(term => text.includes(term));
    });
    if (sort === 'price-up') return filtered.sort((a, b) => a.price - b.price);
    if (sort === 'price-down') return filtered.sort((a, b) => b.price - a.price);
    // The catalogue API returns products in ascending creation order.
    if (sort === 'newest') return filtered.reverse();
    return filtered;
  }, [products, types, deferredQuery, sort, minPrice, maxPrice, invalidRange]);

  function clearSearch() {
    setQuery('');
    input.current?.focus();
  }

  return <section className="collection catalogue" aria-label="Products">
    <div className="search-field" role="search">
      <Search size={21} />
      <input ref={input} id="furniture-search" type="search" value={query}
        onChange={event => setQuery(event.target.value)}
        placeholder="Search products or studios" aria-label="Search products" />
      {query && <button className="icon-button" type="button" aria-label="Clear search" onClick={clearSearch}><X size={18} /></button>}
      <div className="filter-menu" ref={filters}
        onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setFiltersOpen(false); }}
        onKeyDown={event => {
          if (event.key === 'Escape') {
            setFiltersOpen(false);
            toggle.current?.focus();
          }
        }}>
        <button ref={toggle} className="icon-button" aria-expanded={filtersOpen} aria-label="Filter and sort products"
          aria-controls="product-filters" onClick={() => setFiltersOpen(!filtersOpen)}>
          <SlidersHorizontal size={20} />{filterCount > 0 && <span>{filterCount}</span>}
        </button>
        <div className="filter-panel dropdown-panel stack" id="product-filters" inert={!filtersOpen}>
          <fieldset>
            <legend>Product type</legend>
            {categories.map(type => <label key={type}>
              <input type="checkbox" checked={types.includes(type)} onChange={event =>
                setTypes(event.target.checked ? [...types, type] : types.filter(t => t !== type))} />
              {type}
            </label>)}
          </fieldset>
          <Dropdown label="Sort by" value={sort} onChange={setSort} options={[
            { id: 'featured', label: 'Featured' },
            { id: 'price-down', label: 'Price: high to low' },
            { id: 'price-up', label: 'Price: low to high' },
            { id: 'newest', label: 'New in' }
          ]} />
          <div className="price-slider">
            <p className="price-slider-title">Price</p>
            <div className="price-slider-values"><span>{money(lower * 100)}</span><span>{money(upper * 100)}</span></div>
            <div className="price-slider-track">
              <input type="range" aria-label="Minimum price" aria-valuetext={money(lower * 100)}
                min={priceFloor} max={priceCeiling} step="1" value={lower}
                style={{ zIndex: lower >= priceCeiling ? 3 : 1 }}
                onChange={event => setMinPrice(Number(event.target.value) === priceFloor ? '' : String(Math.min(Number(event.target.value), upper)))} />
              <input type="range" aria-label="Maximum price" aria-valuetext={money(upper * 100)}
                min={priceFloor} max={priceCeiling} step="1" value={upper}
                onChange={event => setMaxPrice(Number(event.target.value) === priceCeiling ? '' : String(Math.max(Number(event.target.value), lower)))} />
            </div>
          </div>
          <div className="button-row">
            <button className="text-button" onClick={resetFilters}>Reset</button>
            <button className="button solid" onClick={() => { setFiltersOpen(false); toggle.current?.focus(); }}>Done</button>
          </div>
        </div>
      </div>
    </div>
    <p className="result-count" role="status">
      {visible.length} {visible.length === 1 ? 'product' : 'products'}{types.length === 1 && ' in ' + types[0]}
    </p>
    {!products.length ? <p className="empty">No furniture is listed yet.</p> :
      visible.length ? <ProductGrid products={visible} /> :
      <div className="empty"><p>No products match your search and filters.</p>
        <button className="button outline" onClick={() => { resetFilters(); clearSearch(); }}>Clear search and filters</button>
      </div>}
  </section>;
}

const ProductGrid = memo(function ProductGrid({ products }: { products: Product[] }) {
  return <div className="product-grid">{products.map(product => <article key={product.id} className="product-card">
      <ProductPreview product={product} />
      <div className="product-meta">
        <Link className="product-name" href={productPath(product)}>{product.name}</Link>
        <strong>{money(product.price)}</strong>
      </div>
    </article>)}</div>;
});

function ProductPreview({ product }: { product: Product }) {
  const { name, images } = product;
  const count = images.length;
  const [mode, setMode] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [index, setIndex] = useState(0);
  const active = index < count ? index : 0;

  useEffect(() => {
    if (mode !== 'playing' || count < 2) return;
    const timer = window.setTimeout(() => setIndex((active + 1) % count), active === 0 ? 1000 : 1800);
    return () => window.clearTimeout(timer);
  }, [mode, active, count]);

  function select(position: number) {
    setMode('paused');
    setIndex(position);
  }

  return <div className="product-preview"
    onPointerEnter={event => {
      if (count > 1 && event.pointerType !== 'touch' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setMode('playing');
      }
    }}
    onPointerLeave={event => { if (mode !== 'idle' && event.pointerType !== 'touch') select(0); }}>
    <Link className="product-picture" aria-label={'View ' + name} href={productPath(product)}>
      <FurniturePhoto src={images[0]} alt={name} />
      {mode !== 'idle' && images.slice(1).map((src, i) =>
        <img key={i} src={src} alt="" referrerPolicy="no-referrer"
          className="preview-photo" data-active={i + 1 === active}
          onLoad={event => { event.currentTarget.dataset.loaded = 'true'; }} />)}
    </Link>
    {count > 1 && <div className="preview-dots" role="group" aria-label={name + ' photos'}
      onFocus={() => setMode('paused')}>
      {images.map((_, i) => <button type="button" key={i}
        aria-label={`Show photo ${i + 1} of ${count} for ${name}`}
        aria-pressed={active === i} tabIndex={active === i ? 0 : -1}
        onClick={() => select(i)}
        onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          const target = (i + (event.key === 'ArrowRight' ? 1 : -1) + count) % count;
          select(target);
          event.currentTarget.parentElement?.querySelectorAll('button')[target].focus();
        }} />)}
    </div>}
  </div>;
}

export function CartControl({ product, wide = false }: { product: Product; wide?: boolean }) {
  const { cart, changeQuantity } = useContext(StorefrontContext)!;
  const quantity = cart[product.id] ?? 0;
  const plus = useRef<HTMLButtonElement>(null);
  return <div className={'cart-control' + (wide ? ' wide' : '')} data-active={quantity > 0}
    role="group" aria-label={product.name + ' quantity'}>
    <button className="cart-minus" aria-label={'Decrease ' + product.name} disabled={!quantity}
      onClick={() => {
        if (quantity === 1) plus.current?.focus({ preventScroll: true });
        changeQuantity(product, -1);
      }}>
      <Minus size={18} />
    </button>
    <span className="cart-count" aria-live="polite" aria-atomic="true">
      {quantity > 0 && <span key={quantity}>{quantity}</span>}
    </span>
    <button ref={plus} className="cart-plus" disabled={quantity >= 20}
      aria-label={quantity ? 'Increase ' + product.name : 'Add ' + product.name + ' to cart'}
      onClick={() => changeQuantity(product, 1)}>
      {wide && <span>Add to cart</span>}<Plus size={19} />
    </button>
  </div>;
}
