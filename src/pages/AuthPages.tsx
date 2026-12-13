import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { Button, ErrorBox, Field, inputCls } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { authMessage } from '../utils/format';
import { firebaseReady } from '../config/firebase';

function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-navy to-dark-blue p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <Link to="/"><Logo /></Link>
        <h1 className="mt-6 text-xl font-bold text-navy">{title}</h1>
        <p className="mb-5 text-sm text-slate-500">{subtitle}</p>
        {!firebaseReady && <div className="mb-4"><ErrorBox message="Konfigurasi Firebase belum diisi. Salin .env.example menjadi .env dan isi nilainya." /></div>}
        {children}
      </div>
    </div>
  );
}

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export function LoginPage() {
  const { login, user } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/app" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!emailOk(email)) return setError('Format email tidak valid.');
    if (!password) return setError('Kata sandi wajib diisi.');
    setBusy(true);
    try { await login(email, password); nav('/app'); }
    catch (err) { setError(authMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <Shell title="Masuk ke ARSIPNAS" subtitle="Gunakan akun Anda untuk mengelola perusahaan simulasi.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" required><input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
        <Field label="Kata sandi" required><input className={inputCls} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></Field>
        {error && <ErrorBox message={error} />}
        <Button type="submit" loading={busy} className="w-full">Masuk</Button>
        <div className="flex justify-between text-sm">
          <Link className="text-sec-blue hover:underline" to="/forgot-password">Lupa kata sandi?</Link>
          <Link className="text-sec-blue hover:underline" to="/register">Daftar akun</Link>
        </div>
      </form>
    </Shell>
  );
}

export function RegisterPage() {
  const { register, user } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/app" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 3) return setError('Nama minimal 3 karakter.');
    if (!emailOk(email)) return setError('Format email tidak valid.');
    if (password.length < 8) return setError('Kata sandi minimal 8 karakter.');
    if (password !== confirm) return setError('Konfirmasi kata sandi tidak sama.');
    setBusy(true);
    try { await register(name.trim(), email, password); nav('/app'); }
    catch (err) { setError(authMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <Shell title="Buat akun" subtitle="Daftar untuk membangun perusahaan virtual Anda.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nama lengkap" required><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Email" required><input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Kata sandi" required hint="Minimal 8 karakter."><input className={inputCls} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></Field>
        <Field label="Ulangi kata sandi" required><input className={inputCls} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" /></Field>
        {error && <ErrorBox message={error} />}
        <Button type="submit" loading={busy} className="w-full">Daftar</Button>
        <p className="text-center text-sm">Sudah punya akun? <Link className="text-sec-blue hover:underline" to="/login">Masuk</Link></p>
      </form>
    </Shell>
  );
}

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!emailOk(email)) return setError('Format email tidak valid.');
    setBusy(true);
    try { await resetPassword(email); setSent(true); }
    catch (err) { setError(authMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <Shell title="Reset kata sandi" subtitle="Kami akan mengirim tautan reset ke email Anda.">
      {sent ? (
        <div className="space-y-3 text-sm">
          <p className="rounded-lg bg-emerald-50 p-3 text-emerald-800">Jika email terdaftar, tautan reset telah dikirim. Periksa kotak masuk dan folder spam.</p>
          <Link className="text-sec-blue hover:underline" to="/login">Kembali ke halaman masuk</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Email" required><input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          {error && <ErrorBox message={error} />}
          <Button type="submit" loading={busy} className="w-full">Kirim tautan reset</Button>
          <Link className="block text-center text-sm text-sec-blue hover:underline" to="/login">Kembali</Link>
        </form>
      )}
    </Shell>
  );
}
