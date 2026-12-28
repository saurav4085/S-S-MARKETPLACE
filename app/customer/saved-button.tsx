'use client';
import { Heart } from 'lucide-react';
import { useContext, useEffect, useState } from 'react';
import { api, messageOf, Notice } from '../client';
import { StorefrontContext } from './storefront';
export function SavedButton({ id }: { id:string }) {
 const {user,signIn}=useContext(StorefrontContext)!;
 const [saved,setSaved]=useState(false); const [busy,setBusy]=useState(true);const [error,setError]=useState('');
 useEffect(()=>{let active=true;if(!user){setBusy(false);return;}api<string[]>('saved').then(ids=>{if(active)setSaved(ids.includes(id));}).catch(e=>{if(active)setError(messageOf(e));}).finally(()=>{if(active)setBusy(false);});return ()=>{active=false;};},[id,user?.id]);
 async function toggle(){if(!user){signIn();return;}setBusy(true);setError('');try{await api('saved/'+id,'POST',{saved:!saved});setSaved(!saved);}catch(e){setError(messageOf(e));}finally{setBusy(false);}}
 return <div><button className="button outline" style={{marginTop:12}} disabled={busy} aria-pressed={saved} onClick={toggle}><Heart size={17} fill={saved?'currentColor':'none'}/>{saved?'Saved':'Save product'}</button><Notice text={error} error/></div>;
}
