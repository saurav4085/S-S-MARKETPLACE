import Link from 'next/link';
import { ArrowUpRight, ShoppingBag, Store } from 'lucide-react';
import { Brand } from './marketplace';
import { GrowingTree } from './growing-tree';
import styles from './home.module.css';

const portals = [
  { href: '/customer', label: 'Customer', description: 'Shop made-to-order furniture and track your orders.', icon: ShoppingBag },
  { href: '/vendor', label: 'Vendor', description: 'Manage your studio, listings, and bookings.', icon: Store },
];

export default function Home() {
  return <main className={styles.home}>
    <header className={styles.header}>
      <Brand />
      <p className={styles.kicker}>Treepat furniture marketplace</p>
      <h1>Furniture from independent <em>Indian studios.</em></h1>
    </header>
    <section className={styles.track} aria-label="Explore Treepat">
      <div className={styles.scene}>
        <p className={styles.description}>
          Explore products made to order by verified studios. Compare woods, dimensions and build times,
          then follow your order from the workshop to your door.
        </p>
        <nav className={styles.portals} aria-label="Treepat portals">
          {portals.map(({ href, label, description, icon: Icon }) =>
            <Link href={href} key={href}>
              <Icon aria-hidden="true" />
              <div><h2>{label}</h2><p>{description}</p></div>
              <ArrowUpRight aria-hidden="true" />
            </Link>
          )}
        </nav>
        <GrowingTree />
      </div>
    </section>
  </main>;
}
