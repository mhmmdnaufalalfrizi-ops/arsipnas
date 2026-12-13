import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { Company } from '../types';

export type CompanyInput = Omit<Company, 'id' | 'ownerId'>;

/** Membuat perusahaan + menjadikan pembuatnya Owner dalam satu batch atomik. */
export async function createCompany(uid: string, input: CompanyInput): Promise<string> {
  const companyRef = doc(collection(db, 'companies'));
  const memberRef = doc(db, 'companies', companyRef.id, 'members', uid);
  const batch = writeBatch(db);
  batch.set(companyRef, { ...input, ownerId: uid, createdAt: serverTimestamp() });
  batch.set(memberRef, { uid, companyId: companyRef.id, role: 'owner', createdAt: serverTimestamp() });
  await batch.commit();
  return companyRef.id;
}
