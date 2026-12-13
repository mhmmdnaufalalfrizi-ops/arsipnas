import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyDocuments } from '../../hooks/useCompanyDocuments';
import { Card, EmptyState, ErrorBox, Spinner, StatusBadge } from '../../components/ui';
import { ROLE_LABEL } from '../../config/constants';
import { availableActions } from '../../services/documents';
import { formatDateId } from '../../utils/format';

export default function ApprovalsPage() {
  const { activeCompany, activeRole, user } = useAuth();
  const { docs, loading, error } = useCompanyDocuments(activeCompany?.id);

  if (!activeCompany) return <Card><EmptyState title="Belum ada perusahaan aktif" /></Card>;

  const mine = docs.filter((d) => {
    const a = availableActions(d, activeRole, user!.uid);
    return (d.status === 'pending' || d.status === 'in_review') && a.includes('approve');
  });
  const waiting = docs.filter((d) => (d.status === 'pending' || d.status === 'in_review') && !mine.includes(d));
  const toIssue = docs.filter((d) => availableActions(d, activeRole, user!.uid).includes('issue'));

  const List = ({ items, empty }: { items: typeof docs; empty: string }) =>
    items.length === 0 ? <p className="py-4 text-sm text-slate-500">{empty}</p> : (
      <ul className="divide-y divide-slate-100">
        {items.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0">
              <Link to={`/app/documents/${d.id}`} className="block truncate font-semibold text-navy hover:underline">{d.subject}</Link>
              <div className="text-xs text-slate-500">{d.number} · {formatDateId(d.date)} · oleh {d.createdByName}
                {(d.status === 'pending' || d.status === 'in_review') && <> · tahap: {ROLE_LABEL[d.chain[d.approvalStep]]}</>}</div>
            </div>
            <StatusBadge status={d.status} />
          </li>
        ))}
      </ul>
    );

  return (
    <div className="space-y-6">
      {error && <ErrorBox message={error} />}
      {loading ? <Spinner /> : (
        <>
          <Card><h2 className="font-bold text-navy">Menunggu keputusan Anda ({mine.length})</h2><List items={mine} empty="Tidak ada dokumen yang menunggu Anda." /></Card>
          <Card><h2 className="font-bold text-navy">Siap diterbitkan ({toIssue.length})</h2><List items={toIssue} empty="Tidak ada dokumen berstatus disetujui." /></Card>
          <Card><h2 className="font-bold text-navy">Sedang diproses pihak lain ({waiting.length})</h2><List items={waiting} empty="Tidak ada." /></Card>
        </>
      )}
    </div>
  );
}
