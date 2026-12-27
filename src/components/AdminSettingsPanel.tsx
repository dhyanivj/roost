"use client";

import React, { useEffect, useMemo, useState } from "react";
import { DEFAULT_SITE_SETTINGS, SiteSettings, SiteTermItem } from "@/lib/linenData";

interface AdminSettingsPanelProps {
  savedSettings: SiteSettings;
  lastUpdatedAt: Date | null;
  onToast: (msg: string) => void;
}

function cloneSettings(s: SiteSettings): SiteSettings {
  return JSON.parse(JSON.stringify(s)) as SiteSettings;
}

export default function AdminSettingsPanel({
  savedSettings,
  lastUpdatedAt,
  onToast,
}: AdminSettingsPanelProps) {
  const [draft, setDraft] = useState<SiteSettings>(() => cloneSettings(savedSettings));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(cloneSettings(savedSettings));
  }, [savedSettings]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedSettings),
    [draft, savedSettings]
  );

  function updateField(key: keyof Omit<SiteSettings, "englishTerms">, value: string) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function updateTerm(idx: number, patch: Partial<SiteTermItem>) {
    setDraft((prev) => ({
      ...prev,
      englishTerms: prev.englishTerms.map((t, i) => (i === idx ? { ...t, ...patch } : t)),
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const digits = draft.whatsappNumber.replace(/\D/g, "");
    if (digits.length < 10) {
      onToast("Enter a valid WhatsApp number (with country code, e.g. 918700159263).");
      return;
    }
    setSaving(true);
    try {
      const resp = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: draft }),
      });
      const res = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok || !res.ok) {
        throw new Error(res.error || "Failed to save site settings");
      }
      onToast("Site content, branding & PDF settings saved live!");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to save site settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-rates-layout" onSubmit={handleSave}>
      {/* Hero & Editorial Copy */}
      <section className="admin-card" aria-label="Homepage Copy Settings">
        <div className="admin-card-head">
          <div>
            <h2>Homepage Copy &amp; Messaging</h2>
            <p className="section-sub">
              Update hero headline, subtitle, and bottom editorial banner text without touching code.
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

        <div className="agent-buyer-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <div className="field-group">
            <label htmlFor="s-hero-pre">Hero Headline (Main Part)</label>
            <input
              id="s-hero-pre"
              type="text"
              className="admin-input"
              value={draft.heroHeadlinePrefix}
              onChange={(e) => updateField("heroHeadlinePrefix", e.target.value)}
            />
          </div>
          <div className="field-group">
            <label htmlFor="s-hero-acc">Hero Headline (Coral Accent)</label>
            <input
              id="s-hero-acc"
              type="text"
              className="admin-input"
              value={draft.heroHeadlineAccent}
              onChange={(e) => updateField("heroHeadlineAccent", e.target.value)}
            />
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="s-hero-sub">Hero Subtitle</label>
          <textarea
            id="s-hero-sub"
            rows={2}
            className="admin-input"
            value={draft.heroSubtitle}
            onChange={(e) => updateField("heroSubtitle", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label htmlFor="s-ed-title">Editorial Banner Headline</label>
          <input
            id="s-ed-title"
            type="text"
            className="admin-input"
            value={draft.editorialTitle}
            onChange={(e) => updateField("editorialTitle", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label htmlFor="s-ed-sub">Editorial Banner Subtitle</label>
          <textarea
            id="s-ed-sub"
            rows={2}
            className="admin-input"
            value={draft.editorialSubtitle}
            onChange={(e) => updateField("editorialSubtitle", e.target.value)}
          />
        </div>
      </section>

      {/* Contact & PDF Company Branding */}
      <section className="admin-card admin-card-slate" aria-label="Contact and PDF Branding">
        <div className="admin-card-head">
          <div>
            <h2>WhatsApp &amp; PDF Company Details</h2>
            <p className="section-sub">
              Applies to every WhatsApp inquiry button and generated wholesale quotation PDF.
            </p>
          </div>
        </div>

        <div className="agent-buyer-grid">
          <div className="field-group">
            <label htmlFor="s-wa">WhatsApp Number (with country code)</label>
            <input
              id="s-wa"
              type="text"
              className="admin-input"
              placeholder="e.g., 918700159263"
              value={draft.whatsappNumber}
              onChange={(e) => updateField("whatsappNumber", e.target.value)}
            />
          </div>
          <div className="field-group">
            <label htmlFor="s-pdf-brand">PDF Brand Name</label>
            <input
              id="s-pdf-brand"
              type="text"
              className="admin-input"
              value={draft.pdfBrandName}
              onChange={(e) => updateField("pdfBrandName", e.target.value)}
            />
          </div>
          <div className="field-group">
            <label htmlFor="s-pdf-gstin">Company GSTIN (Optional)</label>
            <input
              id="s-pdf-gstin"
              type="text"
              className="admin-input"
              placeholder="e.g., 07ABCDE1234F1Z5"
              value={draft.pdfGstin}
              onChange={(e) => updateField("pdfGstin", e.target.value)}
            />
          </div>
        </div>

        <div className="agent-buyer-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <div className="field-group">
            <label htmlFor="s-pdf-tag">PDF Company Tagline</label>
            <input
              id="s-pdf-tag"
              type="text"
              className="admin-input"
              value={draft.pdfCompanyTagline}
              onChange={(e) => updateField("pdfCompanyTagline", e.target.value)}
            />
          </div>
          <div className="field-group">
            <label htmlFor="s-pdf-foot">Extra PDF Footer Note (Optional)</label>
            <input
              id="s-pdf-foot"
              type="text"
              className="admin-input"
              placeholder="e.g., Quote valid for 7 days. Dispatch ex-Panipat."
              value={draft.pdfFooterNote}
              onChange={(e) => updateField("pdfFooterNote", e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* English Terms & Conditions Editor */}
      <section className="admin-card" aria-label="Terms and Conditions Editor">
        <div className="admin-card-head">
          <div>
            <h2>English Terms &amp; Conditions ({draft.englishTerms.length})</h2>
            <p className="section-sub">
              Add, edit, or remove commercial policy clauses shown on the homepage.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                englishTerms: [...prev.englishTerms, { label: "New Policy:", text: "" }],
              }))
            }
          >
            + Add Clause
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {draft.englishTerms.map((term, idx) => (
            <div
              key={idx}
              style={{
                display: "grid",
                gridTemplateColumns: "220px 1fr auto",
                gap: 10,
                alignItems: "start",
              }}
            >
              <input
                type="text"
                className="admin-input"
                placeholder="Label (e.g., Delivery:)"
                value={term.label}
                onChange={(e) => updateTerm(idx, { label: e.target.value })}
              />
              <input
                type="text"
                className="admin-input"
                placeholder="Policy text..."
                value={term.text}
                onChange={(e) => updateTerm(idx, { text: e.target.value })}
              />
              <button
                type="button"
                className="remove-item-btn"
                style={{ marginTop: 6 }}
                disabled={draft.englishTerms.length <= 1}
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    englishTerms: prev.englishTerms.filter((_, i) => i !== idx),
                  }))
                }
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="admin-save-bar">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setDraft(cloneSettings(DEFAULT_SITE_SETTINGS))}
          >
            Reset Draft to Defaults
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving || !isDirty}>
            {saving ? "Saving Settings..." : "Save Settings Live"}
          </button>
        </div>
      </section>
    </form>
  );
}
