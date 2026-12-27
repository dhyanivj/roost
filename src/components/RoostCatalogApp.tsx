"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CATALOG,
  DEFAULT_FABRIC_RATES,
  DEFAULT_FORMULA_CONFIG,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TRANSPORT_PER_METER,
  DynamicProduct,
  FabricKey,
  FabricRatesMap,
  FormulaConfig,
  LOCALE_OPTIONS,
  LocaleKey,
  SiteSettings,
  TERMS_TRANSLATIONS,
  calculateTier,
  computeDynamicUnitRate,
  formatINR,
  getDefaultDynamicCatalog,
  getMinDynamicPrice,
} from "@/lib/linenData";
import { saveInquiry, subscribeToFabricRates, subscribeToFormulaConfig } from "@/lib/ratesService";
import { subscribeToCatalogProducts } from "@/lib/catalogService";
import { subscribeToSiteSettings } from "@/lib/siteSettingsService";
import { PdfQuoteItem, downloadQuotationPdf } from "@/lib/pdfExport";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

interface PendingPdfRequest {
  items: PdfQuoteItem[];
  modeLabel: string;
}

interface QuoteBagEntry {
  categoryKey: string;
  threadIdx: number;
  styleIdx: number;
  sizeIdx: number;
  qty: number;
}

const QUOTE_STORAGE_KEY = "roost_quote_bag_v1";

function getTierProgressInfo(baseSubtotal: number, cfg: FormulaConfig = DEFAULT_FORMULA_CONFIG) {
  if (baseSubtotal < cfg.movThreshold) {
    const pct = Math.min(99, Math.max(4, Math.round((baseSubtotal / Math.max(1, cfg.movThreshold)) * 100)));
    const remaining = Math.max(0, cfg.movThreshold - baseSubtotal);
    return {
      text: `Add ${formatINR(remaining)} more for Wholesale Rate (saves ${cfg.samplingPremiumPct}% Sampling Premium)`,
      pct,
      cls: "",
    };
  }
  if (baseSubtotal < cfg.bulkTier1Min) {
    const pct = Math.min(99, Math.max(15, Math.round((baseSubtotal / Math.max(1, cfg.bulkTier1Min)) * 100)));
    const remaining = Math.max(0, cfg.bulkTier1Min - baseSubtotal);
    return {
      text: `Add ${formatINR(remaining)} more to unlock ${cfg.bulkTier1Pct}% Bulk Discount`,
      pct,
      cls: "tier-wholesale",
    };
  }
  if (baseSubtotal < cfg.bulkTier2Min) {
    const pct = Math.min(99, Math.max(33, Math.round((baseSubtotal / Math.max(1, cfg.bulkTier2Min)) * 100)));
    const remaining = Math.max(0, cfg.bulkTier2Min - baseSubtotal);
    return {
      text: `Add ${formatINR(remaining)} more to unlock ${cfg.bulkTier2Pct}% Bulk Discount`,
      pct,
      cls: "tier-bulk",
    };
  }
  return {
    text: `Maximum ${cfg.bulkTier2Pct}% Bulk Discount Unlocked!`,
    pct: 100,
    cls: "tier-bulk",
  };
}

function getValidStyleIndices(
  product: DynamicProduct,
  threadIdx: number,
  ratesMap: FabricRatesMap
): number[] {
  const threadObj = product.threads[threadIdx] || product.threads[0];
  const indices: number[] = [];

  product.styles.forEach((s, idx) => {
    if (product.calcProduct && threadObj.code && s.code) {
      const fabricKey = `${threadObj.code} ${s.code}` as FabricKey;
      if (ratesMap[fabricKey]?.[product.shade || "WHITE"] == null) {
        return;
      }
    }
    indices.push(idx);
  });

  return indices.length > 0 ? indices : [0];
}

export default function RoostCatalogApp() {
  const searchParams = useSearchParams();

  // Live Firestore fabric rates, formula & dynamic catalog (starts with defaults so SSR is instant)
  const [fabricRates, setFabricRates] = useState<FabricRatesMap>(DEFAULT_FABRIC_RATES);
  const [transportPerMeter, setTransportPerMeter] = useState<number>(DEFAULT_TRANSPORT_PER_METER);
  const [formulaConfig, setFormulaConfig] = useState<FormulaConfig>(DEFAULT_FORMULA_CONFIG);
  const [catalogProducts, setCatalogProducts] = useState<DynamicProduct[]>(() => getDefaultDynamicCatalog());
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [ratesLive, setRatesLive] = useState(false);

  // Bilingual terms state
  const [locale, setLocale] = useState<LocaleKey>("hi");

  // Configurator state
  const [activeCategory, setActiveCategory] = useState<string>("bedsheet");
  const [threadIdx, setThreadIdx] = useState<number>(0);
  const [styleIdx, setStyleIdx] = useState<number>(0);
  const [sizeIdx, setSizeIdx] = useState<number>(0);
  const [qty, setQty] = useState<number>(CATALOG.bedsheet.defaultQty);
  const [qtyRaw, setQtyRaw] = useState<string>(String(CATALOG.bedsheet.defaultQty));

  // Quotation bag state
  const [quoteBag, setQuoteBag] = useState<QuoteBagEntry[]>([]);
  const [bagHydrated, setBagHydrated] = useState(false);

  // Toast & micro-animation triggers
  const [toast, setToast] = useState<string>("");
  const [priceAnimKey, setPriceAnimKey] = useState(0);
  const [imgAnimKey, setImgAnimKey] = useState(0);
  const [badgeAnimKey, setBadgeAnimKey] = useState(0);

  // Buyer lead modal for PDF downloads
  const [pendingPdf, setPendingPdf] = useState<PendingPdfRequest | null>(null);
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerCity, setBuyerCity] = useState("");
  const [buyerError, setBuyerError] = useState("");
  const [pdfDownloadPhase, setPdfDownloadPhase] = useState<"idle" | "downloading" | "done">("idle");
  const submittingPdf = pdfDownloadPhase !== "idle";

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevImageRef = useRef<string>("");
  const quoteSectionRef = useRef<HTMLElement | null>(null);
  const termsSidebarRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Partial<Record<string, HTMLButtonElement | null>>>({});

  function showToast(message: string) {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast("");
    }, 2600);
  }

  function openPdfLeadModal(items: PdfQuoteItem[], modeLabel: string) {
    setBuyerError("");
    setPdfDownloadPhase("idle");
    setPendingPdf({ items, modeLabel });
  }

  async function handleConfirmPdfDownload(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingPdf || submittingPdf) return;

    const cleanName = buyerName.trim();
    const cleanPhone = buyerPhone.trim();
    const cleanCity = buyerCity.trim();

    if (!cleanName) {
      setBuyerError("Please enter your name or hotel/property name.");
      return;
    }
    if (!cleanPhone || cleanPhone.replace(/\D/g, "").length < 7) {
      setBuyerError("Please enter a valid phone / WhatsApp number.");
      return;
    }

    setBuyerError("");
    setPdfDownloadPhase("downloading");

    let baseSubtotal = 0;
    const itemSummaries = pendingPdf.items.map((item) => {
      const lineBase = item.unitRate * item.qty;
      baseSubtotal += lineBase;
      return {
        categoryName: item.categoryName,
        spec: `${item.threadLabel.split(" (")[0]} · ${item.styleLabel}`,
        size: `${item.sizeName} (${item.sizeDims})`,
        qty: item.qty,
        unitRate: item.unitRate,
        lineBase,
      };
    });
    const quoteTier = calculateTier(baseSubtotal, formulaConfig);
    const quoteTotal = quoteTier.adjustedSubtotal * (1 + formulaConfig.gstPct / 100);

    const minDelay = new Promise((resolve) => setTimeout(resolve, 650));

    try {
      const leadPayload = {
        customerName: cleanName,
        phone: cleanPhone,
        city: cleanCity || "—",
        quoteType: pendingPdf.modeLabel,
        items: itemSummaries,
        baseSubtotal,
        tierBadge: quoteTier.badge,
        grandTotal: quoteTotal,
      };

      await Promise.all([
        saveInquiry(leadPayload).catch(() => {
          // Do not block PDF download if network/Firestore is momentarily unreachable
        }),
        fetch("/api/notify-lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(leadPayload),
        }).catch(() => {
          // Do not block PDF download if email notification is unavailable
        }),
        minDelay,
      ]);
    } finally {
      const filename = downloadQuotationPdf(
        pendingPdf.items,
        pendingPdf.modeLabel,
        {
          customerName: cleanName,
          phone: cleanPhone,
          city: cleanCity,
        },
        { formulaConfig, siteSettings }
      );
      setPdfDownloadPhase("done");
      if (filename) showToast(`Downloaded ${filename}`);
      setTimeout(() => {
        setPendingPdf(null);
        setPdfDownloadPhase("idle");
      }, 650);
    }
  }

  // Subscribe to real-time fabric rates & formula config from Firebase Firestore
  useEffect(() => {
    const unsubRates = subscribeToFabricRates(
      (nextRates, nextTransport) => {
        setFabricRates(nextRates);
        setTransportPerMeter(nextTransport);
        setRatesLive(true);
      },
      () => {
        // Fallback smoothly to DEFAULT_FABRIC_RATES if offline
      }
    );
    const unsubFormula = subscribeToFormulaConfig(
      (nextConfig) => {
        setFormulaConfig(nextConfig);
      },
      () => {
        // Fallback smoothly to DEFAULT_FORMULA_CONFIG if offline
      }
    );
    const unsubCatalog = subscribeToCatalogProducts(
      (items) => {
        setCatalogProducts(items);
      },
      () => {
        // Fallback smoothly to default catalog if offline
      }
    );
    const unsubSettings = subscribeToSiteSettings(
      (settings) => {
        setSiteSettings(settings);
      },
      () => {
        // Fallback smoothly to DEFAULT_SITE_SETTINGS if offline
      }
    );
    return () => {
      unsubRates();
      unsubFormula();
      unsubCatalog();
      unsubSettings();
    };
  }, []);

  // Hydrate Quotation List from ?q= share URL or localStorage
  useEffect(() => {
    const sharedParam = searchParams.get("q");
    if (sharedParam) {
      const parsed: QuoteBagEntry[] = [];
      sharedParam.split(",").forEach((chunk) => {
        const [c, t, s, z, q] = chunk.split(":");
        const cat = catalogProducts.find((p) => p.id === c) || (CATALOG as Record<string, DynamicProduct>)[c];
        if (!cat) return;
        parsed.push({
          categoryKey: c,
          threadIdx: Math.min(Math.max(0, Number(t) || 0), cat.threads.length - 1),
          styleIdx: Math.min(Math.max(0, Number(s) || 0), cat.styles.length - 1),
          sizeIdx: Math.min(Math.max(0, Number(z) || 0), cat.sizes.length - 1),
          qty: Math.max(1, parseInt(q || "1", 10) || 1),
        });
      });
      if (parsed.length > 0) {
        setQuoteBag(parsed);
        setBagHydrated(true);
        showToast(`Loaded shared quotation (${parsed.length} items)`);
        setTimeout(() => {
          quoteSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 220);
        return;
      }
    }

    try {
      const raw = localStorage.getItem(QUOTE_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Array<{ c: string; t: number; s: number; z: number; q: number }>;
        if (Array.isArray(saved)) {
          const restored: QuoteBagEntry[] = [];
          saved.forEach((entry) => {
            const cat =
              catalogProducts.find((p) => p.id === entry.c) ||
              (CATALOG as Record<string, DynamicProduct>)[entry.c];
            if (!cat) return;
            restored.push({
              categoryKey: entry.c,
              threadIdx: Math.min(Math.max(0, Number(entry.t) || 0), cat.threads.length - 1),
              styleIdx: Math.min(Math.max(0, Number(entry.s) || 0), cat.styles.length - 1),
              sizeIdx: Math.min(Math.max(0, Number(entry.z) || 0), cat.sizes.length - 1),
              qty: Math.max(1, parseInt(String(entry.q || 1), 10) || 1),
            });
          });
          setQuoteBag(restored);
        }
      }
    } catch {
      // Ignore storage errors
    }
    setBagHydrated(true);
  }, [searchParams]);

  // Persist quoteBag to localStorage
  useEffect(() => {
    if (!bagHydrated) return;
    try {
      const compact = quoteBag.map((item) => ({
        c: item.categoryKey,
        t: item.threadIdx,
        s: item.styleIdx,
        z: item.sizeIdx,
        q: item.qty,
      }));
      localStorage.setItem(QUOTE_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota errors
    }
  }, [quoteBag, bagHydrated]);

  const visibleProducts = useMemo(() => {
    const shown = catalogProducts.filter((p) => p.visible);
    return shown.length > 0 ? shown : catalogProducts;
  }, [catalogProducts]);

  const availableProducts = useMemo(() => {
    const active = visibleProducts.filter((p) => !p.comingSoon);
    return active.length > 0 ? active : visibleProducts;
  }, [visibleProducts]);

  const cat = useMemo(
    () => availableProducts.find((p) => p.id === activeCategory) || availableProducts[0],
    [availableProducts, activeCategory]
  );

  const validStyleIndices = useMemo(
    () => getValidStyleIndices(cat, threadIdx, fabricRates),
    [cat, threadIdx, fabricRates]
  );
  const safeStyleIdx = validStyleIndices.includes(styleIdx) ? styleIdx : validStyleIndices[0];
  const threadObj = cat.threads[threadIdx] || cat.threads[0];
  const styleObj = cat.styles[safeStyleIdx] || cat.styles[0];
  const sizeObj = cat.sizes[sizeIdx] || cat.sizes[0];

  const activeImage = styleObj.image || cat.image;
  const activeImageAlt = styleObj.imageAlt || cat.imageAlt;

  useEffect(() => {
    if (prevImageRef.current && prevImageRef.current !== activeImage) {
      setImgAnimKey((k) => k + 1);
    }
    prevImageRef.current = activeImage;
  }, [activeImage]);

  const unitRate = computeDynamicUnitRate(cat, threadObj, styleObj, sizeObj, fabricRates, transportPerMeter, formulaConfig);
  const baseSubtotal = unitRate * qty;
  const tier = calculateTier(baseSubtotal, formulaConfig);
  const gst = tier.adjustedSubtotal * (formulaConfig.gstPct / 100);
  const total = tier.adjustedSubtotal + gst;
  const singleProgress = getTierProgressInfo(baseSubtotal, formulaConfig);

  useEffect(() => {
    setPriceAnimKey((k) => k + 1);
  }, [total]);

  const singleWaHref = useMemo(() => {
    const waMessage = [
      "Hello Roost Team, I would like to inquire about Pure White Hotel Linen:",
      "",
      `• Product: ${cat.title}`,
      `• Color: Pure White (100% Cotton)`,
      `• Spec: ${threadObj.label}`,
      `• Style: ${styleObj.label}`,
      `• Size: ${sizeObj.name} (${sizeObj.dims})`,
      `• Quantity: ${qty} pcs`,
      `• Base Unit Rate: ${formatINR(unitRate)}/pc`,
      `• Tier Applied: ${tier.badge}`,
      `• Estimated Total (incl. 5% GST): ${formatINR(total)}`,
      `• ${tier.shipping}`,
      "",
      "Please share availability and dispatch timeline.",
    ].join("\n");
    return `https://wa.me/${siteSettings.whatsappNumber}?text=${encodeURIComponent(waMessage)}`;
  }, [siteSettings.whatsappNumber, cat.title, threadObj.label, styleObj.label, sizeObj.name, sizeObj.dims, qty, unitRate, tier, total]);

  function handleSelectCategory(catKey: string) {
    const targetProd = visibleProducts.find((p) => p.id === catKey);
    if (!targetProd || targetProd.comingSoon) return;
    setActiveCategory(targetProd.id);
    setThreadIdx(0);
    setStyleIdx(0);
    setSizeIdx(0);
    const nextQty = targetProd.defaultQty || 1;
    setQty(nextQty);
    setQtyRaw(String(nextQty));
    tabRefs.current[targetProd.id]?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    setTimeout(() => {
      document.querySelector(".category-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  function handleThreadChange(nextIdx: number) {
    setThreadIdx(nextIdx);
    const nextValid = getValidStyleIndices(cat, nextIdx, fabricRates);
    if (!nextValid.includes(styleIdx)) {
      setStyleIdx(nextValid[0]);
    }
  }

  function setSafeQty(nextQty: number) {
    const clamped = Math.max(1, Math.min(100000, nextQty));
    setQty(clamped);
    setQtyRaw(String(clamped));
  }

  function handleAddToQuote() {
    setQuoteBag((prev) => {
      const existingIdx = prev.findIndex(
        (item) =>
          item.categoryKey === activeCategory &&
          item.threadIdx === threadIdx &&
          item.styleIdx === safeStyleIdx &&
          item.sizeIdx === sizeIdx
      );
      if (existingIdx >= 0) {
        return prev.map((item, i) =>
          i === existingIdx ? { ...item, qty: item.qty + qty } : item
        );
      }
      return [
        ...prev,
        {
          categoryKey: activeCategory,
          threadIdx,
          styleIdx: safeStyleIdx,
          sizeIdx,
          qty,
        },
      ];
    });
    setBadgeAnimKey((k) => k + 1);
    showToast(`Added ${qty} × ${cat.name} (${sizeObj.name}) to quotation`);
    setTimeout(() => {
      quoteSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  // Resolve Quotation Bag items against live fabricRates
  const resolvedBag = useMemo(() => {
    let combinedBase = 0;
    const rows = quoteBag.map((entry) => {
      const c =
        catalogProducts.find((p) => p.id === entry.categoryKey) ||
        (CATALOG as Record<string, DynamicProduct>)[entry.categoryKey] ||
        visibleProducts[0];
      const t = c.threads[entry.threadIdx] || c.threads[0];
      const s = c.styles[entry.styleIdx] || c.styles[0];
      const z = c.sizes[entry.sizeIdx] || c.sizes[0];
      const rate = computeDynamicUnitRate(c, t, s, z, fabricRates, transportPerMeter, formulaConfig);
      const lineBase = rate * entry.qty;
      combinedBase += lineBase;
      return {
        ...entry,
        categoryName: c.name,
        threadLabel: t.label,
        styleLabel: s.label,
        sizeName: z.name,
        sizeDims: z.dims,
        unitRate: rate,
        lineBase,
      };
    });

    const bagTier = calculateTier(combinedBase, formulaConfig);
    const bagGst = bagTier.adjustedSubtotal * (formulaConfig.gstPct / 100);
    const bagTotal = bagTier.adjustedSubtotal + bagGst;
    const bagProgress = getTierProgressInfo(combinedBase, formulaConfig);

    const lines = rows.map(
      (item, i) =>
        `${i + 1}. ${item.categoryName} | ${item.threadLabel.split(" (")[0]} | ${item.styleLabel} | ${item.sizeName} (${item.sizeDims}) × ${item.qty} pcs @ ${formatINR(item.unitRate)} = ${formatINR(item.lineBase)}`
    );

    const bagMsg = [
      "Hello Roost Team, please confirm this Hotel Linen Quotation:",
      "",
      ...lines,
      "",
      `• Combined Base Subtotal: ${formatINR(combinedBase)}`,
      `• Tier Applied: ${bagTier.badge}`,
      `• Grand Estimated Total (incl. 5% GST): ${formatINR(bagTotal)}`,
      `• ${bagTier.shipping}`,
    ].join("\n");

    return {
      rows,
      combinedBase,
      bagTier,
      bagGst,
      bagTotal,
      bagProgress,
      bagWaHref: `https://wa.me/${siteSettings.whatsappNumber}?text=${encodeURIComponent(bagMsg)}`,
    };
  }, [quoteBag, fabricRates, transportPerMeter]);

  function handleCopyShareLink() {
    if (quoteBag.length === 0) {
      showToast("Add items to your quotation list first");
      return;
    }
    const queryStr = quoteBag
      .map((item) => `${item.categoryKey}:${item.threadIdx}:${item.styleIdx}:${item.sizeIdx}:${item.qty}`)
      .join(",");
    const baseUrl = window.location.href.split("?")[0].split("#")[0];
    const shareUrl = `${baseUrl}?q=${queryStr}`;

    const done = () => showToast("Shareable quote link copied!");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(shareUrl)
        .then(done)
        .catch(() => {
          const ta = document.createElement("textarea");
          ta.value = shareUrl;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
          done();
        });
    } else {
      const ta = document.createElement("textarea");
      ta.value = shareUrl;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      done();
    }
  }

  const regional = TERMS_TRANSLATIONS[locale];
  const shortThread = threadObj.label.split(" (")[0];

  return (
    <div className="home-redesign">
      {/* Floating Pill Navbar */}
      <header className="site-header home-header">
        <div className="header-inner">
          <a href="#" className="logo-lockup" aria-label="Roost — Hotel Luxury by House of Owlet">
            <img src="/assets/logo.png" alt="Roost — Hotel Luxury by House of Owlet" className="brand-logo" />
          </a>

          <nav className="home-nav-links" aria-label="Primary Navigation">
            <button
              type="button"
              onClick={() =>
                document.getElementById("configurator-section")?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
            >
              Products
            </button>
            <button
              type="button"
              onClick={() => quoteSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              Quotation
            </button>
            <button
              type="button"
              onClick={() => termsSidebarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              Terms
            </button>
            <button
              type="button"
              onClick={() =>
                document.getElementById("policy-banner-section")?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
            >
              Wholesale Policy
            </button>
          </nav>

          <div className="home-header-actions">
            <button
              type="button"
              id="header-terms-btn"
              className="quote-pill header-terms-pill"
              aria-label="Jump to Terms and Conditions"
              onClick={() => termsSidebarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              <span>Terms</span>
            </button>
            <button
              type="button"
              id="header-quote-btn"
              className="quote-pill"
              aria-label="Jump to quotation summary"
              onClick={() => quoteSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              <span>Quotation</span>
              <span
                key={badgeAnimKey}
                className={`quote-count${badgeAnimKey > 0 ? " is-bumped" : ""}`}
                id="header-quote-count"
              >
                {quoteBag.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className="app-layout">
        <div className="main-shell">
          <main className="home-page-stack">
            {/* 1. Sage Mint Full-Bleed Hero */}
            <section className="home-hero-band" aria-label="Roost Wholesale Hotel Linen">
              <div className="home-hero-content">
                <div>
                  <span className="home-eyebrow-pill">
                    <span className="home-eyebrow-dot" aria-hidden="true" />
                    Direct Mill-to-Hotel{ratesLive ? " · Live Rates" : " · Wholesale"}
                  </span>
                  <h1 className="home-hero-title">
                    {siteSettings.heroHeadlinePrefix}{" "}
                    <span className="home-hero-accent">{siteSettings.heroHeadlineAccent}</span>
                  </h1>
                  <p className="home-hero-desc">{siteSettings.heroSubtitle}</p>
                  <div className="home-hero-ctas">
                    <button
                      type="button"
                      className="home-btn-coral"
                      onClick={() =>
                        document
                          .getElementById("configurator-section")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" })
                      }
                    >
                      <span>Configure &amp; Get Price</span>
                      <span aria-hidden="true">&rarr;</span>
                    </button>
                    <a
                      href={`https://wa.me/${siteSettings.whatsappNumber}?text=${encodeURIComponent(
                        "Hello Roost Team, I would like wholesale pricing and shade card details for hotel linen."
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="home-btn-wa-pill"
                    >
                      <WhatsAppIcon size={17} />
                      <span>Connect with us</span>
                    </a>
                  </div>
                  <div className="home-hero-trust">
                    <span>100% Cotton</span>
                    <span>Commercial Wash-Safe</span>
                    <span>Pan-India Dispatch</span>
                  </div>
                  <div className="hero-highlight-pill">
                    <span className="hero-highlight-dot" aria-hidden="true" />
                    <span>Bespoke Monogramming &amp; Branding</span>
                  </div>
                </div>

                {/* Fixed-Ratio Editorial Photo Collage */}
                {(() => {
                  const heroMain = availableProducts[0] || cat;
                  const heroMini1 = availableProducts[1] || heroMain;
                  const heroMini2 = availableProducts[2] || heroMain;
                  return (
                    <div className="home-hero-collage" aria-label="Quick Product Shortcuts">
                      <button
                        type="button"
                        className="collage-card collage-main"
                        onClick={() => {
                          handleSelectCategory(heroMain.id);
                          document
                            .getElementById("configurator-section")
                            ?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }}
                      >
                        <img src={heroMain.image} alt={heroMain.imageAlt} />
                        <span className="collage-badge-top">Best Seller</span>
                        <div className="collage-chip">
                          <strong>{heroMain.title}</strong>
                          <span className="collage-price-pill">
                            From {formatINR(getMinDynamicPrice(heroMain, fabricRates, transportPerMeter, formulaConfig))}
                          </span>
                        </div>
                      </button>

                      <div className="collage-pair">
                        <button
                          type="button"
                          className="collage-card collage-mini"
                          onClick={() => {
                            handleSelectCategory(heroMini1.id);
                            document
                              .getElementById("configurator-section")
                              ?.scrollIntoView({ behavior: "smooth", block: "start" });
                          }}
                        >
                          <img src={heroMini1.image} alt={heroMini1.imageAlt} />
                          <div className="collage-chip">
                            <strong>{heroMini1.name}</strong>
                            <span className="collage-price-pill">
                              {formatINR(getMinDynamicPrice(heroMini1, fabricRates, transportPerMeter, formulaConfig))}
                            </span>
                          </div>
                        </button>

                        <button
                          type="button"
                          className="collage-card collage-mini"
                          onClick={() => {
                            handleSelectCategory(heroMini2.id);
                            document
                              .getElementById("configurator-section")
                              ?.scrollIntoView({ behavior: "smooth", block: "start" });
                          }}
                        >
                          <img src={heroMini2.image} alt={heroMini2.imageAlt} />
                          <div className="collage-chip">
                            <strong>{heroMini2.name}</strong>
                            <span className="collage-price-pill">
                              {formatINR(getMinDynamicPrice(heroMini2, fabricRates, transportPerMeter, formulaConfig))}
                            </span>
                          </div>
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* 3-Color Full-Bleed Stat Highlight Band */}
              <div className="home-stat-band">
                <div className="stat-tile stat-tile-sage">
                  <div>
                    <div className="stat-num">₹50K</div>
                    <div className="stat-label">Wholesale MOV · Up to 5% bulk off</div>
                  </div>
                </div>
                <div className="stat-tile stat-tile-forest">
                  <div>
                    <div className="stat-num">100% Cotton</div>
                    <div className="stat-label">Commercial wash-safe hotel linen</div>
                  </div>
                  <button
                    type="button"
                    className="stat-action-pill"
                    onClick={() =>
                      document
                        .getElementById("configurator-section")
                        ?.scrollIntoView({ behavior: "smooth", block: "start" })
                    }
                  >
                    Explore &rarr;
                  </button>
                </div>
                <div className="stat-tile stat-tile-sand">
                  <div>
                    <div className="stat-num">Free Shipping</div>
                    <div className="stat-label">On orders below ₹50,000</div>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Product Studio & Configurator (Full-Bleed White Band) */}
            <section
              id="configurator-section"
              className="catalog-section home-band home-band-white"
              aria-label="Product Configurator"
            >
              <div className="home-band-inner">
                <div className="home-band-head">
                  <div>
                    <h2>Pick a category &amp; customize your quote</h2>
                    <p>Click thread count, weave, and size to see live wholesale pricing instantly.</p>
                  </div>
                </div>

              <div className="category-tabs" role="tablist" aria-label="Hotel Linen Categories">
                {visibleProducts.map((item) => {
                  const isComingSoon = Boolean(item.comingSoon);
                  const isActive = !isComingSoon && cat.id === item.id;
                  const minPrice = getMinDynamicPrice(item, fabricRates, transportPerMeter, formulaConfig);
                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        tabRefs.current[item.id] = el;
                      }}
                      type="button"
                      disabled={isComingSoon}
                      aria-disabled={isComingSoon}
                      className={`cat-tab${isActive ? " active" : ""}${isComingSoon ? " is-coming-soon" : ""}`}
                      role="tab"
                      aria-selected={isActive}
                      data-category={item.id}
                      onClick={() => {
                        if (!isComingSoon) handleSelectCategory(item.id);
                      }}
                    >
                      <div className="cat-card-thumb">
                        <img src={item.image} alt={`Pure white hotel ${item.name.toLowerCase()}`} />
                        {isComingSoon && (
                          <span className="cat-coming-soon-badge">Digital Transformation underway</span>
                        )}
                      </div>
                      <div className="cat-card-body">
                        <span className="cat-card-title">{item.name}</span>
                        <span className="cat-card-meta mono">
                          {isComingSoon ? "Digital Transformation underway" : `From ${formatINR(minPrice)}`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Product Panel */}
              <div className="configurator-card" role="tabpanel" id="configurator-panel">
                <div className="config-photo-pane">
                  <div className="photo-frame">
                    <img
                      key={imgAnimKey}
                      id="product-image"
                      className={`${activeCategory === "bedsheet" ? "bed-shot" : ""}${imgAnimKey > 0 ? " is-switching" : ""}`.trim()}
                      src={activeImage}
                      alt={activeImageAlt}
                    />
                  </div>
                </div>

                <div className="config-form-pane">
                  <div className="form-head">
                    <div>
                      <span className="mono-tag" id="form-sku-tag">
                        {cat.sku}
                      </span>
                      <h2 id="form-title">{cat.title}</h2>
                    </div>
                    <span className="stock-pill">Made to Spec</span>
                  </div>

                  {/* Fixed Quality Specs */}
                  <div className="fixed-specs">
                    <div className="fixed-spec-row">
                      <span className="spec-label">Color</span>
                      <div className="color-spec-col">
                        <span className="spec-value">
                          <span className="swatch-white" aria-hidden="true">
                            <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                              <path
                                d="M2.2 6.3L4.8 8.9L9.8 3.3"
                                stroke="#FFFFFF"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </span>
                          Pure White
                        </span>
                        <div className="custom-color-bar">
                          <span className="custom-color-note">
                            <span className="mini-palette-dots" aria-hidden="true">
                              <span style={{ background: "#d6c7b2" }} />
                              <span style={{ background: "#94a3b8" }} />
                              <span style={{ background: "#1e3a5f" }} />
                              <span style={{ background: "#5c3419" }} />
                            </span>
                            <span>
                              We have <strong>50+ colors</strong> — for more colors, talk to our team.
                            </span>
                          </span>
                          <a
                            href={`https://wa.me/${siteSettings.whatsappNumber}?text=${encodeURIComponent(
                              `Hello Roost Team, I would like to explore your 50+ custom color options for ${cat.title} (${threadObj.label}, ${styleObj.label}, ${sizeObj.name}). Please share the shade card.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="color-wa-btn"
                          >
                            <WhatsAppIcon size={14} />
                            <span>WhatsApp Team</span>
                          </a>
                        </div>
                      </div>
                    </div>
                    <div className="fixed-spec-row">
                      <span className="spec-label">Stitching</span>
                      <span className="spec-value" id="spec-stitching">
                        {cat.stitching}
                      </span>
                    </div>
                  </div>

                  {/* Interactive Controls */}
                  <form id="linen-form" className="config-form" onSubmit={(e) => e.preventDefault()}>
                    <div className="form-grid">
                      <div className="field-group field-full">
                        <label id="label-thread">{cat.threadLabel}</label>
                        <div className="chip-group" role="group" aria-labelledby="label-thread">
                          {cat.threads.map((t, idx) => (
                            <button
                              key={t.label}
                              type="button"
                              className={`spec-chip${threadIdx === idx ? " active" : ""}`}
                              onClick={() => handleThreadChange(idx)}
                            >
                              {t.label.split(" (")[0]}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="field-group field-full">
                        <label id="label-style">{cat.styleLabel}</label>
                        <div className="chip-group" role="group" aria-labelledby="label-style">
                          {validStyleIndices.map((idx) => (
                            <button
                              key={cat.styles[idx].label}
                              type="button"
                              className={`spec-chip${safeStyleIdx === idx ? " active" : ""}`}
                              onClick={() => setStyleIdx(idx)}
                            >
                              {cat.styles[idx].label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="field-group field-full">
                        <label htmlFor="spec-size">Size</label>
                        <select
                          id="spec-size"
                          className="vercel-select"
                          value={sizeIdx}
                          onChange={(e) => setSizeIdx(Number(e.target.value))}
                        >
                          {cat.sizes.map((sz, idx) => (
                            <option key={sz.name} value={idx}>
                              {sz.name} ({sz.dims})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="field-group field-full">
                        <label htmlFor="spec-qty">Quantity (Pieces)</label>
                        <div className="qty-row">
                          <div className="qty-stepper">
                            <button
                              type="button"
                              id="qty-minus"
                              className="qty-btn"
                              aria-label="Decrease quantity"
                              onClick={() => setSafeQty(qty - 1)}
                            >
                              &minus;
                            </button>
                            <input
                              type="number"
                              id="spec-qty"
                              className="qty-input mono"
                              value={qtyRaw}
                              min={1}
                              max={100000}
                              onChange={(e) => {
                                setQtyRaw(e.target.value);
                                const parsed = parseInt(e.target.value, 10);
                                if (Number.isFinite(parsed) && parsed >= 1) {
                                  setQty(Math.min(100000, parsed));
                                }
                              }}
                              onBlur={() => setSafeQty(parseInt(qtyRaw, 10) || 1)}
                            />
                            <button
                              type="button"
                              id="qty-plus"
                              className="qty-btn"
                              aria-label="Increase quantity"
                              onClick={() => setSafeQty(qty + 1)}
                            >
                              +
                            </button>
                          </div>
                          <div className="quick-qty-pills" aria-label="Quick quantity presets">
                            {[10, 50, 100, 250].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                className={`preset-btn${qty === preset ? " active" : ""}`}
                                onClick={() => setSafeQty(preset)}
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Live Cost Breakdown */}
                    <div className="cost-box" aria-live="polite">
                      <div className="cost-top">
                        <span className="cost-heading">Estimated Cost</span>
                        <span
                          className={`tier-status-badge${tier.badgeOutline ? " outline" : ""}`}
                          id="tier-status-badge"
                        >
                          {tier.badge}
                        </span>
                      </div>

                      <div className="cost-lines">
                        <div className="cost-line">
                          <span>Base Unit Rate</span>
                          <span className="mono" id="cost-unit">
                            {formatINR(unitRate)} / pc
                          </span>
                        </div>
                        <div className="cost-line">
                          <span>
                            Base Subtotal (<span id="cost-qty-label">{qty}</span> {qty === 1 ? "pc" : "pcs"})
                          </span>
                          <span className="mono" id="cost-subtotal">
                            {formatINR(baseSubtotal)}
                          </span>
                        </div>
                        <div className="cost-line" id="cost-adjustment-row">
                          <span id="cost-adjustment-label">{tier.adjLabel}</span>
                          <span
                            className={`mono ${
                              tier.adjustment > 0 ? "adj-fee" : tier.adjustment < 0 ? "adj-discount" : ""
                            }`.trim()}
                            id="cost-adjustment-value"
                          >
                            {tier.adjustment > 0
                              ? `+${formatINR(tier.adjustment)}`
                              : tier.adjustment < 0
                              ? `-${formatINR(Math.abs(tier.adjustment))}`
                              : "₹0"}
                          </span>
                        </div>
                        <div className="cost-line">
                          <span>GST (+5%)</span>
                          <span className="mono" id="cost-gst">
                            {formatINR(gst)}
                          </span>
                        </div>
                      </div>

                      <div className="cost-total-row">
                        <div>
                          <span className="total-label">
                            Total Payable <small>(incl. 5% GST)</small>
                          </span>
                          <span className="shipping-note" id="cost-shipping-note">
                            {tier.shipping}
                          </span>
                        </div>
                        <span
                          key={priceAnimKey}
                          className={`total-amount mono${priceAnimKey > 1 ? " is-updated" : ""}`}
                          id="cost-total"
                        >
                          {formatINR(total)}
                        </span>
                      </div>

                      <div className="tier-progress-wrap">
                        <div className="tier-progress-meta">
                          <span id="tier-progress-text">{singleProgress.text}</span>
                          <span className="mono" id="tier-progress-pct">
                            {singleProgress.pct}%
                          </span>
                        </div>
                        <div className="tier-progress-track">
                          <div
                            className={`tier-progress-fill ${singleProgress.cls}`.trim()}
                            id="tier-progress-fill"
                            style={{ width: `${singleProgress.pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="form-actions form-actions-three">
                      <button type="button" id="add-quote-btn" className="btn btn-secondary" onClick={handleAddToQuote}>
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                        <span>Add for Quotation</span>
                      </button>

                      <button
                        type="button"
                        id="single-pdf-btn"
                        className="btn btn-secondary"
                        onClick={() =>
                          openPdfLeadModal(
                            [
                              {
                                categoryName: cat.name,
                                threadLabel: threadObj.label,
                                styleLabel: styleObj.label,
                                sizeName: sizeObj.name,
                                sizeDims: sizeObj.dims,
                                qty,
                                unitRate,
                              },
                            ],
                            `Single Item (${cat.name})`
                          )
                        }
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path
                            d="M8 2.5V10M8 10L5 7M8 10L11 7M3 13H13"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span>Download PDF</span>
                      </button>

                      <a
                        href={singleWaHref}
                        id="whatsapp-btn"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-whatsapp-wide"
                      >
                        <WhatsAppIcon size={17} />
                        <span>Talk to Agent on WhatsApp</span>
                      </a>
                    </div>
                  </form>
                </div>
              </div>
              </div>
            </section>

            {/* 3. Quotation Builder / Bag (Full-Bleed Mist Blue Band) */}
            <section
              ref={quoteSectionRef}
              className="quote-section home-band home-band-mist"
              id="quote-section"
              aria-label="Quotation Summary"
            >
              <div className="home-band-inner">
                <div className="home-band-head">
                  <div>
                    <h2>Quotation List</h2>
                    <p>Combine multiple linen items to calculate combined wholesale slabs &amp; discounts.</p>
                  </div>
                  {quoteBag.length > 0 && (
                    <button
                      type="button"
                      id="clear-quote-btn"
                      className="text-btn"
                      onClick={() => {
                        setQuoteBag([]);
                        showToast("Quotation list cleared");
                      }}
                    >
                      Clear All
                    </button>
                  )}
                </div>

              {quoteBag.length === 0 ? (
                <div className="quote-empty" id="quote-empty">
                  <p>
                    No items added to your quotation list yet. Configure a product above and click{" "}
                    <strong>Add for Quotation</strong>, or click <strong>Talk to Agent on WhatsApp</strong> directly.
                  </p>
                </div>
              ) : (
                <div className="quote-filled" id="quote-filled">
                  <div className="quote-table-wrap">
                    <table className="quote-table">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th>Specification</th>
                          <th>Size</th>
                          <th className="num">Qty</th>
                          <th className="num">Unit Rate</th>
                          <th className="num">Base Amount</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody id="quote-tbody">
                        {resolvedBag.rows.map((item, index) => (
                          <tr key={`${item.categoryKey}-${item.threadIdx}-${item.styleIdx}-${item.sizeIdx}`}>
                            <td>
                              <strong>{item.categoryName}</strong>
                            </td>
                            <td>
                              {item.threadLabel.split(" (")[0]} · {item.styleLabel}
                            </td>
                            <td className="mono">
                              {item.sizeName} ({item.sizeDims})
                            </td>
                            <td className="num">
                              <div className="bag-qty-stepper">
                                <button
                                  type="button"
                                  className="bag-qty-btn"
                                  aria-label={`Decrease ${item.categoryName} quantity`}
                                  onClick={() =>
                                    setQuoteBag((prev) =>
                                      prev.map((entry, i) =>
                                        i === index ? { ...entry, qty: Math.max(1, entry.qty - 1) } : entry
                                      )
                                    )
                                  }
                                >
                                  &minus;
                                </button>
                                <input
                                  type="number"
                                  className="bag-qty-input mono"
                                  value={item.qty}
                                  min={1}
                                  max={100000}
                                  aria-label={`Quantity for ${item.categoryName}`}
                                  onChange={(e) => {
                                    const next = Math.max(1, parseInt(e.target.value, 10) || 1);
                                    setQuoteBag((prev) =>
                                      prev.map((entry, i) => (i === index ? { ...entry, qty: next } : entry))
                                    );
                                  }}
                                />
                                <button
                                  type="button"
                                  className="bag-qty-btn"
                                  aria-label={`Increase ${item.categoryName} quantity`}
                                  onClick={() =>
                                    setQuoteBag((prev) =>
                                      prev.map((entry, i) => (i === index ? { ...entry, qty: entry.qty + 1 } : entry))
                                    )
                                  }
                                >
                                  +
                                </button>
                              </div>
                            </td>
                            <td className="num">{formatINR(item.unitRate)}</td>
                            <td className="num">
                              <strong>{formatINR(item.lineBase)}</strong>
                            </td>
                            <td className="num">
                              <button
                                type="button"
                                className="remove-item-btn"
                                onClick={() => setQuoteBag((prev) => prev.filter((_, i) => i !== index))}
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="quote-summary-footer">
                    <div className="quote-summary-notes">
                      <span
                        className={`tier-status-badge${resolvedBag.bagTier.badgeOutline ? " outline" : ""}`}
                        id="bag-tier-badge"
                      >
                        {resolvedBag.bagTier.badge}
                      </span>
                      <p id="bag-shipping-note" className="shipping-note">
                        {resolvedBag.bagTier.shipping}
                      </p>
                      <div className="tier-progress-wrap">
                        <div className="tier-progress-meta">
                          <span id="bag-progress-text">{resolvedBag.bagProgress.text}</span>
                          <span className="mono" id="bag-progress-pct">
                            {resolvedBag.bagProgress.pct}%
                          </span>
                        </div>
                        <div className="tier-progress-track">
                          <div
                            className={`tier-progress-fill ${resolvedBag.bagProgress.cls}`.trim()}
                            id="bag-progress-fill"
                            style={{ width: `${resolvedBag.bagProgress.pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="quote-totals-block">
                      <div className="cost-line">
                        <span>Combined Base Subtotal</span>
                        <span className="mono" id="bag-subtotal">
                          {formatINR(resolvedBag.combinedBase)}
                        </span>
                      </div>
                      <div className="cost-line">
                        <span id="bag-adj-label">{resolvedBag.bagTier.adjLabel}</span>
                        <span
                          className={`mono ${
                            resolvedBag.bagTier.adjustment > 0
                              ? "adj-fee"
                              : resolvedBag.bagTier.adjustment < 0
                              ? "adj-discount"
                              : ""
                          }`.trim()}
                          id="bag-adj-val"
                        >
                          {resolvedBag.bagTier.adjustment > 0
                            ? `+${formatINR(resolvedBag.bagTier.adjustment)}`
                            : resolvedBag.bagTier.adjustment < 0
                            ? `-${formatINR(Math.abs(resolvedBag.bagTier.adjustment))}`
                            : "₹0"}
                        </span>
                      </div>
                      <div className="cost-line">
                        <span>GST (+5%)</span>
                        <span className="mono" id="bag-gst">
                          {formatINR(resolvedBag.bagGst)}
                        </span>
                      </div>
                      <div className="cost-line grand">
                        <span>Grand Estimated Total</span>
                        <span className="mono" id="bag-total">
                          {formatINR(resolvedBag.bagTotal)}
                        </span>
                      </div>

                      <div className="bag-actions-stack">
                        <div className="bag-actions-row">
                          <button
                            type="button"
                            id="bag-pdf-btn"
                            className="btn btn-secondary"
                            onClick={() =>
                              openPdfLeadModal(
                                resolvedBag.rows,
                                `Combined Quotation (${resolvedBag.rows.length} items)`
                              )
                            }
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                              <path
                                d="M8 2.5V10M8 10L5 7M8 10L11 7M3 13H13"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <span>Download PDF</span>
                          </button>

                          <button
                            type="button"
                            id="bag-copy-link-btn"
                            className="btn btn-secondary"
                            onClick={handleCopyShareLink}
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                              <path
                                d="M6.5 9.5L9.5 6.5M7 4.5L8.2 3.3C9.4 2.1 11.4 2.1 12.6 3.3C13.8 4.5 13.8 6.5 12.6 7.7L11.4 8.9M9 11.5L7.8 12.7C6.6 13.9 4.6 13.9 3.4 12.7C2.2 11.5 2.2 9.5 3.4 8.3L4.6 7.1"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <span>Copy Quote Link</span>
                          </button>
                        </div>

                        <a
                          href={resolvedBag.bagWaHref}
                          id="bag-whatsapp-btn"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary btn-full"
                        >
                          <WhatsAppIcon size={17} />
                          <span>Talk to Agent with Full Quotation on WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              </div>
            </section>

            {/* 4. Terms & Conditions (Warm Linen Sand Full-Bleed Band, above Hero Banner) */}
            <div className="home-band home-band-sand">
              <div className="home-band-inner">
                <aside ref={termsSidebarRef} id="terms-sidebar" className="terms-sidebar" aria-label="Terms and Conditions">
                  <div className="terms-sidebar-head">
                    <div>
                      <h2 style={{ fontSize: "clamp(26px, 3vw, 36px)", fontWeight: 800, letterSpacing: "-0.03em" }}>
                        Terms &amp; Conditions
                      </h2>
                    </div>
                  </div>

              <div className="terms-sidebar-body">
                {/* English (EN) */}
                <section className="terms-block" aria-label="English Terms and Conditions">
                  <div className="terms-block-header">
                    <h3>English</h3>
                    <span className="lang-pill">EN</span>
                  </div>
                  <ol className="terms-list" id="terms-english">
                    {siteSettings.englishTerms.map((term) => (
                      <li key={term.label}>
                        <strong>{term.label}</strong> {term.text}
                      </li>
                    ))}
                  </ol>
                </section>

                {/* Locales (Hindi / Regional) */}
                <section className="terms-block terms-block-regional" aria-label="Regional Terms and Conditions">
                  <div className="terms-block-header">
                    <span className="mono-tag">LOCALES</span>
                    <div className="select-wrap select-wrap-compact">
                      <label htmlFor="language-select" className="sr-only">
                        Select Indian Language
                      </label>
                      <select
                        id="language-select"
                        className="vercel-select"
                        aria-label="Select Indian language for Terms and Conditions"
                        value={locale}
                        onChange={(e) => setLocale(e.target.value as LocaleKey)}
                      >
                        {LOCALE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <h3 id="regional-terms-title" className="regional-heading">
                    {regional.title}
                  </h3>
                  <ol className="terms-list" id="terms-regional">
                    {regional.items.map((item) => (
                      <li key={item.label}>
                        <strong>{item.label}</strong> {item.text}
                      </li>
                    ))}
                  </ol>
                </section>
              </div>
            </aside>
              </div>
            </div>

            {/* 5. Editorial Brand Banner & Wholesale Policy (Deep Forest Full-Bleed Band) */}
            <section
              id="policy-banner-section"
              className="hero-section home-band home-band-forest"
              aria-label="Roost Hotel Linen Banner"
            >
              <div className="home-band-inner" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              <div className="hero-banner-card">
                <div className="hero-media">
                  <img
                    src="/assets/banner-linen.jpg"
                    alt="Roost pure white 100% cotton hotel bedding"
                    className="hero-image"
                  />
                  <div className="hero-overlay-badge">
                    <span className="dot-indicator" />
                    <span>PURE WHITE · 100% COTTON HOSPITALITY LINEN</span>
                  </div>
                </div>

                <div className="hero-copy-bar">
                  <div className="hero-title-block">
                    <p className="eyebrow">DIRECT MILL-TO-HOTEL SUPPLY</p>
                    <h2>{siteSettings.editorialTitle}</h2>
                  </div>
                  <p className="hero-sub">{siteSettings.editorialSubtitle}</p>
                </div>
              </div>

              <div className="policy-grid" aria-label="Order Value & Pricing Tiers">
                <div className="policy-card">
                  <div className="policy-card-head">
                    <span className="policy-badge">WHOLESALE TIERS</span>
                    <span className="policy-shipping">Shipping will be on customer</span>
                  </div>
                  <div className="tier-rows">
                    <div className="tier-row">
                      <span className="tier-label">Minimum Order Value</span>
                      <span className="tier-value mono">₹50,000/-</span>
                    </div>
                    <div className="tier-row">
                      <span className="tier-label">
                        Additional <strong>3% Off</strong>
                      </span>
                      <span className="tier-value mono">₹1,00,000/-</span>
                    </div>
                    <div className="tier-row">
                      <span className="tier-label">
                        Additional <strong>5% Off</strong>
                      </span>
                      <span className="tier-value mono">₹3,00,000/-</span>
                    </div>
                  </div>
                </div>

                <div className="policy-card policy-card-sampling">
                  <div className="policy-card-head">
                    <span className="policy-badge policy-badge-outline">SAMPLING &amp; SMALL ORDERS</span>
                    <span className="policy-shipping strong">Shipping will be on us</span>
                  </div>
                  <div className="sampling-copy">
                    <p className="sampling-headline">
                      For sampling or orders below <strong>₹50,000/-</strong>
                    </p>
                    <p className="sampling-detail">
                      Customer will be paying <span className="mono-highlight">15% premium extra</span> on unit rates.
                      Doorstep delivery shipping is completely covered by Roost.
                    </p>
                  </div>
                </div>
              </div>
              </div>
            </section>
          </main>

          <footer className="site-footer">
            <div className="footer-inner">
              <span>&copy; 2026 ROOST Hotel Linen</span>
            </div>
          </footer>
        </div>
      </div>

      {pendingPdf && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdf-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submittingPdf) setPendingPdf(null);
          }}
        >
          <div className="modal-card">
            <div className="modal-header">
              <div className="modal-title-group">
                <div className="modal-doc-badge" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M14 2H7C5.89543 2 5 2.89543 5 4V20C5 21.1046 5.89543 22 7 22H17C18.1046 22 19 21.1046 19 20V7L14 2Z"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinejoin="round"
                    />
                    <path d="M14 2V7H19" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
                    <path d="M9 13H15M9 17H13" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                  </svg>
                </div>
                <div>
                  <h3 id="pdf-modal-title">To Download Quotation PDF, Enter Your Details</h3>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                aria-label="Close popup"
                disabled={submittingPdf}
                onClick={() => setPendingPdf(null)}
              >
                &times;
              </button>
            </div>
            <p className="admin-sub">
              Your name, phone number, and city will appear on the quote so our team can assist you faster.
            </p>
       
            <form className="modal-form" onSubmit={handleConfirmPdfDownload}>
              <div className="field-group">
                <label htmlFor="buyer-name">Your Name / Property Name</label>
                <input
                  id="buyer-name"
                  type="text"
                  className="admin-input"
                  placeholder="e.g., Rahul Sharma / Hotel Royal"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  disabled={submittingPdf}
                  autoFocus
                />
              </div>

              <div className="field-group">
                <label htmlFor="buyer-phone">Phone / WhatsApp Number</label>
                <input
                  id="buyer-phone"
                  type="tel"
                  className="admin-input mono"
                  placeholder="e.g., 9876543210"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  disabled={submittingPdf}
                />
              </div>

              <div className="field-group">
                <label htmlFor="buyer-city">City (Optional)</label>
                <input
                  id="buyer-city"
                  type="text"
                  className="admin-input"
                  placeholder="e.g., Jaipur"
                  value={buyerCity}
                  onChange={(e) => setBuyerCity(e.target.value)}
                  disabled={submittingPdf}
                />
              </div>

              {buyerError && <div className="admin-error">{buyerError}</div>}

              <button
                type="submit"
                className={`btn btn-full ${
                  pdfDownloadPhase === "done"
                    ? "btn-downloaded"
                    : pdfDownloadPhase === "downloading"
                    ? "btn-brand btn-downloading"
                    : "btn-brand"
                }`}
                disabled={submittingPdf}
              >
                {pdfDownloadPhase === "downloading" ? (
                  <>
                    <span className="btn-spinner" aria-hidden="true" />
                    <span>Downloading Quotation PDF...</span>
                  </>
                ) : pdfDownloadPhase === "done" ? (
                  <>
                    <svg width="17" height="17" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M3 8.5L6.5 12L13 4.5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>Quotation PDF Downloaded!</span>
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M8 2.5V10M8 10L5 7M8 10L11 7M3 13H13"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>Download Quotation PDF</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" id="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
