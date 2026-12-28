import type { Metadata } from 'next';
import './styles.css';
import { LoadingOverlay } from './loading-overlay';

export const metadata: Metadata = {
  title: 'Treepat | Furniture marketplace',
  description: 'Discover made-to-order furniture from independent woodworking studios.',
  icons: { icon: '/treepat-mark.jpeg', apple: '/treepat-mark.jpeg' }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}<LoadingOverlay /></body></html>;
}
