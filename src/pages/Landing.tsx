import { Link } from 'react-router-dom';
import { Archive, FileText, GitBranch, Hash, QrCode, ShieldCheck } from 'lucide-react';
import { Logo } from '../components/Logo';
import { DEVELOPER_NAME, TAGLINE } from '../config/constants';

const FEATURES = [
  { icon: FileText, title: 'Document Creator', text: '28 jenis dokumen dengan template berbeda dan formulir dinamis, tampil sebagai surat A4 siap cetak.' },
  { icon: Hash, title: 'Penomoran Otomatis', text: 'Nomor surat berurutan per perusahaan, kategori, dan tahun — dijamin tanpa duplikasi lewat transaksi database.' },
  { icon: GitBranch, title: 'Alur Persetujuan', text: 'Persetujuan bertingkat Staff → Manager → Direktur lengkap dengan catatan revisi dan riwayat.' },
  { icon: Archive, title: 'Arsip Terjaga', text: 'Dokumen yang diterbitkan tidak dapat diubah diam-diam; setiap perubahan tercatat.' },
  { icon: QrCode, title: 'Verifikasi Internal', text: 'Setiap dokumen terbit memiliki kode dan QR verifikasi internal.' },
  { icon: ShieldCheck, title: 'Akses Berbasis Peran', text: 'Hak akses ditegakkan di Firestore Security Rules dan terisolasi per perusahaan.' },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="bg-navy">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Logo light />
          <div className="flex gap-2">
            <Link to="/login" className="rounded-lg px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">Login</Link>
            <Link to="/register" className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-navy hover:brightness-95">Daftar</Link>
          </div>
        </div>
      </header>

      <section className="bg-gradient-to-br from-navy via-dark-blue to-sec-blue text-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-gold">{DEVELOPER_NAME}</p>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight md:text-5xl">Administrasi perusahaan digital, dalam satu platform simulasi.</h1>
          <p className="mt-2 text-lg text-slate-200">{TAGLINE}</p>
          <p className="mt-5 max-w-2xl text-slate-300">
            ARSIPNAS memungkinkan Anda membangun perusahaan virtual, membuat surat resmi internal, memproses persetujuan,
            dan mengelola arsip — seluruhnya simulasi fiktif tanpa kekuatan hukum.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="rounded-lg bg-gold px-6 py-3 font-semibold text-navy hover:brightness-95">Mulai Sekarang</Link>
            <Link to="/login" className="rounded-lg border border-white/30 px-6 py-3 font-semibold hover:bg-white/10">Masuk</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-2xl font-bold text-navy">Fitur utama</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 inline-flex rounded-lg bg-navy p-2.5 text-gold"><Icon className="h-5 w-5" /></div>
              <h3 className="font-bold text-navy">{title}</h3>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-navy py-8 text-center text-sm text-slate-300">
        <p className="font-semibold text-white">{DEVELOPER_NAME}</p>
        <p>ARSIPNAS — platform simulasi. Seluruh data, nomor, dan tanda tangan bersifat fiktif dan tidak berlaku secara hukum.</p>
        <p className="mt-1 text-xs text-slate-400">© {new Date().getFullYear()} {DEVELOPER_NAME}</p>
      </footer>
    </div>
  );
}
