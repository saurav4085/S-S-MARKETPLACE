import type { Metadata } from 'next';
import { AdminPortal } from './portal';

export const metadata: Metadata = {
  title: 'Admin | Treepat',
  robots: { index: false, follow: false }
};

export default function AdminPage() { return <AdminPortal />; }
