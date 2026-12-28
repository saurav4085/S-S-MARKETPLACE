'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { ChevronRight, Menu, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { categories } from '../../shared/catalog';

export function categoryUrl(types: string[]) {
  const query = new URLSearchParams();
  types.forEach(type => query.append('category', type));
  return '/customer/browse' + (types.length ? '?' + query : '');
}

export function useSelectedCategories() {
  const params = useSearchParams();
  return useMemo<string[]>(() => {
    const selected = new Set(params.getAll('category'));
    return [...selected].filter(type => categories.some(category => category === type));
  }, [params]);
}

export function CategoryNavigation({ productCategory }: { productCategory?: string }) {
  const browsing = usePathname() === '/customer/browse';
  const types = useSelectedCategories();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  return <div className="category-menu" ref={menu}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => {
      if (open && event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
    <button ref={trigger} type="button" className="icon-button mobile-menu" aria-label="Product categories"
      aria-expanded={open} aria-controls="category-links" onClick={() => setOpen(!open)}>
      {open ? <X /> : <Menu />}
    </button>
    <nav id="category-links" className={'main-nav' + (open ? ' open' : '')} aria-label="Product categories">
      {categories.map(category => <Link key={category} href={categoryUrl([category])}
        aria-current={browsing && types.length === 1 && types.includes(category) ? 'page'
          : productCategory === category ? 'location' : undefined}
        onClick={() => setOpen(false)}>
        {category}<ChevronRight size={16} aria-hidden="true" />
      </Link>)}
    </nav>
  </div>;
}
