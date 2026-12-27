"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  DEFAULT_FABRIC_RATES,
  FABRIC_KEYS,
  FabricKey,
  FabricRatesMap,
  calculateProductRate,
  formatINR,
} from "@/lib/linenData";
import {
  InquiryEntry,
  LEAD_STATUS_OPTIONS,
  LeadStatus,
  PriceHistoryEntry,
  saveWhiteFabricRates,
  subscribeToFabricRates,
  subscribeToInquiries,
  subscribeToPriceHistory,
  updateAdminPasscode,
  updateInquiryLead,
  verifyAdminPasscode,
} from "@/lib/ratesService";

const ADMIN_SESSION_KEY = "roost_admin_authed_v1";

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [savedRates, setSavedRates] = useState<FabricRatesMap>(DEFAULT_FABRIC_RATES);
  const [draftWhite, setDraftWhite] = useState<Record<FabricKey, string>>(() => {
    const initial = {} as Record<FabricKey, string>;
    FABRIC_KEYS.forEach((k) => {
      initial[k] = String(DEFAULT_FABRIC_RATES[k].WHITE ?? "");
    });
    return initial;
  });
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);
  const [changeNote, setChangeNote] = useState("");
  const [saving, setSaving] = useState(false);

  const [history, setHistory] = useState<PriceHistoryEntry[]>([]);
  const [historyFilter, setHistoryFilter] = useState<string>("ALL");

  const [inquiries, setInquiries] = useState<InquiryEntry[]>([]);
  const [activeTab, setActiveTab] = useState<"rates" | "inquiries">("rates");
  const [leadStatusFilter, setLeadStatusFilter] = useState<string>("ALL");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingLeadId, setSavingLeadId] = useState<string>("");

  const [newPasscode, setNewPasscode] = useState("");
  const [updatingPasscode, setUpdatingPasscode] = useState(false);

  const [toast, setToast] = useState("");

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  }

  useEffect(() => {
    try {
      if (sessionStorage.getItem(ADMIN_SESSION_KEY) === "1") {
        setAuthed(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!authed) return;

    const unsubRates = subscribeToFabricRates((rates, updatedAt) => {
      setSavedRates(rates);
      setLastUpdatedAt(updatedAt);
      const nextDraft = {} as Record<FabricKey, string>;
      FABRIC_KEYS.forEach((k) => {
        nextDraft[k] = String(rates[k]?.WHITE ?? DEFAULT_FABRIC_RATES[k].WHITE ?? "");
      });
      setDraftWhite(nextDraft);
    });

    const unsubHistory = subscribeToPriceHistory((entries) => {
      setHistory(entries);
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
      unsubInquiries();
    };
  }, [authed]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    if (!passcodeInput.trim()) {
      setAuthError("Please enter the admin passcode.");
      return;
    }

    setAuthLoading(true);
    try {
      const ok = await verifyAdminPasscode(passcodeInput);
      if (!ok) {
        setAuthError("Invalid passcode. Please try again.");
      } else {
        try {
          sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
        } catch {
          // Ignore storage error
        }
        setAuthed(true);
        setPasscodeInput("");
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Failed to verify passcode with Firebase.");
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Ignore
    }
    setAuthed(false);
  }

  const pendingChangesCount = useMemo(() => {
    return FABRIC_KEYS.reduce((acc, k) => {
      const oldVal = Number(savedRates[k]?.WHITE ?? DEFAULT_FABRIC_RATES[k].WHITE ?? 0);
      const nextVal = Number(draftWhite[k]);
      if (Number.isFinite(nextVal) && nextVal > 0 && nextVal !== oldVal) return acc + 1;
      return acc;
    }, 0);
  }, [savedRates, draftWhite]);

  async function handleSaveRates(e: React.FormEvent) {
    e.preventDefault();
    const numericMap = {} as Record<FabricKey, number>;

    for (const k of FABRIC_KEYS) {
      const parsed = Number(draftWhite[k]);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        showToast(`Enter a valid positive rate for ${k}`);
        return;
      }
      numericMap[k] = parsed;
    }

    setSaving(true);
    try {
      const res = await saveWhiteFabricRates(numericMap, changeNote);
      if (res.changedCount === 0) {
        showToast("No price changes detected");
      } else {
        setChangeNote("");
        showToast(`Updated ${res.changedCount} fabric rate(s) & logged history`);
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
      await updateAdminPasscode(newPasscode);
      setNewPasscode("");
      showToast("Admin passcode updated in Firebase");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update passcode");
    } finally {
      setUpdatingPasscode(false);
    }
  }

  const filteredHistory = useMemo(() => {
    if (historyFilter === "ALL") return history;
    return history.filter((item) => item.fabricKey === historyFilter);
  }, [history, historyFilter]);

  const filteredInquiries = useMemo(() => {
    if (leadStatusFilter === "ALL") return inquiries;
    return inquiries.filter((inq) => inq.status === leadStatusFilter);
  }, [inquiries, leadStatusFilter]);

  async function handleLeadStatusChange(inquiryId: string, nextStatus: LeadStatus) {
    setSavingLeadId(inquiryId);
    try {
      await updateInquiryLead(inquiryId, { status: nextStatus });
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
      await updateInquiryLead(inquiryId, { adminNote: (noteDrafts[inquiryId] || "").trim() });
      showToast("Discussion note saved");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save note");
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
                <h1>Fabric Rate &amp; History Manager</h1>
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
                aria-selected={activeTab === "inquiries"}
                className={`admin-tab${activeTab === "inquiries" ? " active" : ""}`}
                onClick={() => setActiveTab("inquiries")}
              >
                Inquiries / Leads ({inquiries.length})
              </button>
            </div>

            {activeTab === "inquiries" ? (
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
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ) : (
              <>
            <div className="admin-grid">
              {/* Left: White Fabric Rates Table */}
              <form className="admin-card" onSubmit={handleSaveRates}>
                <div className="admin-card-head">
                  <div>
                    <h2>White Fabric Rates (₹ / Meter)</h2>
                    <p className="section-sub">
                      Includes +3 transport per meter. Saving updates the user UI live and logs every change below.
                    </p>
                  </div>
                  <span className={`tier-status-badge${pendingChangesCount > 0 ? " outline" : ""}`}>
                    {pendingChangesCount > 0 ? `${pendingChangesCount} Pending Change(s)` : "Synced"}
                  </span>
                </div>

                <div className="quote-table-wrap">
                  <table className="quote-table">
                    <thead>
                      <tr>
                        <th>TC / Fabric</th>
                        <th className="num">Saved (WHITE)</th>
                        <th className="num">New Rate (₹)</th>
                        <th className="num">Diff</th>
                        <th className="num">Super King GLR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {FABRIC_KEYS.map((key) => {
                        const oldRate = Number(savedRates[key]?.WHITE ?? DEFAULT_FABRIC_RATES[key].WHITE ?? 0);
                        const draftNum = Number(draftWhite[key]);
                        const valid = Number.isFinite(draftNum) && draftNum > 0;
                        const diff = valid ? Number((draftNum - oldRate).toFixed(2)) : 0;

                        const previewRatesMap: FabricRatesMap = {
                          ...savedRates,
                          [key]: { ...savedRates[key], WHITE: valid ? draftNum : oldRate },
                        };
                        const previewGlr =
                          calculateProductRate("ONLY BEDSHEET", key, "WHITE", 'SUPER KING (108" X 108")', previewRatesMap)
                            ?.glr ?? 0;

                        return (
                          <tr key={key}>
                            <td>
                              <strong>{key}</strong>
                            </td>
                            <td className="num">{formatINR(oldRate)}</td>
                            <td className="num">
                              <input
                                type="number"
                                step="any"
                                min="1"
                                className="admin-rate-input"
                                value={draftWhite[key]}
                                aria-label={`New WHITE rate for ${key}`}
                                onChange={(e) =>
                                  setDraftWhite((prev) => ({
                                    ...prev,
                                    [key]: e.target.value,
                                  }))
                                }
                              />
                            </td>
                            <td className="num">
                              <span
                                className={`delta-pill ${diff > 0 ? "up" : diff < 0 ? "down" : "same"}`}
                              >
                                {diff > 0 ? `+₹${diff}` : diff < 0 ? `-₹${Math.abs(diff)}` : "—"}
                              </span>
                            </td>
                            <td className="num">
                              <strong>{formatINR(previewGlr)}</strong>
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
                      placeholder="e.g., Mill yarn revision / Seasonal update"
                      value={changeNote}
                      onChange={(e) => setChangeNote(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={saving || pendingChangesCount === 0}>
                    {saving ? "Saving to Firebase..." : "Save Changes & Log History"}
                  </button>
                </div>
              </form>

              {/* Right: Passcode Management + Info */}
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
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

                <div className="admin-card">
                  <div className="admin-card-head">
                    <h2>Live Formula Reference</h2>
                  </div>
                  <ol className="terms-list">
                    <li>
                      <strong>Fabric Cost:</strong> <code>mtrRequirement × whiteRate</code> (Bedsheet Super King = 2.85m).
                    </li>
                    <li>
                      <strong>Stitching + Packaging:</strong> Bedsheet ₹18+₹3, Pillow Cover ₹18+₹1, Duvet Cover ₹105.5+₹6.
                    </li>
                    <li>
                      <strong>Overhead &amp; GLR:</strong> <code>Math.ceil((baseCost × 1.075) / 0.95)</code>.
                    </li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Full-Width Price Change History Log */}
            <section className="admin-card admin-card-slate" aria-label="Price Change History">
              <div className="admin-card-head">
                <div>
                  <h2>Price Change History</h2>
                  <p className="section-sub">
                    Chronological log tracking when each fabric rate changed and from what value.
                  </p>
                </div>
                <div className="select-wrap select-wrap-compact">
                  <label htmlFor="history-filter" className="sr-only">
                    Filter by fabric
                  </label>
                  <select
                    id="history-filter"
                    className="vercel-select"
                    value={historyFilter}
                    onChange={(e) => setHistoryFilter(e.target.value)}
                  >
                    <option value="ALL">All Fabrics ({history.length})</option>
                    {FABRIC_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredHistory.length === 0 ? (
                <div className="quote-empty">
                  <p>No price changes logged yet. Edit any rate above and save to create your first audit entry.</p>
                </div>
              ) : (
                <div className="quote-table-wrap">
                  <table className="quote-table">
                    <thead>
                      <tr>
                        <th>Date &amp; Time</th>
                        <th>Fabric (WHITE)</th>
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
                          <td className="num">{formatINR(entry.oldPrice)}</td>
                          <td className="num">
                            <strong>{formatINR(entry.newPrice)}</strong>
                          </td>
                          <td className="num">
                            <span className={`delta-pill ${entry.delta > 0 ? "up" : entry.delta < 0 ? "down" : "same"}`}>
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
