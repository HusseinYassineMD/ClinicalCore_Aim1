import type { jsPDF } from "jspdf";
import { ADRC_BRAND, ADRC_RGB, adrcLogoUrl } from "@/lib/adrcBrand";

export interface PdfBannerMeta {
  title: string;
  subtitle: string;
  timelineLabel: string;
  generatedAt: string;
  published: string;
  stamp: string;
}

const CARDINAL = ADRC_RGB.cardinal;
const CARDINAL_DARK = ADRC_RGB.cardinalDark;
const GOLD = ADRC_RGB.gold;

function wrapText(doc: jsPDF, text: string, maxWidth: number): string[] {
  return doc.splitTextToSize(text, maxWidth) as string[];
}

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch(adrcLogoUrl());
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === "string" ? reader.result : null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** USC ADRC banner (cardinal + gold). Returns Y for body content. */
export async function drawAdrcPdfBanner(
  doc: jsPDF,
  meta: PdfBannerMeta,
  margin: number,
): Promise<number> {
  const pageWidth = doc.internal.pageSize.getWidth();
  const bannerHeight = 112;

  doc.setFillColor(...CARDINAL_DARK);
  doc.rect(0, 0, pageWidth, bannerHeight, "F");
  doc.setFillColor(...CARDINAL);
  doc.rect(pageWidth * 0.35, 0, pageWidth * 0.65, bannerHeight, "F");

  doc.setFillColor(...GOLD);
  doc.rect(0, bannerHeight - 5, pageWidth, 5, "F");

  const logo = await loadLogoDataUrl();
  const textX = margin;
  let blockTop = 20;

  if (logo) {
    try {
      doc.addImage(logo, "PNG", margin, blockTop, 120, 33);
      blockTop += 40;
    } catch {
      blockTop = 22;
    }
  } else {
    doc.setTextColor(...ADRC_RGB.white);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(ADRC_BRAND.short, margin, 32);
    blockTop = 40;
  }

  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...GOLD);
  doc.text(ADRC_BRAND.short.toUpperCase(), textX, blockTop);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...ADRC_RGB.white);
  doc.text(meta.title, textX, blockTop + 16);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(245, 245, 245);
  const subLines = wrapText(doc, meta.subtitle, pageWidth - margin * 2);
  let subY = blockTop + 30;
  for (const line of subLines.slice(0, 2)) {
    doc.text(line, textX, subY);
    subY += 11;
  }

  doc.setFontSize(7);
  doc.setTextColor(255, 220, 120);
  doc.text(ADRC_BRAND.school, textX, bannerHeight - 14);

  const rightX = pageWidth - margin;
  doc.setFontSize(8);
  doc.setTextColor(...ADRC_RGB.white);
  doc.text(`Generated ${meta.generatedAt}`, rightX, 28, { align: "right" });
  doc.setTextColor(255, 220, 120);
  doc.text(`Dashboard ${meta.published}`, rightX, 40, { align: "right" });
  doc.setTextColor(245, 245, 245);
  doc.text(meta.timelineLabel, rightX, 52, { align: "right" });
  doc.setFontSize(7);
  doc.text(`Build ${meta.stamp}`, rightX, 64, { align: "right" });

  doc.setTextColor(0, 0, 0);
  return bannerHeight + 18;
}

export function drawAdrcPdfFooter(
  doc: jsPDF,
  pageIndex: number,
  pageCount: number,
  margin: number,
): void {
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();
  const footerY = pageHeight - 28;

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(1);
  doc.line(margin, footerY - 6, pageWidth - margin, footerY - 6);

  doc.setFontSize(7);
  doc.setTextColor(90, 90, 90);
  doc.text(`${ADRC_BRAND.name} · metrics export`, margin, footerY);
  doc.text(`Page ${pageIndex} of ${pageCount}`, pageWidth - margin, footerY, {
    align: "right",
  });
}