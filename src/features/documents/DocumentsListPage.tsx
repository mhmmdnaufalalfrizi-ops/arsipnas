import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyDocuments } from '../../hooks/useCompanyDocuments';
import { Card, EmptyState, ErrorBox, Spinner, StatusBadge, inputCls } from '../../components/ui';
import { STATUS_LABEL } from '../../config/constants';
import { formatDateId } from '../../utils/format';
import type { DocStatus } from '../../types';
import { getDocType } from './templates';

const PAGE = 15;

export default function DocumentsListPage() {
  const { activeCompany } = useAuth();
  const { docs, loading, error } = useCompanyDocuments(activeCompany?.id);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | DocStatus>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return docs.filter((d) =>
      (status === 'all' || d.status === status) &&
      (!from || d.date >= from) && (!to || d.date <= to) &&
      (!s || d.number.toLowerCase().includes(s) || d.subject.toLowerCase().includes(s) || d.category.toLowerCase().includes(s)));
  }, [docs, q, status, from, to]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const view = filtered.slice((page - 1) * PAGE, page * PAGE);

  if (!activeCompany) return <Card><EmptyState title="Belum ada perusahaan aktif" action={<Link className="font-semibold text-sec-blue" to="/app/companies">Buat perusahaan</Link>} /></Card>;

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="relative min-w-[12rem] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input className={`${inputCls} pl-9`} placeholder="Cari nomor, perihal, atau kode kategori…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
        <select className={`${inputCls} !w-auto`} value={status} onChange={(e) => { setStatus(e.target.value as 'all' | DocStatus); setPage(1); }}>
          <option value="all">Semua status</option>
          {(Object.keys(STATUS_LABEL) as DocStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <input type="date" className={`${inputCls} !w-auto`} value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} aria-label="Dari tanggal" />
        <input type="date" className={`${inputCls} !w-auto`} value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} aria-label="Sampai tanggal" />
        <Link to="/app/documents/new" className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-dark-blue"><Plus className="h-4 w-4" /> Dokumen baru</Link>
      </div>

      {error && <ErrorBox message={error} />}
      {loading ? <Spinner /> : filtered.length === 0 ? (
        <EmptyState title="Tidak ada dokumen" text="Ubah filter pencarian atau buat dokumen baru." />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr><th className="py-2 pr-3">Nomor</th><th className="pr-3">Jenis</th><th className="pr-3">Perihal</th><th className="pr-3">Tanggal</th><th>Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {view.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 font-mono text-xs"><Link className="text-sec-blue hover:underline" to={`/app/documents/${d.id}`}>{d.number}</Link></td>
                    <td className="pr-3">{getDocType(d.type)?.label ?? d.type}</td>
                    <td className="max-w-xs truncate pr-3">{d.subject}</td>
                    <td className="whitespace-nowrap pr-3">{formatDateId(d.date)}</td>
                    <td><StatusBadge status={d.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
            <span>{filtered.length} dokumen (maks. 200 terbaru dimuat)</span>
            <div className="flex items-center gap-2">
              <button className="rounded border px-3 py-1 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</button>
              <span>{page} / {pages}</span>
              <button className="rounded border px-3 py-1 disabled:opacity-40" disabled={page >= pages} onClick={() => setPage(page + 1)}>Berikutnya</button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
