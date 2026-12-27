import {
  addDoc,
  collection,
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
  DEFAULT_ADMIN_PASSCODE,
  DEFAULT_FABRIC_RATES,
  FABRIC_KEYS,
  FabricKey,
  FabricRatesMap,
} from "./linenData";

export interface PriceHistoryEntry {
  id: string;
  fabricKey: FabricKey;
  shade: "WHITE";
  oldPrice: number;
  newPrice: number;
  delta: number;
  note: string;
  changedAt: Date | null;
}

const FABRIC_RATES_DOC = doc(db, "config", "fabricRates");
const ADMIN_AUTH_DOC = doc(db, "config", "adminAuth");
const PRICE_HISTORY_COL = collection(db, "priceHistory");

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
  const [ratesSnap, authSnap] = await Promise.all([
    getDoc(FABRIC_RATES_DOC),
    getDoc(ADMIN_AUTH_DOC),
  ]);

  if (!ratesSnap.exists()) {
    await setDoc(FABRIC_RATES_DOC, {
      rates: cloneDefaultRates(),
      updatedAt: serverTimestamp(),
    });
  }

  if (!authSnap.exists()) {
    await setDoc(ADMIN_AUTH_DOC, {
      passcode: DEFAULT_ADMIN_PASSCODE,
      updatedAt: serverTimestamp(),
    });
  }
}

export function subscribeToFabricRates(
  onUpdate: (rates: FabricRatesMap, updatedAt: Date | null) => void,
  onError?: (err: Error) => void
): () => void {
  ensureInitialFirestoreDocs().catch(() => {
    // Ignore auto-seed error; snapshot will still attempt live read
  });

  return onSnapshot(
    FABRIC_RATES_DOC,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(cloneDefaultRates(), null);
        return;
      }
      const data = snap.data() as {
        rates?: Partial<FabricRatesMap>;
        updatedAt?: Timestamp;
      };
      const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null;
      onUpdate(mergeWithDefaults(data.rates), updatedAt);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function verifyAdminPasscode(enteredPasscode: string): Promise<boolean> {
  await ensureInitialFirestoreDocs();
  const snap = await getDoc(ADMIN_AUTH_DOC);
  if (!snap.exists()) return false;
  const stored = String((snap.data() as { passcode?: string }).passcode || "");
  return enteredPasscode.trim() === stored.trim();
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

export async function saveWhiteFabricRates(
  nextWhiteRates: Record<FabricKey, number>,
  note = ""
): Promise<{ changedCount: number }> {
  await ensureInitialFirestoreDocs();
  const snap = await getDoc(FABRIC_RATES_DOC);
  const currentRates = mergeWithDefaults(
    snap.exists() ? (snap.data() as { rates?: Partial<FabricRatesMap> }).rates : undefined
  );

  const nextRates = cloneDefaultRates();
  const changes: Array<{
    fabricKey: FabricKey;
    oldPrice: number;
    newPrice: number;
    delta: number;
  }> = [];

  FABRIC_KEYS.forEach((key) => {
    const oldVal = Number(currentRates[key]?.WHITE ?? DEFAULT_FABRIC_RATES[key].WHITE ?? 0);
    const rawNext = Number(nextWhiteRates[key]);
    const newVal = Number.isFinite(rawNext) && rawNext > 0 ? Math.round(rawNext * 100) / 100 : oldVal;

    nextRates[key] = {
      ...currentRates[key],
      WHITE: newVal,
    };

    if (newVal !== oldVal) {
      changes.push({
        fabricKey: key,
        oldPrice: oldVal,
        newPrice: newVal,
        delta: Number((newVal - oldVal).toFixed(2)),
      });
    }
  });

  if (changes.length === 0) {
    return { changedCount: 0 };
  }

  const batch = writeBatch(db);
  batch.set(
    FABRIC_RATES_DOC,
    {
      rates: nextRates,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  const cleanNote = note.trim() || "Updated via /admin";
  changes.forEach((ch) => {
    const historyRef = doc(PRICE_HISTORY_COL);
    batch.set(historyRef, {
      fabricKey: ch.fabricKey,
      shade: "WHITE",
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

export async function recordManualHistoryNote(
  fabricKey: FabricKey,
  oldPrice: number,
  newPrice: number,
  note: string
): Promise<void> {
  await addDoc(PRICE_HISTORY_COL, {
    fabricKey,
    shade: "WHITE",
    oldPrice,
    newPrice,
    delta: Number((newPrice - oldPrice).toFixed(2)),
    note: note.trim() || "Manual log entry",
    changedAt: serverTimestamp(),
  });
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
          fabricKey: FabricKey;
          shade?: "WHITE";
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
