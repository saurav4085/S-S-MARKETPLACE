'use client';

import { startLoading, finishLoading } from './loading-overlay';
import { Armchair, Star, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { stages } from '../shared/catalog';

export type User = { id: string; name: string; email: string; phone: string; address: string; dateOfBirth?: string; role: 'CUSTOMER' | 'VENDOR' | 'ADMIN' };
export type Product = {
  productRating: number | null;
  id: string; name: string; category: string; description: string; wood: string; materials: string | null; dimensions: string; images: string[];
  price: number; buildDays: number; vendor: { id: string; studio: string; city: string }; rating: number | null; reviewCount: number;
};
export type PaymentMode = 'demo' | 'razorpay' | 'disabled';
export type Stage = (typeof stages)[number];
export type Order = {
  id: string; customerName: string; customerPhone: string; shippingAddress: string; channel: 'ONLINE' | 'WALK_IN';
  paymentState: 'PENDING' | 'PAID' | 'RECORDED_IN_STORE'; stage: Stage; total: number; createdAt: string;
  vendor: { studio: string }; items: { id: string; name: string; quantity: number; unitPrice: number; buildDays: number }[];
  events: { stage: Stage; createdAt: string }[]; support: { id: string; type: string; status: string; message: string }[];
  review: { score: number } | null;
};

export async function api<T>(path: string, method = 'GET', data?: unknown): Promise<T> {
  const showLoader = method === 'GET' || path === 'auth/login' || path === 'auth/register';
  if (showLoader) startLoading();
  try {
  const response = await fetch('/api/' + path, {
    method, cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-Marketplace': '1' },
    body: method === 'GET' ? undefined : JSON.stringify(data ?? {})
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.message ?? 'Could not reach the marketplace. Try again.');
  return result as T;
  } finally { if (showLoader) finishLoading(); }
}

export const money = (paise: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: paise % 100 ? 2 : 0
}).format(paise / 100);
export const niceDate = (value: string) => new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeZone: 'Asia/Kolkata'
}).format(new Date(value));
export const messageOf = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong.';
export const field = (data: FormData, key: string) => String(data.get(key) ?? '');
export const shortOrder = (id: string) => '#' + id.slice(0, 8).toUpperCase();

export async function documentPayload(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || !file.size || file.size > 2 * 1024 * 1024) throw new Error('Choose a JPEG, PNG or PDF under 2 MB.');
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('The file could not be read.'));
    reader.readAsDataURL(file);
  });
  return { contentType: file.type, data };
}

export function FurniturePhoto({ src, alt, eager }: { src?: string; alt: string; eager?: boolean }) {
  const photo = useRef<HTMLImageElement>(null);
  return <div className="photo">
    <span className="photo-placeholder" aria-hidden="true"><Armchair size={42} strokeWidth={1} /></span>
    {src && <img key={src} ref={photo} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} referrerPolicy="no-referrer"
      onError={() => { if (photo.current) photo.current.hidden = true; }} />}
  </div>;
}

export function Modal({ title, close, children, wide = false }: { title: string; close: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={ref} className={wide ? 'modal wide' : 'modal'} aria-label={title}
    onCancel={event => { event.preventDefault(); close(); }}>
    <div className="modal-header"><h2>{title}</h2><button type="button" className="icon-button" onClick={close} aria-label="Close dialog"><X size={21} /></button></div>
    {children}
  </dialog>;
}

export function StarRating({ label, initial = 0 }: { label: string; initial?: number }) {
  const [score, setScore] = useState(initial);
  const [hover, setHover] = useState(0);
  return <fieldset className="star-rating" onMouseLeave={() => setHover(0)}>
    <legend>{label}</legend>
    {[1, 2, 3, 4, 5].map(value => <label key={value} onMouseEnter={() => setHover(value)}>
      <input type="radio" name="score" value={value} required checked={score === value}
        onChange={() => { setScore(value); setHover(0); }} aria-label={value + (value === 1 ? ' star' : ' stars')} />
      <Star size={26} aria-hidden="true" fill={value <= (hover || score) ? 'currentColor' : 'none'} />
    </label>)}
  </fieldset>;
}

export function Notice({ text, error = false }: { text: string; error?: boolean }) {
  return text ? <p className={error ? 'notice error' : 'notice'} role={error ? 'alert' : 'status'}>{text}</p> : null;
}
