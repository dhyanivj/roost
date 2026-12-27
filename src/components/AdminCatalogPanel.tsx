"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  DynamicProduct,
  MTR_REQUIREMENT,
  ProductCalcKey,
  SizeOption,
  StyleOption,
  ThreadOption,
  getDefaultDynamicCatalog,
} from "@/lib/linenData";
import { uploadProductImage } from "@/lib/catalogService";

interface AdminCatalogPanelProps {
  savedProducts: DynamicProduct[];
  lastUpdatedAt: Date | null;
  onToast: (msg: string) => void;
}

const MTR_KEYS = Object.keys(MTR_REQUIREMENT);

function cloneProducts(items: DynamicProduct[]): DynamicProduct[] {
  return JSON.parse(JSON.stringify(items)) as DynamicProduct[];
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || `product-${Date.now()}`;
}

export default function AdminCatalogPanel({
  savedProducts,
  lastUpdatedAt,
  onToast,
}: AdminCatalogPanelProps) {
  const [draft, setDraft] = useState<DynamicProduct[]>(() => cloneProducts(savedProducts));
  const [editingId, setEditingId] = useState<string | null>(savedProducts[0]?.id ?? null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(cloneProducts(savedProducts));
  }, [savedProducts]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedProducts),
    [draft, savedProducts]
  );

  const editingProduct = useMemo(
    () => draft.find((p) => p.id === editingId) || null,
    [draft, editingId]
  );

  function updateProduct(id: string, patch: Partial<DynamicProduct>) {
    setDraft((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  function handleAddProduct() {
    const newId = slugify(`new-product-${draft.length + 1}`);
    const newItem: DynamicProduct = {
      id: newId,
      name: "New Product",
      title: "Hotel New Product",
      sku: `ROOST-NP-${draft.length + 1}00`,
      image: "/assets/bedsheet.jpg",
      imageAlt: "Pure white hotel linen product",
      stitching: "Heavy duty hotel-grade stitching",
      threadLabel: "Option / GSM",
      styleLabel: "Style",
      defaultQty: 10,
      visible: true,
      sortOrder: draft.length,
      threads: [{ label: "Standard (100% Cotton)", multiplier: 1 }],
      styles: [{ label: "Plain", multiplier: 1 }],
      sizes: [{ name: "Standard", dims: '60" × 90"', basePrice: 450 }],
    };
    setDraft((prev) => [...prev, newItem]);
    setEditingId(newId);
    onToast("Added new product draft — customize and save live!");
  }

  function handleDeleteProduct(id: string, name: string) {
    if (draft.length <= 1) {
      onToast("Catalog must keep at least one product.");
      return;
    }
    if (!window.confirm(`Remove "${name}" from catalog draft? (Click Save Catalog Live to apply)`)) {
      return;
    }
    setDraft((prev) => {
      const next = prev.filter((p) => p.id !== id).map((p, idx) => ({ ...p, sortOrder: idx }));
      if (editingId === id) {
        setEditingId(next[0]?.id ?? null);
      }
      return next;
    });
  }

  function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.length) return;
    setDraft((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next.map((p, i) => ({ ...p, sortOrder: i }));
    });
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadError("");
    setUploading(true);
    try {
      const url = await uploadProductImage(file, editingProduct.id);
      updateProduct(editingProduct.id, { image: url });
      onToast("Image uploaded & compressed! Click Save Catalog Live to publish.");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Upload failed — enable Firebase Storage in Console or paste an image URL below.";
      setUploadError(msg);
      onToast("Image upload failed — you can also paste an image URL.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSaveCatalog() {
    setSaving(true);
    try {
      const resp = await fetch("/api/admin/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: draft }),
      });
      const res = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok || !res.ok) {
        throw new Error(res.error || "Failed to save catalog");
      }
      onToast("Catalog saved live to homepage!");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to save catalog");
    } finally {
      setSaving(false);
    }
  }

  function updateThread(idx: number, patch: Partial<ThreadOption>) {
    if (!editingProduct) return;
    const threads = editingProduct.threads.map((t, i) => (i === idx ? { ...t, ...patch } : t));
    updateProduct(editingProduct.id, { threads });
  }

  function updateStyle(idx: number, patch: Partial<StyleOption>) {
    if (!editingProduct) return;
    const styles = editingProduct.styles.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    updateProduct(editingProduct.id, { styles });
  }

  function updateSize(idx: number, patch: Partial<SizeOption>) {
    if (!editingProduct) return;
    const sizes = editingProduct.sizes.map((sz, i) => (i === idx ? { ...sz, ...patch } : sz));
    updateProduct(editingProduct.id, { sizes });
  }

  return (
    <div className="admin-rates-layout">
      {/* Product List */}
      <section className="admin-card" aria-label="Catalog Products Manager">
        <div className="admin-card-head">
          <div>
            <h2>Products &amp; Images Manager</h2>
            <p className="section-sub">
              Add, edit, hide, reorder, or remove hotel linen products, sizes, variants, and photos.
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
            <button type="button" className="btn btn-secondary" onClick={handleAddProduct}>
              + Add Product
            </button>
          </div>
        </div>

        <div className="quote-table-wrap">
          <table className="quote-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Pricing Mode</th>
                <th className="num">Sizes</th>
                <th>Status</th>
                <th className="num">Order</th>
                <th className="num">Actions</th>
              </tr>
            </thead>
            <tbody>
              {draft.map((prod, idx) => (
                <tr
                  key={prod.id}
                  style={editingId === prod.id ? { background: "var(--brand-soft)" } : undefined}
                >
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <img
                        src={prod.image}
                        alt={prod.imageAlt}
                        style={{
                          width: 48,
                          height: 36,
                          objectFit: "cover",
                          borderRadius: 6,
                          border: "1px solid var(--border)",
                        }}
                      />
                      <div>
                        <strong>{prod.name}</strong>
                        <div style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>{prod.id}</div>
                      </div>
                    </div>
                  </td>
                  <td>{prod.sku || "—"}</td>
                  <td>{prod.calcProduct ? `Formula: ${prod.calcProduct}` : "Fixed Base Price"}</td>
                  <td className="num">{prod.sizes.length}</td>
                  <td>
                    <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className={`tier-status-badge${prod.visible ? "" : " outline"}`}
                        style={{ cursor: "pointer" }}
                        onClick={() => updateProduct(prod.id, { visible: !prod.visible })}
                      >
                        {prod.visible ? "Visible" : "Hidden"}
                      </button>
                      <button
                        type="button"
                        className={`tier-status-badge${prod.comingSoon ? " outline" : ""}`}
                        style={{
                          cursor: "pointer",
                          ...(prod.comingSoon
                            ? { background: "#fef3c7", borderColor: "#f59e0b", color: "#92400e" }
                            : { background: "var(--bg-subtle)", borderColor: "var(--border-strong)", color: "var(--ink-muted)" }),
                        }}
                        onClick={() => updateProduct(prod.id, { comingSoon: !prod.comingSoon })}
                        title="Toggle Coming Soon (disables clicking on homepage)"
                      >
                        {prod.comingSoon ? "Coming Soon" : "Active"}
                      </button>
                    </div>
                  </td>
                  <td className="num">
                    <div style={{ display: "inline-flex", gap: 4 }}>
                      <button
                        type="button"
                        className="bag-qty-btn"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, -1)}
                        title="Move up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="bag-qty-btn"
                        disabled={idx === draft.length - 1}
                        onClick={() => handleMove(idx, 1)}
                        title="Move down"
                      >
                        ↓
                      </button>
                    </div>
                  </td>
                  <td className="num">
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      <button
                        type="button"
                        className="lead-note-save-btn"
                        onClick={() => setEditingId(prod.id)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="lead-delete-btn"
                        onClick={() => handleDeleteProduct(prod.id, prod.name)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="admin-save-bar">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              const defaults = getDefaultDynamicCatalog();
              setDraft(defaults);
              setEditingId(defaults[0]?.id ?? null);
              onToast("Draft reset to default catalog — click Save Catalog Live to apply.");
            }}
          >
            Reset Draft to Defaults
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving || !isDirty}
            onClick={handleSaveCatalog}
          >
            {saving ? "Saving Catalog..." : "Save Catalog Live"}
          </button>
        </div>
      </section>

      {/* Active Product Editor */}
      {editingProduct && (
        <section className="admin-card admin-card-slate" aria-label="Edit Product Details">
          <div className="admin-card-head">
            <div>
              <h2>Editing: {editingProduct.name}</h2>
              <p className="section-sub">
                Changes stay in draft until you click <strong>Save Catalog Live</strong> above.
              </p>
            </div>
          </div>

          <div className="agent-buyer-grid">
            <div className="field-group">
              <label htmlFor="p-name">Card Name</label>
              <input
                id="p-name"
                type="text"
                className="admin-input"
                value={editingProduct.name}
                onChange={(e) => updateProduct(editingProduct.id, { name: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label htmlFor="p-title">Full Title</label>
              <input
                id="p-title"
                type="text"
                className="admin-input"
                value={editingProduct.title}
                onChange={(e) => updateProduct(editingProduct.id, { title: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label htmlFor="p-sku">SKU</label>
              <input
                id="p-sku"
                type="text"
                className="admin-input"
                value={editingProduct.sku}
                onChange={(e) => updateProduct(editingProduct.id, { sku: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label htmlFor="p-stitch">Stitching / Construction Note</label>
              <input
                id="p-stitch"
                type="text"
                className="admin-input"
                value={editingProduct.stitching}
                onChange={(e) => updateProduct(editingProduct.id, { stitching: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label htmlFor="p-calc">Pricing Engine Mode</label>
              <select
                id="p-calc"
                className="vercel-select"
                value={editingProduct.calcProduct || ""}
                onChange={(e) => {
                  const val = e.target.value as ProductCalcKey | "";
                  updateProduct(editingProduct.id, {
                    calcProduct: val || undefined,
                    shade: val ? editingProduct.shade || "WHITE" : undefined,
                  });
                }}
              >
                <option value="">Fixed Base Price (Multipliers)</option>
                <option value="ONLY BEDSHEET">Formula: ONLY BEDSHEET</option>
                <option value="SINGLE PILLOW COVER">Formula: SINGLE PILLOW COVER</option>
                <option value="DUVET COVER">Formula: DUVET COVER</option>
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="p-qty">Default Quantity</label>
              <input
                id="p-qty"
                type="number"
                min={1}
                className="admin-input"
                value={editingProduct.defaultQty}
                onChange={(e) =>
                  updateProduct(editingProduct.id, {
                    defaultQty: Math.max(1, Number(e.target.value) || 1),
                  })
                }
              />
            </div>
          </div>

          {/* Image Upload & URL */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "140px 1fr",
              gap: 16,
              alignItems: "center",
              padding: 14,
              borderRadius: 12,
              background: "var(--bg-subtle)",
              border: "1px solid var(--border)",
            }}
          >
            <img
              src={editingProduct.image}
              alt={editingProduct.imageAlt}
              style={{
                width: 140,
                height: 100,
                objectFit: "cover",
                borderRadius: 8,
                border: "1px solid var(--border)",
                background: "#fff",
              }}
            />
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={handleImageUpload}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploading ? "Compressing & Uploading..." : "Upload New Image"}
                </button>
                <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                  Auto-compressed to JPEG (max 1280px) &amp; served via Cloudinary CDN (auto WebP/AVIF)
                </span>
              </div>
              <input
                type="text"
                className="admin-input"
                placeholder="Or paste image URL / /assets/bedsheet.jpg"
                value={editingProduct.image}
                onChange={(e) => updateProduct(editingProduct.id, { image: e.target.value })}
                aria-label="Product image URL"
              />
              {uploadError && <div className="admin-error">{uploadError}</div>}
            </div>
          </div>

          {/* Thread / Option Variants */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: 15 }}>
                {editingProduct.threadLabel} Options ({editingProduct.threads.length})
              </h3>
              <button
                type="button"
                className="btn-link"
                onClick={() =>
                  updateProduct(editingProduct.id, {
                    threads: [...editingProduct.threads, { label: "New Option", multiplier: 1 }],
                  })
                }
              >
                + Add Option
              </button>
            </div>
            <div className="quote-table-wrap">
              <table className="quote-table">
                <thead>
                  <tr>
                    <th>Label</th>
                    <th>Formula Code (optional)</th>
                    <th className="num">Multiplier</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {editingProduct.threads.map((t, idx) => (
                    <tr key={idx}>
                      <td>
                        <input
                          type="text"
                          className="admin-input"
                          value={t.label}
                          onChange={(e) => updateThread(idx, { label: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="admin-input"
                          placeholder="e.g. 210 TC"
                          value={t.code || ""}
                          onChange={(e) => updateThread(idx, { code: e.target.value || undefined })}
                        />
                      </td>
                      <td className="num">
                        <input
                          type="number"
                          step="0.01"
                          className="admin-rate-input admin-rate-input-sm"
                          value={t.multiplier ?? 1}
                          onChange={(e) => updateThread(idx, { multiplier: Number(e.target.value) || 1 })}
                        />
                      </td>
                      <td className="num">
                        <button
                          type="button"
                          className="remove-item-btn"
                          disabled={editingProduct.threads.length <= 1}
                          onClick={() =>
                            updateProduct(editingProduct.id, {
                              threads: editingProduct.threads.filter((_, i) => i !== idx),
                            })
                          }
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Style Variants */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: 15 }}>
                {editingProduct.styleLabel} Variants ({editingProduct.styles.length})
              </h3>
              <button
                type="button"
                className="btn-link"
                onClick={() =>
                  updateProduct(editingProduct.id, {
                    styles: [...editingProduct.styles, { label: "New Style", multiplier: 1 }],
                  })
                }
              >
                + Add Style
              </button>
            </div>
            <div className="quote-table-wrap">
              <table className="quote-table">
                <thead>
                  <tr>
                    <th>Label</th>
                    <th>Formula Code (optional)</th>
                    <th>Variant Image URL (optional)</th>
                    <th className="num">Multiplier</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {editingProduct.styles.map((s, idx) => (
                    <tr key={idx}>
                      <td>
                        <input
                          type="text"
                          className="admin-input"
                          value={s.label}
                          onChange={(e) => updateStyle(idx, { label: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="admin-input"
                          placeholder="e.g. PLAIN / STRIPE 1CM"
                          value={s.code || ""}
                          onChange={(e) => updateStyle(idx, { code: e.target.value || undefined })}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="admin-input"
                          placeholder="/assets/..."
                          value={s.image || ""}
                          onChange={(e) => updateStyle(idx, { image: e.target.value || undefined })}
                        />
                      </td>
                      <td className="num">
                        <input
                          type="number"
                          step="0.01"
                          className="admin-rate-input admin-rate-input-sm"
                          value={s.multiplier ?? 1}
                          onChange={(e) => updateStyle(idx, { multiplier: Number(e.target.value) || 1 })}
                        />
                      </td>
                      <td className="num">
                        <button
                          type="button"
                          className="remove-item-btn"
                          disabled={editingProduct.styles.length <= 1}
                          onClick={() =>
                            updateProduct(editingProduct.id, {
                              styles: editingProduct.styles.filter((_, i) => i !== idx),
                            })
                          }
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sizes CRUD */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: 15 }}>Sizes ({editingProduct.sizes.length})</h3>
              <button
                type="button"
                className="btn-link"
                onClick={() =>
                  updateProduct(editingProduct.id, {
                    sizes: [
                      ...editingProduct.sizes,
                      { name: "New Size", dims: '60" × 90"', basePrice: 500 },
                    ],
                  })
                }
              >
                + Add Size
              </button>
            </div>
            <div className="quote-table-wrap">
              <table className="quote-table">
                <thead>
                  <tr>
                    <th>Size Name</th>
                    <th>Dimensions</th>
                    <th>Formula Meterage Key</th>
                    <th className="num">Fixed Base ₹</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {editingProduct.sizes.map((sz, idx) => (
                    <tr key={idx}>
                      <td>
                        <input
                          type="text"
                          className="admin-input"
                          value={sz.name}
                          onChange={(e) => updateSize(idx, { name: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="admin-input"
                          value={sz.dims}
                          onChange={(e) => updateSize(idx, { dims: e.target.value })}
                        />
                      </td>
                      <td>
                        <select
                          className="vercel-select"
                          value={sz.mtrKey || ""}
                          onChange={(e) => updateSize(idx, { mtrKey: e.target.value || undefined })}
                        >
                          <option value="">None (use Fixed Base ₹)</option>
                          {MTR_KEYS.map((mk) => (
                            <option key={mk} value={mk}>
                              {mk} ({MTR_REQUIREMENT[mk]}m)
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="num">
                        <input
                          type="number"
                          step="any"
                          className="admin-rate-input admin-rate-input-sm"
                          value={sz.basePrice ?? 0}
                          onChange={(e) => updateSize(idx, { basePrice: Number(e.target.value) || 0 })}
                        />
                      </td>
                      <td className="num">
                        <button
                          type="button"
                          className="remove-item-btn"
                          disabled={editingProduct.sizes.length <= 1}
                          onClick={() =>
                            updateProduct(editingProduct.id, {
                              sizes: editingProduct.sizes.filter((_, i) => i !== idx),
                            })
                          }
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
