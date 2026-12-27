'use client';

import { useContext } from 'react';
import { useRouter } from 'next/navigation';
import { CustomerOrders } from '../../../orders';
import { StorefrontContext } from '../../storefront';

export default function OrdersPage() {
  const router = useRouter();
  const { checkoutMessage, paymentMode } = useContext(StorefrontContext)!;
  return <CustomerOrders mode={paymentMode} message={checkoutMessage} onBrowse={() => router.push('/customer/browse')} />;
}
