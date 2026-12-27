export const WHATSAPP_NUMBER = "918700159263";

export type ShadeKey = "WHITE" | "LIGHT" | "MEDIUM" | "DARK";
export type FabricKey =
  | "210 TC PLAIN"
  | "300 TC PLAIN"
  | "400 TC PLAIN"
  | "210 TC STRIPE 1CM"
  | "300 TC STRIPE 1CM"
  | "400 TC STRIPE 1CM"
  | "300 TC STRIPE 2CM";

export type ProductCalcKey = "ONLY BEDSHEET" | "SINGLE PILLOW COVER" | "DUVET COVER";
export type CategoryKey =
  | "bedsheet"
  | "pillow-cover"
  | "comforter-duvet"
  | "duvet-cover"
  | "pillow";

export type LocaleKey = "hi" | "mr" | "bn" | "kn" | "gu" | "ta";

export type FabricRatesMap = Record<FabricKey, Partial<Record<ShadeKey, number>>>;

export const SHADE_KEYS: ShadeKey[] = ["WHITE", "LIGHT", "MEDIUM", "DARK"];
export const DISABLED_SHADES: ReadonlySet<ShadeKey> = new Set<ShadeKey>(["LIGHT", "MEDIUM"]);

export function formatShadeLabel(shade: string): string {
  return shade === "DARK" ? "DYED" : shade;
}

export const DEFAULT_TRANSPORT_PER_METER = 3;

export const FABRIC_KEYS: FabricKey[] = [
  "210 TC PLAIN",
  "300 TC PLAIN",
  "400 TC PLAIN",
  "210 TC STRIPE 1CM",
  "300 TC STRIPE 1CM",
  "400 TC STRIPE 1CM",
  "300 TC STRIPE 2CM",
];

export const PRODUCT_CONFIG: Record<ProductCalcKey, { stitching: number; packaging: number }> = {
  "ONLY BEDSHEET": { stitching: 18, packaging: 3 },
  "SINGLE PILLOW COVER": { stitching: 18, packaging: 1 },
  "DUVET COVER": { stitching: 105.5, packaging: 6 },
};

// Base fabric rates (excluding transport; +transportPerMeter added during calculation)
export const DEFAULT_FABRIC_RATES: FabricRatesMap = {
  "210 TC PLAIN": { WHITE: 190, LIGHT: 198, MEDIUM: 202, DARK: 210 },
  "300 TC PLAIN": { WHITE: 230, LIGHT: 240, MEDIUM: 246, DARK: 252 },
  "400 TC PLAIN": { WHITE: 286, LIGHT: 296, MEDIUM: 302, DARK: 308 },
  "210 TC STRIPE 1CM": { WHITE: 174, LIGHT: 186, MEDIUM: 190, DARK: 198 },
  "300 TC STRIPE 1CM": { WHITE: 232, LIGHT: 242, MEDIUM: 248, DARK: 254 },
  "400 TC STRIPE 1CM": { WHITE: 292 }, // Only WHITE rate exists in sheet
  "300 TC STRIPE 2CM": { WHITE: 236, LIGHT: 246, MEDIUM: 250, DARK: 258 },
};

export const MTR_REQUIREMENT: Record<string, number> = {
  'SUPER KING (108" X 108")': 2.85,
  'KING (100" X 108")': 2.64,
  'SUPER QUEEN (90" X 108")': 2.38,
  'SINGLE JUMBO (60" X 90")': 1.29,
  'SINGLE STANDARD (54" X 90")': 1.19,
  'PILLOW COVER (17" X 27")': 0.37,
  'PILLOW COVER (20" X 30") WITHOUT BORDER': 0.4,
  'PILLOW COVER (20" X 30") WITH BORDER': 0.5,
  'DUVET COVER (60" X 90") SINGLE': 2.75,
  'DUVET COVER (90" X 100") DOUBLE': 4.45,
  'DUVET COVER (90" 108") SUPER QUEEN': 4.91,
};

export type RoundingMode = "ceil" | "round1" | "round5";

export interface FormulaConfig {
  stitchingPackaging: Record<ProductCalcKey, { stitching: number; packaging: number }>;
  overheadPct: number;
  marginDivisor: number;
  gstPct: number;
  roundingMode: RoundingMode;
  movThreshold: number;
  samplingPremiumPct: number;
  bulkTier1Min: number;
  bulkTier1Pct: number;
  bulkTier2Min: number;
  bulkTier2Pct: number;
}

export const DEFAULT_FORMULA_CONFIG: FormulaConfig = {
  stitchingPackaging: {
    "ONLY BEDSHEET": { stitching: 18, packaging: 3 },
    "SINGLE PILLOW COVER": { stitching: 18, packaging: 1 },
    "DUVET COVER": { stitching: 105.5, packaging: 6 },
  },
  overheadPct: 7.5,
  marginDivisor: 0.95,
  gstPct: 5,
  roundingMode: "ceil",
  movThreshold: 50000,
  samplingPremiumPct: 15,
  bulkTier1Min: 100000,
  bulkTier1Pct: 3,
  bulkTier2Min: 300000,
  bulkTier2Pct: 5,
};

export function applyRounding(value: number, mode: RoundingMode = "ceil"): number {
  if (mode === "round1") return Math.round(value);
  if (mode === "round5") return Math.ceil(value / 5) * 5;
  return Math.ceil(value);
}

export function calculateProductRate(
  product: ProductCalcKey,
  threadCount: FabricKey,
  shade: ShadeKey,
  size: string,
  ratesMap: FabricRatesMap = DEFAULT_FABRIC_RATES,
  transportPerMeter: number = DEFAULT_TRANSPORT_PER_METER,
  formulaConfig: FormulaConfig = DEFAULT_FORMULA_CONFIG
) {
  const { stitching, packaging } =
    formulaConfig.stitchingPackaging?.[product] ?? PRODUCT_CONFIG[product];
  const mtr = MTR_REQUIREMENT[size];
  const baseRatePerMtr = ratesMap[threadCount]?.[shade];

  if (mtr == null || baseRatePerMtr == null) {
    return null;
  }

  const ratePerMtr = baseRatePerMtr + transportPerMeter;
  const fabric = mtr * ratePerMtr;
  const baseCost = fabric + stitching + packaging;
  const overheadMultiplier = 1 + formulaConfig.overheadPct / 100;
  const overhead = baseCost * overheadMultiplier;
  const divisor = formulaConfig.marginDivisor > 0 ? formulaConfig.marginDivisor : 0.95;
  const glr = applyRounding(overhead / divisor, formulaConfig.roundingMode);

  return {
    mtrRequirement: mtr,
    baseRatePerMtr,
    transportPerMeter,
    ratePerMtr,
    fabric: Number(fabric.toFixed(2)),
    stitching,
    packaging,
    baseCost: Number(baseCost.toFixed(2)),
    overhead: Number(overhead.toFixed(5)),
    glr,
  };
}

export interface ThreadOption {
  label: string;
  code?: string;
  multiplier?: number;
}

export interface StyleOption {
  label: string;
  code?: string;
  multiplier?: number;
  image?: string;
  imageAlt?: string;
}

export interface SizeOption {
  name: string;
  dims: string;
  mtrKey?: string;
  basePrice?: number;
}

export interface CatalogItem {
  name: string;
  title: string;
  sku: string;
  calcProduct?: ProductCalcKey;
  shade?: ShadeKey;
  image: string;
  imageAlt: string;
  stitching: string;
  threadLabel: string;
  styleLabel: string;
  defaultQty: number;
  threads: ThreadOption[];
  styles: StyleOption[];
  sizes: SizeOption[];
}

export const CATALOG: Record<CategoryKey, CatalogItem> = {
  bedsheet: {
    name: "Bedsheet",
    title: "Hotel Cotton Bedsheet",
    sku: "ROOST-BS-100",
    calcProduct: "ONLY BEDSHEET",
    shade: "WHITE",
    image: "/assets/white-bedsheet.jpg",
    imageAlt: "Pure white plain 100% cotton hotel bedsheet",
    stitching: 'Heavy duty 4-sided 1" stitched with 100% cotton thread',
    threadLabel: "Thread Count",
    styleLabel: "Style",
    defaultQty: 1,
    threads: [
      { label: "210 TC (100% Cotton)", code: "210 TC" },
      { label: "300 TC (100% Cotton)", code: "300 TC" },
      { label: "400 TC (100% Cotton)", code: "400 TC" },
    ],
    styles: [
      {
        label: "Plain",
        code: "PLAIN",
        image: "/assets/white-bedsheet.jpg",
        imageAlt: "Pure white plain 100% cotton hotel bedsheet",
      },
      {
        label: "1cm Satin Stripe",
        code: "STRIPE 1CM",
        image: "/assets/stripe-bedsheet.jpg",
        imageAlt: "Pure white 1cm satin stripe 100% cotton hotel bedsheet",
      },
      {
        label: "2cm Satin Stripe",
        code: "STRIPE 2CM",
        image: "/assets/stripe-bedsheet.jpg",
        imageAlt: "Pure white 2cm satin stripe 100% cotton hotel bedsheet",
      },
    ],
    sizes: [
      { name: "Super King", dims: '108" × 108"', mtrKey: 'SUPER KING (108" X 108")' },
      { name: "King", dims: '100" × 108"', mtrKey: 'KING (100" X 108")' },
      { name: "Super Queen", dims: '90" × 108"', mtrKey: 'SUPER QUEEN (90" X 108")' },
      { name: "Single Jumbo", dims: '60" × 90"', mtrKey: 'SINGLE JUMBO (60" X 90")' },
      { name: "Single Standard", dims: '54" × 90"', mtrKey: 'SINGLE STANDARD (54" X 90")' },
    ],
  },
  "pillow-cover": {
    name: "Pillow Cover",
    title: "Hotel Cotton Pillow Cover",
    sku: "ROOST-PC-200",
    calcProduct: "SINGLE PILLOW COVER",
    shade: "WHITE",
    image: "/assets/pillow-cover.jpg",
    imageAlt: "Pure white 100% cotton hotel pillow covers",
    stitching: 'Heavy duty 4-sided 1" flange & envelope lock stitched with 100% cotton thread',
    threadLabel: "Thread Count",
    styleLabel: "Style",
    defaultQty: 200,
    threads: [
      { label: "210 TC (100% Cotton)", code: "210 TC" },
      { label: "300 TC (100% Cotton)", code: "300 TC" },
      { label: "400 TC (100% Cotton)", code: "400 TC" },
    ],
    styles: [
      { label: "Plain", code: "PLAIN" },
      { label: "1cm Satin Stripe", code: "STRIPE 1CM" },
      { label: "2cm Satin Stripe", code: "STRIPE 2CM" },
    ],
    sizes: [
      { name: "Standard", dims: '17" × 27"', mtrKey: 'PILLOW COVER (17" X 27")' },
      {
        name: "King (Without Border)",
        dims: '20" × 30"',
        mtrKey: 'PILLOW COVER (20" X 30") WITHOUT BORDER',
      },
      {
        name: "King (With Border)",
        dims: '20" × 30"',
        mtrKey: 'PILLOW COVER (20" X 30") WITH BORDER',
      },
    ],
  },
  "comforter-duvet": {
    name: "Comforter / Duvet",
    title: "Hotel Comforter / Duvet",
    sku: "ROOST-DV-300",
    image: "/assets/duvet.jpg",
    imageAlt: "Pure white box-stitched hotel comforter duvet",
    stitching:
      'Box-quilted baffle construction with 4-sided 1" reinforced piping using Vardhman / Pashupati cotton thread',
    threadLabel: "Filling GSM",
    styleLabel: "Shell Fabric",
    defaultQty: 40,
    threads: [
      { label: "200 GSM (All-Season)", multiplier: 1.0 },
      { label: "250 GSM (Medium Warmth)", multiplier: 1.15 },
      { label: "300 GSM (Winter Plush)", multiplier: 1.3 },
      { label: "400 GSM (Heavy Luxury)", multiplier: 1.5 },
    ],
    styles: [
      { label: "Plain 100% Cotton Shell", multiplier: 1.0 },
      { label: "1cm Satin Stripe Cotton Shell", multiplier: 1.1 },
    ],
    sizes: [
      { name: "Super King", dims: '108" × 108"', basePrice: 1850 },
      { name: "King", dims: '100" × 108"', basePrice: 1650 },
      { name: "Queen / S.Q", dims: '90" × 108"', basePrice: 1450 },
      { name: "Single", dims: '60" × 90"', basePrice: 950 },
    ],
  },
  "duvet-cover": {
    name: "Duvet Cover",
    title: "Hotel Cotton Duvet Cover",
    sku: "ROOST-DC-400",
    calcProduct: "DUVET COVER",
    shade: "WHITE",
    image: "/assets/duvet-cover.jpg",
    imageAlt: "Pure white 100% cotton hotel duvet cover",
    stitching: 'Heavy duty 4-sided 1" stitched with corner ties & 100% cotton thread',
    threadLabel: "Thread Count",
    styleLabel: "Style",
    defaultQty: 50,
    threads: [
      { label: "210 TC (100% Cotton)", code: "210 TC" },
      { label: "300 TC (100% Cotton)", code: "300 TC" },
      { label: "400 TC (100% Cotton)", code: "400 TC" },
    ],
    styles: [
      { label: "Plain", code: "PLAIN" },
      { label: "1cm Satin Stripe", code: "STRIPE 1CM" },
      { label: "2cm Satin Stripe", code: "STRIPE 2CM" },
    ],
    sizes: [
      { name: "Single", dims: '60" × 90"', mtrKey: 'DUVET COVER (60" X 90") SINGLE' },
      { name: "Double", dims: '90" × 100"', mtrKey: 'DUVET COVER (90" X 100") DOUBLE' },
      { name: "Super Queen", dims: '90" × 108"', mtrKey: 'DUVET COVER (90" 108") SUPER QUEEN' },
    ],
  },
  pillow: {
    name: "Pillow",
    title: "Hotel Sleeping Pillow",
    sku: "ROOST-PL-500",
    image: "/assets/pillow.jpg",
    imageAlt: "Pure white luxury hotel sleeping pillows",
    stitching: 'Double-needle 1" piped edge with 100% cotton shell & Vardhman / Pashupati thread',
    threadLabel: "Fill Weight",
    styleLabel: "Outer Shell",
    defaultQty: 100,
    threads: [
      { label: "700g (Soft / Standard)", multiplier: 1.0 },
      { label: "900g (Medium-Firm)", multiplier: 1.18 },
      { label: "1100g (Firm Luxury)", multiplier: 1.35 },
    ],
    styles: [
      { label: "Plain Cotton Percale", multiplier: 1.0 },
      { label: "1cm Satin Stripe Cotton", multiplier: 1.08 },
    ],
    sizes: [
      { name: "Standard", dims: '17" × 27"', basePrice: 320 },
      { name: "Queen", dims: '18" × 28"', basePrice: 380 },
      { name: "King", dims: '20" × 30"', basePrice: 450 },
    ],
  },
};

export interface DynamicProduct extends CatalogItem {
  id: string;
  visible: boolean;
  comingSoon?: boolean;
  sortOrder: number;
}

export function getDefaultDynamicCatalog(): DynamicProduct[] {
  return CATEGORY_ORDER.map((key, idx) => {
    const item = CATALOG[key];
    return {
      ...JSON.parse(JSON.stringify(item)) as CatalogItem,
      id: key,
      visible: true,
      comingSoon: key === "comforter-duvet" || key === "pillow",
      sortOrder: idx,
    };
  });
}

export function computeDynamicUnitRate(
  product: DynamicProduct,
  threadObj: ThreadOption,
  styleObj: StyleOption,
  sizeObj: SizeOption,
  ratesMap: FabricRatesMap = DEFAULT_FABRIC_RATES,
  transportPerMeter: number = DEFAULT_TRANSPORT_PER_METER,
  formulaConfig: FormulaConfig = DEFAULT_FORMULA_CONFIG
): number {
  return computeCatalogUnitRate(product, threadObj, styleObj, sizeObj, ratesMap, transportPerMeter, formulaConfig);
}

export function getMinDynamicPrice(
  product: DynamicProduct,
  ratesMap: FabricRatesMap,
  transportPerMeter: number = DEFAULT_TRANSPORT_PER_METER,
  formulaConfig: FormulaConfig = DEFAULT_FORMULA_CONFIG
): number {
  let minPrice = Infinity;
  product.threads.forEach((t) => {
    product.styles.forEach((s) => {
      if (product.calcProduct && t.code && s.code) {
        const key = `${t.code} ${s.code}` as FabricKey;
        if (ratesMap[key]?.[product.shade || "WHITE"] == null) return;
      }
      product.sizes.forEach((sz) => {
        const price = computeCatalogUnitRate(product, t, s, sz, ratesMap, transportPerMeter, formulaConfig);
        if (price > 0 && price < minPrice) minPrice = price;
      });
    });
  });
  return Number.isFinite(minPrice) ? minPrice : 0;
}

export const CATEGORY_ORDER: CategoryKey[] = [
  "bedsheet",
  "pillow-cover",
  "comforter-duvet",
  "duvet-cover",
  "pillow",
];

export function computeCatalogUnitRate(
  cat: CatalogItem,
  threadObj: ThreadOption,
  styleObj: StyleOption,
  sizeObj: SizeOption,
  ratesMap: FabricRatesMap = DEFAULT_FABRIC_RATES,
  transportPerMeter: number = DEFAULT_TRANSPORT_PER_METER,
  formulaConfig: FormulaConfig = DEFAULT_FORMULA_CONFIG
): number {
  if (cat.calcProduct && threadObj.code && styleObj.code && sizeObj.mtrKey) {
    const fabricKey = `${threadObj.code} ${styleObj.code}` as FabricKey;
    const res = calculateProductRate(
      cat.calcProduct,
      fabricKey,
      cat.shade || "WHITE",
      sizeObj.mtrKey,
      ratesMap,
      transportPerMeter,
      formulaConfig
    );
    return res ? res.glr : 0;
  }
  return Math.round((sizeObj.basePrice || 0) * (threadObj.multiplier || 1) * (styleObj.multiplier || 1));
}

export function getMinCatalogPrice(
  catKey: CategoryKey,
  ratesMap: FabricRatesMap,
  transportPerMeter: number = DEFAULT_TRANSPORT_PER_METER,
  formulaConfig: FormulaConfig = DEFAULT_FORMULA_CONFIG
): number {
  const cat = CATALOG[catKey];
  let minPrice = Infinity;
  cat.threads.forEach((t) => {
    cat.styles.forEach((s) => {
      if (cat.calcProduct && t.code && s.code) {
        const key = `${t.code} ${s.code}` as FabricKey;
        if (ratesMap[key]?.[cat.shade || "WHITE"] == null) return;
      }
      cat.sizes.forEach((sz) => {
        const price = computeCatalogUnitRate(cat, t, s, sz, ratesMap, transportPerMeter, formulaConfig);
        if (price > 0 && price < minPrice) minPrice = price;
      });
    });
  });
  return Number.isFinite(minPrice) ? minPrice : 0;
}

export interface TierResult {
  badge: string;
  badgeOutline: boolean;
  adjLabel: string;
  adjustment: number;
  adjustedSubtotal: number;
  shipping: string;
}

export function calculateTier(
  baseSubtotal: number,
  formulaConfig: FormulaConfig = DEFAULT_FORMULA_CONFIG
): TierResult {
  if (baseSubtotal < formulaConfig.movThreshold) {
    const adjustment = baseSubtotal * (formulaConfig.samplingPremiumPct / 100);
    return {
      badge: "Sample Order · Free Shipping",
      badgeOutline: true,
      adjLabel: `Sampling Premium (+${formulaConfig.samplingPremiumPct}%)`,
      adjustment,
      adjustedSubtotal: baseSubtotal + adjustment,
      shipping: "Shipping will be on us (Free)",
    };
  }
  if (baseSubtotal >= formulaConfig.bulkTier2Min) {
    const adjustment = -(baseSubtotal * (formulaConfig.bulkTier2Pct / 100));
    return {
      badge: `Bulk Tier · ${formulaConfig.bulkTier2Pct}% Off`,
      badgeOutline: false,
      adjLabel: `Bulk Discount (-${formulaConfig.bulkTier2Pct}%)`,
      adjustment,
      adjustedSubtotal: baseSubtotal + adjustment,
      shipping: "Shipping will be on customer",
    };
  }
  if (baseSubtotal >= formulaConfig.bulkTier1Min) {
    const adjustment = -(baseSubtotal * (formulaConfig.bulkTier1Pct / 100));
    return {
      badge: `Bulk Tier · ${formulaConfig.bulkTier1Pct}% Off`,
      badgeOutline: false,
      adjLabel: `Bulk Discount (-${formulaConfig.bulkTier1Pct}%)`,
      adjustment,
      adjustedSubtotal: baseSubtotal + adjustment,
      shipping: "Shipping will be on customer",
    };
  }
  return {
    badge: "Wholesale Rate",
    badgeOutline: false,
    adjLabel: "Wholesale Tier",
    adjustment: 0,
    adjustedSubtotal: baseSubtotal,
    shipping: "Shipping will be on customer",
  };
}

export function formatINR(amount: number): string {
  return "₹" + Math.round(amount).toLocaleString("en-IN");
}

export function formatPdfRs(amount: number): string {
  return "Rs. " + Math.round(amount).toLocaleString("en-IN");
}

export function sanitizePdfText(value: unknown): string {
  return String(value ?? "")
    .replace(/₹/g, "Rs. ")
    .replace(/×/g, "x")
    .replace(/·/g, "-")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/″/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^\x20-\x7E]/g, "");
}

export interface TermItem {
  label: string;
  text: string;
}

export const ENGLISH_TERMS: TermItem[] = [
  {
    label: "Minimum Order Value:",
    text: "Standard wholesale rates apply on orders of ₹50,000/- and above.",
  },
  {
    label: "Volume Discounts:",
    text: "Orders of ₹1,00,000/- & above receive an additional 3% discount. Orders of ₹3,00,000/- & above receive an additional 5% discount.",
  },
  {
    label: "Sampling & Sub-MOV Orders:",
    text: "For sampling or orders below ₹50,000/-, a 15% premium applies and shipping charges will be borne by Roost.",
  },
  {
    label: "Bulk Freight & Dispatch:",
    text: "For wholesale orders of ₹50,000/- & above, shipping/transport charges will be borne by the customer.",
  },
  {
    label: "GST & Billing:",
    text: "All quoted unit rates are exclusive of 5% GST, which will be added on the final tax invoice.",
  },
];

export const LOCALE_OPTIONS: { value: LocaleKey; label: string }[] = [
  { value: "hi", label: "हिन्दी (Hindi)" },
  { value: "mr", label: "मराठी (Marathi)" },
  { value: "bn", label: "বাংলা (Bengali)" },
  { value: "kn", label: "ಕನ್ನಡ (Kannada)" },
  { value: "gu", label: "ગુજરાતી (Gujarati)" },
  { value: "ta", label: "தமிழ் (Tamil)" },
];

export const TERMS_TRANSLATIONS: Record<LocaleKey, { title: string; items: TermItem[] }> = {
  hi: {
    title: "नियम एवं शर्तें",
    items: [
      {
        label: "न्यूनतम ऑर्डर मूल्य (MOV):",
        text: "₹50,000/- और उससे अधिक के ऑर्डर पर मानक थोक (होलसेल) दरें लागू होती हैं।",
      },
      {
        label: "बल्क ऑर्डर छूट:",
        text: "₹1,00,000/- और उससे अधिक के ऑर्डर पर अतिरिक्त 3% की छूट और ₹3,00,000/- और उससे अधिक के ऑर्डर पर अतिरिक्त 5% की छूट मिलती है।",
      },
      {
        label: "सैंपलिंग और छोटे ऑर्डर:",
        text: "सैंपल या ₹50,000/- से कम के ऑर्डर पर ग्राहक को 15% अतिरिक्त प्रीमियम देना होगा और शिपिंग हमारी (Roost) तरफ से मुफ्त होगी।",
      },
      {
        label: "थोक ऑर्डर शिपिंग:",
        text: "₹50,000/- और उससे अधिक के सभी ऑर्डर पर शिपिंग/ट्रांसपोर्ट का खर्च ग्राहक द्वारा वहन किया जाएगा।",
      },
      {
        label: "जीएसटी (GST):",
        text: "सभी उद्धृत कीमतें 5% GST के बिना हैं; अंतिम बिल पर 5% GST अतिरिक्त लागू होगा।",
      },
    ],
  },
  mr: {
    title: "अटी आणि शर्ती",
    items: [
      {
        label: "किमान ऑर्डर मूल्य (MOV):",
        text: "₹50,000/- आणि त्यावरील ऑर्डरवर मानक घाऊक दर लागू होतात.",
      },
      {
        label: "मोठ्या ऑर्डरवर सूट:",
        text: "₹1,00,000/- आणि त्यावरील ऑर्डरवर अतिरिक्त 3% सूट आणि ₹3,00,000/- व त्यावरील ऑर्डरवर अतिरिक्त 5% सूट मिळेल.",
      },
      {
        label: "सॅम्पलिंग व लहान ऑर्डर:",
        text: "सॅम्पलिंग किंवा ₹50,000/- पेक्षा कमी ऑर्डरसाठी ग्राहकाला 15% अतिरिक्त प्रीमियम द्यावा लागेल आणि शिपिंग खर्च आमच्याकडून (Roost) असेल.",
      },
      {
        label: "घाऊक शिपिंग:",
        text: "₹50,000/- आणि त्यावरील ऑर्डरसाठी शिपिंगचा खर्च ग्राहकाने भरायचा आहे.",
      },
      {
        label: "जीएसटी (GST):",
        text: "दर्शविलेल्या सर्व किमती 5% GST वगळून आहेत; अंतिम बिलावर 5% GST स्वतंत्र आकारला जाईल.",
      },
    ],
  },
  bn: {
    title: "শর্তাবলী",
    items: [
      {
        label: "সর্বনিম্ন অর্ডার মূল্য (MOV):",
        text: "₹50,000/- বা তার বেশি মূল্যের অর্ডারে সাধারণ পাইকারি (হোলসেল) দর প্রযোজ্য।",
      },
      {
        label: "বাল্ক অর্ডার ছাড়:",
        text: "₹1,00,000/- বা তার বেশি অর্ডারে অতিরিক্ত 3% ছাড় এবং ₹3,00,000/- বা তার বেশি অর্ডারে অতিরিক্ত 5% ছাড় প্রযোজ্য।",
      },
      {
        label: "স্যাম্পলিং ও ছোট অর্ডার:",
        text: "স্যাম্পলিং বা ₹50,000/- এর কম অর্ডারের ক্ষেত্রে গ্রাহককে 15% অতিরিক্ত প্রিমিয়াম দিতে হবে এবং শিপিং খরচ আমাদের (Roost) থাকবে।",
      },
      {
        label: "পাইকারি শিপিং:",
        text: "₹50,000/- বা তার বেশি অর্ডারের ক্ষেত্রে শিপিং খরচ গ্রাহককে বহন করতে হবে।",
      },
      {
        label: "জিএসটি (GST):",
        text: "সমস্ত উদ্ধৃত মূল্য 5% GST ব্যতীত; চূড়ান্ত বিলে 5% GST অতিরিক্ত যোগ হবে।",
      },
    ],
  },
  kn: {
    title: "ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು",
    items: [
      {
        label: "ಕನಿಷ್ಠ ಆರ್ಡರ್ ಮೌಲ್ಯ (MOV):",
        text: "₹50,000/- ಮತ್ತು ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗಳಿಗೆ ಪ್ರಮಾಣಿತ ಹೋಲ್‌ಸೇಲ್ ದರಗಳು ಅನ್ವಯವಾಗುತ್ತವೆ.",
      },
      {
        label: "ಬಲ್ಕ್ ಆರ್ಡರ್ ರಿಯಾಯಿತಿ:",
        text: "₹1,00,000/- ಮತ್ತು ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗಳಿಗೆ ಹೆಚ್ಚುವರಿ 3% ರಿಯಾಯಿತಿ ಮತ್ತು ₹3,00,000/- ಮತ್ತು ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗಳಿಗೆ ಹೆಚ್ಚುವರಿ 5% ರಿಯಾಯಿತಿ ಲಭ್ಯವಿದೆ.",
      },
      {
        label: "ಸ್ಯಾಂಪ್ಲಿಂಗ್ ಮತ್ತು ಸಣ್ಣ ಆರ್ಡರ್‌ಗಳು:",
        text: "ಸ್ಯಾಂಪ್ಲಿಂಗ್ ಅಥವಾ ₹50,000/- ಕ್ಕಿಂತ ಕಡಿಮೆ ಆರ್ಡರ್‌ಗಳಿಗೆ ಗ್ರಾಹಕರು 15% ಹೆಚ್ಚುವರಿ ಪ್ರೀಮಿಯಂ ಪಾವತಿಸಬೇಕು ಮತ್ತು ಶಿಪ್ಪಿಂಗ್ ವೆಚ್ಚವನ್ನು ನಾವೇ (Roost) ಭರಿಸುತ್ತೇವೆ.",
      },
      {
        label: "ಬಲ್ಕ್ ಶಿಪ್ಪಿಂಗ್:",
        text: "₹50,000/- ಮತ್ತು ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗಳಿಗೆ ಶಿಪ್ಪಿಂಗ್ ವೆಚ್ಚವನ್ನು ಗ್ರಾಹಕರೇ ಭರಿಸಬೇಕು.",
      },
      {
        label: "ಜಿಎಸ್‌ಟಿ (GST):",
        text: "ಎಲ್ಲಾ ದರಗಳು 5% GST ಹೊರತುಪಡಿಸಿ ಇರುತ್ತವೆ; ಅಂತಿಮ ಬಿಲ್‌ನಲ್ಲಿ 5% GST ಹೆಚ್ಚುವರಿಯಾಗಿ ಸೇರಿಸಲಾಗುತ್ತದೆ.",
      },
    ],
  },
  gu: {
    title: "નિયમો અને શરતો",
    items: [
      {
        label: "લઘુત્તમ ઓર્ડર મૂલ્ય (MOV):",
        text: "₹50,000/- અને તેથી વધુના ઓર્ડર પર પ્રમાણભૂત જથ્થાબંધ ભાવ લાગુ પડે છે.",
      },
      {
        label: "બલ્ક ઓર્ડર ડિસ્કાઉન્ટ:",
        text: "₹1,00,000/- અને તેથી વધુના ઓર્ડર પર વધારાનું 3% ડિસ્કાઉન્ટ અને ₹3,00,000/- અને તેથી વધુના ઓર્ડર પર વધારાનું 5% ડિસ્કાઉન્ટ મળશે.",
      },
      {
        label: "સેમ્પલિંગ અને નાના ઓર્ડર:",
        text: "સેમ્પલિંગ અથવા ₹50,000/- થી ઓછા ઓર્ડર માટે ગ્રાહકે 15% વધારાનું પ્રીમિયમ ચૂકવવું પડશે અને શિપિંગ અમારી (Roost) તરફથી રહેશે.",
      },
      {
        label: "જથ્થાબંધ શિપિંગ:",
        text: "₹50,000/- અને તેથી વધુના ઓર્ડર માટે શિપિંગ ખર્ચ ગ્રાહકે ભોગવવાનો રહેશે.",
      },
      {
        label: "જીએસટી (GST):",
        text: "બધા દર્શાવેલ ભાવ 5% GST સિવાયના છે; અંતિમ બિલમાં 5% GST અલગથી ઉમેરાશે.",
      },
    ],
  },
  ta: {
    title: "விதிமுறைகள் மற்றும் நிபந்தனைகள்",
    items: [
      {
        label: "குறைந்தபட்ச ஆர்டர் மதிப்பு (MOV):",
        text: "₹50,000/- மற்றும் அதற்கு மேற்பட்ட ஆர்டர்களுக்கு நிலையான மொத்த விற்பனை விலை பொருந்தும்.",
      },
      {
        label: "மொத்த ஆர்டர் தள்ளுபடி:",
        text: "₹1,00,000/- மற்றும் அதற்கு மேற்பட்ட ஆர்டர்களுக்கு கூடுதல் 3% தள்ளுபடியும், ₹3,00,000/- மற்றும் அதற்கு மேற்பட்ட ஆர்டர்களுக்கு கூடுதல் 5% தள்ளுபடியும் வழங்கப்படும்.",
      },
      {
        label: "மாதிரி மற்றும் சிறிய ஆர்டர்கள்:",
        text: "மாதிரி அல்லது ₹50,000/-க்கு கீழ் உள்ள ஆர்டர்களுக்கு வாடிக்கையாளர் 15% கூடுதல் கட்டணம் செலுத்த வேண்டும்; ஷிப்பிங் கட்டணத்தை நாங்களே (Roost) ஏற்போம்.",
      },
      {
        label: "மொத்த ஷிப்பிங்:",
        text: "₹50,000/- மற்றும் அதற்கு மேற்பட்ட ஆர்டர்களுக்கான ஷிப்பிங் கட்டணத்தை வாடிக்கையாளர் ஏற்க வேண்டும்.",
      },
      {
        label: "ஜிஎஸ்டி (GST):",
        text: "குறிப்பிடப்பட்டுள்ள அனைத்து விலைகளும் 5% GST தவிர்த்தவை; இறுதி பில்லில் 5% GST சேர்க்கப்படும்.",
      },
    ],
  },
};

export interface SiteTermItem {
  label: string;
  text: string;
}

export interface SiteSettings {
  heroHeadlinePrefix: string;
  heroHeadlineAccent: string;
  heroSubtitle: string;
  whatsappNumber: string;
  editorialTitle: string;
  editorialSubtitle: string;
  pdfBrandName: string;
  pdfCompanyTagline: string;
  pdfGstin: string;
  pdfFooterNote: string;
  englishTerms: SiteTermItem[];
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  heroHeadlinePrefix: "Luxury hotel linen,",
  heroHeadlineAccent: "quoted in seconds.",
  heroSubtitle:
    "Configure pure white or custom-dyed 100% cotton bedsheets, pillow covers, duvets & pillows. Instant wholesale slabs, branded PDF quotes & direct WhatsApp ordering.",
  whatsappNumber: WHATSAPP_NUMBER,
  editorialTitle: "Pure White Hotel Linen, Built for Commercial Laundering.",
  editorialSubtitle:
    'Heavy-duty 4-sided 1" stitched with 100% cotton thread. Configure bedsheets, pillow covers, duvets, and pillows for instant wholesale pricing.',
  pdfBrandName: "ROOST",
  pdfCompanyTagline: "HOTEL LUXURY BY HOUSE OF OWLET",
  pdfGstin: "",
  pdfFooterNote: "",
  englishTerms: ENGLISH_TERMS.map((t) => ({ label: t.label, text: t.text })),
};
