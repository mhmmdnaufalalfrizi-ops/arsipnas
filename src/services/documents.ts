import {
  collection, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, where, writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../config/firebase';
import type { ApprovalRecord, Company, DocRecord, DocValues, Role } from '../types';
import { getDocType } from '../features/documents/templates';
import { makeVerifyCode } from '../utils/format';

export async function listDocuments(companyId: string, max = 200): Promise<DocRecord[]> {
  const q = query(collection(db, 'documents'), where('companyId', '==', companyId), orderBy('createdAt', 'desc'), limit(max));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DocRecord, 'id'>) }));
}

export async function getDocument(id: string): Promise<DocRecord | null> {
  const s = await getDoc(doc(db, 'documents', id));
  return s.exists() ? { id: s.id, ...(s.data() as Omit<DocRecord, 'id'>) } : null;
}

export async function listApprovals(companyId: string, documentId: string): Promise<ApprovalRecord[]> {
  const q = query(
    collection(db, 'approvals'),
    where('companyId', '==', companyId), where('documentId', '==', documentId), orderBy('at', 'asc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApprovalRecord, 'id'>) }));
}

/** Simpan perubahan draft/revisi. Snapshot versi lama disimpan di subkoleksi revisions. */
export async function updateDraft(
  existing: DocRecord, values: DocValues, fields: Record<string, string>, user: User,
): Promise<void> {
  const batch = writeBatch(db);
  const ref = doc(db, 'documents', existing.id);
  const { id: _id, ...snapshot } = existing;
  batch.set(doc(collection(db, 'documents', existing.id, 'revisions')), {
    snapshot: JSON.parse(JSON.stringify({ ...snapshot, createdAt: null, updatedAt: null, issuedAt: null })),
    by: user.uid, at: serverTimestamp(),
    note: existing.status === 'revision' ? 'Revisi setelah permintaan perbaikan' : 'Perubahan draft',
  });
  batch.update(ref, { ...values, fields, status: 'draft', updatedAt: serverTimestamp() });
  batch.set(doc(collection(db, 'audit_logs')), {
    companyId: existing.companyId, actorId: user.uid, actorName: user.displayName ?? user.email ?? '',
    action: 'document.update', target: existing.id, meta: { number: existing.number }, at: serverTimestamp(),
  });
  await batch.commit();
}

export type Action = 'submit' | 'approve' | 'revise' | 'reject' | 'issue' | 'archive';

/** Aksi yang boleh dilakukan pengguna pada dokumen (pemeriksaan UI; Rules menjadi penjaga sebenarnya). */
export function availableActions(d: DocRecord, role: Role | null, uid: string): Action[] {
  if (!role) return [];
  const out: Action[] = [];
  const isOwner = role === 'owner';
  const stepRole = d.chain[d.approvalStep];
  if ((d.status === 'draft' || d.status === 'revision') && (d.createdBy === uid || isOwner || role === 'sekretaris')) out.push('submit');
  if ((d.status === 'pending' || d.status === 'in_review') && (role === stepRole || isOwner)) out.push('approve', 'revise', 'reject');
  if (d.status === 'approved' && ['owner', 'sekretaris', 'direktur'].includes(role)) out.push('issue');
  if (d.status === 'issued' && ['owner', 'sekretaris'].includes(role)) out.push('archive');
  return out;
}

export function canEdit(d: DocRecord, role: Role | null, uid: string): boolean {
  return (d.status === 'draft' || d.status === 'revision') &&
    (d.createdBy === uid || role === 'owner' || role === 'sekretaris');
}

export async function performAction(args: {
  action: Action; docRec: DocRecord; company: Company; role: Role; user: User; note?: string;
}): Promise<void> {
  const { action, docRec, company, role, user, note = '' } = args;
  if (!availableActions(docRec, role, user.uid).includes(action)) throw new Error('Tindakan tidak diizinkan untuk peran/status ini.');
  if ((action === 'revise' || action === 'reject') && !note.trim()) throw new Error('Catatan wajib diisi.');

  const ref = doc(db, 'documents', docRec.id);
  const batch = writeBatch(db);
  const actorName = user.displayName ?? user.email ?? 'Pengguna';
  let patch: Record<string, unknown> = {};
  let approvalAction: string | null = null;
  let message = '';

  switch (action) {
    case 'submit':
      patch = { status: 'pending', approvalStep: 0 };
      approvalAction = 'submit'; message = `Dokumen ${docRec.number} diajukan untuk persetujuan`;
      break;
    case 'approve': {
      const last = docRec.approvalStep + 1 >= docRec.chain.length;
      if (last) { patch = { status: 'approved' }; approvalAction = 'approve'; message = `Dokumen ${docRec.number} disetujui`; }
      else { patch = { status: 'in_review', approvalStep: docRec.approvalStep + 1 }; approvalAction = 'review'; message = `Dokumen ${docRec.number} diteruskan ke tahap berikutnya`; }
      break;
    }
    case 'revise': patch = { status: 'revision' }; approvalAction = 'revise'; message = `Dokumen ${docRec.number} perlu revisi`; break;
    case 'reject': patch = { status: 'rejected' }; approvalAction = 'reject'; message = `Dokumen ${docRec.number} ditolak`; break;
    case 'issue': {
      const code = makeVerifyCode();
      patch = { status: 'issued', verifyCode: code, issuedAt: serverTimestamp() };
      approvalAction = 'issue'; message = `Dokumen ${docRec.number} diterbitkan`;
      const typeDef = getDocType(docRec.type);
      batch.set(doc(db, 'verifications', code), {
        companyId: company.id, companyName: company.name, number: docRec.number,
        typeLabel: typeDef?.label ?? docRec.type, status: 'issued', simulation: true, issuedAt: serverTimestamp(),
      });
      break;
    }
    case 'archive':
      patch = { status: 'archived' }; message = `Dokumen ${docRec.number} diarsipkan`;
      batch.set(doc(collection(db, 'archives')), {
        companyId: company.id, documentId: docRec.id, number: docRec.number, subject: docRec.subject,
        category: docRec.category, folder: docRec.category, by: user.uid, archivedAt: serverTimestamp(),
      });
      break;
  }

  batch.update(ref, { ...patch, updatedAt: serverTimestamp() });
  if (approvalAction) {
    batch.set(doc(collection(db, 'approvals')), {
      companyId: company.id, documentId: docRec.id, action: approvalAction, step: docRec.approvalStep,
      role, note: note.trim(), by: user.uid, byName: actorName, at: serverTimestamp(),
    });
  }
  batch.set(doc(collection(db, 'audit_logs')), {
    companyId: company.id, actorId: user.uid, actorName, action: `document.${action}`, target: docRec.id,
    meta: { number: docRec.number, note: note.trim() }, at: serverTimestamp(),
  });
  if (docRec.createdBy !== user.uid) {
    batch.set(doc(collection(db, 'notifications')), {
      companyId: company.id, toUid: docRec.createdBy, message, documentId: docRec.id, read: false, at: serverTimestamp(),
    });
  }
  await batch.commit();
}
