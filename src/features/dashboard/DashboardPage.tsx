import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Building2, CheckCircle2, Clock, FileText } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyDocuments } from '../../hooks/useCompanyDocuments';
import { Card, EmptyState, ErrorBox, Spinner, StatusBadge } from '../../components/ui';
import { STATUS_LABEL } from '../../config/constants';
import { formatTs } from '../../utils/format';
import type { DocStatus } from '../../types';

const ORDER: DocStatus[] = ['draft', 'pending', 'in_review', 'revision', 'approved', 'rejected', 'issued', 'archived'];

export default function DashboardPage() {
  const { companies, activeCompany } = useAuth();
  const { docs, loading, error } = useCompanyDocuments(activeCompany?.id);

  if (!activeCompany) {
    return (
      <Card>
        <EmptyState
          title="Belum ada perusahaan"
          text="Buat perusahaan virtual pertama Anda untuk mulai memakai ARSIPNAS."
          action={<Link to="/app/companies" className="rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white">Buat perusahaan</Link>}
        />
      </Card>
    );
  }

  const count = (s: DocStatus[]) => docs.filter((d) => s.includes(d.status)).length;
  const stats = [
    { label: 'Perusahaan Anda', value: companies.length, icon: Building2 },
    { label: 'Total dokumen', value: docs.length, icon: FileText },
    { label: 'Menunggu persetujuan', value: count(['pending', 'in_review']), icon: Clock },
    { label: 'Disetujui / terbit', value: count(['approved', 'issued', 'archived']), icon: CheckCircle2 },
  ];
  const chart = ORDER.map((s) => ({ name: STATUS_LABEL[s], total: count([s]) }));

  return (
    <div className="space-y-6">
      {error && <ErrorBox message={error} />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="flex items-center gap-4">
            <div className="rounded-lg bg-navy p-3 text-gold"><Icon className="h-5 w-5" /></div>
            <div><div className="text-2xl font-extrabold text-navy">{loading ? '…' : value}</div><div className="text-xs text-slate-500">{label}</div></div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <h2 className="mb-3 font-bold text-navy">Dokumen berdasarkan status — {activeCompany.name}</h2>
          {loading ? <Spinner /> : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={55} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="total" radius={[4, 4, 0, 0]}>
                    {chart.map((_, i) => <Cell key={i} fill={i % 2 ? '#34516F' : '#17283D'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 font-bold text-navy">Dokumen terbaru</h2>
          {loading ? <Spinner /> : docs.length === 0 ? (
            <EmptyState title="Belum ada dokumen" action={<Link to="/app/documents/new" className="text-sm font-semibold text-sec-blue">Buat dokumen</Link>} />
          ) : (
            <ul className="divide-y divide-slate-100">
              {docs.slice(0, 6).map((d) => (
                <li key={d.id} className="py-2.5">
                  <Link to={`/app/documents/${d.id}`} className="block hover:opacity-80">
                    <div className="truncate text-sm font-semibold text-navy">{d.subject}</div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate">{d.number}</span><StatusBadge status={d.status} />
                    </div>
                    <div className="text-[11px] text-slate-400">{formatTs(d.updatedAt ?? d.createdAt)}</div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <p className="text-xs text-slate-400">Statistik pegawai, surat masuk, dan surat keluar akan tampil setelah modul tersebut dibangun.</p>
    </div>
  );
}
