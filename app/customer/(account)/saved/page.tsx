'use client';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useContext, useEffect, useState } from 'react';
import { api, FurniturePhoto, money, messageOf, Notice } from '../../../client';
import { StorefrontContext } from '../../storefront';
export default function SavedPage(){
 const {products}=useContext(StorefrontContext)!;const [ids,setIds]=useState<string[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 useEffect(()=>{api<string[]>('saved').then(setIds).catch(e=>setError(messageOf(e))).finally(()=>setLoading(false));},[]);
 const items=products.filter(p=>ids.includes(p.id));
 return <section className="account-main"><h1>Saved</h1><p className="muted">Keep your favourites together for your next visit.</p><Notice text={error} error/>
 {loading?<p role="status">Loading saved products?</p>:!items.length?<div className="empty"><Heart size={30}/><p>No saved products yet. Use Save product on a product page to add it here.</p><Link className="button outline" href="/customer/browse">Explore products</Link></div>:<div className="saved-product-grid">{items.map(p=><article key={p.id}><Link href={'/customer/products/'+p.id}><FurniturePhoto src={p.images[0]} alt={p.name}/><h2>{p.name}</h2><p>{money(p.price)}</p></Link></article>)}</div>}
 </section>;
}
