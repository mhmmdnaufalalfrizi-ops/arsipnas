import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail,
  signInWithEmailAndPassword, signOut, updateProfile, type User,
} from 'firebase/auth';
import { collectionGroup, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import type { Company, Role } from '../types';

interface AuthState {
  user: User | null;
  loading: boolean;
  isSuperAdmin: boolean;
  companies: Company[];
  roles: Record<string, Role>;
  activeCompany: Company | null;
  activeRole: Role | null;
  setActiveCompanyId: (id: string) => void;
  refreshCompanies: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);
const ACTIVE_KEY = 'arsipnas.activeCompany';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSuperAdmin, setSuper] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [roles, setRoles] = useState<Record<string, Role>>({});
  const [activeId, setActiveId] = useState<string | null>(() => localStorage.getItem(ACTIVE_KEY));

  const loadMemberships = useCallback(async (u: User) => {
    const snap = await getDocs(query(collectionGroup(db, 'members'), where('uid', '==', u.uid)));
    const roleMap: Record<string, Role> = {};
    const list: Company[] = [];
    await Promise.all(
      snap.docs.map(async (m) => {
        const companyId = m.data().companyId as string;
        const cs = await getDoc(doc(db, 'companies', companyId));
        if (cs.exists()) {
          roleMap[companyId] = m.data().role as Role;
          list.push({ id: cs.id, ...(cs.data() as Omit<Company, 'id'>) });
        }
      }),
    );
    list.sort((a, b) => a.name.localeCompare(b.name));
    setRoles(roleMap);
    setCompanies(list);
  }, []);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const tok = await u.getIdTokenResult();
          setSuper(tok.claims.superAdmin === true);
          await loadMemberships(u);
        } catch (e) {
          console.error('Gagal memuat keanggotaan', e);
        }
      } else {
        setCompanies([]); setRoles({}); setSuper(false);
      }
      setLoading(false);
    });
  }, [loadMemberships]);

  const activeCompany = useMemo(
    () => companies.find((c) => c.id === activeId) ?? companies[0] ?? null,
    [companies, activeId],
  );
  const activeRole = activeCompany ? roles[activeCompany.id] ?? null : null;

  const value: AuthState = {
    user, loading, isSuperAdmin, companies, roles, activeCompany, activeRole,
    setActiveCompanyId: (id) => { localStorage.setItem(ACTIVE_KEY, id); setActiveId(id); },
    refreshCompanies: async () => { if (auth.currentUser) await loadMemberships(auth.currentUser); },
    login: async (email, password) => { await signInWithEmailAndPassword(auth, email, password); },
    register: async (name, email, password) => {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      await setDoc(doc(db, 'users', cred.user.uid), {
        displayName: name, email, status: 'active', createdAt: serverTimestamp(),
      });
    },
    logout: async () => { await signOut(auth); },
    resetPassword: async (email) => { await sendPasswordResetEmail(auth, email); },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return v;
}
