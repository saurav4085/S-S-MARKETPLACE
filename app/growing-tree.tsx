'use client';

import { useEffect, useRef } from 'react';
import { BadgeCheck, ClipboardList, Hammer, PackagePlus, Star, Truck } from 'lucide-react';
import styles from './home.module.css';

// Coordinates follow the two crossing stems of the 1600px Treepat mark.
const branches = [
  { d: 'M854 1215 V752 Q854 517 600 517', start: 0, end: .43, color: '#1ca976' },
  { d: 'M746 1215 V905 C746 746 856 618 1000 618 H1170', start: 0, end: .57, color: '#11654b' },
  { d: 'M800 584 Q871 517 1000 517', start: .31, end: .57, color: '#1ca976' },
  { d: 'M800 584 Q763 616 733 658 Q673 622 600 618 H430', start: .31, end: .72, color: '#1ca976' },
];

const leaves = [
  { name: 'Product listings', icon: PackagePlus, x: 1000, y: 618, side: 1, up: false, start: .42 },
  { name: 'Made to order', icon: Hammer, x: 600, y: 517, side: -1, up: true, start: .46 },
  { name: 'Order tracking', icon: Truck, x: 1170, y: 618, side: 1, up: true, start: .58 },
  { name: 'Verified studios', icon: BadgeCheck, x: 1000, y: 517, side: 1, up: true, start: .63 },
  { name: 'Walk-in bookings', icon: ClipboardList, x: 600, y: 618, side: -1, up: false, start: .69 },
  { name: 'Customer reviews', icon: Star, x: 430, y: 618, side: -1, up: true, start: .76 },
];

const leafPath = 'M0 0 Q30 -141 176 -133 Q155 7 0 0Z';
const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function GrowingTree() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scene = host.current!;
    const track = scene.closest('section')!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const parts = Array.from(scene.querySelectorAll<HTMLElement | SVGElement>('[data-start]'),
      element => ({ element, start: Number(element.dataset.start), end: Number(element.dataset.end) }));
    let frame = 0;
    let previousTime = 0;
    let progress = 0;
    let target = 0;

    function paint() {
      for (const { element, start, end } of parts) {
        const value = clamp((progress - start) / (end - start));
        element.style.setProperty('--growth', String(value));
      }
    }

    function animate(time: number) {
      const elapsed = previousTime ? time - previousTime : 16;
      previousTime = time;
      progress += (target - progress) * (1 - Math.exp(-elapsed / 85));
      if (Math.abs(target - progress) < .0005) progress = target;
      paint();
      frame = progress === target ? 0 : requestAnimationFrame(animate);
    }

    function sync() {
      const bounds = track.getBoundingClientRect();
      const distance = bounds.height - window.innerHeight;
      target = reduced.matches || distance <= 0 ? 1 : clamp(-bounds.top / distance);
      if (reduced.matches || bounds.top >= 0) {
        cancelAnimationFrame(frame);
        frame = 0;
        progress = target;
        paint();
      } else if (!frame) {
        previousTime = 0;
        frame = requestAnimationFrame(animate);
      }
    }

    sync();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    reduced.addEventListener('change', sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
      reduced.removeEventListener('change', sync);
    };
  }, []);

  return <div className={styles.growth} ref={host}>
    <div className={styles.stage}>
      <svg className={styles.tree} viewBox="0 0 1000 560" fill="none" aria-hidden="true">
        <g stroke="#438768">
          {[0, 1, 2, 3, 4].map(i =>
            <ellipse key={i} cx="500" cy="488" rx={74 + i * 34} ry={13 + i * 7} opacity={.28 - .05 * i} />)}
        </g>
        <g transform="translate(100 -120) scale(.5)" strokeWidth="29" strokeLinecap="round" strokeLinejoin="round">
          <g stroke="#c7decd">
            {branches.map(branch => <path key={branch.d} d={branch.d} />)}
            {leaves.map(leaf => <path key={leaf.name} d={leafPath}
              transform={`translate(${leaf.x} ${leaf.y}) scale(${leaf.side} ${leaf.up ? 1 : -1})`} />)}
          </g>
          {branches.map(branch => <path key={branch.d} d={branch.d} stroke={branch.color}
            className={styles.branch} pathLength="1" data-start={branch.start} data-end={branch.end} />)}
          {leaves.map(leaf => <g key={leaf.name}
            transform={`translate(${leaf.x} ${leaf.y}) scale(${leaf.side} ${leaf.up ? 1 : -1})`}>
            <path className={styles.leaf} d={leafPath} stroke={leaf.side === 1 && leaf.y === 618 ? '#11654b' : '#1ca976'}
              data-start={leaf.start} data-end={leaf.start + .17} />
          </g>)}
        </g>
      </svg>
      <ul className={styles.features} aria-label="Treepat features">
        {leaves.map(({ name, icon: Icon, up, side, x, start }) =>
          <li key={name} data-side={side} data-row={!up ? 'lower' : x === 430 || x === 1170 ? 'outer' : 'upper'}
            data-start={start + .09} data-end={start + .22}>
            <Icon aria-hidden="true" /><span>{name}</span>
          </li>)}
      </ul>
    </div>
  </div>;
}
