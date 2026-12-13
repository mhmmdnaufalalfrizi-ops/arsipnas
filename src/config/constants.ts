import type { DocStatus, GroupKey, Role } from '../types';

export const PLATFORM_NAME = 'ARSIPNAS';
export const DEVELOPER_NAME = 'PT. MNA CIPTA PERSADA';
export const TAGLINE = 'Digital Corporate Administration & Document Management System';
export const SIM_WATERMARK = 'DOKUMEN SIMULASI — TIDAK BERLAKU SECARA HUKUM';

export const ROLE_LABEL: Record<Role, string> = {
  owner: 'Owner',
  direktur: 'Direktur',
  hrd: 'HRD',
  sekretaris: 'Sekretaris',
  manager: 'Manager',
  staff: 'Staff',
};

// Rantai persetujuan default: Staff (pembuat) → Manager → Direktur
export const DEFAULT_CHAIN: Role[] = ['manager', 'direktur'];

export const STATUS_LABEL: Record<DocStatus, string> = {
  draft: 'Draft',
  pending: 'Menunggu Persetujuan',
  in_review: 'Dalam Peninjauan',
  revision: 'Perlu Revisi',
  approved: 'Disetujui',
  rejected: 'Ditolak',
  issued: 'Diterbitkan',
  archived: 'Diarsipkan',
};

export const STATUS_COLOR: Record<DocStatus, string> = {
  draft: 'bg-slate-100 text-slate-700',
  pending: 'bg-amber-100 text-amber-800',
  in_review: 'bg-blue-100 text-blue-800',
  revision: 'bg-orange-100 text-orange-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
  issued: 'bg-navy text-gold',
  archived: 'bg-slate-200 text-slate-600',
};

export const GROUP_LABEL: Record<GroupKey, string> = {
  keputusan: 'Dokumen Keputusan',
  kepegawaian: 'Surat Kepegawaian',
  perusahaan: 'Surat Perusahaan',
  internal: 'Dokumen Internal',
  manajemen: 'Dokumen Manajemen',
};

export const ACTION_LABEL: Record<string, string> = {
  submit: 'Diajukan',
  review: 'Ditinjau & diteruskan',
  approve: 'Disetujui',
  reject: 'Ditolak',
  revise: 'Diminta revisi',
  issue: 'Diterbitkan',
};
