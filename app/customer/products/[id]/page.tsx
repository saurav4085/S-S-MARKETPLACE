'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Star, ZoomIn, ZoomOut } from 'lucide-react';
import { useContext, useEffect, useRef, useState, type FormEvent } from 'react';
import { countWords, reviewWordLimit } from '../../../../shared/reviews';
import { StarRating, api, field, FurniturePhoto, messageOf, money, niceDate, Notice, type Product } from '../../../client';
import { CartControl, StorefrontContext } from '../../storefront';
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
  const { refreshCatalogue } = useContext(StorefrontContext)!;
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
  const { reviews } = product;
  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.score, 0) / reviews.length : 0;

  return <article className={styles.page}>
    <nav className={styles.crumb} aria-label="Breadcrumb">
      <Link href="/customer/browse">Products</Link><ChevronRight size={15} />{product.category}
    </nav>
    <div className={styles.overview}>
      <Gallery product={product} />
      <div className={styles.details}>
        <p className="eyebrow">{product.vendor.studio} · {product.vendor.city}</p>
        <h1>{product.name}</h1>
        <a className={styles.rating} href="#reviews">
          <Star size={17} fill={average ? 'currentColor' : 'none'} />
          {average ? average.toFixed(1) + ' · ' + reviews.length + (reviews.length === 1 ? ' review' : ' reviews') : 'No reviews yet'}
        </a>
        <p className={styles.price}>{money(product.price)}</p>
        <p className={styles.description}>{product.description}</p>
        <dl>
          <dt>Wood or material</dt><dd>{product.wood}</dd>
          {product.materials && <><dt>Other materials</dt><dd>{product.materials}</dd></>}
          <dt>Dimensions</dt><dd>{product.dimensions}</dd>
          <dt>Build time</dt><dd>{product.buildDays} {product.buildDays === 1 ? 'day' : 'days'}</dd>
        </dl>
        <CartControl product={product} wide />
      </div>
    </div>
    <Reviews productId={id} reviews={reviews} onSave={saved => {
      void refreshCatalogue();
      setProduct({ ...product, reviews: [saved, ...reviews.filter(review => review.id !== saved.id)] });
    }} />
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
    const fit = Math.min(frame.clientWidth / photo.naturalWidth, frame.clientHeight / photo.naturalHeight);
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

function Reviews({ productId, reviews, onSave }: { productId: string; reviews: Review[]; onSave: (review: Review) => void }) {
  const { user, signIn } = useContext(StorefrontContext)!;
  const own = reviews.find(review => review.mine);
  const [comment, setComment] = useState('');
  const words = countWords(comment);
  const tooLong = words > reviewWordLimit;
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (tooLong) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const saved = await api<Review>('products/' + encodeURIComponent(productId) + '/reviews', 'POST', {
        score: Number(field(data, 'score')), comment: field(data, 'comment')
      });
      onSave(saved);
      setEditing(false);
    } catch (failure) { setError(messageOf(failure)); }
    finally { setBusy(false); }
  }

  return <section id="reviews" className={styles.reviews}>
    <div className={styles.reviewHeading}>
      <h2>Customer reviews</h2>
      {!editing && <button className="button outline" onClick={() => {
        if (!user) return signIn();
        setComment(own?.comment ?? '');
        setEditing(true);
      }}>
        {!user ? 'Sign in to review' : own ? 'Edit your review' : 'Write a review'}
      </button>}
    </div>
    {editing && <form className="stack" onSubmit={submit}>
      <StarRating label="Rating" initial={own?.score} />
      <label>Your review<textarea name="comment" rows={4} required maxLength={1500} value={comment}
        onChange={event => setComment(event.target.value)} aria-describedby="word-count" aria-invalid={tooLong} /></label>
      <small id="word-count" className={tooLong ? styles.overLimit : 'muted'} aria-live="polite">
        {words} / {reviewWordLimit} words{tooLong && ' — Shorten your review to post it.'}
      </small>
      <small className="muted">Your first name will appear with your review.</small>
      <Notice text={error} error />
      <div className="button-row">
        <button className="button solid" disabled={busy || tooLong}>{busy ? 'Saving…' : own ? 'Update review' : 'Post review'}</button>
        <button type="button" className="button outline" disabled={busy} onClick={() => { setEditing(false); setError(''); }}>Cancel</button>
      </div>
    </form>}
    {!reviews.length && !editing && <p className="muted">Be the first to review this product.</p>}
    {reviews.map(review => <article key={review.id}>
      <div className={styles.byline}>
        <strong>{review.mine ? 'You' : review.author}</strong>
        <span aria-label={review.score + ' out of 5 stars'}>{'★'.repeat(review.score)}{'☆'.repeat(5 - review.score)}</span>
        {review.demo && <small className="muted">Demo review</small>}
        {review.updatedAt && <time dateTime={review.updatedAt}>{niceDate(review.updatedAt)}</time>}
      </div>
      <p>{review.comment}</p>
    </article>)}
  </section>;
}
