import type { Timestamp } from 'firebase/firestore';

export type Role = 'owner' | 'direktur' | 'hrd' | 'sekretaris' | 'manager' | 'staff';

export type DocStatus =
  | 'draft' | 'pending' | 'in_review' | 'revision'
  | 'approved' | 'rejected' | 'issued' | 'archived';

export interface Company {
  id: string;
  code: string;
  name: string;
  field: string;
  address: string;
  email: string;
  phone: string;
  foundedAt: string;
  status: 'active' | 'inactive';
  ownerId: string;
}

export interface DocValues {
  date: string;
  place: string;
  subject: string;
  recipient: string;
  signerName: string;
  signerTitle: string;
  body: string;
  attachmentNote: string;
  notes: string;
}

export interface DocRecord extends DocValues {
  id: string;
  companyId: string;
  category: string; // kode penomoran, mis. SK
  type: string;     // key jenis dokumen
  number: string;
  fields: Record<string, string>;
  status: DocStatus;
  createdBy: string;
  createdByName: string;
  chain: Role[];
  approvalStep: number;
  verifyCode?: string;
  issuedAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ApprovalRecord {
  id: string;
  documentId: string;
  action: string;
  step: number;
  role: Role;
  note: string;
  by: string;
  byName: string;
  at?: Timestamp | null;
}

export type FieldKind = 'text' | 'textarea' | 'date';
export interface FieldDef {
  key: string;
  label: string;
  kind?: FieldKind;
  required?: boolean;
  placeholder?: string;
}

export type GroupKey = 'keputusan' | 'kepegawaian' | 'perusahaan' | 'internal' | 'manajemen';
export type LayoutKind = 'letter' | 'title' | 'memo';

export interface DocTypeDef {
  key: string;
  label: string;
  group: GroupKey;
  code: string;
  layout: LayoutKind;
  fields: FieldDef[];
  opening?: string; // boleh memuat {fieldKey}
  closing?: string;
}
