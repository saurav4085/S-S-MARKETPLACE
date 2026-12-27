'use client';

import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight, Minus, Plus, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { createContext, memo, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { categories } from '../../shared/catalog';
import { FurniturePhoto, money, type PaymentMode, type User, type Product } from '../client';

const productPath = (product: Product) => '/customer/products/' + product.id;

type Storefront = {
  products: Product[];
  mostOrderedIds: string[];
  user: User | null;
  signedInResolved: boolean;
  saveUser: (user: User) => void;
  signIn: () => void;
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
  const highlights = categories.map(category => products.findLast(product => product.category === category))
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
  const carousel = useRef<HTMLElement>(null);
  const touch = useRef<React.Touch | null>(null);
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
      if (matchMedia('(hover: hover)').matches && carousel.current?.matches(':hover')) return;
      if (carousel.current?.querySelector('.highlight-slide:focus-within')) return;
      move(1);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [count, reducedMotion, move, active]);

  return <section className="hero spotlight" ref={carousel} aria-label="Product highlights" aria-roledescription="carousel"
    onTouchStart={event => { touch.current = event.touches.length === 1 ? event.touches[0] : null; }}
    onTouchCancel={() => { touch.current = null; }}
    onTouchEnd={event => {
      const start = touch.current;
      touch.current = null;
      if (!start || count < 2) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) move(dx < 0 ? 1 : -1);
    }}>
    {products.map((product, position) => {
      const current = position === active;
      const leaving = direction !== 0 && position === outgoing;
      return <div key={product.id} className="highlight-slide" inert={!current}
        data-motion={current && direction ? 'enter' : leaving ? 'exit' : undefined}
        data-direction={direction} role="group" aria-roledescription="slide" aria-label={`${position + 1} of ${count}`}>
        <div className="hero-copy">
          <span className="eyebrow hero-label">Product highlights</span>
          <h1>{product.name}</h1>
          <p>{product.vendor.studio} · {product.wood} · {product.buildDays} days to build</p>
          <strong>{money(product.price)}</strong>
          <div className="landing-actions">
            <Link className="button hero-button" href={productPath(product)}>View product <ArrowRight size={18} /></Link>
            <Link className="button hero-secondary" href="/customer/browse">All products</Link>
          </div>
        </div>
        <div className="hero-media">
          <Link className="spotlight-photo" aria-label={'View ' + product.name} href={productPath(product)}>
            <FurniturePhoto src={product.images[0]} alt={product.name} eager />
          </Link>
        </div>
      </div>;
    })}
    {count > 1 && <div className="spotlight-controls">
      <button className="icon-button" aria-label="Previous highlight" onClick={() => move(-1)}><ChevronLeft size={18} /></button>
      <span aria-live={reducedMotion ? 'polite' : 'off'}>{active + 1} / {count}</span>
      <button className="icon-button" aria-label="Next highlight" onClick={() => move(1)}><ChevronRight size={18} /></button>
    </div>}
  </section>;
}

export function BrowseProducts() {
  const { products } = useContext(StorefrontContext)!;
  const input = useRef<HTMLInputElement>(null);
  const [types, setTypes] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filters = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [sort, setSort] = useState('featured');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const filterCount = types.length + Number(sort !== 'featured');

  useEffect(() => {
    if (!filtersOpen) return;
    function dismiss(event: PointerEvent) {
      if (!filters.current?.contains(event.target as Node)) setFiltersOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [filtersOpen]);

  function resetFilters() {
    setTypes([]);
    setSort('featured');
  }

  const visible = useMemo(() => {
    const terms = deferredQuery.toLowerCase().trim().split(/\s+/);
    const filtered = products.filter(product => {
      if (types.length && !types.includes(product.category)) return false;
      const text = [product.name, product.category, product.wood, product.materials, product.vendor.studio,
        product.vendor.city, product.description].join(' ').toLowerCase();
      return terms.every(term => text.includes(term));
    });
    if (sort === 'price-up') return filtered.sort((a, b) => a.price - b.price);
    if (sort === 'price-down') return filtered.sort((a, b) => b.price - a.price);
    if (sort === 'rating') return filtered.sort((a, b) => (b.productRating ?? 0) - (a.productRating ?? 0));
    return filtered;
  }, [products, types, deferredQuery, sort]);

  function clearSearch() {
    setQuery('');
    input.current?.focus();
  }

  return <section className="collection catalogue" aria-label="Products">
    <div className="search-field" role="search">
      <Search size={21} />
      <input ref={input} id="furniture-search" type="search" value={query}
        onChange={event => setQuery(event.target.value)}
        placeholder="Search products or studios" aria-label="Search furniture" />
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
        {filtersOpen && <div className="filter-panel stack" id="product-filters">
          <fieldset>
            <legend>Product type</legend>
            {categories.map(type => <label key={type}>
              <input type="checkbox" checked={types.includes(type)} onChange={event =>
                setTypes(event.target.checked ? [...types, type] : types.filter(t => t !== type))} />
              {type}
            </label>)}
          </fieldset>
          <label>Sort by<select value={sort} onChange={event => setSort(event.target.value)}>
            <option value="featured">Featured</option>
            <option value="price-down">Price: high to low</option>
            <option value="price-up">Price: low to high</option>
            <option value="rating">Highest rated</option>
          </select></label>
          <div className="button-row">
            <button className="text-button" onClick={resetFilters}>Reset</button>
            <button className="button solid" onClick={() => { setFiltersOpen(false); toggle.current?.focus(); }}>Done</button>
          </div>
        </div>}
      </div>
    </div>
    <p className="result-count" role="status">{visible.length} {visible.length === 1 ? 'product' : 'products'}</p>
    {!products.length ? <p className="empty">No furniture is listed yet.</p> :
      visible.length ? <ProductGrid products={visible} /> :
      <div className="empty"><p>No products match your search and filters.</p>
        <button className="button outline" onClick={() => { resetFilters(); clearSearch(); }}>Clear search and filters</button>
      </div>}
  </section>;
}

const ProductGrid = memo(function ProductGrid({ products }: { products: Product[] }) {
  return <div className="product-grid">{products.map(product => <article key={product.id} className="product-card">
      <Link className="product-picture" aria-label={'View ' + product.name} href={productPath(product)}>
        <FurniturePhoto src={product.images[0]} alt={product.name} />
        {product.images.length > 1 && <span className="photo-flag">{product.images.length} views</span>}
      </Link>
      <div className="product-meta">
        <div className="product-kicker"><span>{product.category}</span><span className="product-rating"><Star size={13} /> {product.productRating == null ? 'New' : product.productRating.toFixed(1)}</span></div>
        <Link className="product-name" href={productPath(product)}>{product.name}</Link>
        <p>{product.vendor.studio} · {product.wood}</p>
        <div className="product-bottom"><strong>{money(product.price)}</strong><CartControl product={product} /></div>
      </div>
    </article>)}</div>;
});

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
