import { collection, doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../config/firebase';
import { DEFAULT_CHAIN } from '../config/constants';
import type { Company, DocTypeDef, DocValues } from '../types';
import { pad, toRomanMonth } from '../utils/format';

export interface NumberParts { seq: number; prefix: string; code: string; month: number; year: number }

/** Format default: 001/MNA-ARS/SK/XII/2026 */
export function formatNumber(p: NumberParts): string {
  return `${pad(p.seq)}/${p.prefix}/${p.code}/${toRomanMonth(p.month)}/${p.year}`;
}

/**
 * Membuat dokumen draft + nomor otomatis dalam SATU transaksi Firestore.
 * Urutan disimpan di document_sequences/{companyId}_{CODE}_{YEAR} (reset per tahun).
 * Jika dua pengguna menyimpan bersamaan, Firestore mengulang transaksi sehingga nomor tidak ganda.
 */
export async function createDocumentWithNumber(args: {
  company: Company;
  typeDef: DocTypeDef;
  values: DocValues;
  fields: Record<string, string>;
  user: User;
}): Promise<{ id: string; number: string }> {
  const { company, typeDef, values, fields, user } = args;
  const d = new Date(values.date + 'T00:00:00');
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const seqRef = doc(db, 'document_sequences', `${company.id}_${typeDef.code}_${year}`);
  const docRef = doc(collection(db, 'documents'));
  const auditRef = doc(collection(db, 'audit_logs'));

  const number = await runTransaction(db, async (tx) => {
    const snap = await tx.get(seqRef);
    const next = snap.exists() ? (snap.data().last as number) + 1 : 1;
    if (snap.exists()) {
      tx.update(seqRef, { last: next });
    } else {
      tx.set(seqRef, { companyId: company.id, category: typeDef.code, year, last: 1 });
    }
    const num = formatNumber({ seq: next, prefix: company.code || 'MNA-ARS', code: typeDef.code, month, year });
    tx.set(docRef, {
      ...values,
      companyId: company.id,
      category: typeDef.code,
      type: typeDef.key,
      number: num,
      fields,
      status: 'draft',
      chain: DEFAULT_CHAIN,
      approvalStep: 0,
      createdBy: user.uid,
      createdByName: user.displayName ?? user.email ?? 'Pengguna',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    tx.set(auditRef, {
      companyId: company.id, actorId: user.uid, actorName: user.displayName ?? user.email ?? '',
      action: 'document.create', target: docRef.id, meta: { number: num, type: typeDef.key }, at: serverTimestamp(),
    });
    return num;
  });

  return { id: docRef.id, number };
}
