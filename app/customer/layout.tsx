import { Marketplace } from '../marketplace';

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return <Marketplace>{children}</Marketplace>;
}
