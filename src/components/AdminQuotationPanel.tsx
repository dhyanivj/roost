"use client";

import React, { useMemo, useState } from "react";
import {
  DISABLED_SHADES,
  FABRIC_KEYS,
  FabricKey,
  FabricRatesMap,
  FormulaConfig,
  MTR_REQUIREMENT,
  ProductCalcKey,
  SHADE_KEYS,
  ShadeKey,
  SiteSettings,
  calculateProductRate,
  calculateTier,
  formatINR,
  formatShadeLabel,
} from "@/lib/linenData";
import { downloadQuotationPdf } from "@/lib/pdfExport";
import { saveInquiry } from "@/lib/ratesService";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

interface AdminQuotationPanelProps {
  savedRates: FabricRatesMap;
  transportPerMeter: number;
  formulaConfig: FormulaConfig;
  siteSettings: SiteSettings;
  onToast: (msg: string) => void;
}

interface ProductSizeOption {
  key: string;
  label: string;
  dims: string;
}

const PRODUCT_META: Record<
  ProductCalcKey,
  { label: string; shortLabel: string; sizes: ProductSizeOption[] }
> = {
  "ONLY BEDSHEET": {
    label: "Bedsheet",
    shortLabel: "Bedsheet",
    sizes: [
      { key: 'SUPER KING (108" X 108")', label: "Super King", dims: '108" × 108"' },
      { key: 'KING (100" X 108")', label: "King", dims: '100" × 108"' },
      { key: 'SUPER QUEEN (90" X 108")', label: "Super Queen", dims: '90" × 108"' },
      { key: 'SINGLE JUMBO (60" X 90")', label: "Single Jumbo", dims: '60" × 90"' },
      { key: 'SINGLE STANDARD (54" X 90")', label: "Single Std", dims: '54" × 90"' },
    ],
  },
  "SINGLE PILLOW COVER": {
    label: "Pillow Cover",
    shortLabel: "Pillow Cover",
    sizes: [
      { key: 'PILLOW COVER (17" X 27")', label: "Standard", dims: '17" × 27"' },
      { key: 'PILLOW COVER (20" X 30") WITHOUT BORDER', label: "Large Plain", dims: '20" × 30"' },
      { key: 'PILLOW COVER (20" X 30") WITH BORDER', label: "Oxford Border", dims: '20" × 30" + Border' },
    ],
  },
  "DUVET COVER": {
    label: "Duvet Cover",
    shortLabel: "Duvet Cover",
    sizes: [
      { key: 'DUVET COVER (60" X 90") SINGLE', label: "Single", dims: '60" × 90"' },
      { key: 'DUVET COVER (90" X 100") DOUBLE', label: "Double", dims: '90" × 100"' },
      { key: 'DUVET COVER (90" 108") SUPER QUEEN', label: "Super Queen", dims: '90" × 108"' },
    ],
  },
};

const PRODUCT_ORDER: ProductCalcKey[] = ["ONLY BEDSHEET", "SINGLE PILLOW COVER", "DUVET COVER"];

interface AgentQuoteLine {
  id: string;
  product: ProductCalcKey;
  fabricKey: FabricKey;
  shade: ShadeKey;
  colorLabel: string;
  sizeKey: string;
  sizeLabel: string;
  sizeDims: string;
  qty: number;
}

function toTitleCaseColor(val: string): string {
  return val.replace(/\S+/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

function splitFabricSpec(fabricKey: FabricKey): { threadLabel: string; styleLabel: string } {
  const parts = fabricKey.split(" TC ");
  const thread = parts[0] ? `${parts[0]} TC` : fabricKey;
  const rawStyle = parts[1] || "";
  const style =
    rawStyle === "PLAIN"
      ? "Plain"
      : rawStyle === "STRIPE 1CM"
      ? "1cm Satin Stripe"
      : rawStyle === "STRIPE 2CM"
      ? "2cm Satin Stripe"
      : rawStyle;
  return { threadLabel: thread, styleLabel: style };
}

export default function AdminQuotationPanel({
  savedRates,
  transportPerMeter,
  formulaConfig,
  siteSettings,
  onToast,
}: AdminQuotationPanelProps) {
  const [selectedProduct, setSelectedProduct] = useState<ProductCalcKey>("ONLY BEDSHEET");
  const [selectedShade, setSelectedShade] = useState<ShadeKey>("WHITE");
  const [activeCellKey, setActiveCellKey] = useState<string | null>(null);
  const [cellColorInput, setCellColorInput] = useState("");
  const [lines, setLines] = useState<AgentQuoteLine[]>([]);
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerCity, setBuyerCity] = useState("");
  const [savingLead, setSavingLead] = useState(false);

  const productInfo = PRODUCT_META[selectedProduct];

  const resolvedLines = useMemo(() => {
    return lines.map((line) => {
      const calc = calculateProductRate(
        line.product,
        line.fabricKey,
        line.shade,
        line.sizeKey,
        savedRates,
        transportPerMeter,
        formulaConfig
      );
      const unitRate = calc?.glr ?? 0;
      return {
        ...line,
        unitRate,
        lineBase: unitRate * line.qty,
      };
    });
  }, [lines, savedRates, transportPerMeter, formulaConfig]);

  const totals = useMemo(() => {
    const baseSubtotal = resolvedLines.reduce((sum, l) => sum + l.lineBase, 0);
    const tier = calculateTier(baseSubtotal, formulaConfig);
    const gst = tier.adjustedSubtotal * (formulaConfig.gstPct / 100);
    const grandTotal = tier.adjustedSubtotal + gst;

    let progressPct = 100;
    let hintText = `Maximum ${formulaConfig.bulkTier2Pct}% bulk discount unlocked`;
    if (baseSubtotal < formulaConfig.movThreshold) {
      progressPct = Math.round((baseSubtotal / Math.max(1, formulaConfig.movThreshold)) * 100);
      hintText = `Add ${formatINR(formulaConfig.movThreshold - baseSubtotal)} more for Wholesale MOV (saves ${formulaConfig.samplingPremiumPct}% premium)`;
    } else if (baseSubtotal < formulaConfig.bulkTier1Min) {
      progressPct = Math.round((baseSubtotal / Math.max(1, formulaConfig.bulkTier1Min)) * 100);
      hintText = `Add ${formatINR(formulaConfig.bulkTier1Min - baseSubtotal)} more for ${formulaConfig.bulkTier1Pct}% Bulk Discount`;
    } else if (baseSubtotal < formulaConfig.bulkTier2Min) {
      progressPct = Math.round((baseSubtotal / Math.max(1, formulaConfig.bulkTier2Min)) * 100);
      hintText = `Add ${formatINR(formulaConfig.bulkTier2Min - baseSubtotal)} more for ${formulaConfig.bulkTier2Pct}% Bulk Discount`;
    }

    return { baseSubtotal, tier, gst, grandTotal, progressPct, hintText };
  }, [resolvedLines, formulaConfig]);

  function openColorPrompt(fabricKey: FabricKey, sizeOpt: ProductSizeOption) {
    setActiveCellKey(`${fabricKey}__${sizeOpt.key}`);
    setCellColorInput(selectedShade === "WHITE" ? "White" : "");
  }

  function addLine(fabricKey: FabricKey, sizeOpt: ProductSizeOption, customColor?: string) {
    const rawColor = (customColor || "").trim();
    const colorLabel = rawColor
      ? toTitleCaseColor(rawColor)
      : toTitleCaseColor(formatShadeLabel(selectedShade));
    const id = `${selectedProduct}__${fabricKey}__${selectedShade}__${sizeOpt.key}__${colorLabel.toLowerCase()}`;
    setLines((prev) => {
      const idx = prev.findIndex((item) => item.id === id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          id,
          product: selectedProduct,
          fabricKey,
          shade: selectedShade,
          colorLabel,
          sizeKey: sizeOpt.key,
          sizeLabel: sizeOpt.label,
          sizeDims: sizeOpt.dims,
          qty: 1,
        },
      ];
    });
    setActiveCellKey(null);
    setCellColorInput("");
    onToast(`Added ${PRODUCT_META[selectedProduct].shortLabel} (${fabricKey} · ${colorLabel})`);
  }

  function updateQty(id: string, nextQty: number) {
    const cleanQty = Math.max(1, Math.min(50000, Math.round(nextQty) || 1));
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, qty: cleanQty } : l)));
  }

  function removeLine(id: string) {
    setLines((prev) => prev.filter((l) => l.id !== id));
  }

  function handleDownloadPdf() {
    if (resolvedLines.length === 0) {
      onToast("Add at least one item from the rate matrix first.");
      return;
    }
    const pdfItems = resolvedLines.map((l) => {
      const { threadLabel, styleLabel } = splitFabricSpec(l.fabricKey);
      return {
        categoryName: PRODUCT_META[l.product].shortLabel,
        threadLabel,
        styleLabel: `${styleLabel} - ${l.colorLabel}`,
        sizeName: l.sizeLabel,
        sizeDims: l.sizeDims,
        qty: l.qty,
        unitRate: l.unitRate,
      };
    });
    const hasBuyer = buyerName.trim() || buyerPhone.trim() || buyerCity.trim();
    const ref = downloadQuotationPdf(
      pdfItems,
      "",
      hasBuyer
        ? {
            customerName: buyerName.trim() || "Walk-in / Direct Inquiry",
            phone: buyerPhone.trim() || "—",
            city: buyerCity.trim() || "—",
          }
        : undefined,
      { hideColorLine: true, formulaConfig, siteSettings }
    );
    if (ref) {
      onToast(`Downloaded PDF (${ref})`);
    }
  }

  function handleOpenWhatsApp() {
    if (resolvedLines.length === 0) {
      onToast("Add at least one item to build a WhatsApp quotation.");
      return;
    }
    const itemLines = resolvedLines.map((l, idx) => {
      const { threadLabel, styleLabel } = splitFabricSpec(l.fabricKey);
      return `${idx + 1}. *${PRODUCT_META[l.product].shortLabel}* — ${threadLabel} ${styleLabel} (${l.colorLabel})\n   Size: ${l.sizeLabel} (${l.sizeDims}) | Qty: ${l.qty} pcs × ${formatINR(l.unitRate)} = *${formatINR(l.lineBase)}*`;
    });
    const buyerPrefix = buyerName.trim()
      ? `Prepared for: *${buyerName.trim()}*${buyerCity.trim() ? ` (${buyerCity.trim()})` : ""}\n\n`
      : "";
    const msg = [
      `*ROOST — WHOLESALE QUOTATION*`,
      buyerPrefix + itemLines.join("\n\n"),
      ``,
      `Base Subtotal: ${formatINR(totals.baseSubtotal)}`,
      totals.tier.adjustment !== 0
        ? `${totals.tier.adjLabel}: ${totals.tier.adjustment > 0 ? "+" : "-"}${formatINR(Math.abs(totals.tier.adjustment))}`
        : null,
      `GST (${formulaConfig.gstPct}%): ${formatINR(totals.gst)}`,
      `*Grand Estimated Total: ${formatINR(totals.grandTotal)}*`,
      `(${totals.tier.shipping})`,
    ]
      .filter((x) => x !== null)
      .join("\n");

    const digits = buyerPhone.replace(/\D/g, "");
    const targetNumber =
      digits.length === 10 ? `91${digits}` : digits.length >= 11 ? digits : siteSettings.whatsappNumber;
    window.open(`https://wa.me/${targetNumber}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  }

  async function handleSaveLead() {
    if (resolvedLines.length === 0) {
      onToast("Add at least one item before saving as lead.");
      return;
    }
    if (!buyerName.trim() || !buyerPhone.trim()) {
      onToast("Enter Buyer Name and Phone number to save as lead.");
      return;
    }
    setSavingLead(true);
    try {
      await saveInquiry({
        customerName: buyerName.trim(),
        phone: buyerPhone.trim(),
        city: buyerCity.trim() || "—",
        quoteType: `Agent Quote (${resolvedLines.length} item${resolvedLines.length === 1 ? "" : "s"})`,
        items: resolvedLines.map((l) => ({
          categoryName: PRODUCT_META[l.product].shortLabel,
          spec: `${l.fabricKey} · ${l.colorLabel}`,
          size: `${l.sizeLabel} (${l.sizeDims})`,
          qty: l.qty,
          unitRate: l.unitRate,
          lineBase: l.lineBase,
        })),
        baseSubtotal: totals.baseSubtotal,
        tierBadge: totals.tier.badge,
        grandTotal: totals.grandTotal,
      });
      onToast("Saved quotation to Inquiries / Leads!");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to save lead");
    } finally {
      setSavingLead(false);
    }
  }

  return (
    <div className="agent-quote-stack">
      {/* Live GLR Price Matrix */}
      <section className="admin-card" aria-label="Live GLR Quotation Price Matrix">
        <div className="admin-card-head">
          <div>
            <h2>Live GLR Price Matrix (All Products &amp; Shades)</h2>
            <p className="section-sub">
              Showing final wholesale GLR unit prices including ₹{transportPerMeter}/mtr transport + stitching +
              packaging + overheads. Click <strong>+ Add</strong> on any rate cell to build a quote below.
            </p>
          </div>
          <span className="stock-pill">Transport: +₹{transportPerMeter}/mtr included in GLR</span>
        </div>

        <div className="matrix-controls">
          <div className="matrix-pill-group" role="group" aria-label="Select Product">
            {PRODUCT_ORDER.map((prodKey) => (
              <button
                key={prodKey}
                type="button"
                className={`matrix-pill${selectedProduct === prodKey ? " active" : ""}`}
                onClick={() => setSelectedProduct(prodKey)}
              >
                {PRODUCT_META[prodKey].label}
              </button>
            ))}
          </div>

          <div className="matrix-pill-group" role="group" aria-label="Select Color Shade">
            {SHADE_KEYS.map((shade) => {
              const isDisabled = DISABLED_SHADES.has(shade);
              return (
                <button
                  key={shade}
                  type="button"
                  disabled={isDisabled}
                  title={isDisabled ? "Temporarily disabled" : undefined}
                  className={`matrix-pill shade-pill shade-${shade.toLowerCase()}${selectedShade === shade ? " active" : ""}`}
                  onClick={() => {
                    if (!isDisabled) setSelectedShade(shade);
                  }}
                >
                  <span className={`shade-dot dot-${shade.toLowerCase()}`} aria-hidden="true" />
                  {formatShadeLabel(shade)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="quote-table-wrap">
          <table className="quote-table matrix-table">
            <thead>
              <tr>
                <th>Fabric &amp; Base Rate</th>
                {productInfo.sizes.map((s) => (
                  <th key={s.key} className="num">
                    <div>{s.label}</div>
                    <div className="matrix-th-sub">
                      {s.dims} · {MTR_REQUIREMENT[s.key]}m
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FABRIC_KEYS.map((fabricKey) => {
                const baseRate = savedRates[fabricKey]?.[selectedShade];
                return (
                  <tr key={fabricKey}>
                    <td>
                      <strong>{fabricKey}</strong>
                      <div className="matrix-rate-sub">
                        {baseRate != null
                          ? `Base ₹${baseRate} + ₹${transportPerMeter} = ₹${baseRate + transportPerMeter}/mtr`
                          : `No ${formatShadeLabel(selectedShade)} shade`}
                      </div>
                    </td>
                    {productInfo.sizes.map((sizeOpt) => {
                      const calc = calculateProductRate(
                        selectedProduct,
                        fabricKey,
                        selectedShade,
                        sizeOpt.key,
                        savedRates,
                        transportPerMeter,
                        formulaConfig
                      );
                      if (!calc) {
                        return (
                          <td key={sizeOpt.key} className="num matrix-na">
                            —
                          </td>
                        );
                      }
                      const cellKey = `${fabricKey}__${sizeOpt.key}`;
                      const isFlipped = activeCellKey === cellKey;
                      return (
                        <td key={sizeOpt.key} className="num">
                          {isFlipped ? (
                            <form
                              className="matrix-flip-form"
                              onSubmit={(e) => {
                                e.preventDefault();
                                addLine(fabricKey, sizeOpt, cellColorInput);
                              }}
                            >
                              <input
                                type="text"
                                className="matrix-color-input"
                                placeholder="Color name..."
                                value={cellColorInput}
                                onChange={(e) => setCellColorInput(toTitleCaseColor(e.target.value))}
                                autoFocus
                                aria-label={`Color name for ${fabricKey} ${sizeOpt.label}`}
                              />
                              <button type="submit" className="matrix-confirm-btn" title="Add with this color">
                                Add
                              </button>
                              <button
                                type="button"
                                className="matrix-cancel-btn"
                                onClick={() => {
                                  setActiveCellKey(null);
                                  setCellColorInput("");
                                }}
                                aria-label="Cancel color input"
                              >
                                ×
                              </button>
                            </form>
                          ) : (
                            <div className="matrix-cell-inner">
                              <strong className="matrix-glr">{formatINR(calc.glr)}</strong>
                              <button
                                type="button"
                                className="matrix-add-btn"
                                onClick={() => openColorPrompt(fabricKey, sizeOpt)}
                                title={`Add ${fabricKey} ${formatShadeLabel(selectedShade)} ${sizeOpt.label}`}
                              >
                                + Add
                              </button>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Agent Direct Quotation Builder */}
      <section className="admin-card admin-card-slate" aria-label="Agent Direct Quotation Builder">
        <div className="admin-card-head">
          <div>
            <h2>Agent Direct Quotation Builder ({resolvedLines.length})</h2>
            <p className="section-sub">
              Build a custom multi-shade quotation, export a branded PDF, share via WhatsApp, or log as a buyer lead.
            </p>
          </div>
          {resolvedLines.length > 0 && (
            <button type="button" className="btn-link" onClick={() => setLines([])}>
              Clear All
            </button>
          )}
        </div>

        <div className="agent-buyer-grid">
          <div className="field-group">
            <label htmlFor="agent-buyer-name">Buyer / Hotel Name</label>
            <input
              id="agent-buyer-name"
              type="text"
              className="admin-input"
              placeholder="e.g., Taj / Hotel Sunrise"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label htmlFor="agent-buyer-phone">WhatsApp / Phone Number</label>
            <input
              id="agent-buyer-phone"
              type="tel"
              className="admin-input"
              placeholder="10-digit number (used for WhatsApp / Lead)"
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label htmlFor="agent-buyer-city">City</label>
            <input
              id="agent-buyer-city"
              type="text"
              className="admin-input"
              placeholder="e.g., Jaipur / Gurugram"
              value={buyerCity}
              onChange={(e) => setBuyerCity(e.target.value)}
            />
          </div>
        </div>

        {resolvedLines.length === 0 ? (
          <div className="quote-empty">
            <p>No items in agent quotation yet. Click <strong>+ Add</strong> on any price in the matrix above.</p>
          </div>
        ) : (
          <>
            <div className="quote-table-wrap">
              <table className="quote-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Specification &amp; Shade</th>
                    <th>Size</th>
                    <th>Qty</th>
                    <th className="num">Unit Rate</th>
                    <th className="num">Base Amount</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {resolvedLines.map((line) => {
                    const { threadLabel, styleLabel } = splitFabricSpec(line.fabricKey);
                    return (
                      <tr key={line.id}>
                        <td>
                          <strong>{PRODUCT_META[line.product].shortLabel}</strong>
                        </td>
                        <td>
                          {threadLabel} · {styleLabel}{" "}
                          <span className={`shade-badge shade-${line.shade.toLowerCase()}`}>
                            {line.colorLabel}
                          </span>
                        </td>
                        <td>
                          {line.sizeLabel} ({line.sizeDims})
                        </td>
                        <td>
                          <div className="bag-qty-stepper">
                            <button
                              type="button"
                              className="bag-qty-btn"
                              onClick={() => updateQty(line.id, line.qty - 1)}
                            >
                              −
                            </button>
                            <input
                              type="number"
                              className="bag-qty-input mono"
                              min={1}
                              max={50000}
                              value={line.qty}
                              aria-label={`Quantity for ${line.fabricKey} ${line.sizeLabel}`}
                              onChange={(e) => updateQty(line.id, Number(e.target.value))}
                            />
                            <button
                              type="button"
                              className="bag-qty-btn"
                              onClick={() => updateQty(line.id, line.qty + 1)}
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="num">{formatINR(line.unitRate)}</td>
                        <td className="num">
                          <strong>{formatINR(line.lineBase)}</strong>
                        </td>
                        <td className="num">
                          <button type="button" className="remove-item-btn" onClick={() => removeLine(line.id)}>
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="quote-summary-footer">
              <div className="quote-summary-notes">
                <span className={`tier-status-badge${totals.tier.badgeOutline ? " outline" : ""}`}>
                  {totals.tier.badge}
                </span>
                <p className="shipping-note">{totals.tier.shipping}</p>
                <div className="tier-progress-wrap">
                  <div className="tier-progress-meta">
                    <span>{totals.hintText}</span>
                    <span className="mono">{totals.progressPct}%</span>
                  </div>
                  <div className="tier-progress-track">
                    <div
                      className={`tier-progress-fill${
                        totals.baseSubtotal >= 100000
                          ? " tier-bulk"
                          : totals.baseSubtotal >= 50000
                          ? " tier-wholesale"
                          : ""
                      }`}
                      style={{ width: `${Math.max(4, Math.min(100, totals.progressPct))}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="quote-totals-block">
                <div className="cost-line">
                  <span>Combined Base Subtotal</span>
                  <span className="mono">{formatINR(totals.baseSubtotal)}</span>
                </div>
                {totals.tier.adjustment !== 0 && (
                  <div className="cost-line">
                    <span>{totals.tier.adjLabel}</span>
                    <span className={`mono ${totals.tier.adjustment > 0 ? "adj-fee" : "adj-discount"}`}>
                      {totals.tier.adjustment > 0
                        ? `+${formatINR(totals.tier.adjustment)}`
                        : `-${formatINR(Math.abs(totals.tier.adjustment))}`}
                    </span>
                  </div>
                )}
                <div className="cost-line">
                  <span>GST (+{formulaConfig.gstPct}%)</span>
                  <span className="mono">{formatINR(totals.gst)}</span>
                </div>
                <div className="cost-line grand">
                  <span>Grand Estimated Total</span>
                  <span className="mono">{formatINR(totals.grandTotal)}</span>
                </div>

                <div className="bag-actions-stack">
                  <div className="bag-actions-row">
                    <button type="button" className="btn btn-secondary" onClick={handleDownloadPdf}>
                      Download PDF
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleSaveLead}
                      disabled={savingLead}
                    >
                      {savingLead ? "Saving..." : "Save as Lead"}
                    </button>
                  </div>
                  <button type="button" className="btn btn-primary btn-full" onClick={handleOpenWhatsApp}>
                    <WhatsAppIcon size={17} />
                    <span>Send Quotation on WhatsApp</span>
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
