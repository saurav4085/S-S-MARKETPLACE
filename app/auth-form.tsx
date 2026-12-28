'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, type FormEvent } from 'react';
import { startNavigation } from './loading-overlay';
import { Eye, EyeOff } from 'lucide-react';
import { indianStates } from '../shared/indian-states';
import { Dropdown } from './dropdown';
import { Brand } from './marketplace';
import { api, field, FurniturePhoto, Notice, messageOf, type User } from './client';
const demoPassword = 'GrainDemo2026!';
export function AuthPage({ register = false }: { register?: boolean }) {
  const params = useSearchParams();
  const router = useRouter();
  const vendorPage = params.get('portal') === 'vendor';
  const next = params.get('next');
  const [demo,setDemo] = useState(false);
  useEffect(() => { api<{paymentMode:string}>('catalogue').then(c=>setDemo(c.paymentMode==='demo')).catch(()=>{}); }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const defaultRole = vendorPage ? 'VENDOR' : 'CUSTOMER';
  async function submit(path: string, payload: object) {
    setBusy(true); setError('');
    try {
      const account = await api<User>(path, 'POST', payload);
      const expectedRole = vendorPage ? 'VENDOR' : 'CUSTOMER';
      if (account.role !== expectedRole) {
        await api('auth/logout', 'POST').catch(() => undefined);
        throw new Error(`This is a ${account.role.toLowerCase()} account. Please use the ${account.role.toLowerCase()} portal.`);
      }
      const safeNext = next?.startsWith(vendorPage ? '/vendor' : '/customer') && !next.startsWith('//') ? next : vendorPage ? '/vendor' : '/customer';
      startNavigation();
      router.push(safeNext);
      router.refresh();
    }
    catch (failure) { setError(messageOf(failure)); }
    finally { setBusy(false); }
  }
  function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = { email: field(form, 'email').trim(), password: field(form, 'password') };
    const profile = { name: field(form, 'name'), phone: field(form, 'phone'), address: field(form, 'address'), role: defaultRole };
    void submit(register ? 'auth/register' : 'auth/login', register ? {
      ...credentials, ...profile, ...(vendorPage ? { studio: field(form, 'studio'), city: field(form, 'city') } : {})
    } : credentials);
  }
  return <main className="auth-page">
    <div className="auth-watermark" aria-hidden="true"><img src="/treepat-mark.jpeg" alt="" /></div>
    <div className="auth-watermark auth-watermark-leaves" aria-hidden="true"><img src="/treepat-mark.jpeg" alt="" /></div>
    <header><Brand /><Link href={vendorPage ? '/vendor' : '/customer'}>Back to {vendorPage ? 'studio' : 'shop'}</Link></header>
    <div className="auth-layout">
      <section className="auth-fields address-form">
      <h2 style={{ textAlign: 'center' }}>{register ? (vendorPage ? 'Register your studio' : 'Create an account') : 'Sign in'}</h2>
    {register ? <Registration vendorPage={vendorPage} busy={busy} error={error} submit={data=>submit('auth/register',data)} /> : <form className="stack" onSubmit={handleAuth}>
      {register && <label>Full name<input name="name" required minLength={2} maxLength={120} autoComplete="name" /></label>}
      <label>Email<input type="email" name="email" required autoComplete="username" /></label>
      <PasswordField name="password" label="Password" autoComplete="current-password" />
      {register && <>
        <label>Mobile number<input type="tel" name="phone" required autoComplete="tel" /></label>
        <label>{vendorPage ? 'Studio address' : 'Default address'}<textarea name="address" minLength={8} maxLength={400} autoComplete="street-address" required /></label>
        {vendorPage && <div className="form-grid"><label>Studio name<input name="studio" required /></label><label>City<input name="city" required /></label></div>}
      </>}
      <Notice text={error} error />
      <button className="button solid auth-sign-in" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
    </form>}
    <div className="auth-options">
      <div>{register && <span>Already have an account? </span>}<Link className="text-button" href={(register ? '/sign-in' : '/sign-up') + '?portal=' + (vendorPage ? 'vendor' : 'customer') + (next ? '&next=' + encodeURIComponent(next) : '')}>{register ? 'Sign in' : 'Create an account'}</Link></div>
      {demo && vendorPage && !register && <button className="button outline" disabled={busy} onClick={() => submit('auth/login', { email: vendorPage ? 'vendor@grain.demo' : 'customer@grain.demo', password: demoPassword })}>Use demo {vendorPage ? 'vendor' : 'customer'}</button>}
    </div>
    </section></div>
  </main>;
}

function PasswordField({ label, name, autoComplete = 'new-password' }: { label: string; name: string; autoComplete?: string }) {
  const [visible,setVisible] = useState(false);
  return <div className="auth-password"><label>{label}<input name={name} type={visible?'text':'password'} required minLength={6} maxLength={128} autoComplete={autoComplete} /></label>
    <button type="button" className="icon-button" aria-label={(visible?'Hide ':'Show ')+label.toLowerCase()} aria-pressed={visible} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>;
}
function Registration({vendorPage,busy,error,submit}:{vendorPage:boolean;busy:boolean;error:string;submit:(data:object)=>Promise<void>}) {
  const [step,setStep]=useState(0);
  const [details,setDetails]=useState<Record<string,string>>({});
  const [validation,setValidation]=useState('');
  function account(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();const f=new FormData(e.currentTarget);
    if(field(f,'password')!==field(f,'confirmPassword')) {setValidation('Passwords must match.');return;}
    setDetails(Object.fromEntries(['firstName','lastName','email','password','studio'].map(k=>[k,k==='password'?field(f,k):field(f,k).trim()])));
    setValidation('');setStep(1);
  }
  function create(e?:FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    const f=e?new FormData(e.currentTarget):null;
    const delivery=f?{firstName:details.firstName,lastName:details.lastName,address:field(f,'address'),city:field(f,'city'),state:field(f,'state'),pinCode:field(f,'pinCode'),phone:field(f,'phone')}:undefined;
    if(delivery && !delivery.state) { setValidation('Please select a state.'); return; }
    setValidation('');
    void submit({name:details.firstName+' '+details.lastName,email:details.email,password:details.password,role:vendorPage?'VENDOR':'CUSTOMER',
      phone:delivery?.phone??'',address:delivery?[delivery.address,delivery.city,delivery.state,delivery.pinCode].join(', '):'',
      ...(vendorPage?{studio:details.studio,city:delivery?.city||'Not provided'}:{}),...(!vendorPage&&delivery?{delivery}: {})});
  }
  return <>
    <nav className="registration-tracker" aria-label="Registration progress">{['Account details','Address'].map((label,i)=><button key={label} type="button" aria-current={step===i?'step':undefined} data-complete={i<step} disabled={i>step||busy} onClick={()=>setStep(i)}><span aria-hidden="true" />{label}</button>)}</nav>
    <Notice text={validation||error} error />
    <form className="stack" onSubmit={account} hidden={step!==0}>
      <div className="form-grid"><label>First name<input name="firstName" required minLength={1} maxLength={60} autoComplete="given-name" /></label><label>Last name<input name="lastName" required minLength={1} maxLength={59} autoComplete="family-name" /></label></div>
      <label>Email<input type="email" name="email" required maxLength={254} autoComplete="email" /></label>
      <PasswordField name="password" label="Password"/><PasswordField name="confirmPassword" label="Confirm password"/>
      {vendorPage&&<label>Studio name<input name="studio" required minLength={2}/></label>}
      <button className="button solid">Next</button>
    </form>
    {step===1&&<form className="stack" onSubmit={create}>
      <label>Address<input name="address" required minLength={8} maxLength={120} autoComplete="street-address"/></label>
      <div className="form-grid"><label>City<input name="city" required minLength={2} maxLength={120} autoComplete="address-level2"/></label>
      <Dropdown label="State" name="state" options={[{id:'',label:'Select state'},...indianStates.map(s=>({id:s,label:s}))]}/></div>
      <label>PIN code<input name="pinCode" required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} onInput={e=>{e.currentTarget.value=e.currentTarget.value.replace(/\D/g,'').slice(0,6);}} autoComplete="postal-code"/></label>
      <label>Contact number<input name="phone" type="tel" required inputMode="numeric" pattern="[0-9]{10}" maxLength={10} onInput={e=>{e.currentTarget.value=e.currentTarget.value.replace(/\D/g,'').slice(0,10);}} autoComplete="tel-national"/></label>
      <button className="text-button" type="button" style={{ width: 'fit-content', justifySelf: 'start' }} disabled={busy} onClick={()=>create()}>Skip address</button>
      <button className="button solid" disabled={busy}>{busy?'Creating account…':'Create account'}</button>
    </form>}
  </>;
}
