import { forwardRef, type CSSProperties } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import type { Company, DocRecord, DocTypeDef } from '../../types';
import { SIM_WATERMARK, STATUS_LABEL } from '../../config/constants';
import { formatDateId, formatTs, initials } from '../../utils/format';
import { fillTemplate } from './templates';

export type PreviewDoc = Omit<DocRecord, 'id' | 'companyId' | 'createdBy' | 'createdByName' | 'chain' | 'approvalStep' | 'category' | 'type'>;

interface Props { doc: PreviewDoc; company: Company; typeDef: DocTypeDef }

const center: CSSProperties = { textAlign: 'center' };

function Paragraphs({ text }: { text: string }) {
  if (!text.trim()) return null;
  return <>{text.split(/\n{1,}/).map((line, i) => <p key={i}>{line}</p>)}</>;
}

const DocumentPreview = forwardRef<HTMLDivElement, Props>(({ doc, company, typeDef }, ref) => {
  const extras = typeDef.fields
    .map((fd) => ({ label: fd.label, value: doc.fields?.[fd.key] ?? '', kind: fd.kind }))
    .filter((x) => x.value);
  const display = (v: string, kind?: string) => (kind === 'date' ? formatDateId(v) : v);
  const opening = fillTemplate(typeDef.opening, doc.fields ?? {});
  const dateLine = `${doc.place || 'Kota Simulasi'}, ${formatDateId(doc.date)}`;
  const verifyUrl = doc.verifyCode ? `${window.location.origin}/verify/${doc.verifyCode}` : '';

  const extrasTable = extras.length > 0 && (
    <table style={{ borderCollapse: 'collapse', margin: '4px 0 10px', width: '100%' }}>
      <tbody>
        {extras.map((x) => (
          <tr key={x.label} style={{ verticalAlign: 'top' }}>
            <td style={{ width: '38%', padding: '1px 0' }}>{x.label}</td>
            <td style={{ width: '3%' }}>:</td>
            <td style={{ whiteSpace: 'pre-wrap' }}>{display(x.value, x.kind)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  const signature = (
    <div className="avoid-break" style={{ marginTop: 24, marginLeft: 'auto', width: '70mm', textAlign: 'center' }}>
      <div>{company.name}</div>
      <div>{doc.signerTitle}</div>
      <div style={{ height: 64, margin: '6px 0' }} />
      <div style={{ fontWeight: 700, textDecoration: 'underline' }}>{doc.signerName}</div>
    </div>
  );

  const kop = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, borderBottom: '3px double #000', paddingBottom: 8, marginBottom: 16 }}>
      <div
        style={{
          width: 56, height: 56, borderRadius: '50%', background: '#17283D', color: '#C5A46D',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '18pt', flexShrink: 0,
        }}
      >
        {initials(company.name)}
      </div>
      <div style={{ flex: 1, ...center }}>
        <div style={{ fontSize: '15pt', fontWeight: 700, letterSpacing: 1 }}>{company.name.toUpperCase()}</div>
        <div style={{ fontSize: '9pt', lineHeight: 1.3 }}>{company.field} · {company.address}</div>
        <div style={{ fontSize: '9pt', lineHeight: 1.3 }}>Telp. {company.phone} · {company.email}</div>
      </div>
    </div>
  );

  let content;
  if (typeDef.layout === 'title') {
    content = (
      <>
        <div style={{ ...center, fontWeight: 700, textDecoration: 'underline' }}>{typeDef.label.toUpperCase()}</div>
        <div style={center}>Nomor: {doc.number}</div>
        {typeDef.group === 'keputusan' && <div style={{ ...center, fontWeight: 700, marginTop: 8 }}>TENTANG</div>}
        <div style={{ ...center, fontWeight: 700, marginBottom: 14 }}>{doc.subject.toUpperCase()}</div>
        {extrasTable}
        {typeDef.group === 'keputusan' && <p style={{ fontWeight: 700, textAlign: 'center' }}>MEMUTUSKAN: MENETAPKAN</p>}
        <Paragraphs text={doc.body} />
        <p>{typeDef.closing}</p>
        <div style={{ textAlign: 'right', marginTop: 10 }}>Ditetapkan di {dateLine}</div>
        {signature}
      </>
    );
  } else if (typeDef.layout === 'memo') {
    content = (
      <>
        <div style={{ ...center, fontWeight: 700, textDecoration: 'underline', marginBottom: 10 }}>{typeDef.label.toUpperCase()}</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 10 }}>
          <tbody>
            {[
              ['Nomor', doc.number], ['Kepada', doc.recipient], ['Dari', doc.signerTitle],
              ['Tanggal', formatDateId(doc.date)], ['Perihal', doc.subject], ['Lampiran', doc.attachmentNote || '-'],
            ].map(([k, v]) => (
              <tr key={k} style={{ verticalAlign: 'top' }}>
                <td style={{ width: '20%' }}>{k}</td><td style={{ width: '3%' }}>:</td><td style={{ whiteSpace: 'pre-wrap' }}>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <hr style={{ border: 0, borderTop: '1px solid #000', margin: '6px 0 12px' }} />
        {extrasTable}
        <Paragraphs text={doc.body} />
        <p>{typeDef.closing}</p>
        {signature}
      </>
    );
  } else {
    content = (
      <>
        <div style={{ textAlign: 'right' }}>{dateLine}</div>
        <table style={{ borderCollapse: 'collapse', margin: '6px 0 12px' }}>
          <tbody>
            <tr><td style={{ paddingRight: 8 }}>Nomor</td><td>: {doc.number}</td></tr>
            <tr><td>Lampiran</td><td>: {doc.attachmentNote || '-'}</td></tr>
            <tr style={{ verticalAlign: 'top' }}><td>Perihal</td><td style={{ fontWeight: 700 }}>: {doc.subject}</td></tr>
          </tbody>
        </table>
        <div style={{ marginBottom: 12 }}>
          <div>Kepada Yth.</div>
          <div style={{ whiteSpace: 'pre-wrap', fontWeight: 700 }}>{doc.recipient}</div>
          <div>di tempat</div>
        </div>
        {opening && <p>{opening}</p>}
        {extrasTable}
        <Paragraphs text={doc.body} />
        <p>{typeDef.closing}</p>
        <div style={{ marginTop: 6 }}>Hormat kami,</div>
        {signature}
      </>
    );
  }

  return (
    <div className="print-area" style={{ overflowX: 'auto' }}>
      <div className="sheet">
        <div className="print-foot">Dokumen simulasi — tidak berlaku secara hukum</div>
        <div ref={ref} className="doc-content">
          {kop}
          {content}
          {doc.verifyCode && (
            <div className="avoid-break" style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 20, fontSize: '8.5pt' }}>
              <QRCodeCanvas value={verifyUrl} size={72} />
              <div>
                <div>Kode verifikasi: <b>{doc.verifyCode}</b></div>
                <div>Diterbitkan: {formatTs(doc.issuedAt)} · Status: {STATUS_LABEL[doc.status]}</div>
                <div>Pindai QR untuk verifikasi internal ARSIPNAS.</div>
              </div>
            </div>
          )}
          <div style={{ marginTop: 18, fontSize: '8pt', fontStyle: 'italic', color: '#555' }}>
            Dokumen simulasi ARSIPNAS — tidak berlaku secara hukum. Seluruh identitas, nomor, dan tanda tangan bersifat fiktif.
          </div>
        </div>
      </div>
    </div>
  );
});
DocumentPreview.displayName = 'DocumentPreview';
export default DocumentPreview;
