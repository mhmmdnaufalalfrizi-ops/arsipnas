import { useCallback, useEffect, useState } from 'react';
import { listDocuments } from '../services/documents';
import { authMessage } from '../utils/format';
import type { DocRecord } from '../types';

/** Memuat dokumen milik perusahaan aktif (200 terbaru). */
export function useCompanyDocuments(companyId?: string) {
  const [docs, setDocs] = useState<DocRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!companyId) { setDocs([]); return; }
    setLoading(true); setError('');
    try { setDocs(await listDocuments(companyId)); }
    catch (e) { setError(authMessage(e)); }
    finally { setLoading(false); }
  }, [companyId]);

  useEffect(() => { void reload(); }, [reload]);
  return { docs, loading, error, reload };
}
