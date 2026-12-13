import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { SIM_WATERMARK } from '../config/constants';

const PW = 210, PH = 297, ML = 30, MR = 25, MT = 25, MB = 25;

/**
 * Mengubah elemen konten surat menjadi PDF A4 multi-halaman.
 * Margin 30/25/25/25 mm, watermark simulasi, header nomor dokumen, dan "Halaman x dari y" di tiap halaman.
 * Catatan: pemotongan halaman berbasis tinggi, sehingga baris teks dapat terpotong di batas halaman.
 */
export async function exportElementToPdf(el: HTMLElement, filename: string, docNumber: string): Promise<void> {
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: null, useCORS: true });
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const cw = PW - ML - MR;
  const ch = PH - MT - MB;
  const pxPerMm = canvas.width / cw;
  const slicePx = Math.floor(ch * pxPerMm);
  const pages = Math.max(1, Math.ceil(canvas.height / slicePx));

  for (let i = 0; i < pages; i++) {
    if (i > 0) pdf.addPage();
    drawWatermark(pdf);
    const sh = Math.min(slicePx, canvas.height - i * slicePx);
    const tmp = document.createElement('canvas');
    tmp.width = canvas.width;
    tmp.height = sh;
    tmp.getContext('2d')!.drawImage(canvas, 0, i * slicePx, canvas.width, sh, 0, 0, canvas.width, sh);
    pdf.addImage(tmp.toDataURL('image/png'), 'PNG', ML, MT, cw, sh / pxPerMm);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(110, 120, 135);
    pdf.text(docNumber, PW - MR, 15, { align: 'right' });
    pdf.text('ARSIPNAS — PT. MNA CIPTA PERSADA · Dokumen simulasi', ML, PH - 12);
    pdf.text(`Halaman ${i + 1} dari ${pages}`, PW - MR, PH - 12, { align: 'right' });
  }
  pdf.save(filename);
}

function drawWatermark(pdf: jsPDF) {
  const angle = 35;
  const rad = (angle * Math.PI) / 180;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(21);
  pdf.setTextColor(214, 220, 228);
  const tw = pdf.getTextWidth(SIM_WATERMARK);
  const x0 = PW / 2 - (tw / 2) * Math.cos(rad);
  const y0 = PH / 2 + (tw / 2) * Math.sin(rad);
  pdf.text(SIM_WATERMARK, x0, y0, { angle });
}

export const safeFilename = (s: string) => s.replace(/[^\w.-]+/g, '_');
