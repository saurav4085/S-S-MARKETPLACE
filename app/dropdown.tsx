'use client';

import { Check, ChevronDown } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

type DropdownProps<T> = {
  label: string;
  options: readonly { id: T; label: string }[];
  name?: string;
  defaultValue?: T;
  value?: T;
  onChange?: (value: T) => void;
  compact?: boolean;
  icon?: ReactNode;
};

export function Dropdown<T extends string | number>({
  label, options, name, defaultValue, value, onChange, compact, icon
}: DropdownProps<T>) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [localValue, setLocalValue] = useState(defaultValue);
  const selected = Math.max(0, options.findIndex(option => option.id === (value ?? localValue)));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const search = useRef({ text: '', time: 0 });

  useLayoutEffect(() => {
    if (!open) return;
    const button = trigger.current!;
    const panel = list.current!;
    // Keep the options in the dialog's DOM, above any scrolling form or filter.
    panel.showPopover?.();
    function position() {
      const rect = button.getBoundingClientRect();
      const { clientWidth, clientHeight } = document.documentElement;
      const width = Math.min(clientWidth - 24, Math.max(166, rect.width));
      panel.style.width = width + 'px';
      panel.style.left = Math.max(12, Math.min(rect.left, clientWidth - width - 12)) + 'px';
      const below = clientHeight - rect.bottom - 20;
      const above = rect.top - 20;
      const flip = below < Math.min(panel.scrollHeight + 2, 300) && above > below;
      panel.dataset.side = flip ? 'above' : 'below';
      panel.style.maxHeight = Math.min(300, flip ? above : below) + 'px';
      panel.style.top = flip ? 'auto' : rect.bottom + 8 + 'px';
      panel.style.bottom = flip ? clientHeight - rect.top + 8 + 'px' : 'auto';
    }
    function dismiss(event: PointerEvent) {
      const target = event.target as Node;
      if (!button.contains(target) && !panel.contains(target)) setOpen(false);
    }
    position();
    window.addEventListener('resize', position);
    document.addEventListener('scroll', position, true);
    document.addEventListener('pointerdown', dismiss);
    return () => {
      panel.hidePopover?.();
      window.removeEventListener('resize', position);
      document.removeEventListener('scroll', position, true);
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [open, options.length]);

  useLayoutEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [open, active]);

  function choose(index: number) {
    const next = options[index];
    if (!next) return;
    setLocalValue(next.id);
    onChange?.(next.id);
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    const { key } = event;
    if (open && key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      return;
    }
    if (open && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      choose(active);
      return;
    }
    if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
      event.preventDefault();
      const last = options.length - 1;
      const next = key === 'Home' ? 0 : key === 'End' ? last :
        !open ? selected : Math.max(0, Math.min(last, active + (key === 'ArrowDown' ? 1 : -1)));
      setActive(next);
      setOpen(true);
      return;
    }
    if (key.length !== 1 || key === ' ' || event.ctrlKey || event.metaKey || event.altKey) return;
    const now = performance.now();
    const text = (now - search.current.time < 650 ? search.current.text : '') + key.toLowerCase();
    search.current = { text, time: now };
    const match = options.findIndex(option => option.label.toLowerCase().startsWith(text));
    if (match >= 0) open ? setActive(match) : choose(match);
  }

  return <div className="dropdown">
    <label className={compact ? 'sr-only' : undefined} htmlFor={id} id={id + '-label'}>{label}</label>
    {name && <input type="hidden" name={name} value={options[selected]?.id ?? ''} />}
    <button type="button" id={id} ref={trigger} role="combobox" className="dropdown-trigger"
      disabled={!options.length} aria-labelledby={id + '-label'} aria-expanded={open} aria-controls={id + '-list'}
      aria-activedescendant={open ? id + '-' + active : undefined}
      onKeyDown={handleKey} onBlur={() => setOpen(false)}
      onClick={event => {
        event.currentTarget.focus({ preventScroll: true });
        setActive(selected);
        setOpen(!open);
      }}>
      {icon}<span>{options[selected]?.label}</span><ChevronDown size={16} aria-hidden="true" />
    </button>
    <div ref={list} popover="manual" role="listbox" id={id + '-list'} aria-labelledby={id + '-label'}
      className="dropdown-panel dropdown-options" inert={!open} onMouseDown={event => event.preventDefault()}>
      {options.map((option, index) => <div key={option.id} id={id + '-' + index} role="option"
        data-active={index === active} aria-selected={index === selected}
        onPointerMove={event => { if (event.pointerType === 'mouse') setActive(index); }}
        onClick={() => choose(index)}>
        {option.label}{index === selected && <Check size={16} aria-hidden="true" />}
      </div>)}
    </div>
  </div>;
}
