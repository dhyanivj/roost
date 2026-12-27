"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  DEFAULT_FABRIC_RATES,
  DEFAULT_FORMULA_CONFIG,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TRANSPORT_PER_METER,
  DISABLED_SHADES,
  DynamicProduct,
  FABRIC_KEYS,
  FabricKey,
  FabricRatesMap,
  FormulaConfig,
  SHADE_KEYS,
  ShadeKey,
  SiteSettings,
  calculateProductRate,
  formatINR,
  formatShadeLabel,
  getDefaultDynamicCatalog,
} from "@/lib/linenData";
import { subscribeToCatalogProducts } from "@/lib/catalogService";
import { subscribeToSiteSettings } from "@/lib/siteSettingsService";
import {
  InquiryEntry,
  LEAD_STATUS_OPTIONS,
  LeadStatus,
  PriceHistoryEntry,
  subscribeToFabricRates,
  subscribeToFormulaConfig,
  subscribeToInquiries,
  subscribeToPriceHistory,
} from "@/lib/ratesService";
import AdminQuotationPanel from "@/components/AdminQuotationPanel";
import AdminFormulaPanel from "@/components/AdminFormulaPanel";
import AdminCatalogPanel from "@/components/AdminCatalogPanel";
import AdminSettingsPanel from "@/components/AdminSettingsPanel";

type DraftRatesGrid = Record<FabricKey, Record<ShadeKey, string>>;

function buildDraftFromRates(rates: FabricRatesMap): DraftRatesGrid {
  const grid = {} as DraftRatesGrid;
  FABRIC_KEYS.forEach((k) => {
    grid[k] = {
      WHITE: rates[k]?.WHITE != null ? String(rates[k].WHITE) : "",
      LIGHT: rates[k]?.LIGHT != null ? String(rates[k].LIGHT) : "",
      MEDIUM: rates[k]?.MEDIUM != null ? String(rates[k].MEDIUM) : "",
      DARK: rates[k]?.DARK != null ? String(rates[k].DARK) : "",
    };
  });
  return grid;
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [savedRates, setSavedRates] = useState<FabricRatesMap>(DEFAULT_FABRIC_RATES);
  const [savedTransport, setSavedTransport] = useState<number>(DEFAULT_TRANSPORT_PER_METER);
  const [savedFormula, setSavedFormula] = useState<FormulaConfig>(DEFAULT_FORMULA_CONFIG);
  const [formulaUpdatedAt, setFormulaUpdatedAt] = useState<Date | null>(null);
  const [savedCatalog, setSavedCatalog] = useState<DynamicProduct[]>(() => getDefaultDynamicCatalog());
  const [catalogUpdatedAt, setCatalogUpdatedAt] = useState<Date | null>(null);
  const [savedSettings, setSavedSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [settingsUpdatedAt, setSettingsUpdatedAt] = useState<Date | null>(null);
  const [draftRates, setDraftRates] = useState<DraftRatesGrid>(() => buildDraftFromRates(DEFAULT_FABRIC_RATES));
  const [draftTransport, setDraftTransport] = useState<string>(String(DEFAULT_TRANSPORT_PER_METER));
  const [previewShade, setPreviewShade] = useState<ShadeKey>("WHITE");

  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);
  const [changeNote, setChangeNote] = useState("");
  const [saving, setSaving] = useState(false);

  const [history, setHistory] = useState<PriceHistoryEntry[]>([]);
  const [historyFabricFilter, setHistoryFabricFilter] = useState<string>("ALL");
  const [historyShadeFilter, setHistoryShadeFilter] = useState<string>("ALL");

  const [inquiries, setInquiries] = useState<InquiryEntry[]>([]);
  const [activeTab, setActiveTab] = useState<"rates" | "quotation" | "formula" | "catalog" | "settings" | "inquiries">("rates");
  const [leadStatusFilter, setLeadStatusFilter] = useState<string>("ALL");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingLeadId, setSavingLeadId] = useState<string>("");
  const [leadToolsUnlocked, setLeadToolsUnlocked] = useState(false);
  const lastTildePressRef = useRef<number>(0);

  const [newPasscode, setNewPasscode] = useState("");
  const [updatingPasscode, setUpdatingPasscode] = useState(false);

  const [toast, setToast] = useState("");

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth")
      .then((r) => r.json())
      .then((data: { authed?: boolean }) => {
        if (active && data.authed) {
          setAuthed(true);
        }
      })
      .catch(() => {
        // Ignore session check failure
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authed) return;

    const unsubRates = subscribeToFabricRates((rates, transportPerMeter, updatedAt) => {
      setSavedRates(rates);
      setSavedTransport(transportPerMeter);
      setLastUpdatedAt(updatedAt);
      setDraftRates(buildDraftFromRates(rates));
      setDraftTransport(String(transportPerMeter));
    });

    const unsubHistory = subscribeToPriceHistory((entries) => {
      setHistory(entries);
    });

    const unsubFormula = subscribeToFormulaConfig((cfg, updatedAt) => {
      setSavedFormula(cfg);
      setFormulaUpdatedAt(updatedAt);
    });

    const unsubCatalog = subscribeToCatalogProducts((items, updatedAt) => {
      setSavedCatalog(items);
      setCatalogUpdatedAt(updatedAt);
    });

    const unsubSettings = subscribeToSiteSettings((settings, updatedAt) => {
      setSavedSettings(settings);
      setSettingsUpdatedAt(updatedAt);
    });

    const unsubInquiries = subscribeToInquiries((entries) => {
      setInquiries(entries);
      setNoteDrafts((prev) => {
        const next = { ...prev };
        entries.forEach((entry) => {
          if (next[entry.id] === undefined) {
            next[entry.id] = entry.adminNote || "";
          }
        });
        return next;
      });
    });

    return () => {
      unsubRates();
      unsubHistory();
      unsubFormula();
      unsubCatalog();
      unsubSettings();
      unsubInquiries();
    };
  }, [authed]);

  useEffect(() => {
    if (!authed || activeTab !== "inquiries") return;

    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
        return;
      }
      if (e.key === "`" || e.key === "~" || e.code === "Backquote") {
        const now = Date.now();
        if (now - lastTildePressRef.current <= 800) {
          lastTildePressRef.current = 0;
          setLeadToolsUnlocked((prev) => {
            const next = !prev;
            showToast(next ? "Admin lead delete & passcode unlocked" : "Admin lead tools hidden");
            return next;
          });
        } else {
          lastTildePressRef.current = now;
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authed, activeTab]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    if (!passcodeInput.trim()) {
      setAuthError("Please enter the admin passcode.");
      return;
    }

    setAuthLoading(true);
    try {
      const resp = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        setAuthError(data.error || "Invalid passcode. Please try again.");
      } else {
        setAuthed(true);
        setPasscodeInput("");
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Failed to verify passcode.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" }).catch(() => {});
    setLeadToolsUnlocked(false);
    setAuthed(false);
  }

  const pendingChangesCount = useMemo(() => {
    let count = 0;
    FABRIC_KEYS.forEach((k) => {
      SHADE_KEYS.forEach((shade) => {
        const hasDefault = DEFAULT_FABRIC_RATES[k][shade] !== undefined;
        const savedVal = savedRates[k]?.[shade];
        if (!hasDefault && savedVal == null) return;
        const oldNum = Number(savedVal ?? DEFAULT_FABRIC_RATES[k][shade] ?? 0);
        const nextNum = Number(draftRates[k]?.[shade]);
        if (Number.isFinite(nextNum) && nextNum > 0 && nextNum !== oldNum) {
          count += 1;
        }
      });
    });
    const nextTransport = Number(draftTransport);
    if (Number.isFinite(nextTransport) && nextTransport >= 0 && nextTransport !== savedTransport) {
      count += 1;
    }
    return count;
  }, [savedRates, draftRates, savedTransport, draftTransport]);

  async function handleSaveRates(e: React.FormEvent) {
    e.preventDefault();
    const numericRates = {} as FabricRatesMap;

    for (const k of FABRIC_KEYS) {
      numericRates[k] = { WHITE: 0 };
      for (const shade of SHADE_KEYS) {
        const hasSlot = DEFAULT_FABRIC_RATES[k][shade] !== undefined || savedRates[k]?.[shade] !== undefined;
        if (!hasSlot) continue;
        const parsed = Number(draftRates[k]?.[shade]);
        if (!Number.isFinite(parsed) || parsed <= 0) {
          showToast(`Enter a valid positive ${shade} rate for ${k}`);
          return;
        }
        numericRates[k][shade] = parsed;
      }
    }

    const parsedTransport = Number(draftTransport);
    if (!Number.isFinite(parsedTransport) || parsedTransport < 0) {
      showToast("Enter a valid transport charge (>= 0)");
      return;
    }

    setSaving(true);
    try {
      const resp = await fetch("/api/admin/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rates: numericRates,
          transportPerMeter: parsedTransport,
          note: changeNote,
        }),
      });
      const res = (await resp.json()) as { ok?: boolean; changedCount?: number; error?: string };
      if (!resp.ok || !res.ok) {
        throw new Error(res.error || "Error saving rates");
      }
      if (!res.changedCount) {
        showToast("No price changes detected");
      } else {
        setChangeNote("");
        showToast(`Updated ${res.changedCount} rate(s) & logged history`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error saving rates to Firebase");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdatePasscode(e: React.FormEvent) {
    e.preventDefault();
    setUpdatingPasscode(true);
    try {
      const resp = await fetch("/api/admin/passcode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPasscode }),
      });
      const res = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok || !res.ok) {
        throw new Error(res.error || "Failed to update passcode");
      }
      setNewPasscode("");
      showToast("Admin passcode updated in Firebase");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update passcode");
    } finally {
      setUpdatingPasscode(false);
    }
  }

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const fabricOk = historyFabricFilter === "ALL" || item.fabricKey === historyFabricFilter;
      const shadeOk = historyShadeFilter === "ALL" || item.shade === historyShadeFilter;
      return fabricOk && shadeOk;
    });
  }, [history, historyFabricFilter, historyShadeFilter]);

  const filteredInquiries = useMemo(() => {
    if (leadStatusFilter === "ALL") return inquiries;
    return inquiries.filter((inq) => inq.status === leadStatusFilter);
  }, [inquiries, leadStatusFilter]);

  async function handleLeadStatusChange(inquiryId: string, nextStatus: LeadStatus) {
    setSavingLeadId(inquiryId);
    try {
      const resp = await fetch(`/api/admin/leads/${encodeURIComponent(inquiryId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const res = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok || !res.ok) throw new Error(res.error || "Failed to update lead status");
      const label = LEAD_STATUS_OPTIONS.find((o) => o.value === nextStatus)?.label || nextStatus;
      showToast(`Lead marked as "${label}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update lead status");
    } finally {
      setSavingLeadId("");
    }
  }

  async function handleSaveLeadNote(inquiryId: string) {
    setSavingLeadId(inquiryId);
    try {
      const resp = await fetch(`/api/admin/leads/${encodeURIComponent(inquiryId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminNote: (noteDrafts[inquiryId] || "").trim() }),
      });
      const res = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok || !res.ok) throw new Error(res.error || "Failed to save note");
      showToast("Discussion note saved");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save note");
    } finally {
      setSavingLeadId("");
    }
  }

  async function handleDeleteLead(inq: InquiryEntry) {
    if (!window.confirm(`Delete lead for "${inq.customerName}"? This cannot be undone.`)) return;
    setSavingLeadId(inq.id);
    try {
      const resp = await fetch(`/api/admin/leads/${encodeURIComponent(inq.id)}`, {
        method: "DELETE",
      });
      const res = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok || !res.ok) throw new Error(res.error || "Failed to delete lead");
      showToast(`Deleted lead for "${inq.customerName}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete lead");
    } finally {
      setSavingLeadId("");
    }
  }

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <div className="header-side header-left">
            <Link href="/" className="quote-pill" style={{ textDecoration: "none" }}>
              <span>&larr; Catalog UI</span>
            </Link>
          </div>

          <Link href="/" className="logo-lockup" aria-label="Roost — Hotel Luxury by House of Owlet">
            <img src="/assets/logo.png" alt="Roost — Hotel Luxury by House of Owlet" className="brand-logo" />
          </Link>

          <div className="header-side header-right">
            {authed ? (
              <button type="button" className="quote-pill" onClick={handleLogout}>
                <span>Sign Out</span>
              </button>
            ) : (
              <span className="mono-tag">ADMIN PORTAL</span>
            )}
          </div>
        </div>
      </header>

      <main className="admin-shell">
        {!authed ? (
          <div className="admin-login-wrap">
            <form className="admin-login-card" onSubmit={handleLogin}>
              <div className="admin-login-header">
                <div className="admin-lock-badge" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                    <rect x="4" y="11" width="16" height="10" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
                    <path
                      d="M8 11V7.5C8 5.29086 9.79086 3.5 12 3.5C14.2091 3.5 16 5.29086 16 7.5V11"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    />
                    <circle cx="12" cy="16" r="1.25" fill="currentColor" />
                  </svg>
                </div>
                <span className="mono-tag">ROOST · RATE MANAGEMENT</span>
                <h1>Admin Access</h1>
                <p className="admin-sub">Enter your passcode to continue.</p>
              </div>

              <div className="field-group">
                <label htmlFor="admin-passcode">Passcode</label>
                <div className="admin-passcode-wrap">
                  <input
                    id="admin-passcode"
                    type={showPasscode ? "text" : "password"}
                    className="admin-input admin-input-passcode mono"
                    placeholder="••••••••"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="admin-eye-btn"
                    onClick={() => setShowPasscode((v) => !v)}
                    aria-label={showPasscode ? "Hide passcode" : "Show passcode"}
                  >
                    {showPasscode ? (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M3 3L21 21M10.58 10.58A2 2 0 0013.42 13.42M9.88 5.09A9.77 9.77 0 0112 4.85C16.5 4.85 20.27 8.11 21.5 12C21.02 13.52 20.17 14.9 19.04 16.03M6.61 6.61C4.62 7.96 3.16 9.83 2.5 12C3.73 15.89 7.5 19.15 12 19.15C13.86 19.15 15.59 18.6 17.05 17.66"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M2.5 12C3.73 8.11 7.5 4.85 12 4.85C16.5 4.85 20.27 8.11 21.5 12C20.27 15.89 16.5 19.15 12 19.15C7.5 19.15 3.73 15.89 2.5 12Z"
                          stroke="currentColor"
                          strokeWidth="1.75"
                        />
                        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.75" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {authError && <div className="admin-error">{authError}</div>}

              <button type="submit" className="btn btn-brand btn-full" disabled={authLoading}>
                {authLoading ? "Verifying..." : "Unlock Admin Dashboard"}
              </button>
            </form>
          </div>
        ) : (
          <>
            <div className="admin-topbar">
              <div>
                <span className="mono-tag">ROOST HOSPITALITY · LIVE RATE SYNC</span>
                <h1>Admin Control &amp; Quotation Desk</h1>
              </div>
              <div className="admin-topbar-actions">
                {lastUpdatedAt && (
                  <span className="stock-pill">
                    Last Synced: {lastUpdatedAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </span>
                )}
              </div>
            </div>

            <div className="admin-tabs" role="tablist" aria-label="Admin Sections">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "rates"}
                className={`admin-tab${activeTab === "rates" ? " active" : ""}`}
                onClick={() => setActiveTab("rates")}
              >
                Fabric Rates &amp; History
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "quotation"}
                className={`admin-tab${activeTab === "quotation" ? " active" : ""}`}
                onClick={() => setActiveTab("quotation")}
              >
                Quotation Price
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "formula"}
                className={`admin-tab${activeTab === "formula" ? " active" : ""}`}
                onClick={() => setActiveTab("formula")}
              >
                Formula Engine
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "catalog"}
                className={`admin-tab${activeTab === "catalog" ? " active" : ""}`}
                onClick={() => setActiveTab("catalog")}
              >
                Products &amp; Images
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "settings"}
                className={`admin-tab${activeTab === "settings" ? " active" : ""}`}
                onClick={() => setActiveTab("settings")}
              >
                Site &amp; PDF
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "inquiries"}
                className={`admin-tab${activeTab === "inquiries" ? " active" : ""}`}
                onClick={() => setActiveTab("inquiries")}
              >
                Inquiries / Leads ({inquiries.length})
              </button>
            </div>

            {activeTab === "settings" ? (
              <AdminSettingsPanel
                savedSettings={savedSettings}
                lastUpdatedAt={settingsUpdatedAt}
                onToast={showToast}
              />
            ) : activeTab === "catalog" ? (
              <AdminCatalogPanel
                savedProducts={savedCatalog}
                lastUpdatedAt={catalogUpdatedAt}
                onToast={showToast}
              />
            ) : activeTab === "formula" ? (
              <AdminFormulaPanel
                savedConfig={savedFormula}
                savedRates={savedRates}
                transportPerMeter={savedTransport}
                lastUpdatedAt={formulaUpdatedAt}
                onToast={showToast}
              />
            ) : activeTab === "quotation" ? (
              <AdminQuotationPanel
                savedRates={savedRates}
                transportPerMeter={savedTransport}
                formulaConfig={savedFormula}
                siteSettings={savedSettings}
                onToast={showToast}
              />
            ) : activeTab === "inquiries" ? (
              <div className="admin-rates-layout">
                <section className="admin-card admin-card-slate" aria-label="Inquiries and Leads">
                  <div className="admin-card-head">
                    <div>
                      <h2>Quotation Inquiries &amp; Leads</h2>
                      <p className="section-sub">
                        Track follow-up status and save discussion notes for each buyer inquiry.
                      </p>
                    </div>
                    <div className="select-wrap select-wrap-compact">
                      <label htmlFor="lead-status-filter" className="sr-only">
                        Filter by lead status
                      </label>
                      <select
                        id="lead-status-filter"
                        className="vercel-select"
                        value={leadStatusFilter}
                        onChange={(e) => setLeadStatusFilter(e.target.value)}
                      >
                        <option value="ALL">All Statuses ({inquiries.length})</option>
                        {LEAD_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {filteredInquiries.length === 0 ? (
                    <div className="quote-empty">
                      <p>
                        {inquiries.length === 0
                          ? "No buyer inquiries captured yet. Inquiries appear here when customers download a quotation PDF."
                          : "No inquiries match the selected status filter."}
                      </p>
                    </div>
                  ) : (
                    <div className="quote-table-wrap">
                      <table className="quote-table">
                        <thead>
                          <tr>
                            <th>Date &amp; Time</th>
                            <th>Name / Property</th>
                            <th>Phone</th>
                            <th>City</th>
                            <th>Quoted Items</th>
                            <th className="num">Grand Total</th>
                            <th>Status</th>
                            <th>Discussion Notes</th>
                            {leadToolsUnlocked && <th className="num">Delete</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {filteredInquiries.map((inq) => {
                            const currentDraft = noteDrafts[inq.id] ?? inq.adminNote ?? "";
                            const noteDirty = currentDraft.trim() !== (inq.adminNote || "").trim();
                            return (
                              <tr key={inq.id}>
                                <td className="mono">
                                  {inq.createdAt
                                    ? inq.createdAt.toLocaleString("en-IN", {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })
                                    : "Just now"}
                                </td>
                                <td>
                                  <strong>{inq.customerName}</strong>
                                </td>
                                <td className="mono">
                                  <a
                                    href={`https://wa.me/${inq.phone.replace(/\D/g, "").length === 10 ? "91" + inq.phone.replace(/\D/g, "") : inq.phone.replace(/\D/g, "")}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="lead-phone-link"
                                  >
                                    {inq.phone}
                                  </a>
                                </td>
                                <td>{inq.city}</td>
                                <td>
                                  {inq.items.length > 0
                                    ? inq.items.map((it) => `${it.categoryName} (${it.qty})`).join(", ")
                                    : inq.quoteType}
                                </td>
                                <td className="num">
                                  <strong>{formatINR(inq.grandTotal)}</strong>
                                </td>
                                <td>
                                  <select
                                    className={`lead-status-select status-${inq.status}`}
                                    value={inq.status}
                                    disabled={savingLeadId === inq.id}
                                    aria-label={`Status for ${inq.customerName}`}
                                    onChange={(e) => handleLeadStatusChange(inq.id, e.target.value as LeadStatus)}
                                  >
                                    {LEAD_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td>
                                  <div className="lead-note-cell">
                                    <input
                                      type="text"
                                      className="lead-note-input"
                                      placeholder="Add discussion note..."
                                      value={currentDraft}
                                      aria-label={`Discussion note for ${inq.customerName}`}
                                      onChange={(e) =>
                                        setNoteDrafts((prev) => ({
                                          ...prev,
                                          [inq.id]: e.target.value,
                                        }))
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter" && noteDirty) {
                                          e.preventDefault();
                                          handleSaveLeadNote(inq.id);
                                        }
                                      }}
                                    />
                                    {noteDirty && (
                                      <button
                                        type="button"
                                        className="lead-note-save-btn"
                                        disabled={savingLeadId === inq.id}
                                        onClick={() => handleSaveLeadNote(inq.id)}
                                      >
                                        Save
                                      </button>
                                    )}
                                  </div>
                                </td>
                                {leadToolsUnlocked && (
                                  <td className="num">
                                    <button
                                      type="button"
                                      className="lead-delete-btn"
                                      disabled={savingLeadId === inq.id}
                                      onClick={() => handleDeleteLead(inq)}
                                    >
                                      Delete
                                    </button>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {leadToolsUnlocked && (
                  <form className="admin-card admin-card-slate" onSubmit={handleUpdatePasscode}>
                    <div className="admin-card-head">
                      <div>
                        <h2>Admin Passcode</h2>
                        <p className="section-sub">Update the passcode used to unlock this admin dashboard.</p>
                      </div>
                    </div>

                    <div className="field-group">
                      <label htmlFor="new-passcode">New Passcode (min 4 chars)</label>
                      <input
                        id="new-passcode"
                        type="password"
                        className="admin-input mono"
                        placeholder="Enter new admin passcode..."
                        value={newPasscode}
                        onChange={(e) => setNewPasscode(e.target.value)}
                      />
                    </div>

                    <button
                      type="submit"
                      className="btn btn-secondary"
                      disabled={updatingPasscode || newPasscode.trim().length < 4}
                    >
                      {updatingPasscode ? "Updating..." : "Update Passcode"}
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <>
                <div className="admin-rates-layout">
                  {/* Main Card: Multi-Shade Base Fabric Rates + Transport */}
                  <form className="admin-card" onSubmit={handleSaveRates}>
                    <div className="admin-card-head">
                      <div>
                        <h2>Base Fabric Rates (₹ / Meter, Excl. Transport)</h2>
                        <p className="section-sub">
                          Edit <strong>WHITE</strong> and <strong>DYED</strong> base rates + transport per meter
                          (LIGHT &amp; MEDIUM are currently disabled). Transport (+₹
                          {Number.isFinite(Number(draftTransport)) ? Number(draftTransport) : savedTransport}/mtr) is
                          added automatically during GLR calculation.
                        </p>
                      </div>
                      <div className="admin-head-badges">
                        <span className={`tier-status-badge${pendingChangesCount > 0 ? " outline" : ""}`}>
                          {pendingChangesCount > 0 ? `${pendingChangesCount} Pending Change(s)` : "Synced"}
                        </span>
                      </div>
                    </div>

                    <div className="transport-bar">
                      <div className="transport-field">
                        <label htmlFor="transport-per-mtr">Transport Addition (₹ / Meter)</label>
                        <input
                          id="transport-per-mtr"
                          type="number"
                          step="any"
                          min="0"
                          className="admin-rate-input admin-rate-input-sm"
                          value={draftTransport}
                          onChange={(e) => setDraftTransport(e.target.value)}
                        />
                        <span className="transport-saved-hint">Saved: ₹{savedTransport}/mtr</span>
                      </div>

                      <div className="transport-preview-select">
                        <label htmlFor="glr-preview-shade">Super King GLR Preview Shade:</label>
                        <select
                          id="glr-preview-shade"
                          className="vercel-select vercel-select-sm"
                          value={previewShade}
                          onChange={(e) => setPreviewShade(e.target.value as ShadeKey)}
                        >
                          {SHADE_KEYS.map((s) => (
                            <option key={s} value={s} disabled={DISABLED_SHADES.has(s)}>
                              {formatShadeLabel(s)}
                              {DISABLED_SHADES.has(s) ? " (Disabled)" : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="quote-table-wrap">
                      <table className="quote-table multi-shade-table">
                        <thead>
                          <tr>
                            <th>TC / Fabric</th>
                            {SHADE_KEYS.map((shade) => {
                              const isDisabled = DISABLED_SHADES.has(shade);
                              return (
                                <th key={shade} className={`num${isDisabled ? " shade-col-disabled" : ""}`}>
                                  <div>{formatShadeLabel(shade)}</div>
                                  <div className="matrix-th-sub">
                                    {isDisabled ? "Disabled" : "Base ₹/mtr"}
                                  </div>
                                </th>
                              );
                            })}
                            <th className="num">
                              <div>Super King GLR</div>
                              <div className="matrix-th-sub">
                                {formatShadeLabel(previewShade)} (incl. trans)
                              </div>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {FABRIC_KEYS.map((key) => {
                            const draftRow = draftRates[key] || { WHITE: "", LIGHT: "", MEDIUM: "", DARK: "" };
                            const previewMap: FabricRatesMap = {
                              ...savedRates,
                              [key]: {
                                WHITE: Number(draftRow.WHITE) || savedRates[key]?.WHITE || 0,
                                ...(draftRow.LIGHT !== "" ? { LIGHT: Number(draftRow.LIGHT) } : {}),
                                ...(draftRow.MEDIUM !== "" ? { MEDIUM: Number(draftRow.MEDIUM) } : {}),
                                ...(draftRow.DARK !== "" ? { DARK: Number(draftRow.DARK) } : {}),
                              },
                            };
                            const previewTransport = Number.isFinite(Number(draftTransport))
                              ? Number(draftTransport)
                              : savedTransport;
                            const previewGlr =
                              calculateProductRate(
                                "ONLY BEDSHEET",
                                key,
                                previewShade,
                                'SUPER KING (108" X 108")',
                                previewMap,
                                previewTransport,
                                savedFormula
                              )?.glr ?? null;

                            return (
                              <tr key={key}>
                                <td>
                                  <strong>{key}</strong>
                                </td>
                                {SHADE_KEYS.map((shade) => {
                                  const hasSlot =
                                    DEFAULT_FABRIC_RATES[key][shade] !== undefined ||
                                    savedRates[key]?.[shade] !== undefined;
                                  if (!hasSlot) {
                                    return (
                                      <td key={shade} className="num matrix-na">
                                        —
                                      </td>
                                    );
                                  }
                                  const isDisabled = DISABLED_SHADES.has(shade);
                                  const oldRate = Number(
                                    savedRates[key]?.[shade] ?? DEFAULT_FABRIC_RATES[key][shade] ?? 0
                                  );
                                  const draftStr = draftRow[shade] ?? "";
                                  const draftNum = Number(draftStr);
                                  const isDirty = Number.isFinite(draftNum) && draftNum > 0 && draftNum !== oldRate;
                                  const diff = isDirty ? Number((draftNum - oldRate).toFixed(2)) : 0;

                                  return (
                                    <td key={shade} className={`num${isDisabled ? " shade-col-disabled" : ""}`}>
                                      <div className="shade-input-cell">
                                        <input
                                          type="number"
                                          step="any"
                                          min="1"
                                          disabled={isDisabled}
                                          className={`admin-rate-input admin-rate-input-sm${isDirty ? " dirty" : ""}`}
                                          value={draftStr}
                                          aria-label={`New ${formatShadeLabel(shade)} base rate for ${key}`}
                                          onChange={(e) =>
                                            setDraftRates((prev) => ({
                                              ...prev,
                                              [key]: {
                                                ...prev[key],
                                                [shade]: e.target.value,
                                              },
                                            }))
                                          }
                                        />
                                        <span className="shade-saved-hint">
                                          {isDirty ? (
                                            <span className={`diff-inline ${diff > 0 ? "up" : "down"}`}>
                                              {diff > 0 ? `+₹${diff}` : `-₹${Math.abs(diff)}`} (was ₹{oldRate})
                                            </span>
                                          ) : (
                                            `Saved ₹${oldRate}`
                                          )}
                                        </span>
                                      </div>
                                    </td>
                                  );
                                })}
                                <td className="num">
                                  {previewGlr != null ? (
                                    <strong>{formatINR(previewGlr)}</strong>
                                  ) : (
                                    <span className="matrix-na">—</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="admin-save-bar">
                      <div className="field-group">
                        <label htmlFor="change-note">Price Change Note (Optional)</label>
                        <input
                          id="change-note"
                          type="text"
                          className="admin-input"
                          placeholder="e.g., Mill yarn revision / Seasonal shade update"
                          value={changeNote}
                          onChange={(e) => setChangeNote(e.target.value)}
                        />
                      </div>
                      <button type="submit" className="btn btn-primary" disabled={saving || pendingChangesCount === 0}>
                        {saving ? "Saving to Firebase..." : "Save Changes & Log History"}
                      </button>
                    </div>
                  </form>

                  {/* Formula Reference */}
                  <div className="admin-card">
                    <div className="admin-card-head">
                      <h2>Live Formula Reference</h2>
                    </div>
                    <ol className="terms-list">
                      <li>
                        <strong>Effective Rate / Meter:</strong> <code>baseRate[shade] + transportPerMeter</code>{" "}
                        (transport currently ₹{savedTransport}/mtr).
                      </li>
                      <li>
                        <strong>Fabric Cost:</strong> <code>mtrRequirement × effectiveRate</code> (Bedsheet Super King
                        = 2.85m).
                      </li>
                      <li>
                        <strong>Stitching + Packaging:</strong> Bedsheet ₹18+₹3, Pillow Cover ₹18+₹1, Duvet Cover
                        ₹105.5+₹6.
                      </li>
                      <li>
                        <strong>Overhead &amp; GLR:</strong> <code>Math.ceil((baseCost × 1.075) / 0.95)</code>.
                      </li>
                    </ol>
                  </div>
                </div>

                {/* Full-Width Price Change History Log */}
                <section className="admin-card admin-card-slate" aria-label="Price Change History">
                  <div className="admin-card-head">
                    <div>
                      <h2>Price Change History</h2>
                      <p className="section-sub">
                        Chronological log tracking when each shade or transport rate changed and from what value.
                      </p>
                    </div>
                    <div className="history-filters">
                      <div className="select-wrap select-wrap-compact">
                        <label htmlFor="history-fabric-filter" className="sr-only">
                          Filter by fabric
                        </label>
                        <select
                          id="history-fabric-filter"
                          className="vercel-select"
                          value={historyFabricFilter}
                          onChange={(e) => setHistoryFabricFilter(e.target.value)}
                        >
                          <option value="ALL">All Fabrics ({history.length})</option>
                          <option value="TRANSPORT">TRANSPORT</option>
                          {FABRIC_KEYS.map((k) => (
                            <option key={k} value={k}>
                              {k}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="select-wrap select-wrap-compact">
                        <label htmlFor="history-shade-filter" className="sr-only">
                          Filter by shade
                        </label>
                        <select
                          id="history-shade-filter"
                          className="vercel-select"
                          value={historyShadeFilter}
                          onChange={(e) => setHistoryShadeFilter(e.target.value)}
                        >
                          <option value="ALL">All Shades</option>
                          {SHADE_KEYS.map((s) => (
                            <option key={s} value={s} disabled={DISABLED_SHADES.has(s)}>
                              {formatShadeLabel(s)}
                            </option>
                          ))}
                          <option value="TRANSPORT">TRANSPORT</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {filteredHistory.length === 0 ? (
                    <div className="quote-empty">
                      <p>No price changes match the filter. Edit any rate above and save to log an audit entry.</p>
                    </div>
                  ) : (
                    <div className="quote-table-wrap">
                      <table className="quote-table">
                        <thead>
                          <tr>
                            <th>Date &amp; Time</th>
                            <th>Fabric</th>
                            <th>Shade</th>
                            <th className="num">From (Old)</th>
                            <th className="num">To (New)</th>
                            <th className="num">Change</th>
                            <th>Note</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredHistory.map((entry) => (
                            <tr key={entry.id}>
                              <td className="mono">
                                {entry.changedAt
                                  ? entry.changedAt.toLocaleString("en-IN", {
                                      day: "2-digit",
                                      month: "short",
                                      year: "numeric",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })
                                  : "Just now"}
                              </td>
                              <td>
                                <strong>{entry.fabricKey}</strong>
                              </td>
                              <td>
                                <span className={`shade-badge shade-${entry.shade.toLowerCase()}`}>
                                  {formatShadeLabel(entry.shade)}
                                </span>
                              </td>
                              <td className="num">{formatINR(entry.oldPrice)}</td>
                              <td className="num">
                                <strong>{formatINR(entry.newPrice)}</strong>
                              </td>
                              <td className="num">
                                <span
                                  className={`delta-pill ${
                                    entry.delta > 0 ? "up" : entry.delta < 0 ? "down" : "same"
                                  }`}
                                >
                                  {entry.delta > 0
                                    ? `+₹${entry.delta}`
                                    : entry.delta < 0
                                    ? `-₹${Math.abs(entry.delta)}`
                                    : "₹0"}
                                </span>
                              </td>
                              <td>{entry.note || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </main>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
