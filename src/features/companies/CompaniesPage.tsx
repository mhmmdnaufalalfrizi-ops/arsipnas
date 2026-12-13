import { useState, type FormEvent } from 'react';
import { Building2, Check } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { createCompany, type CompanyInput } from '../../services/companies';
import { Button, Card, EmptyState, ErrorBox, Field, inputCls, useToast } from '../../components/ui';
import { ROLE_LABEL } from '../../config/constants';
import { authMessage, formatDateId, todayISO } from '../../utils/format';

const EMPTY: CompanyInput = {
  code: '', name: '', field: '', address: '', email: '', phone: '', foundedAt: todayISO(), status: 'active',
};
const DEMO: CompanyInput = {
  code: 'CSN-SIM', name: 'PT. Contoh Simulasi Nusantara', field: 'Konsultan Administrasi (simulasi)',
  address: 'Jl. Simulasi No. 1, Kota Contoh', email: 'info@contoh-simulasi.example', phone: '(000) 000-0000',
  foundedAt: '2020-01-01', status: 'active',
};

export default function CompaniesPage() {
  const { user, companies, roles, activeCompany, setActiveCompanyId, refreshCompanies } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState<CompanyInput>(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof CompanyInput, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 3) return setError('Nama perusahaan minimal 3 karakter.');
    if (!/^[A-Za-z0-9-]{2,12}$/.test(form.code)) return setError('Kode perusahaan 2–12 karakter (huruf, angka, strip). Dipakai pada nomor surat.');
    setBusy(true);
    try {
      const id = await createCompany(user!.uid, { ...form, name: form.name.trim(), code: form.code.toUpperCase() });
      await refreshCompanies();
      setActiveCompanyId(id);
      setForm(EMPTY);
      toast('Perusahaan simulasi berhasil dibuat. Anda menjadi Owner.');
    } catch (err) { setError(authMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold text-navy">Tambah perusahaan virtual</h2>
          <Button type="button" variant="secondary" onClick={() => setForm(DEMO)}>Isi contoh</Button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2"><Field label="Nama perusahaan" required><input className={inputCls} value={form.name} onChange={(e) => set('name', e.target.value)} /></Field></div>
            <Field label="Kode" required hint="Mis. MNA-ARS"><input className={inputCls} value={form.code} onChange={(e) => set('code', e.target.value)} /></Field>
          </div>
          <Field label="Bidang usaha"><input className={inputCls} value={form.field} onChange={(e) => set('field', e.target.value)} /></Field>
          <Field label="Alamat (simulasi)"><input className={inputCls} value={form.address} onChange={(e) => set('address', e.target.value)} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Email (simulasi)"><input className={inputCls} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></Field>
            <Field label="Telepon (simulasi)"><input className={inputCls} value={form.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
          </div>
          <Field label="Tanggal pendirian (simulasi)"><input className={inputCls} type="date" value={form.foundedAt} onChange={(e) => set('foundedAt', e.target.value)} /></Field>
          {error && <ErrorBox message={error} />}
          <Button type="submit" loading={busy}>Simpan perusahaan</Button>
          <p className="text-xs text-slate-500">Gunakan data fiktif. Jangan memakai identitas atau alamat nyata.</p>
        </form>
      </Card>

      <Card>
        <h2 className="mb-4 font-bold text-navy">Perusahaan Anda ({companies.length})</h2>
        {companies.length === 0 ? (
          <EmptyState title="Belum ada perusahaan" text="Buat perusahaan pertama Anda di formulir sebelah untuk mulai membuat dokumen." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {companies.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-3">
                <div className="rounded-lg bg-navy p-2 text-gold"><Building2 className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-navy">{c.name}</div>
                  <div className="truncate text-xs text-slate-500">{c.code} · {c.field || '—'} · sejak {formatDateId(c.foundedAt)} · {ROLE_LABEL[roles[c.id]]}</div>
                </div>
                {activeCompany?.id === c.id
                  ? <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700"><Check className="h-4 w-4" /> Aktif</span>
                  : <Button variant="secondary" onClick={() => setActiveCompanyId(c.id)}>Pilih</Button>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
