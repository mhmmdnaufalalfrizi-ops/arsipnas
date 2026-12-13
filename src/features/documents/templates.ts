import type { DocTypeDef, FieldDef, GroupKey } from '../../types';

const t = (label: string, kind: FieldDef['kind'] = 'text', required = false): Omit<FieldDef, 'key'> => ({
  label, kind, required,
});
const f = (key: string, def: Omit<FieldDef, 'key'>): FieldDef => ({ key, ...def });

const GROUP_CODE: Record<GroupKey, string> = {
  keputusan: 'SK',
  kepegawaian: 'KP',
  perusahaan: 'SP',
  internal: 'INT',
  manajemen: 'MJ',
};

function def(
  key: string, label: string, group: GroupKey, fields: FieldDef[],
  opts: Partial<Pick<DocTypeDef, 'code' | 'layout' | 'opening' | 'closing'>> = {},
): DocTypeDef {
  const layout = opts.layout ?? (group === 'keputusan' || group === 'manajemen' ? 'title' : 'letter');
  return { key, label, group, fields, code: opts.code ?? GROUP_CODE[group], layout, opening: opts.opening, closing: opts.closing };
}

const CLOSING = 'Demikian dokumen simulasi ini dibuat untuk dipergunakan sebagaimana mestinya dalam lingkup simulasi ARSIPNAS.';

const menimbang = f('menimbang', t('Menimbang', 'textarea'));
const empName = f('employeeName', t('Nama pegawai', 'text', true));

export const DOC_TYPES: DocTypeDef[] = [
  // A. Dokumen keputusan
  def('sk_direksi', 'Surat Keputusan Direksi', 'keputusan', [menimbang, f('mengingat', t('Mengingat', 'textarea'))], { code: 'SK' }),
  def('sk_pengangkatan', 'Surat Keputusan Pengangkatan', 'keputusan',
    [menimbang, empName, f('newPosition', t('Jabatan baru', 'text', true)), f('effectiveDate', t('Berlaku mulai', 'date'))], { code: 'SK' }),
  def('sk_mutasi', 'Surat Keputusan Mutasi', 'keputusan',
    [menimbang, empName, f('fromPosition', t('Jabatan asal')), f('toPosition', t('Jabatan tujuan', 'text', true)), f('effectiveDate', t('Berlaku mulai', 'date'))], { code: 'SK' }),
  def('sk_pemberhentian', 'Surat Keputusan Pemberhentian', 'keputusan',
    [menimbang, empName, f('position', t('Jabatan')), f('effectiveDate', t('Berlaku mulai', 'date')), f('reason', t('Alasan', 'textarea'))], { code: 'SK' }),
  def('penetapan_jabatan', 'Surat Penetapan Jabatan', 'keputusan',
    [menimbang, empName, f('position', t('Jabatan ditetapkan', 'text', true)), f('effectiveDate', t('Berlaku mulai', 'date'))], { code: 'SK' }),

  // B. Surat kepegawaian
  def('surat_tugas', 'Surat Tugas', 'kepegawaian',
    [empName, f('position', t('Jabatan')), f('taskDescription', t('Uraian tugas', 'textarea', true)),
     f('startDate', t('Tanggal mulai', 'date')), f('endDate', t('Tanggal selesai', 'date')), f('location', t('Lokasi tugas'))],
    { code: 'ST', opening: 'Yang bertanda tangan di bawah ini menugaskan {employeeName} untuk melaksanakan tugas sebagaimana berikut:' }),
  def('ket_kerja', 'Surat Keterangan Kerja', 'kepegawaian',
    [empName, f('employeeNo', t('ID pegawai')), f('position', t('Jabatan')), f('joinedAt', t('Tanggal bergabung', 'date'))],
    { opening: 'Dengan ini menerangkan bahwa pegawai simulasi berikut:' }),
  def('peringatan', 'Surat Peringatan', 'kepegawaian',
    [empName, f('position', t('Jabatan')), f('violation', t('Pelanggaran / alasan', 'textarea', true))],
    { opening: 'Berdasarkan hasil pemeriksaan internal simulasi, kami menyampaikan peringatan kepada {employeeName}:' }),
  def('undangan', 'Surat Undangan', 'kepegawaian',
    [f('eventName', t('Nama acara', 'text', true)), f('eventDate', t('Tanggal acara', 'date')), f('eventTime', t('Waktu')), f('eventPlace', t('Tempat'))],
    { opening: 'Dengan hormat, kami mengundang Bapak/Ibu untuk menghadiri acara berikut:' }),
  def('cuti', 'Surat Permohonan Cuti', 'kepegawaian',
    [f('leaveType', t('Jenis cuti')), f('startDate', t('Mulai cuti', 'date', true)), f('endDate', t('Selesai cuti', 'date', true)), f('reason', t('Alasan', 'textarea'))],
    { opening: 'Dengan hormat, saya mengajukan permohonan cuti dengan rincian berikut:' }),
  def('ket_jabatan', 'Surat Keterangan Jabatan', 'kepegawaian',
    [empName, f('employeeNo', t('ID pegawai')), f('position', t('Jabatan', 'text', true))],
    { opening: 'Dengan ini menerangkan bahwa pegawai simulasi berikut menjabat sebagaimana tercantum:' }),

  // C. Surat perusahaan
  def('edaran', 'Surat Edaran', 'perusahaan', [], { opening: 'Dengan hormat, bersama ini kami sampaikan edaran sebagai berikut:' }),
  def('pemberitahuan', 'Surat Pemberitahuan', 'perusahaan', [], { opening: 'Dengan hormat, melalui surat ini kami memberitahukan hal berikut:' }),
  def('permohonan', 'Surat Permohonan', 'perusahaan', [], { opening: 'Dengan hormat, melalui surat ini kami mengajukan permohonan sebagai berikut:' }),
  def('pengantar', 'Surat Pengantar', 'perusahaan', [f('enclosures', t('Dokumen yang disertakan', 'textarea'))],
    { opening: 'Bersama surat ini kami sampaikan dokumen sebagaimana tercantum di bawah:' }),
  def('kuasa', 'Surat Kuasa Simulasi', 'perusahaan',
    [f('grantorName', t('Pemberi kuasa', 'text', true)), f('granteeName', t('Penerima kuasa', 'text', true)), f('authority', t('Lingkup kuasa', 'textarea', true))],
    { opening: 'Yang bertanda tangan di bawah ini memberikan kuasa simulasi kepada pihak berikut:' }),
  def('pernyataan', 'Surat Pernyataan', 'perusahaan',
    [f('declarantName', t('Nama yang menyatakan', 'text', true)), f('declarantPosition', t('Jabatan'))],
    { opening: 'Yang bertanda tangan di bawah ini menyatakan hal-hal sebagai berikut:' }),

  // D. Dokumen internal
  def('memo', 'Memo Internal', 'internal', [], { code: 'MI', layout: 'memo' }),
  def('nota_dinas', 'Nota Dinas Internal', 'internal', [], { code: 'ND', layout: 'memo' }),
  def('berita_acara', 'Berita Acara', 'internal',
    [f('eventName', t('Kegiatan', 'text', true)), f('eventDate', t('Tanggal', 'date')), f('eventPlace', t('Tempat')), f('attendees', t('Pihak yang hadir', 'textarea'))],
    { layout: 'title' }),
  def('notulen', 'Notulen Rapat', 'internal',
    [f('meetingName', t('Nama rapat', 'text', true)), f('meetingDate', t('Tanggal rapat', 'date')), f('attendees', t('Peserta', 'textarea')), f('agenda', t('Agenda', 'textarea'))],
    { layout: 'title' }),
  def('laporan_kegiatan', 'Laporan Kegiatan', 'internal',
    [f('activityName', t('Nama kegiatan', 'text', true)), f('period', t('Periode'))], { layout: 'title' }),
  def('laporan_evaluasi', 'Laporan Evaluasi', 'internal',
    [f('evaluationSubject', t('Objek evaluasi', 'text', true)), f('period', t('Periode'))], { layout: 'title' }),

  // E. Dokumen manajemen
  def('rencana_kerja', 'Rencana Kerja', 'manajemen', [f('period', t('Periode', 'text', true))]),
  def('program_kerja', 'Program Kerja', 'manajemen', [f('programName', t('Nama program', 'text', true)), f('period', t('Periode'))]),
  def('laporan_bulanan', 'Laporan Bulanan', 'manajemen', [f('period', t('Bulan / periode', 'text', true))]),
  def('laporan_tahunan', 'Laporan Tahunan', 'manajemen', [f('period', t('Tahun', 'text', true))]),
  def('keputusan_manajemen', 'Keputusan Manajemen', 'manajemen', [menimbang]),
].map((d) => ({ ...d, closing: d.closing ?? CLOSING }));

export const getDocType = (key: string): DocTypeDef | undefined => DOC_TYPES.find((d) => d.key === key);

/** Mengganti {key} pada teks dengan nilai field. */
export function fillTemplate(text: string | undefined, values: Record<string, string>): string {
  if (!text) return '';
  return text.replace(/\{(\w+)\}/g, (_, k: string) => values[k] || '…');
}
