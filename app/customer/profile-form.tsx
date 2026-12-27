'use client';

import { useState, type FormEvent } from 'react';
import { api, field, messageOf, Notice, type User } from '../client';

export function ProfileForm({ user, save, signOut }: { user: User; save: (user: User) => void; signOut?: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setMessage('');
    try {
      save(await api<User>('me', 'PATCH', { name: field(form, 'name'), phone: field(form, 'phone'), address: field(form, 'address') }));
      setError(false); setMessage('Profile saved.');
    } catch (failure) { setError(true); setMessage(messageOf(failure)); }
    finally { setBusy(false); }
  }
  return <form className="stack" onSubmit={submit}>
      <label>Email<input type="email" value={user.email} readOnly /></label>
      <label>Full name<input name="name" defaultValue={user.name} autoComplete="name" required minLength={2} maxLength={120} /></label>
      <label>Mobile number<input name="phone" type="tel" defaultValue={user.phone} autoComplete="tel" required maxLength={20} /></label>
      <label>Address<textarea name="address" defaultValue={user.address} required minLength={8} maxLength={400} autoComplete="street-address" /></label>
      <Notice text={message} error={error} />
      <div className="button-row"><button className="button solid" disabled={busy}>Save profile</button>{signOut && <button className="button outline" type="button" onClick={signOut}>Sign out</button>}</div>
    </form>;
}
