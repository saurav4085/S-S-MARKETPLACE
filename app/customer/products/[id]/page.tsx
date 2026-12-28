'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { useContext, useEffect, useRef, useState } from 'react';
import { api, FurniturePhoto, messageOf, money, Notice, type Product } from '../../../client';
import { CartControl, StorefrontContext } from '../../storefront';
import { SavedButton } from '../../saved-button';
import styles from './product.module.css';

type Review = { id: string; author: string; mine: boolean; score: number; comment: string; updatedAt?: string; demo?: boolean };
type Details = Product & { reviews: Review[] };

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const { user, signedInResolved } = useContext(StorefrontContext)!;
  if (!signedInResolved) return <p className="empty">Loading product…</p>;
  return <ProductDetails key={id + ':' + (user?.id ?? 'guest')} id={id} />;
}

function ProductDetails({ id }: { id: string }) {
  const { products } = useContext(StorefrontContext)!;
  const [product, setProduct] = useState<Details | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    api<Details>('products/' + encodeURIComponent(id))
      .then(data => { if (current) setProduct(data); })
      .catch(failure => { if (current) setError(messageOf(failure)); });
    return () => { current = false; };
  }, [id, attempt]);

  if (error) return <div className="account-main">
    <Notice text={error} error />
    <div className="button-row">
      <Link className="button solid" href="/customer/browse">Products</Link>
      <button className="button outline" onClick={() => { setError(''); setAttempt(attempt + 1); }}>Retry</button>
    </div>
  </div>;
  if (!product) return <p className="empty">Loading product…</p>;
  const related = products.filter(item => item.id !== id && item.category === product.category);
  return <article className={styles.page}>
    <div className={styles.overview}>
      <Gallery product={product} />
      <div className={styles.details}>
        <h1>{product.name}</h1>
        <p className={styles.price}>{money(product.price)}</p>
        <p className={styles.description}>{product.description}</p>
        <dl>
          <dt>Wood or material</dt><dd>{product.wood}</dd>
          {product.materials && <><dt>Other materials</dt><dd>{product.materials}</dd></>}
          <dt>Dimensions</dt><dd>{product.dimensions}</dd>
          <dt>Build time</dt><dd>{product.buildDays} {product.buildDays === 1 ? 'day' : 'days'}</dd>
        </dl>
        <CartControl product={product} wide /><SavedButton id={product.id} />
      </div>
    </div>
    {related.length > 0 && <section className={styles.suggestions} aria-label="Suggested products">
      <h2>You may also like</h2>
      <div className={styles.related} tabIndex={0} aria-label="Scroll suggested products">
        {related.map(item => <Link key={item.id} href={'/customer/products/' + item.id}>
          <FurniturePhoto src={item.images[0]} alt={item.name} />
          <span>{item.name}</span><small>{money(item.price)}</small>
        </Link>)}
      </div>
    </section>}
  </article>;
}

function Gallery({ product }: { product: Product }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const { images, name } = product;
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const frame = viewport.current!;
    function reset() {
      const photo = frame.querySelector('img');
      setOffset({ x: 0, y: 0 });
      drag.current = null;
      if (!zoom || !photo?.naturalWidth) {
        setScale(1);
        return;
      }
      const ratio = (photo.naturalWidth / photo.naturalHeight) / (frame.clientWidth / frame.clientHeight);
      setScale(1.6 * Math.max(ratio, 1 / ratio));
    }
    const observer = new ResizeObserver(reset);
    observer.observe(frame);
    frame.addEventListener('load', reset, true);
    reset();
    return () => {
      observer.disconnect();
      frame.removeEventListener('load', reset, true);
    };
  }, [zoom, index]);

  function pan(x: number, y: number) {
    const frame = viewport.current!;
    const photo = frame.querySelector('img');
    if (!photo?.naturalWidth) return;
    const fit = Math.max(frame.clientWidth / photo.naturalWidth, frame.clientHeight / photo.naturalHeight);
    const limitX = Math.max(0, (photo.naturalWidth * fit * scale - frame.clientWidth) / 2);
    const limitY = Math.max(0, (photo.naturalHeight * fit * scale - frame.clientHeight) / 2);
    setOffset({ x: Math.max(-limitX, Math.min(x, limitX)), y: Math.max(-limitY, Math.min(y, limitY)) });
  }

  function select(position: number) {
    setZoom(false);
    setIndex((position + images.length) % images.length);
  }

  return <div className={styles.gallery}>
    <div className={styles.image} data-zoom={zoom}>
      <div ref={viewport} className={styles.viewport} tabIndex={zoom ? 0 : undefined}
        role="group" aria-label={zoom ? 'Zoomed photo. Drag or use arrow keys to pan.' : 'Product photo'}
        onPointerDown={event => {
          if (!zoom || !event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { id: event.pointerId, x: event.clientX - offset.x, y: event.clientY - offset.y };
        }}
        onPointerMove={event => {
          if (drag.current?.id === event.pointerId) pan(event.clientX - drag.current.x, event.clientY - drag.current.y);
        }}
        onLostPointerCapture={() => { drag.current = null; }}
        onKeyDown={event => {
          if (!zoom || !event.key.startsWith('Arrow')) return;
          event.preventDefault();
          const dx = event.key === 'ArrowLeft' ? -40 : event.key === 'ArrowRight' ? 40 : 0;
          const dy = event.key === 'ArrowUp' ? -40 : event.key === 'ArrowDown' ? 40 : 0;
          pan(offset.x + dx, offset.y + dy);
        }}>
        <div className={styles.pan} style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}>
          <FurniturePhoto src={images[index]} alt={name + ', photo ' + (index + 1)} eager />
        </div>
      </div>
      {!!images.length && <button className={'icon-button ' + styles.zoom} aria-label={zoom ? 'Zoom out' : 'Zoom in'}
        onClick={() => setZoom(!zoom)}>{zoom ? <ZoomOut /> : <ZoomIn />}</button>}
      {images.length > 1 && <>
        <button className={'icon-button ' + styles.previous} aria-label="Previous photo" onClick={() => select(index - 1)}><ChevronLeft /></button>
        <button className={'icon-button ' + styles.next} aria-label="Next photo" onClick={() => select(index + 1)}><ChevronRight /></button>
      </>}
    </div>
    {images.length > 1 && <div className={styles.thumbnails}>
      {images.map((src, position) => <button key={position} aria-label={'Show photo ' + (position + 1)}
        aria-pressed={index === position} onClick={() => select(position)}>
        <FurniturePhoto src={src} alt="" />
      </button>)}
    </div>}
  </div>;
}
