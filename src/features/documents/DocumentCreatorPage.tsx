import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { createDocumentWithNumber } from '../../services/numbering';
import { getDocument, updateDraft, canEdit } from '../../services/documents';
import { Button, Card, EmptyState, ErrorBox, Field, Spinner, inputCls, useToast } from '../../components/ui';
import { GROUP_LABEL, STATUS_LABEL } from '../../config/constants';
import { authMessage, todayISO } from '../../utils/format';
import type { DocRecord, DocValues, GroupKey } from '../../types';
import { DOC_TYPES, getDocType } from './templates';
import DocumentPreview, { type PreviewDoc } from './DocumentPreview';

const BLANK: DocValues = {
  date: todayISO(), place: '', subject: '', recipient: '', signerName: '', signerTitle: '', body: '', attachmentNote: '', notes: '',
};
const GROUPS = Object.keys(GROUP_LABEL) as GroupKey[];

export default function DocumentCreatorPage() {
  const { id } = useParams(); // ada = mode ubah
  const nav = useNavigate();
  const toast = useToast();
  const { user, activeCompany, activeRole } = useAuth();
  const [typeKey, setTypeKey] = useState(DOC_TYPES[0].key);
  const [values, setValues] = useState<DocValues>(BLANK);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [existing, setExisting] = useState<DocRecord | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    getDocument(id)
      .then((d) => {
        if (!d) { setError('Dokumen tidak ditemukan.'); return; }
        setExisting(d); setTypeKey(d.type);
        const { date, place, subject, recipient, signerName, signerTitle, body, attachmentNote, notes } = d;
        setValues({ date, place, subject, recipient, signerName, signerTitle, body, attachmentNote, notes });
        setFields(d.fields ?? {});
      })
      .catch((e) => setError(authMessage(e)))
      .finally(() => setLoading(false));
  }, [id]);

  const typeDef = getDocType(typeKey)!;
  const setV = (k: keyof DocValues, v: string) => setValues((s) => ({ ...s, [k]: v }));
  const showRecipient = typeDef.layout !== 'title';

  const preview: PreviewDoc | null = useMemo(() => {
    if (!activeCompany) return null;
    return {
      ...values, fields, number: existing?.number ?? `___/${activeCompany.code}/${typeDef.code}/__/____ (otomatis)`,
      status: existing?.status ?? 'draft',
    };
  }, [values, fields, existing, activeCompany, typeDef]);

  if (!activeCompany) {
    return <Card><EmptyState title="Pilih atau buat perusahaan dahulu" action={<Link className="font-semibold text-sec-blue" to="/app/companies">Ke halaman Perusahaan</Link>} /></Card>;
  }
  if (loading) return <Spinner />;
  if (existing && !canEdit(existing, activeRole, user!.uid)) {
    return <Card><ErrorBox message={`Dokumen berstatus "${STATUS_LABEL[existing.status]}" tidak dapat diubah, atau Anda tidak memiliki izin.`} /></Card>;
  }

  const validate = (): string => {
    if (!values.subject.trim()) return 'Perihal wajib diisi.';
    if (!values.date) return 'Tanggal dokumen wajib diisi.';
    if (!values.signerName.trim() || !values.signerTitle.trim()) return 'Nama dan jabatan penandatangan wajib diisi.';
    if (showRecipient && !values.recipient.trim()) return 'Penerima wajib diisi.';
    if (!values.body.trim()) return 'Isi dokumen wajib diisi.';
    const missing = typeDef.fields.find((f) => f.required && !fields[f.key]?.trim());
    return missing ? `${missing.label} wajib diisi.` : '';
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const msg = validate();
    setError(msg);
    if (msg) return;
    setBusy(true);
    try {
      if (existing) {
        await updateDraft(existing, values, fields, user!);
        toast('Perubahan disimpan.');
        nav(`/app/documents/${existing.id}`);
      } else {
        const r = await createDocumentWithNumber({ company: activeCompany, typeDef, values, fields, user: user! });
        toast(`Draft dibuat dengan nomor ${r.number}`);
        nav(`/app/documents/${r.id}`);
      }
    } catch (err) { setError(authMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="grid gap-6 2xl:grid-cols-[minmax(0,26rem)_1fr]">
      <form onSubmit={submit} className="space-y-3">
        <Card className="space-y-3">
          <h2 className="font-bold text-navy">{existing ? `Ubah ${existing.number}` : 'Dokumen baru'}</h2>
          <p className="text-xs text-slate-500">Perusahaan: <b>{activeCompany.name}</b></p>
          <Field label="Jenis dokumen" required>
            <select className={inputCls} value={typeKey} disabled={Boolean(existing)} onChange={(e) => { setTypeKey(e.target.value); setFields({}); }}>
              {GROUPS.map((g) => (
                <optgroup key={g} label={GROUP_LABEL[g]}>
                  {DOC_TYPES.filter((d) => d.group === g).map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
                </optgroup>
              ))}
            </select>
          </Field>
          <Field label="Nomor dokumen" hint="Dibuat otomatis saat disimpan (transaksi database, tanpa duplikasi).">
            <input className={inputCls} disabled value={existing?.number ?? 'Otomatis'} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tanggal dokumen" required><input type="date" className={inputCls} value={values.date} onChange={(e) => setV('date', e.target.value)} disabled={Boolean(existing)} /></Field>
            <Field label="Tempat"><input className={inputCls} placeholder="Kota Simulasi" value={values.place} onChange={(e) => setV('place', e.target.value)} /></Field>
          </div>
          <Field label="Perihal" required><input className={inputCls} value={values.subject} onChange={(e) => setV('subject', e.target.value)} /></Field>
          {showRecipient && (
            <Field label={typeDef.layout === 'memo' ? 'Kepada' : 'Penerima (Kepada Yth.)'} required>
              <textarea className={inputCls} rows={2} value={values.recipient} onChange={(e) => setV('recipient', e.target.value)} />
            </Field>
          )}
        </Card>

        {typeDef.fields.length > 0 && (
          <Card className="space-y-3">
            <h3 className="text-sm font-bold text-navy">Data {typeDef.label}</h3>
            {typeDef.fields.map((f) => (
              <Field key={f.key} label={f.label} required={f.required}>
                {f.kind === 'textarea' ? (
                  <textarea className={inputCls} rows={3} value={fields[f.key] ?? ''} onChange={(e) => setFields((s) => ({ ...s, [f.key]: e.target.value }))} />
                ) : (
                  <input className={inputCls} type={f.kind === 'date' ? 'date' : 'text'} value={fields[f.key] ?? ''} onChange={(e) => setFields((s) => ({ ...s, [f.key]: e.target.value }))} />
                )}
              </Field>
            ))}
          </Card>
        )}

        <Card className="space-y-3">
          <Field label="Isi dokumen" required hint="Pisahkan paragraf dengan baris baru.">
            <textarea className={inputCls} rows={8} value={values.body} onChange={(e) => setV('body', e.target.value)} />
          </Field>
          <Field label="Lampiran"><input className={inputCls} placeholder="mis. 1 (satu) berkas" value={values.attachmentNote} onChange={(e) => setV('attachmentNote', e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={typeDef.layout === 'memo' ? 'Dari (jabatan)' : 'Jabatan penandatangan'} required><input className={inputCls} value={values.signerTitle} onChange={(e) => setV('signerTitle', e.target.value)} /></Field>
            <Field label="Nama penandatangan (fiktif)" required><input className={inputCls} value={values.signerName} onChange={(e) => setV('signerName', e.target.value)} /></Field>
          </div>
          <Field label="Catatan internal" hint="Tidak dicetak pada dokumen."><textarea className={inputCls} rows={2} value={values.notes} onChange={(e) => setV('notes', e.target.value)} /></Field>
          {error && <ErrorBox message={error} />}
          <Button type="submit" loading={busy} className="w-full">{existing ? 'Simpan perubahan' : 'Simpan sebagai draft'}</Button>
          <p className="text-xs text-slate-500">Setelah tersimpan, buka detail dokumen untuk mengirimnya ke persetujuan.</p>
        </Card>
      </form>

      <div className="min-w-0">
        <div className="mb-2 text-sm font-semibold text-navy">Pratinjau A4 (langsung)</div>
        <div className="rounded-xl bg-slate-200 p-3">
          {preview && <DocumentPreview doc={preview} company={activeCompany} typeDef={typeDef} />}
        </div>
      </div>
    </div>
  );
}
