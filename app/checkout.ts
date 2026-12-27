import { api, type Order } from './client';

type Payment = { state: 'paid' } | { state: 'gateway'; key: string; providerOrder: string; amount: number; currency: string };
type Proof = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type CheckoutInstance = { open: () => void; on: (event: string, handler: () => void) => void };
type GatewayWindow = Window & { Razorpay?: new (options: object) => CheckoutInstance };
let gatewayScript: Promise<void> | undefined;

async function loadGateway() {
  if ((window as GatewayWindow).Razorpay) return;
  gatewayScript ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => { script.remove(); gatewayScript = undefined; reject(new Error('Razorpay checkout could not load.')); };
    document.head.appendChild(script);
  });
  await gatewayScript;
}

export async function pay(order: Order) {
  const payment = await api<Payment>('orders/' + order.id + '/payment', 'POST');
  if (payment.state === 'paid') return;
  await loadGateway();
  const Razorpay = (window as GatewayWindow).Razorpay;
  if (!Razorpay) throw new Error('Razorpay checkout could not load.');
  return new Promise<void>((resolve, reject) => {
    const checkout = new Razorpay({
      key: payment.key, order_id: payment.providerOrder, amount: payment.amount, currency: payment.currency,
      name: 'Treepat', prefill: { name: order.customerName, contact: order.customerPhone },
      theme: { color: '#25382a' }, modal: { ondismiss: () => reject(new Error('Checkout closed. You can retry from My orders.')) },
      handler: async (proof: Proof) => {
        try {
          await api('orders/' + order.id + '/payment/verify', 'POST', proof);
          resolve();
        } catch (error) { reject(error); }
      }
    });
    checkout.on('payment.failed', () => reject(new Error('Payment failed. You can retry from My orders.')));
    checkout.open();
  });
}
