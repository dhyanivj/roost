import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import {
  DEFAULT_FABRIC_RATES,
  DEFAULT_FORMULA_CONFIG,
  DEFAULT_TRANSPORT_PER_METER,
  FABRIC_KEYS,
  FabricKey,
  FabricRatesMap,
  FormulaConfig,
  ProductCalcKey,
  RoundingMode,
  SHADE_KEYS,
  ShadeKey,
} from "./linenData";

export interface PriceHistoryEntry {
  id: string;
  fabricKey: string;
  shade: ShadeKey | "TRANSPORT";
  oldPrice: number;
  newPrice: number;
  delta: number;
  note: string;
  changedAt: Date | null;
}

const FABRIC_RATES_DOC = doc(db, "config", "fabricRates");
const ADMIN_AUTH_DOC = doc(db, "config", "adminAuth");
const FORMULA_CONFIG_DOC = doc(db, "config", "formulaConfig");
const PRICE_HISTORY_COL = collection(db, "priceHistory");

function cloneDefaultFormula(): FormulaConfig {
  return JSON.parse(JSON.stringify(DEFAULT_FORMULA_CONFIG)) as FormulaConfig;
}

function mergeFormulaConfig(remote: Partial<FormulaConfig> | undefined): FormulaConfig {
  const merged = cloneDefaultFormula();
  if (!remote || typeof remote !== "object") return merged;

  if (remote.stitchingPackaging && typeof remote.stitchingPackaging === "object") {
    (["ONLY BEDSHEET", "SINGLE PILLOW COVER", "DUVET COVER"] as ProductCalcKey[]).forEach((prod) => {
      const entry = remote.stitchingPackaging?.[prod];
      if (entry && typeof entry === "object") {
        if (typeof entry.stitching === "number" && Number.isFinite(entry.stitching) && entry.stitching >= 0) {
          merged.stitchingPackaging[prod].stitching = entry.stitching;
        }
        if (typeof entry.packaging === "number" && Number.isFinite(entry.packaging) && entry.packaging >= 0) {
          merged.stitchingPackaging[prod].packaging = entry.packaging;
        }
      }
    });
  }

  const numKeys: (keyof Omit<FormulaConfig, "stitchingPackaging" | "roundingMode">)[] = [
    "overheadPct",
    "marginDivisor",
    "gstPct",
    "movThreshold",
    "samplingPremiumPct",
    "bulkTier1Min",
    "bulkTier1Pct",
    "bulkTier2Min",
    "bulkTier2Pct",
  ];
  numKeys.forEach((k) => {
    const v = remote[k];
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
      merged[k] = v;
    }
  });

  if (merged.marginDivisor <= 0 || merged.marginDivisor > 1) {
    merged.marginDivisor = DEFAULT_FORMULA_CONFIG.marginDivisor;
  }

  const mode = remote.roundingMode as RoundingMode | undefined;
  if (mode === "ceil" || mode === "round1" || mode === "round5") {
    merged.roundingMode = mode;
  }

  return merged;
}

export function subscribeToFormulaConfig(
  onUpdate: (config: FormulaConfig, updatedAt: Date | null) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    FORMULA_CONFIG_DOC,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(cloneDefaultFormula(), null);
        return;
      }
      const data = snap.data() as Partial<FormulaConfig> & { updatedAt?: Timestamp };
      const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null;
      onUpdate(mergeFormulaConfig(data), updatedAt);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function saveFormulaConfig(
  nextConfigInput: FormulaConfig,
  note = ""
): Promise<FormulaConfig> {
  const clean = mergeFormulaConfig(nextConfigInput);
  await setDoc(FORMULA_CONFIG_DOC, {
    ...clean,
    updatedAt: serverTimestamp(),
  });

  // Log a summary audit entry when formula config changes
  const cleanNote = note.trim() || "Formula & slab configuration updated";
  await addDoc(PRICE_HISTORY_COL, {
    fabricKey: "FORMULA ENGINE",
    shade: "TRANSPORT",
    oldPrice: clean.overheadPct,
    newPrice: clean.marginDivisor,
    delta: 0,
    note: `${cleanNote} (OH ${clean.overheadPct}%, Div ${clean.marginDivisor}, GST ${clean.gstPct}%, MOV ₹${clean.movThreshold})`,
    changedAt: serverTimestamp(),
  });

  return clean;
}

function cloneDefaultRates(): FabricRatesMap {
  return JSON.parse(JSON.stringify(DEFAULT_FABRIC_RATES)) as FabricRatesMap;
}

function mergeWithDefaults(remoteRates: Partial<FabricRatesMap> | undefined): FabricRatesMap {
  const merged = cloneDefaultRates();
  if (!remoteRates) return merged;

  FABRIC_KEYS.forEach((key) => {
    const entry = remoteRates[key];
    if (entry && typeof entry === "object") {
      merged[key] = { ...merged[key], ...entry };
    }
  });
  return merged;
}

export async function ensureInitialFirestoreDocs(): Promise<void> {
  const ratesSnap = await getDoc(FABRIC_RATES_DOC);

  if (!ratesSnap.exists()) {
    await setDoc(FABRIC_RATES_DOC, {
      rates: cloneDefaultRates(),
      transportPerMeter: DEFAULT_TRANSPORT_PER_METER,
      updatedAt: serverTimestamp(),
    });
  }
}

export function subscribeToFabricRates(
  onUpdate: (rates: FabricRatesMap, transportPerMeter: number, updatedAt: Date | null) => void,
  onError?: (err: Error) => void
): () => void {
  ensureInitialFirestoreDocs().catch(() => {
    // Ignore auto-seed error; snapshot will still attempt live read
  });

  return onSnapshot(
    FABRIC_RATES_DOC,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(cloneDefaultRates(), DEFAULT_TRANSPORT_PER_METER, null);
        return;
      }
      const data = snap.data() as {
        rates?: Partial<FabricRatesMap>;
        transportPerMeter?: number;
        updatedAt?: Timestamp;
      };
      const transport =
        typeof data.transportPerMeter === "number" && data.transportPerMeter >= 0
          ? data.transportPerMeter
          : DEFAULT_TRANSPORT_PER_METER;
      const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null;
      onUpdate(mergeWithDefaults(data.rates), transport, updatedAt);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function verifyAdminPasscode(enteredPasscode: string): Promise<boolean> {
  const snap = await getDoc(ADMIN_AUTH_DOC);
  if (!snap.exists()) return false;
  const stored = String((snap.data() as { passcode?: string }).passcode || "");
  return stored.trim().length > 0 && enteredPasscode.trim() === stored.trim();
}

export async function updateAdminPasscode(newPasscode: string): Promise<void> {
  const trimmed = newPasscode.trim();
  if (trimmed.length < 4) {
    throw new Error("Passcode must be at least 4 characters.");
  }
  await setDoc(
    ADMIN_AUTH_DOC,
    {
      passcode: trimmed,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function saveAllFabricRates(
  nextRatesInput: FabricRatesMap,
  nextTransportInput: number,
  note = ""
): Promise<{ changedCount: number }> {
  await ensureInitialFirestoreDocs();
  const snap = await getDoc(FABRIC_RATES_DOC);
  const rawDoc = snap.exists()
    ? (snap.data() as { rates?: Partial<FabricRatesMap>; transportPerMeter?: number })
    : {};
  const currentRates = mergeWithDefaults(rawDoc.rates);
  const currentTransport =
    typeof rawDoc.transportPerMeter === "number" && rawDoc.transportPerMeter >= 0
      ? rawDoc.transportPerMeter
      : DEFAULT_TRANSPORT_PER_METER;

  const cleanTransport =
    Number.isFinite(nextTransportInput) && nextTransportInput >= 0
      ? Math.round(nextTransportInput * 100) / 100
      : currentTransport;

  const nextRates = cloneDefaultRates();
  const changes: Array<{
    fabricKey: string;
    shade: ShadeKey | "TRANSPORT";
    oldPrice: number;
    newPrice: number;
    delta: number;
  }> = [];

  FABRIC_KEYS.forEach((key) => {
    const updatedRow: Partial<Record<ShadeKey, number>> = { ...currentRates[key] };

    SHADE_KEYS.forEach((shade) => {
      const defVal = DEFAULT_FABRIC_RATES[key][shade];
      const curVal = currentRates[key]?.[shade];
      // Skip shade cells that don't exist for this fabric (e.g. 400 TC STRIPE 1CM in LIGHT/MEDIUM/DARK)
      if (defVal == null && curVal == null) return;

      const oldVal = Number(curVal ?? defVal ?? 0);
      const rawNext = Number(nextRatesInput[key]?.[shade]);
      const newVal = Number.isFinite(rawNext) && rawNext > 0 ? Math.round(rawNext * 100) / 100 : oldVal;

      updatedRow[shade] = newVal;
      if (newVal !== oldVal) {
        changes.push({
          fabricKey: key,
          shade,
          oldPrice: oldVal,
          newPrice: newVal,
          delta: Number((newVal - oldVal).toFixed(2)),
        });
      }
    });

    nextRates[key] = updatedRow;
  });

  if (cleanTransport !== currentTransport) {
    changes.push({
      fabricKey: "TRANSPORT / MTR",
      shade: "TRANSPORT",
      oldPrice: currentTransport,
      newPrice: cleanTransport,
      delta: Number((cleanTransport - currentTransport).toFixed(2)),
    });
  }

  if (changes.length === 0) {
    return { changedCount: 0 };
  }

  const batch = writeBatch(db);
  batch.set(
    FABRIC_RATES_DOC,
    {
      rates: nextRates,
      transportPerMeter: cleanTransport,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  const cleanNote = note.trim() || "Updated via /admin";
  changes.forEach((ch) => {
    const historyRef = doc(PRICE_HISTORY_COL);
    batch.set(historyRef, {
      fabricKey: ch.fabricKey,
      shade: ch.shade,
      oldPrice: ch.oldPrice,
      newPrice: ch.newPrice,
      delta: ch.delta,
      note: cleanNote,
      changedAt: serverTimestamp(),
    });
  });

  await batch.commit();
  return { changedCount: changes.length };
}

export function subscribeToPriceHistory(
  onUpdate: (entries: PriceHistoryEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(PRICE_HISTORY_COL, orderBy("changedAt", "desc"), limit(150));

  return onSnapshot(
    q,
    (snap) => {
      const entries: PriceHistoryEntry[] = snap.docs.map((d) => {
        const data = d.data() as {
          fabricKey: string;
          shade?: ShadeKey | "TRANSPORT";
          oldPrice: number;
          newPrice: number;
          delta?: number;
          note?: string;
          changedAt?: Timestamp;
        };
        return {
          id: d.id,
          fabricKey: data.fabricKey,
          shade: data.shade || "WHITE",
          oldPrice: Number(data.oldPrice || 0),
          newPrice: Number(data.newPrice || 0),
          delta: Number(data.delta ?? data.newPrice - data.oldPrice),
          note: data.note || "",
          changedAt: data.changedAt instanceof Timestamp ? data.changedAt.toDate() : null,
        };
      });
      onUpdate(entries);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export interface InquiryItemSummary {
  categoryName: string;
  spec: string;
  size: string;
  qty: number;
  unitRate: number;
  lineBase: number;
}

export type LeadStatus = "new" | "followed_up" | "in_talk" | "closed_won" | "closed_lost";

export const LEAD_STATUS_OPTIONS: { value: LeadStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "followed_up", label: "Followed Up" },
  { value: "in_talk", label: "In Talk" },
  { value: "closed_won", label: "Closed (Won)" },
  { value: "closed_lost", label: "Closed (Lost)" },
];

export interface InquiryEntry {
  id: string;
  customerName: string;
  phone: string;
  city: string;
  quoteType: string;
  items: InquiryItemSummary[];
  baseSubtotal: number;
  tierBadge: string;
  grandTotal: number;
  status: LeadStatus;
  adminNote: string;
  createdAt: Date | null;
}

const INQUIRIES_COL = collection(db, "inquiries");

export async function saveInquiry(payload: {
  customerName: string;
  phone: string;
  city: string;
  quoteType: string;
  items: InquiryItemSummary[];
  baseSubtotal: number;
  tierBadge: string;
  grandTotal: number;
}): Promise<void> {
  await addDoc(INQUIRIES_COL, {
    customerName: payload.customerName.trim(),
    phone: payload.phone.trim(),
    city: payload.city.trim(),
    quoteType: payload.quoteType,
    items: payload.items,
    baseSubtotal: Math.round(payload.baseSubtotal),
    tierBadge: payload.tierBadge,
    grandTotal: Math.round(payload.grandTotal),
    status: "new",
    adminNote: "",
    source: "pdf_download",
    createdAt: serverTimestamp(),
  });
}

export async function updateInquiryLead(
  inquiryId: string,
  updates: { status?: LeadStatus; adminNote?: string }
): Promise<void> {
  const ref = doc(db, "inquiries", inquiryId);
  await updateDoc(ref, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteInquiryLead(inquiryId: string): Promise<void> {
  const ref = doc(db, "inquiries", inquiryId);
  await deleteDoc(ref);
}

export function subscribeToInquiries(
  onUpdate: (entries: InquiryEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(INQUIRIES_COL, orderBy("createdAt", "desc"), limit(150));

  return onSnapshot(
    q,
    (snap) => {
      const entries: InquiryEntry[] = snap.docs.map((d) => {
        const data = d.data() as {
          customerName?: string;
          phone?: string;
          city?: string;
          quoteType?: string;
          items?: InquiryItemSummary[];
          baseSubtotal?: number;
          tierBadge?: string;
          grandTotal?: number;
          status?: LeadStatus;
          adminNote?: string;
          createdAt?: Timestamp;
        };
        return {
          id: d.id,
          customerName: data.customerName || "",
          phone: data.phone || "",
          city: data.city || "",
          quoteType: data.quoteType || "Quotation",
          items: Array.isArray(data.items) ? data.items : [],
          baseSubtotal: Number(data.baseSubtotal || 0),
          tierBadge: data.tierBadge || "",
          grandTotal: Number(data.grandTotal || 0),
          status: data.status || "new",
          adminNote: data.adminNote || "",
          createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
        };
      });
      onUpdate(entries);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}
