import type { Timestamp } from 'firebase/firestore';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
export const toRomanMonth = (month1to12: number) => ROMAN[month1to12 - 1] ?? '';
export const pad = (n: number, len = 3) => String(n).padStart(len, '0');

export function todayISO(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** '2026-12-13' → '13 Desember 2026' */
export function formatDateId(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatTs(ts?: Timestamp | null): string {
  if (!ts) return '—';
  return ts.toDate().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

/** Kode verifikasi acak 10 karakter (tanpa karakter ambigu). */
export function makeVerifyCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

export function initials(name: string): string {
  return name
    .replace(/^PT\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

export function authMessage(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'Email atau kata sandi salah.',
    'auth/user-not-found': 'Akun tidak ditemukan.',
    'auth/wrong-password': 'Email atau kata sandi salah.',
    'auth/email-already-in-use': 'Email sudah terdaftar.',
    'auth/weak-password': 'Kata sandi terlalu lemah (minimal 8 karakter).',
    'auth/invalid-email': 'Format email tidak valid.',
    'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi nanti.',
    'auth/network-request-failed': 'Koneksi jaringan bermasalah.',
    'permission-denied': 'Anda tidak memiliki izin untuk tindakan ini.',
  };
  return map[code] ?? (e as Error)?.message ?? 'Terjadi kesalahan.';
}
