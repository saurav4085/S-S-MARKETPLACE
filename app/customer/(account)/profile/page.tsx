'use client';
import { useContext, useState, type FormEvent } from 'react';
import { Pencil } from 'lucide-react';
import { api, field, messageOf, Notice, type User } from '../../../client';
import { StorefrontContext } from '../../storefront';
export default function ProfilePage() {
 const {user,saveUser}=useContext(StorefrontContext)!;
 const [editing,setEditing]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [message,setMessage]=useState('');
 if(!user)return null;
 const account=user;
 const [firstName,...rest]=account.name.trim().split(/\s+/);const lastName=rest.join(' ');
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setError('');
  const f=new FormData(e.currentTarget);
  try{saveUser(await api<User>('me','PATCH',{name:[field(f,'firstName').trim(),field(f,'lastName').trim()].filter(Boolean).join(' '),phone:field(f,'phone'),dateOfBirth:field(f,'dateOfBirth')}));setEditing(false);setMessage('Personal information saved.');}
  catch(e){setError(messageOf(e));}finally{setBusy(false);}
 }
 return <section className="account-main profile-page"><div className="profile-heading"><h1>Personal information</h1><p>Your personal details and contact information.</p></div>
 <div className="profile-fields address-form">
 <Notice text={error} error/><Notice text={message}/>
 {editing?<form className="stack" onSubmit={save}>
 <div className="form-grid"><label>First name<input name="firstName" autoComplete="given-name" defaultValue={firstName} required maxLength={60}/></label><label>Last name<input name="lastName" autoComplete="family-name" defaultValue={lastName} maxLength={59}/></label></div>
 <label>Mobile number<input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" defaultValue={account.phone.replace(/\D/g,'').slice(-10)} required pattern="[0-9]{10}" maxLength={10} onInput={e=>{e.currentTarget.value=e.currentTarget.value.replace(/\D/g,'').slice(0,10);}}/></label>
 <label>Date of birth<input name="dateOfBirth" type="date" autoComplete="bday" defaultValue={account.dateOfBirth??''} max={new Date().toISOString().slice(0,10)}/></label>
 <div className="button-row"><button className="button solid" disabled={busy}>{busy?'Saving?':'Save changes'}</button><button type="button" className="button outline" disabled={busy} onClick={()=>{setEditing(false);setError('');}}>Cancel</button></div>
 </form>:<><dl className="personal-info"><div><dt>First name</dt><dd>{firstName}</dd></div><div><dt>Last name</dt><dd>{lastName||'Not provided'}</dd></div><div><dt>Email</dt><dd>{account.email}</dd></div><div><dt>Mobile number</dt><dd>{account.phone||'Not provided'}</dd></div><div><dt>Date of birth</dt><dd>{account.dateOfBirth?new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(account.dateOfBirth)):'Not provided'}</dd></div></dl>
 <button className="button outline" onClick={()=>{setEditing(true);setMessage('');}}><Pencil size={16}/>Edit</button></>}
 </div></section>;
}
