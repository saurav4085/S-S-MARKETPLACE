import Link from 'next/link';
import { Package, MapPin } from 'lucide-react';
export default function ContactPage() { return <section className="account-main contact-page"><h1>Contact us</h1>
<p className="muted">Choose an order to send a question, request a return, or ask about a refund. Your request stays with the order so our team can follow up.</p>
<div className="surface stack"><Package size={24}/><h2>Help with an order</h2><p>Open My orders, select your order, then choose Request help.</p><Link className="button solid" href="/customer/orders">Go to my orders</Link></div>
<div className="surface stack" style={{marginTop:20}}><MapPin size={24}/><h2>Delivery details</h2><p>Manage saved addresses before placing your next order.</p><Link className="browse-all" href="/customer/addresses">Manage addresses</Link></div></section>; }
