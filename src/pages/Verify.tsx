import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { doc, getDoc, type Timestamp } from 'firebase/firestore';
import { CheckCircle2, XCircle } from 'lucide-react';
import { db } from '../config/firebase';
import { Logo } from '../components/Logo';
import { Spinner } from '../components/ui';
import { formatTs } from '../utils/format';

interface Verification { companyName: string; number: string; typeLabel: string; status: string; issuedAt?: Timestamp }

/** Halaman publik verifikasi internal. Hanya menampilkan data minimal (tanpa data pribadi). */
export default function VerifyPage() {
  const { code = '' } = useParams();
  const [state, setState] = useState<'loading' | 'ok' | 'missing' | 'error'>('loading');
  const [data, setData] = useState<Verification | null>(null);

  useEffect(() => {
    getDoc(doc(db, 'verifications', code.toUpperCase()))
      .then((s) => { if (s.exists()) { setData(s.data() as Verification); setState('ok'); } else setState('missing'); })
      .catch(() => setState('error'));
  }, [code]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <Link to="/"><Logo /></Link>
        <h1 className="mt-6 text-xl font-bold text-navy">Verifikasi Dokumen Internal</h1>
        {state === 'loading' && <Spinner />}
        {state === 'error' && <p className="mt-4 text-sm text-red-600">Verifikasi gagal dimuat. Coba lagi nanti.</p>}
        {state === 'missing' && (
          <div className="mt-4 flex items-start gap-2 text-red-700"><XCircle className="mt-0.5 h-5 w-5" /><p className="text-sm">Kode <b>{code}</b> tidak ditemukan di ARSIPNAS.</p></div>
        )}
        {state === 'ok' && data && (
          <div className="mt-4 space-y-3">
            <div className="flex items-start gap-2 text-emerald-700"><CheckCircle2 className="mt-0.5 h-5 w-5" /><p className="text-sm font-semibold">Dokumen ini tercatat di ARSIPNAS.</p></div>
            <dl className="space-y-1 text-sm">
              <div><dt className="inline text-slate-500">Perusahaan simulasi: </dt><dd className="inline font-medium">{data.companyName}</dd></div>
              <div><dt className="inline text-slate-500">Nomor: </dt><dd className="inline font-medium">{data.number}</dd></div>
              <div><dt className="inline text-slate-500">Jenis: </dt><dd className="inline font-medium">{data.typeLabel}</dd></div>
              <div><dt className="inline text-slate-500">Diterbitkan: </dt><dd className="inline font-medium">{formatTs(data.issuedAt)}</dd></div>
            </dl>
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
              Ini adalah <b>dokumen simulasi</b>. Tidak berlaku secara hukum dan tidak mewakili instansi atau perusahaan nyata.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
