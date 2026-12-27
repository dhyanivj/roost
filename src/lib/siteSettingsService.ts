import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import { DEFAULT_SITE_SETTINGS, SiteSettings, SiteTermItem } from "./linenData";

const SITE_SETTINGS_DOC = doc(db, "config", "siteSettings");

function cloneDefaults(): SiteSettings {
  return JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)) as SiteSettings;
}

function mergeSiteSettings(remote: Partial<SiteSettings> | undefined): SiteSettings {
  const merged = cloneDefaults();
  if (!remote || typeof remote !== "object") return merged;

  const strKeys: (keyof Omit<SiteSettings, "englishTerms">)[] = [
    "heroHeadlinePrefix",
    "heroHeadlineAccent",
    "heroSubtitle",
    "whatsappNumber",
    "editorialTitle",
    "editorialSubtitle",
    "pdfBrandName",
    "pdfCompanyTagline",
    "pdfGstin",
    "pdfFooterNote",
  ];

  strKeys.forEach((k) => {
    if (typeof remote[k] === "string") {
      merged[k] = remote[k] as string;
    }
  });

  if (Array.isArray(remote.englishTerms) && remote.englishTerms.length > 0) {
    const cleanTerms: SiteTermItem[] = remote.englishTerms
      .filter((t) => t && typeof t === "object" && (typeof t.label === "string" || typeof t.text === "string"))
      .map((t) => ({
        label: String(t.label || ""),
        text: String(t.text || ""),
      }));
    if (cleanTerms.length > 0) {
      merged.englishTerms = cleanTerms;
    }
  }

  // Ensure whatsappNumber always contains digits
  const digits = merged.whatsappNumber.replace(/\D/g, "");
  merged.whatsappNumber = digits.length >= 10 ? digits : DEFAULT_SITE_SETTINGS.whatsappNumber;

  return merged;
}

export function subscribeToSiteSettings(
  onUpdate: (settings: SiteSettings, updatedAt: Date | null) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    SITE_SETTINGS_DOC,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(cloneDefaults(), null);
        return;
      }
      const data = snap.data() as Partial<SiteSettings> & { updatedAt?: Timestamp };
      const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null;
      onUpdate(mergeSiteSettings(data), updatedAt);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function saveSiteSettings(next: SiteSettings): Promise<SiteSettings> {
  const clean = mergeSiteSettings(next);
  await setDoc(SITE_SETTINGS_DOC, {
    ...clean,
    updatedAt: serverTimestamp(),
  });
  return clean;
}
