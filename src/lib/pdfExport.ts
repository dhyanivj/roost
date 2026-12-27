import { jsPDF } from "jspdf";
import {
  DEFAULT_FORMULA_CONFIG,
  DEFAULT_SITE_SETTINGS,
  FormulaConfig,
  SiteSettings,
  calculateTier,
  formatPdfRs,
  sanitizePdfText,
} from "./linenData";

export interface PdfQuoteItem {
  categoryName: string;
  threadLabel: string;
  styleLabel: string;
  sizeName: string;
  sizeDims: string;
  qty: number;
  unitRate: number;
}

export interface PdfBuyerInfo {
  customerName: string;
  phone: string;
  city: string;
}

function buildQuoteStamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
}

export function downloadQuotationPdf(
  items: PdfQuoteItem[],
  modeLabel: string,
  buyer?: PdfBuyerInfo,
  options?: {
    colorSummary?: string;
    hideColorLine?: boolean;
    formulaConfig?: FormulaConfig;
    siteSettings?: SiteSettings;
  }
): string | null {
  if (!items || items.length === 0) return null;

  const cfg = options?.formulaConfig ?? DEFAULT_FORMULA_CONFIG;
  const brand = options?.siteSettings ?? DEFAULT_SITE_SETTINGS;
  let baseSubtotal = 0;
  items.forEach((item) => {
    baseSubtotal += item.unitRate * item.qty;
  });

  const tier = calculateTier(baseSubtotal, cfg);
  const gst = tier.adjustedSubtotal * (cfg.gstPct / 100);
  const grandTotal = tier.adjustedSubtotal + gst;
  const stamp = buildQuoteStamp();
  const ref = `ROOST-QT-${stamp}`;
  const dateStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const filename = `${ref}.pdf`;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentW = pageW - margin * 2;
  let y = 44;

  // Header
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(sanitizePdfText(brand.pdfBrandName || "ROOST"), margin, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(80, 80, 80);
  doc.text(sanitizePdfText(brand.pdfCompanyTagline || "HOTEL LUXURY BY HOUSE OF OWLET"), margin, y + 14);
  doc.setFontSize(8);
  doc.setTextColor(110, 110, 110);
  const subParts = [
    options?.hideColorLine || options?.colorSummary
      ? "100% Cotton Hospitality Linen"
      : "Pure White 100% Cotton Hospitality Linen",
  ];
  if (brand.pdfGstin && brand.pdfGstin.trim()) {
    subParts.push(`GSTIN: ${brand.pdfGstin.trim()}`);
  }
  doc.text(sanitizePdfText(subParts.join("  |  ")), margin, y + 25);

  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("WHOLESALE QUOTATION", pageW - margin, y, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(80, 80, 80);
  doc.text(`Ref: ${ref}`, pageW - margin, y + 14, { align: "right" });
  doc.text(`Date: ${dateStr}`, pageW - margin, y + 25, { align: "right" });

  y += 36;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.2);
  doc.line(margin, y, pageW - margin, y);
  y += 14;

  // Metadata Box
  const hasModeLabel = Boolean(modeLabel && modeLabel.trim());
  const hasBuyer = Boolean(buyer && (buyer.customerName || buyer.phone || buyer.city));
  const colorLabel = sanitizePdfText(options?.colorSummary || "Pure White");
  const metaBoxH = hasModeLabel ? (hasBuyer ? 58 : 40) : hasBuyer ? 46 : 34;
  doc.setFillColor(250, 250, 250);
  doc.rect(margin, y, contentW, metaBoxH, "F");
  doc.setDrawColor(225, 225, 225);
  doc.setLineWidth(0.6);
  doc.rect(margin, y, contentW, metaBoxH);

  const metaLeftX = margin + 12;
  const metaRightX = pageW - margin - 12;
  doc.setFontSize(8.5);

  if (hasModeLabel) {
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.text(`Quote Type: ${sanitizePdfText(modeLabel)}`, metaLeftX, y + 15);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(70, 70, 70);
    doc.text(`Color: ${colorLabel} (100% Cotton)`, metaLeftX, y + 29);

    if (hasBuyer && buyer) {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(0, 0, 0);
      const cityPart = buyer.city && buyer.city.trim() && buyer.city.trim() !== "—" ? `  |  City: ${buyer.city}` : "";
      const preparedText = sanitizePdfText(
        `Prepared For: ${buyer.customerName}  |  Phone: ${buyer.phone}${cityPart}`
      );
      doc.text(preparedText, metaLeftX, y + 45);
    }

    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.text(`Tier: ${sanitizePdfText(tier.badge)}`, metaRightX, y + 15, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setTextColor(70, 70, 70);
    doc.text(sanitizePdfText(tier.shipping), metaRightX, y + 29, { align: "right" });
  } else {
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    if (options?.hideColorLine) {
      doc.text("Material: 100% Cotton Hospitality Linen", metaLeftX, y + 16);
    } else {
      doc.text(`Color: ${colorLabel} (100% Cotton)`, metaLeftX, y + 16);
    }

    if (hasBuyer && buyer) {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(0, 0, 0);
      const cityPart = buyer.city && buyer.city.trim() && buyer.city.trim() !== "—" ? `  |  City: ${buyer.city}` : "";
      const preparedText = sanitizePdfText(
        `Prepared For: ${buyer.customerName}  |  Phone: ${buyer.phone}${cityPart}`
      );
      doc.text(preparedText, metaLeftX, y + 34);
    }

    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.text(`Tier: ${sanitizePdfText(tier.badge)}`, metaRightX, y + 16, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setTextColor(70, 70, 70);
    doc.text(sanitizePdfText(tier.shipping), metaRightX, y + 30, { align: "right" });
  }

  y += metaBoxH + 14;

  // Table Header
  const cols = {
    num: margin + 8,
    item: margin + 28,
    spec: margin + 112,
    size: margin + 234,
    qty: margin + 374,
    rate: margin + 438,
    amt: pageW - margin - 8,
  };

  doc.setFillColor(245, 245, 245);
  doc.rect(margin, y, contentW, 24, "F");
  doc.setDrawColor(210, 210, 210);
  doc.setLineWidth(0.6);
  doc.rect(margin, y, contentW, 24);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(60, 60, 60);
  const thY = y + 15;
  doc.text("#", cols.num, thY);
  doc.text("ITEM", cols.item, thY);
  doc.text("SPECIFICATION", cols.spec, thY);
  doc.text("SIZE", cols.size, thY);
  doc.text("QTY", cols.qty, thY, { align: "right" });
  doc.text("UNIT RATE", cols.rate, thY, { align: "right" });
  doc.text("BASE AMOUNT", cols.amt, thY, { align: "right" });
  y += 24;

  // Table Rows
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);

  items.forEach((item, idx) => {
    const specText = sanitizePdfText(`${item.threadLabel.split(" (")[0]} - ${item.styleLabel}`);
    const sizeText = sanitizePdfText(`${item.sizeName} (${item.sizeDims})`);
    const specLines = doc.splitTextToSize(specText, 114);
    const sizeLines = doc.splitTextToSize(sizeText, 114);
    const rowLines = Math.max(specLines.length, sizeLines.length, 1);
    const rowH = rowLines * 11 + 13;

    if (y + rowH > pageH - 170) {
      doc.addPage();
      y = 44;
    }

    doc.setDrawColor(230, 230, 230);
    doc.rect(margin, y, contentW, rowH);

    const textY = y + 15;
    doc.text(String(idx + 1), cols.num, textY);
    doc.setFont("helvetica", "bold");
    doc.text(sanitizePdfText(item.categoryName), cols.item, textY);
    doc.setFont("helvetica", "normal");
    doc.text(specLines, cols.spec, textY);
    doc.text(sizeLines, cols.size, textY);
    doc.text(String(item.qty), cols.qty, textY, { align: "right" });
    doc.text(formatPdfRs(item.unitRate), cols.rate, textY, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.text(formatPdfRs(item.unitRate * item.qty), cols.amt, textY, { align: "right" });
    doc.setFont("helvetica", "normal");

    y += rowH;
  });

  y += 18;
  if (y > pageH - 160) {
    doc.addPage();
    y = 44;
  }

  // Totals Box
  const boxW = 268;
  const boxX = pageW - margin - boxW;
  const boxH = 104;
  doc.setFillColor(250, 250, 250);
  doc.rect(boxX, y, boxW, boxH, "F");
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.9);
  doc.rect(boxX, y, boxW, boxH);

  const lx = boxX + 12;
  const rx = boxX + boxW - 12;
  let ty = y + 18;

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(40, 40, 40);
  doc.text("Base Subtotal", lx, ty);
  doc.text(formatPdfRs(baseSubtotal), rx, ty, { align: "right" });

  ty += 16;
  const adjPrefix = tier.adjustment > 0 ? "+" : tier.adjustment < 0 ? "-" : "";
  const adjStr = tier.adjustment === 0 ? "Rs. 0" : `${adjPrefix}${formatPdfRs(Math.abs(tier.adjustment))}`;
  doc.text(sanitizePdfText(tier.adjLabel), lx, ty);
  doc.text(adjStr, rx, ty, { align: "right" });

  ty += 16;
  doc.text(`GST (+${cfg.gstPct}%)`, lx, ty);
  doc.text(formatPdfRs(gst), rx, ty, { align: "right" });

  ty += 10;
  doc.setDrawColor(200, 200, 200);
  doc.line(lx, ty, rx, ty);

  ty += 16;
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`Grand Total (incl. ${cfg.gstPct}% GST)`, lx, ty);
  doc.text(formatPdfRs(grandTotal), rx, ty, { align: "right" });

  ty += 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(80, 80, 80);
  doc.text(sanitizePdfText(tier.shipping), lx, ty);

  // Footer Terms
  const footerY = y + boxH + 24;
  doc.setDrawColor(225, 225, 225);
  doc.setLineWidth(0.5);
  doc.line(margin, footerY, pageW - margin, footerY);
  doc.setFontSize(8);
  doc.setTextColor(90, 90, 90);
  const extraNote = brand.pdfFooterNote && brand.pdfFooterNote.trim() ? ` ${brand.pdfFooterNote.trim()}` : "";
  const termsSummary = doc.splitTextToSize(
    `Terms Summary: MOV ${formatPdfRs(cfg.movThreshold)}/- | Additional ${cfg.bulkTier1Pct}% Off >= ${formatPdfRs(cfg.bulkTier1Min)}/- | Additional ${cfg.bulkTier2Pct}% Off >= ${formatPdfRs(cfg.bulkTier2Min)}/- (shipping on customer). Sampling or orders below ${formatPdfRs(cfg.movThreshold)}/- carry a ${cfg.samplingPremiumPct}% premium with shipping borne by Roost. All quoted rates exclude ${cfg.gstPct}% GST until added above.${sanitizePdfText(extraNote)}`,
    contentW
  );
  doc.text(termsSummary, margin, footerY + 14);

  doc.save(filename);
  return filename;
}
