import type { ReportBlock } from "./types";

export interface PdfBundle {
  blocks: ReportBlock[];
  meta: { stamp: string; published: string; generatedAt: string };
  timelineLabel: string;
  filename: string;
}

function wrapText(text: string, maxLen: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (next.length > maxLen) {
      if (line) lines.push(line);
      line = w.length > maxLen ? w.slice(0, maxLen) : w;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

export async function downloadDashboardReportPdf(bundle: PdfBundle): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const margin = 48;
  let y = margin;

  const ensureSpace = (needed: number) => {
    const pageHeight = doc.internal.pageSize.getHeight();
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("USC ADRC · Clinical Core Aim 1", margin, y);
  y += 22;
  doc.setFontSize(12);
  doc.text("Dashboard metrics export", margin, y);
  y += 18;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const headerLines = [
    `Timeline: ${bundle.timelineLabel}`,
    `Generated: ${bundle.meta.generatedAt} · UI stamp ${bundle.meta.stamp}`,
    `Dashboard last published: ${bundle.meta.published}`,
    "Numbers are read from the same JSON files as the live dashboard (not scraped from the UI).",
  ];
  for (const line of headerLines) {
    ensureSpace(14);
    doc.text(line, margin, y);
    y += 14;
  }
  y += 10;

  for (const block of bundle.blocks) {
    ensureSpace(40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(block.title, margin, y);
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);
    for (const line of wrapText(block.periodLabel, 90)) {
      ensureSpace(12);
      doc.text(line, margin, y);
      y += 12;
    }
    doc.setTextColor(0, 0, 0);
    y += 6;

    if (block.deltas && block.deltas.length > 0) {
      const deltaHead =
        block.id === "monthly-snapshot"
          ? ["Metric", "This month", "Prior saved month", "Change"]
          : [
              "Metric",
              "Current (black YTD)",
              "Prior RPPR / baseline",
              "Change",
            ];
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        head: [deltaHead],
        body: block.deltas.map((d) => [
          d.metric,
          d.current,
          d.prior,
          d.change,
        ]),
        styles: { fontSize: 8, cellPadding: 4 },
        headStyles: { fillColor: [26, 54, 93] },
        columnStyles: {
          0: { cellWidth: 200 },
          1: { cellWidth: 70 },
          2: { cellWidth: 70 },
          3: { cellWidth: 45 },
        },
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
        .finalY + 12;

      if (block.deltas.some((d) => d.note)) {
        doc.setFontSize(8);
        doc.setTextColor(90, 90, 90);
        for (const d of block.deltas) {
          if (!d.note) continue;
          for (const line of wrapText(`• ${d.metric}: ${d.note}`, 95)) {
            ensureSpace(10);
            doc.text(line, margin, y);
            y += 10;
          }
        }
        doc.setTextColor(0, 0, 0);
        y += 8;
      }
    }

    if (block.rows.length > 0) {
      ensureSpace(30);
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        head: [["Metric", "Value"]],
        body: block.rows.map((r) => [r.label, r.value]),
        styles: { fontSize: 9, cellPadding: 4 },
        headStyles: { fillColor: [26, 54, 93] },
        columnStyles: { 0: { cellWidth: 280 } },
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
        .finalY + 12;
    }

    if (block.listTables && block.listTables.length > 0) {
      for (const table of block.listTables) {
        ensureSpace(24);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text(table.heading, margin, y);
        y += 14;
        autoTable(doc, {
          startY: y,
          margin: { left: margin, right: margin },
          head: [table.headers],
          body: table.rows.map((r) => r.cols),
          styles: { fontSize: 7, cellPadding: 3, overflow: "linebreak" },
          headStyles: { fillColor: [46, 125, 110] },
        });
        y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
          .finalY + 12;
      }
    }

    if (block.publications && block.publications.length > 0) {
      ensureSpace(24);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text("Publication list", margin, y);
      y += 14;
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        head: [["Title", "Journal", "Date", "Authors"]],
        body: block.publications.map((p) => [
          p.title.length > 120 ? `${p.title.slice(0, 117)}…` : p.title,
          p.journal.length > 40 ? `${p.journal.slice(0, 37)}…` : p.journal,
          p.pubDate,
          p.authors,
        ]),
        styles: { fontSize: 7, cellPadding: 3, overflow: "linebreak" },
        headStyles: { fillColor: [26, 54, 93] },
        columnStyles: {
          0: { cellWidth: 200 },
          1: { cellWidth: 90 },
          2: { cellWidth: 55 },
          3: { cellWidth: 120 },
        },
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
        .finalY + 12;
    }

    if (block.footnote) {
      doc.setFontSize(8);
      doc.setTextColor(90, 90, 90);
      for (const line of wrapText(block.footnote, 95)) {
        ensureSpace(10);
        doc.text(line, margin, y);
        y += 10;
      }
      doc.setTextColor(0, 0, 0);
      y += 12;
    }
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Page ${i} of ${pageCount} · USC ADRC Dashboard export`,
      margin,
      doc.internal.pageSize.getHeight() - 24,
    );
  }

  doc.save(bundle.filename);
}