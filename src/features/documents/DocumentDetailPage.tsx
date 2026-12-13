import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, Pencil, Printer } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { availableActions, canEdit, getDocument, listApprovals, performAction, type Action } from '../../services/documents';
import { Button, Card, ErrorBox, Spinner, StatusBadge, inputCls, useToast } from '../../components/ui';
import { ACTION_LABEL, ROLE_LABEL } from '../../config/constants';
import { authMessage, formatTs } from '../../utils/format';
import { exportElementToPdf, safeFilename } from '../../utils/pdf';
import type { ApprovalRecord, DocRecord } from '../../types';
import { getDocType } from './templates';
import DocumentPreview from './DocumentPreview';

const LABEL: Record<Action, string> = {
  submit: 'Kirim untuk persetujuan', approve: 'Setujui', revise: 'Minta revisi', reject: 'Tolak',
  issue: 'Terbitkan dokumen', archive: 'Arsipkan',
};

export default function DocumentDetailPage() {
  const { id = '' } = useParams();
  const { user, activeCompany, activeRole } = useAuth();
  const toast = useToast();
  const contentRef = useRef<HTMLDivElement>(null);
  const [docRec, setDocRec] = useState<DocRecord | null>(null);
  const [history, setHistory] = useState<ApprovalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<string>('');

  const load = useCallback(async () => {
    if (!activeCompany) return;
    setLoading(true); setError('');
    try {
      const d = await getDocument(id);
      if (!d) { setError('Dokumen tidak ditemukan.'); setDocRec(null); return; }
      if (d.companyId !== activeCompany.id) { setError('Dokumen ini milik perusahaan lain. Ganti perusahaan aktif di header.'); setDocRec(null); return; }
      setDocRec(d);
      setHistory(await listApprovals(activeCompany.id, id));
    } catch (e) { setError(authMessage(e)); }
    finally { setLoading(false); }
  }, [id, activeCompany]);

  useEffect(() => { void load(); }, [load]);

  if (loading) return <Spinner />;
  if (error || !docRec || !activeCompany) return <div className="space-y-3"><ErrorBox message={error || 'Dokumen tidak tersedia.'} /><Link className="text-sm text-sec-blue" to="/app/documents">← Kembali</Link></div>;

  const typeDef = getDocType(docRec.type)!;
  const actions = availableActions(docRec, activeRole, user!.uid);
  const needsNote = actions.includes('revise') || actions.includes('reject');

  const run = async (a: Action) => {
    setBusy(a);
    try {
      await performAction({ action: a, docRec, company: activeCompany, role: activeRole!, user: user!, note });
      toast(`${LABEL[a]} — berhasil.`);
      setNote('');
      await load();
    } catch (e) { toast(authMessage(e), 'error'); }
    finally { setBusy(''); }
  };

  const download = async () => {
    if (!contentRef.current) return;
    setBusy('pdf');
    try { await exportElementToPdf(contentRef.current, `${safeFilename(docRec.number)}.pdf`, docRec.number); }
    catch (e) { toast(`Gagal membuat PDF: ${authMessage(e)}`, 'error'); }
    finally { setBusy(''); }
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center gap-3">
        <Link to="/app/documents" className="text-sm text-sec-blue hover:underline">← Daftar dokumen</Link>
        <h2 className="font-bold text-navy">{docRec.number}</h2>
        <StatusBadge status={docRec.status} />
        <div className="ml-auto flex flex-wrap gap-2">
          {canEdit(docRec, activeRole, user!.uid) && (
            <Link to={`/app/documents/${docRec.id}/edit`} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50"><Pencil className="h-4 w-4" /> Ubah</Link>
          )}
          <Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Cetak</Button>
          <Button variant="gold" loading={busy === 'pdf'} onClick={download}><Download className="h-4 w-4" /> Unduh PDF</Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 rounded-xl bg-slate-200 p-3">
          <DocumentPreview ref={contentRef} doc={docRec} company={activeCompany} typeDef={typeDef} />
        </div>

        <div className="no-print space-y-4">
          <Card>
            <h3 className="mb-2 font-bold text-navy">Tindakan</h3>
            {actions.length === 0 ? (
              <p className="text-sm text-slate-500">Tidak ada tindakan untuk peran Anda pada status ini.</p>
            ) : (
              <div className="space-y-3">
                {needsNote && <textarea className={inputCls} rows={3} placeholder="Catatan (wajib untuk revisi/tolak)" value={note} onChange={(e) => setNote(e.target.value)} />}
                <div className="flex flex-wrap gap-2">
                  {actions.map((a) => (
                    <Button key={a} variant={a === 'reject' ? 'danger' : a === 'approve' || a === 'issue' ? 'primary' : 'secondary'} loading={busy === a} disabled={Boolean(busy)} onClick={() => run(a)}>{LABEL[a]}</Button>
                  ))}
                </div>
              </div>
            )}
            {docRec.status === 'pending' || docRec.status === 'in_review' ? (
              <p className="mt-3 text-xs text-slate-500">Menunggu tahap: <b>{ROLE_LABEL[docRec.chain[docRec.approvalStep]]}</b> ({docRec.approvalStep + 1}/{docRec.chain.length})</p>
            ) : null}
          </Card>

          <Card>
            <h3 className="mb-2 font-bold text-navy">Riwayat persetujuan</h3>
            {history.length === 0 ? <p className="text-sm text-slate-500">Belum ada riwayat.</p> : (
              <ol className="space-y-3">
                {history.map((h) => (
                  <li key={h.id} className="border-l-2 border-gold pl-3 text-sm">
                    <div className="font-semibold text-navy">{ACTION_LABEL[h.action] ?? h.action}</div>
                    <div className="text-xs text-slate-500">{h.byName} ({ROLE_LABEL[h.role]}) · {formatTs(h.at)}</div>
                    {h.note && <div className="mt-1 rounded bg-slate-50 p-2 text-xs">{h.note}</div>}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
