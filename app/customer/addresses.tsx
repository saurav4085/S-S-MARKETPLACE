'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { indianStates } from '../../shared/indian-states';
import { Dropdown } from '../dropdown';
import { api, field, messageOf, Modal, Notice } from '../client';
export type Address = { id?: string; firstName: string; lastName: string; address: string; city: string; state: string; pinCode: string; phone: string };
export const addressText = (a: Address) => [a.address, a.city, a.state + ' ' + a.pinCode].join(', ');
export function AddressBook({ onSelect, initialSelected }: { onSelect?: (address: Address | null) => void; initialSelected?: string }) {
  const [rows, setRows] = useState<Address[]>([]);
  const [editing, setEditing] = useState<Address | null | undefined>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string | undefined>(initialSelected);
  const [deleting, setDeleting] = useState<Address | null>(null);
  async function load() { try { setRows(await api<Address[]>('addresses')); } catch(e) { setError(messageOf(e)); } }
  useEffect(() => { void load(); }, []);
  async function remove(id: string) {
    setBusy(true);
    try {
      await api('addresses/' + id + '/remove', 'POST');
      if (selected === id) { setSelected(undefined); onSelect?.(null); }
      setDeleting(null);
      await load();
    } catch(e) { setError(messageOf(e)); }
    finally { setBusy(false); }
  }
  return <section className="stack">
    <Notice text={error} error />
    {rows.map(a => <article className="surface stack address-card" key={a.id}>
      <div><strong>{a.firstName} {a.lastName}</strong><p>{addressText(a)}<br />{a.phone}</p></div>
      <div className="button-row address-card-actions">
        {onSelect && <label className="save-address">
          <input type="checkbox" checked={selected === a.id}
            aria-label={'Select delivery address for ' + a.firstName + ' ' + a.lastName + ', ' + addressText(a)}
            onChange={event => { setSelected(event.target.checked ? a.id : undefined); onSelect(event.target.checked ? a : null); }} />
        </label>}
        <div className="button-row address-edit-actions">
          <button className="text-button" onClick={() => setEditing(a)}>Edit</button>
          <button className="text-button" disabled={busy} onClick={() => { setError(''); setDeleting(a); }}>Delete</button>
        </div>
      </div>
    </article>)}
    <button className="button outline" onClick={() => setEditing(null)}>Add address</button>
    {deleting && <Modal title="Delete address?" close={() => { if (!busy) setDeleting(null); }}>
      <p>Are you sure you want to delete this address?</p>
      <Notice text={error} error />
      <div className="button-row">
        <button type="button" className="button outline" disabled={busy} onClick={() => setDeleting(null)}>Cancel</button>
        <button type="button" className="button solid" disabled={busy} onClick={() => remove(deleting.id!)}>{busy ? 'Deleting…' : 'Delete'}</button>
      </div>
    </Modal>}
    {editing !== undefined && <AddressForm key={editing?.id ?? 'new'} initial={editing} canUse={!!onSelect} cancel={() => setEditing(undefined)} saved={a => { void load(); if(onSelect) { setSelected(a.id); onSelect(a); } setEditing(undefined); }} />}
  </section>;
}
function AddressForm({ initial, canUse, saved, cancel }: { initial: Address | null; canUse: boolean; saved: (a: Address) => void; cancel: () => void }) {
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    const data = Object.fromEntries(['firstName','lastName','address','city','state','pinCode','phone'].map(k=>[k,field(form,k).trim()])) as Address;
    if(!data.state) { setError('Please select a state.'); return; }
    setBusy(true);
    try {
      if(initial?.id) { await api('addresses/'+initial.id,'PATCH',data); saved({...data,id:initial.id}); }
      else if(!canUse || form.has('save')) saved(await api<Address>('addresses','POST',data));
      else saved(data);
    } catch(e) { setError(messageOf(e)); } finally { setBusy(false); }
  }
  return <form className="stack surface address-form" onSubmit={submit}>
    <h2>{initial ? 'Edit address' : 'New address'}</h2>
    <div className="form-grid">{([
      ['firstName','First name','given-name'],['lastName','Last name','family-name'],['address','Address','street-address'],
      ['city','City','address-level2'],['pinCode','PIN code','postal-code'],['phone','Contact number','tel']
    ] as const).map(([key,label,auto])=><label key={key}>{label}<input name={key} defaultValue={key==='phone' ? initial?.phone.replace(/\D/g,'').slice(-10) : initial?.[key]} autoComplete={auto} required
      type={key==='phone'?'tel':'text'} minLength={key==='pinCode'?6:key==='phone'?10:key==='address'?8:2}
      maxLength={key==='pinCode'?6:key==='phone'?10:120} inputMode={key==='phone'||key==='pinCode'?'numeric':undefined}
      onInput={event => { if(key==='phone'||key==='pinCode') event.currentTarget.value=event.currentTarget.value.replace(/\D/g,'').slice(0,key==='phone'?10:6); }}
      pattern={key==='pinCode'?'[1-9][0-9]{5}':key==='phone'?'[0-9]{10}':undefined} /></label>)}<Dropdown label="State" name="state" defaultValue={initial?.state} options={[{id:'',label:'Select state'},...indianStates.map(state=>({id:state,label:state}))]} /></div>
    {canUse && !initial && <label className="save-address"><input type="checkbox" name="save" defaultChecked /> Save this address to my profile</label>}
    <Notice text={error} error />
    <div className="button-row"><button className="button solid" disabled={busy}>{busy?'Saving?':canUse?'Use this address':'Save address'}</button><button type="button" className="button outline" onClick={cancel}>Cancel</button></div>
  </form>;
}
