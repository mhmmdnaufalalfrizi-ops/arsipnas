import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Building2, CheckSquare, FilePlus2, Files, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../contexts/AuthContext';
import { ROLE_LABEL } from '../config/constants';

const NAV = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/companies', label: 'Perusahaan', icon: Building2 },
  { to: '/app/documents/new', label: 'Document Creator', icon: FilePlus2 },
  { to: '/app/documents', label: 'Dokumen & Arsip', icon: Files, end: true },
  { to: '/app/approvals', label: 'Persetujuan', icon: CheckSquare },
];

const TITLES: Record<string, string> = {
  '/app': 'Dashboard', '/app/companies': 'Perusahaan', '/app/documents': 'Dokumen & Arsip',
  '/app/documents/new': 'Document Creator', '/app/approvals': 'Persetujuan',
};

export default function AppLayout() {
  const { user, logout, companies, activeCompany, activeRole, setActiveCompanyId } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const nav = useNavigate();
  const title = TITLES[pathname] ?? (pathname.includes('/edit') ? 'Ubah Dokumen' : 'Detail Dokumen');

  return (
    <div className="app-root flex h-screen overflow-hidden">
      {open && <div className="no-print fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy p-4 transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="mb-6 flex items-center justify-between">
          <Logo light />
          <button className="text-white lg:hidden" onClick={() => setOpen(false)} aria-label="Tutup menu"><X /></button>
        </div>
        <nav className="flex-1 space-y-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to} to={to} end={end} onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-dark-blue text-gold' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}
            >
              <Icon className="h-4 w-4" /> {label}
            </NavLink>
          ))}
        </nav>
        <p className="mt-4 text-[11px] leading-snug text-slate-400">Platform simulasi. Seluruh dokumen tidak berlaku secara hukum.</p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Buka menu"><Menu /></button>
          <div className="min-w-0">
            <div className="text-xs text-slate-400">ARSIPNAS / {activeCompany?.name ?? '—'}</div>
            <h1 className="truncate font-bold text-navy">{title}</h1>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {companies.length > 0 && (
              <select
                value={activeCompany?.id ?? ''} onChange={(e) => setActiveCompanyId(e.target.value)}
                className="max-w-[10rem] rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm sm:max-w-xs" aria-label="Pilih perusahaan"
              >
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
            <div className="hidden text-right text-xs sm:block">
              <div className="font-semibold text-navy">{user?.displayName ?? user?.email}</div>
              <div className="text-slate-500">{activeRole ? ROLE_LABEL[activeRole] : 'Tanpa peran'}</div>
            </div>
            <button
              onClick={async () => { await logout(); nav('/'); }}
              className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50" aria-label="Keluar" title="Keluar"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>
        <main className="app-main flex-1 overflow-y-auto p-4 md:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
