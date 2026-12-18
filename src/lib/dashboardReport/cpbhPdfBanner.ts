import type { jsPDF } from "jspdf";
import { CPBH_BRAND, CPBH_RGB } from "@/lib/cpbhBrand";

export interface PdfBannerMeta {
  title: string;
  subtitle: string;
  timelineLabel: string;
  generatedAt: string;
  published: string;
  stamp: string;
}

const NAVY = CPBH_RGB.navy;
const TEAL = CPBH_RGB.teal;
const PURPLE = CPBH_RGB.purple;

function wrapText(doc: jsPDF, text: string, maxWidth: number): string[] {
  return doc.splitTextToSize(text, maxWidth) as string[];
}

/** Full-width CPBH banner; returns Y position for body content. */
export function drawCpbhPdfBanner(
  doc: jsPDF,
  meta: PdfBannerMeta,
  margin: number,
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const bannerHeight = 118;

  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, bannerHeight, "F");

  doc.setFillColor(...TEAL);
  doc.rect(0, bannerHeight - 4, pageWidth, 4, "F");

  doc.setFillColor(...PURPLE);
  doc.rect(pageWidth - 120, 0, 120, bannerHeight - 4, "F");

  doc.setFillColor(45, 58, 110);
  doc.roundedRect(margin, 18, 44, 44, 6, 6, "F");
  doc.setTextColor(...CPBH_RGB.white);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("CPBH", margin + 22, 44, { align: "center" });

  const textX = margin + 56;
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(196, 184, 224);
  doc.text(CPBH_BRAND.program.toUpperCase(), textX, 26);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...CPBH_RGB.white);
  doc.text(meta.title, textX, 44);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(230, 230, 240);
  const subLines = wrapText(doc, meta.subtitle, pageWidth - textX - margin - 8);
  let subY = 58;
  for (const line of subLines.slice(0, 2)) {
    doc.text(line, textX, subY);
    subY += 11;
  }

  doc.setFontSize(7);
  doc.setTextColor(196, 184, 224);
  doc.text(
    `${CPBH_BRAND.name} · ${CPBH_BRAND.school}`,
    margin,
    bannerHeight - 14,
  );

  const rightX = pageWidth - margin;
  doc.setFontSize(8);
  doc.setTextColor(...CPBH_RGB.white);
  doc.text(`Generated ${meta.generatedAt}`, rightX, 30, { align: "right" });
  doc.setTextColor(196, 184, 224);
  doc.text(`Dashboard ${meta.published}`, rightX, 42, { align: "right" });
  doc.text(meta.timelineLabel, rightX, 54, { align: "right" });
  doc.setFontSize(7);
  doc.text(`Build ${meta.stamp}`, rightX, 66, { align: "right" });

  doc.setTextColor(0, 0, 0);
  return bannerHeight + 20;
}

export function drawCpbhPdfFooter(
  doc: jsPDF,
  pageIndex: number,
  pageCount: number,
  margin: number,
): void {
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();
  const footerY = pageHeight - 28;

  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.75);
  doc.line(margin, footerY - 6, pageWidth - margin, footerY - 6);

  doc.setFontSize(7);
  doc.setTextColor(100, 100, 110);
  doc.text(
    `${CPBH_BRAND.name} · USC ADRC metrics export`,
    margin,
    footerY,
  );
  doc.text(
    `Page ${pageIndex} of ${pageCount}`,
    pageWidth - margin,
    footerY,
    { align: "right" },
  );
}