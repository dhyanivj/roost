import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import { DynamicProduct, getDefaultDynamicCatalog } from "./linenData";

const CATALOG_DOC = doc(db, "config", "catalogProducts");

function normalizeProducts(rawItems: unknown): DynamicProduct[] {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return getDefaultDynamicCatalog();
  }
  const cleaned = rawItems
    .filter((it): it is DynamicProduct => Boolean(it && typeof it === "object" && (it as DynamicProduct).id))
    .map((it, idx) => ({
      ...it,
      id: String(it.id).trim(),
      name: String(it.name || it.id),
      title: String(it.title || it.name || it.id),
      sku: String(it.sku || ""),
      image: String(it.image || "/assets/bedsheet.jpg"),
      imageAlt: String(it.imageAlt || it.title || it.name || "Roost hotel linen"),
      stitching: String(it.stitching || ""),
      threadLabel: String(it.threadLabel || "Option"),
      styleLabel: String(it.styleLabel || "Style"),
      defaultQty: Math.max(1, Number(it.defaultQty) || 1),
      visible: it.visible !== false,
      comingSoon: Boolean(it.comingSoon),
      sortOrder: typeof it.sortOrder === "number" ? it.sortOrder : idx,
      threads: Array.isArray(it.threads) && it.threads.length > 0 ? it.threads : [{ label: "Standard", multiplier: 1 }],
      styles: Array.isArray(it.styles) && it.styles.length > 0 ? it.styles : [{ label: "Plain", multiplier: 1 }],
      sizes: Array.isArray(it.sizes) && it.sizes.length > 0 ? it.sizes : [{ name: "Standard", dims: "Standard", basePrice: 100 }],
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return cleaned.length > 0 ? cleaned : getDefaultDynamicCatalog();
}

export function subscribeToCatalogProducts(
  onUpdate: (items: DynamicProduct[], updatedAt: Date | null) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    CATALOG_DOC,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(getDefaultDynamicCatalog(), null);
        return;
      }
      const data = snap.data() as { items?: DynamicProduct[]; updatedAt?: Timestamp };
      const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null;
      onUpdate(normalizeProducts(data.items), updatedAt);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function saveCatalogProducts(items: DynamicProduct[]): Promise<DynamicProduct[]> {
  const normalized = normalizeProducts(items).map((item, idx) => ({
    ...item,
    sortOrder: idx,
  }));
  await setDoc(CATALOG_DOC, {
    items: normalized,
    updatedAt: serverTimestamp(),
  });
  return normalized;
}

/**
 * Compresses an image client-side via canvas (max 1280px wide, JPEG 0.82)
 * before uploading to Firebase Storage for fast page loads.
 */
async function compressImageFile(file: File, maxWidth = 1280, quality = 0.82): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas context unavailable"));
        return;
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Failed to compress image"));
        },
        "image/jpeg",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read selected image file"));
    };

    img.src = objectUrl;
  });
}

export async function uploadProductImage(file: File, productId: string): Promise<string> {
  const safeId = productId.replace(/[^a-z0-9-_]/gi, "-").toLowerCase() || "product";
  const blob = await compressImageFile(file);
  const formData = new FormData();
  formData.append("file", blob, `${safeId}.jpg`);
  formData.append("productId", safeId);

  const resp = await fetch("/api/admin/upload", {
    method: "POST",
    body: formData,
  });
  const data = (await resp.json()) as { ok?: boolean; url?: string; error?: string };
  if (!resp.ok || !data.ok || !data.url) {
    throw new Error(data.error || "Image upload failed.");
  }
  return data.url;
}
