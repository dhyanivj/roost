"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_FORMULA_CONFIG,
  DISABLED_SHADES,
  FABRIC_KEYS,
  FabricKey,
  FabricRatesMap,
  FormulaConfig,
  ProductCalcKey,
  RoundingMode,
  SHADE_KEYS,
  ShadeKey,
  calculateProductRate,
  calculateTier,
  formatINR,
  formatShadeLabel,
} from "@/lib/linenData";

interface AdminFormulaPanelProps {
  savedConfig: FormulaConfig;
  savedRates: FabricRatesMap;
  transportPerMeter: number;
  lastUpdatedAt: Date | null;
  onToast: (msg: string) => void;
}

const PRODUCT_KEYS: ProductCalcKey[] = [
  "ONLY BEDSHEET",
  "SINGLE PILLOW COVER",
  "DUVET COVER",
];

const SIM_SIZES: Record<ProductCalcKey, string[]> = {
  "ONLY BEDSHEET": [
    'SUPER KING (108" X 108")',
    'KING (100" X 108")',
    'SUPER QUEEN (90" X 108")',
    'SINGLE JUMBO (60" X 90")',
    'SINGLE STANDARD (54" X 90")',
  ],
  "SINGLE PILLOW COVER": [
    'PILLOW COVER (17" X 27")',
    'PILLOW COVER (20" X 30") WITHOUT BORDER',
    'PILLOW COVER (20" X 30") WITH BORDER',
  ],
  "DUVET COVER": [
    'DUVET COVER (60" X 90") SINGLE',
    'DUVET COVER (90" X 100") DOUBLE',
    'DUVET COVER (90" 108") SUPER QUEEN',
  ],
};

function cloneConfig(cfg: FormulaConfig): FormulaConfig {
  return JSON.parse(JSON.stringify(cfg)) as FormulaConfig;
}

export default function AdminFormulaPanel({
  savedConfig,
  savedRates,
  transportPerMeter,
  lastUpdatedAt,
  onToast,
}: AdminFormulaPanelProps) {
  const [draft, setDraft] = useState<FormulaConfig>(() => cloneConfig(savedConfig));
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  // Simulator controls
  const [simProduct, setSimProduct] = useState<ProductCalcKey>("ONLY BEDSHEET");
  const [simFabric, setSimFabric] = useState<FabricKey>("210 TC PLAIN");
  const [simShade, setSimShade] = useState<ShadeKey>("WHITE");
  const [simSize, setSimSize] = useState<string>(SIM_SIZES["ONLY BEDSHEET"][0]);
  const [simQty, setSimQty] = useState<number>(10);

  useEffect(() => {
    setDraft(cloneConfig(savedConfig));
  }, [savedConfig]);

  const isDirty = useMemo(() => {
    return JSON.stringify(draft) !== JSON.stringify(savedConfig);
  }, [draft, savedConfig]);

  const simCalc = useMemo(() => {
    return calculateProductRate(
      simProduct,
      simFabric,
      simShade,
      simSize,
      savedRates,
      transportPerMeter,
      draft
    );
  }, [simProduct, simFabric, simShade, simSize, savedRates, transportPerMeter, draft]);

  const simOrder = useMemo(() => {
    if (!simCalc) return null;
    const baseSubtotal = simCalc.glr * simQty;
    const tier = calculateTier(baseSubtotal, draft);
    const gst = tier.adjustedSubtotal * (draft.gstPct / 100);
    const grandTotal = tier.adjustedSubtotal + gst;
    return { baseSubtotal, tier, gst, grandTotal };
  }, [simCalc, simQty, draft]);

  function updateStitchPack(
    prod: ProductCalcKey,
    field: "stitching" | "packaging",
    raw: string
  ) {
    const val = Math.max(0, Number(raw) || 0);
    setDraft((prev) => ({
      ...prev,
      stitchingPackaging: {
        ...prev.stitchingPackaging,
        [prod]: {
          ...prev.stitchingPackaging[prod],
          [field]: val,
        },
      },
    }));
  }

  function updateNumField(
    field: keyof Omit<FormulaConfig, "stitchingPackaging" | "roundingMode">,
    raw: string
  ) {
    const val = Number(raw);
    setDraft((prev) => ({
      ...prev,
      [field]: Number.isFinite(val) ? val : 0,
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (draft.marginDivisor <= 0 || draft.marginDivisor > 1) {
      onToast("Margin divisor must be between 0.01 and 1.00");
      return;
    }
    if (draft.overheadPct < 0 || draft.gstPct < 0 || draft.samplingPremiumPct < 0) {
      onToast("Percentages cannot be negative");
      return;
    }
    setSaving(true);
    try {
      const resp = await fetch("/api/admin/formula", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: draft, note }),
      });
      const res = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok || !res.ok) {
        throw new Error(res.error || "Failed to save formula config");
      }
      setNote("");
      onToast("Formula & slab configuration saved live!");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to save formula config");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-rates-layout">
      <form className="admin-card" onSubmit={handleSave}>
        <div className="admin-card-head">
          <div>
            <h2>Pricing &amp; Formula Engine</h2>
            <p className="section-sub">
              Control stitching, packaging, overhead %, margin divisor, GST %, rounding, and order value slabs live
              across the entire website and PDF quotations.
            </p>
          </div>
          <div className="admin-head-badges">
            {lastUpdatedAt && (
              <span className="stock-pill">
                Updated {lastUpdatedAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
              </span>
            )}
            <span className={`tier-status-badge${isDirty ? " outline" : ""}`}>
              {isDirty ? "Unsaved Changes" : "Synced"}
            </span>
          </div>
        </div>

        {/* Stitching & Packaging per Product */}
        <div>
          <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>Stitching &amp; Packaging Costs (₹ / Piece)</h3>
          <div className="quote-table-wrap">
            <table className="quote-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th className="num">Stitching (₹)</th>
                  <th className="num">Packaging (₹)</th>
                  <th className="num">Combined (₹)</th>
                </tr>
              </thead>
              <tbody>
                {PRODUCT_KEYS.map((prod) => {
                  const row = draft.stitchingPackaging[prod];
                  return (
                    <tr key={prod}>
                      <td>
                        <strong>{prod}</strong>
                      </td>
                      <td className="num">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          className="admin-rate-input admin-rate-input-sm"
                          value={row.stitching}
                          onChange={(e) => updateStitchPack(prod, "stitching", e.target.value)}
                          aria-label={`${prod} stitching cost`}
                        />
                      </td>
                      <td className="num">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          className="admin-rate-input admin-rate-input-sm"
                          value={row.packaging}
                          onChange={(e) => updateStitchPack(prod, "packaging", e.target.value)}
                          aria-label={`${prod} packaging cost`}
                        />
                      </td>
                      <td className="num">
                        <strong>₹{(row.stitching + row.packaging).toFixed(2)}</strong>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Overheads, Margin Divisor, GST, Rounding */}
        <div>
          <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>Overhead, Margin, GST &amp; Rounding</h3>
          <div className="agent-buyer-grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
            <div className="field-group">
              <label htmlFor="f-overhead">Overhead (%)</label>
              <input
                id="f-overhead"
                type="number"
                step="0.1"
                min="0"
                className="admin-input"
                value={draft.overheadPct}
                onChange={(e) => updateNumField("overheadPct", e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="f-divisor">Margin Divisor (e.g. 0.95)</label>
              <input
                id="f-divisor"
                type="number"
                step="0.01"
                min="0.01"
                max="1"
                className="admin-input"
                value={draft.marginDivisor}
                onChange={(e) => updateNumField("marginDivisor", e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="f-gst">GST (%)</label>
              <input
                id="f-gst"
                type="number"
                step="0.5"
                min="0"
                className="admin-input"
                value={draft.gstPct}
                onChange={(e) => updateNumField("gstPct", e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="f-rounding">Unit Rate Rounding</label>
              <select
                id="f-rounding"
                className="vercel-select"
                value={draft.roundingMode}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    roundingMode: e.target.value as RoundingMode,
                  }))
                }
              >
                <option value="ceil">Round Up (₹1 ceil)</option>
                <option value="round1">Nearest ₹1</option>
                <option value="round5">Round Up to ₹5</option>
              </select>
            </div>
          </div>
        </div>

        {/* Wholesale & Sampling Slabs */}
        <div>
          <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>Wholesale &amp; Sampling Slabs</h3>
          <div className="agent-buyer-grid">
            <div className="field-group">
              <label htmlFor="f-mov">Wholesale MOV (₹)</label>
              <input
                id="f-mov"
                type="number"
                step="1000"
                min="0"
                className="admin-input"
                value={draft.movThreshold}
                onChange={(e) => updateNumField("movThreshold", e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="f-sampling">Sampling Premium (+%)</label>
              <input
                id="f-sampling"
                type="number"
                step="0.5"
                min="0"
                className="admin-input"
                value={draft.samplingPremiumPct}
                onChange={(e) => updateNumField("samplingPremiumPct", e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="f-t1-min">Bulk Tier 1 Min (₹)</label>
              <input
                id="f-t1-min"
                type="number"
                step="5000"
                min="0"
                className="admin-input"
                value={draft.bulkTier1Min}
                onChange={(e) => updateNumField("bulkTier1Min", e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="f-t1-pct">Bulk Tier 1 Discount (%)</label>
              <input
                id="f-t1-pct"
                type="number"
                step="0.5"
                min="0"
                className="admin-input"
                value={draft.bulkTier1Pct}
                onChange={(e) => updateNumField("bulkTier1Pct", e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="f-t2-min">Bulk Tier 2 Min (₹)</label>
              <input
                id="f-t2-min"
                type="number"
                step="10000"
                min="0"
                className="admin-input"
                value={draft.bulkTier2Min}
                onChange={(e) => updateNumField("bulkTier2Min", e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="f-t2-pct">Bulk Tier 2 Discount (%)</label>
              <input
                id="f-t2-pct"
                type="number"
                step="0.5"
                min="0"
                className="admin-input"
                value={draft.bulkTier2Pct}
                onChange={(e) => updateNumField("bulkTier2Pct", e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="admin-save-bar">
          <div className="field-group">
            <label htmlFor="formula-note">Change Note (Optional)</label>
            <input
              id="formula-note"
              type="text"
              className="admin-input"
              placeholder="e.g., Updated stitching rate or GST revision"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setDraft(cloneConfig(DEFAULT_FORMULA_CONFIG))}
          >
            Reset Draft to Defaults
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving || !isDirty}>
            {saving ? "Saving..." : "Save Formula Live"}
          </button>
        </div>
      </form>

      {/* Live Formula Simulator */}
      <section className="admin-card admin-card-slate" aria-label="Live Formula Simulator">
        <div className="admin-card-head">
          <div>
            <h2>Live Formula Simulator</h2>
            <p className="section-sub">
              Preview exact step-by-step calculations using your <strong>draft</strong> formula values before saving.
            </p>
          </div>
        </div>

        <div className="agent-buyer-grid" style={{ gridTemplateColumns: "repeat(5, minmax(0, 1fr))" }}>
          <div className="field-group">
            <label htmlFor="sim-prod">Product</label>
            <select
              id="sim-prod"
              className="vercel-select"
              value={simProduct}
              onChange={(e) => {
                const nextProd = e.target.value as ProductCalcKey;
                setSimProduct(nextProd);
                setSimSize(SIM_SIZES[nextProd][0]);
              }}
            >
              {PRODUCT_KEYS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label htmlFor="sim-fabric">Fabric</label>
            <select
              id="sim-fabric"
              className="vercel-select"
              value={simFabric}
              onChange={(e) => setSimFabric(e.target.value as FabricKey)}
            >
              {FABRIC_KEYS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label htmlFor="sim-shade">Shade</label>
            <select
              id="sim-shade"
              className="vercel-select"
              value={simShade}
              onChange={(e) => setSimShade(e.target.value as ShadeKey)}
            >
              {SHADE_KEYS.map((s) => (
                <option key={s} value={s} disabled={DISABLED_SHADES.has(s)}>
                  {formatShadeLabel(s)}
                </option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label htmlFor="sim-size">Size</label>
            <select
              id="sim-size"
              className="vercel-select"
              value={simSize}
              onChange={(e) => setSimSize(e.target.value)}
            >
              {SIM_SIZES[simProduct].map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label htmlFor="sim-qty">Quantity</label>
            <input
              id="sim-qty"
              type="number"
              min={1}
              className="admin-input"
              value={simQty}
              onChange={(e) => setSimQty(Math.max(1, Number(e.target.value) || 1))}
            />
          </div>
        </div>

        {!simCalc || !simOrder ? (
          <div className="quote-empty">
            <p>Selected shade is not available for {simFabric}. Choose another shade or fabric.</p>
          </div>
        ) : (
          <div className="quote-table-wrap">
            <table className="quote-table">
              <thead>
                <tr>
                  <th>Calculation Step</th>
                  <th>Formula</th>
                  <th className="num">Value</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Effective Fabric Rate / mtr</td>
                  <td>
                    ₹{simCalc.baseRatePerMtr} base + ₹{simCalc.transportPerMeter} transport
                  </td>
                  <td className="num">
                    <strong>₹{simCalc.ratePerMtr.toFixed(2)}</strong>
                  </td>
                </tr>
                <tr>
                  <td>Fabric Cost</td>
                  <td>
                    {simCalc.mtrRequirement}m × ₹{simCalc.ratePerMtr}
                  </td>
                  <td className="num">₹{simCalc.fabric.toFixed(2)}</td>
                </tr>
                <tr>
                  <td>Stitching + Packaging</td>
                  <td>
                    ₹{simCalc.stitching} + ₹{simCalc.packaging}
                  </td>
                  <td className="num">₹{(simCalc.stitching + simCalc.packaging).toFixed(2)}</td>
                </tr>
                <tr>
                  <td>Base Cost</td>
                  <td>Fabric + Stitching + Packaging</td>
                  <td className="num">₹{simCalc.baseCost.toFixed(2)}</td>
                </tr>
                <tr>
                  <td>With Overhead (+{draft.overheadPct}%)</td>
                  <td>Base × {(1 + draft.overheadPct / 100).toFixed(4)}</td>
                  <td className="num">₹{simCalc.overhead.toFixed(2)}</td>
                </tr>
                <tr>
                  <td>
                    <strong>Final Unit GLR</strong>
                  </td>
                  <td>
                    {draft.roundingMode}(Overhead ÷ {draft.marginDivisor})
                  </td>
                  <td className="num">
                    <strong>{formatINR(simCalc.glr)} / pc</strong>
                  </td>
                </tr>
                <tr>
                  <td>Order Base Subtotal ({simQty} pcs)</td>
                  <td>{formatINR(simCalc.glr)} × {simQty}</td>
                  <td className="num">{formatINR(simOrder.baseSubtotal)}</td>
                </tr>
                <tr>
                  <td>{simOrder.tier.adjLabel}</td>
                  <td>{simOrder.tier.badge}</td>
                  <td className="num">
                    {simOrder.tier.adjustment > 0
                      ? `+${formatINR(simOrder.tier.adjustment)}`
                      : simOrder.tier.adjustment < 0
                      ? `-${formatINR(Math.abs(simOrder.tier.adjustment))}`
                      : "₹0"}
                  </td>
                </tr>
                <tr>
                  <td>GST (+{draft.gstPct}%)</td>
                  <td>Adjusted Subtotal × {draft.gstPct}%</td>
                  <td className="num">{formatINR(simOrder.gst)}</td>
                </tr>
                <tr>
                  <td>
                    <strong>Grand Total</strong>
                  </td>
                  <td>{simOrder.tier.shipping}</td>
                  <td className="num">
                    <strong>{formatINR(simOrder.grandTotal)}</strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
