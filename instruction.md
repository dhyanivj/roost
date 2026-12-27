# Roost Hotel Linen — Project Instructions & Knowledge Base

> **For Agents:** Read this file before making any changes to the project. Whenever you add features, update pricing, change assets, or modify business logic, **append** a dated entry to the `## Update Log` section at the bottom of this file and update any affected sections so this remains the single source of truth.

---

## 1. Project Overview

- **Brand:** Roost — *Hotel Luxury by House of Owlet*
- **Repository:** https://github.com/dhyanivj/roost.git (branch `main`)
- **Product Domain:** B2B wholesale supply of **Pure White 100% Cotton Hotel Linen**
- **Tech Stack:** **Next.js 15 (App Router) + React 19 + TypeScript + Firebase Firestore + jsPDF**
- **Firebase Project:** `roost-rate` (`328600982161`), Web App `roost-rate-web` (`1:328600982161:web:23d947592e6c036dc4e530`), Firestore `(default)` in `nam5`.
- **UI & Visual Direction:**
  - Light theme, **pure black-and-white** (`#FFFFFF` / `#FAFAFA` surfaces, `#000000` ink and primary buttons, `1px solid #EAEAEA` hairline borders)
  - Vercel-inspired minimalist typography and layout (`Inter` + `JetBrains Mono` + Google Noto Sans regional script fonts)
  - Product/banner photography uses monochrome/high-key white hospitality styling (`grayscale(100%)` in CSS); the brand logo (`assets/logo.png`) renders in its original colors on a white header.

---

## 2. File Structure

| File | Purpose |
| :--- | :--- |
| `package.json` | Dependencies (`next`, `react`, `react-dom`, `firebase`, `jspdf`, `typescript`) and scripts (`dev`, `build`, `start`, `lint`). |
| `src/app/layout.tsx` | Root Next.js layout with Google Fonts (`Inter`, `JetBrains Mono`, Noto Sans scripts) and Open Graph / Twitter / SEO metadata. |
| `src/app/globals.css` | Full warm hospitality styling (ivory `#fcfaf7`, Roost espresso `#5c3419`, WhatsApp green `#16a34a`, amber `#b45309`), responsive mobile rules, and `/admin` styles. |
| `src/app/page.tsx` | Main catalog route (`/`) rendering `RoostCatalogApp` inside `<Suspense>`. |
| `src/components/RoostCatalogApp.tsx` | Full interactive catalog UI, live Firestore `onSnapshot` rate subscription, Quotation List (`localStorage` + `?q=` share links + inline qty editing), PDF export, and WhatsApp links. |
| `src/app/admin/page.tsx` | Admin portal (`/admin`) with Firebase passcode login, 7-row `WHITE` fabric rate editor, live Super King GLR impact preview, passcode updater, and real-time `priceHistory` audit log. |
| `src/lib/firebase.ts` | Firebase Web SDK initialization targeting `roost-rate` (`.env.local` + safe fallback). |
| `src/lib/linenData.ts` | Shared types, `PRODUCT_CONFIG`, `DEFAULT_FABRIC_RATES`, `MTR_REQUIREMENT`, `calculateProductRate`, `CATALOG`, `TERMS_TRANSLATIONS`, and formatting helpers. |
| `src/lib/ratesService.ts` | Firestore CRUD, `verifyAdminPasscode`, `saveWhiteFabricRates` (batched update + immutable `priceHistory` entries), and real-time subscriptions. |
| `src/lib/pdfExport.ts` | `downloadQuotationPdf()` using `jspdf` npm package. |
| `firebase.json` / `firestore.rules` | Firebase project config and Firestore security rules (public read for `config/fabricRates` & `priceHistory`, append-only `priceHistory` creates). |
| `public/assets/*` | Static images served at `/assets/...` (`logo.png`, `banner-linen.jpg`, `white-bedsheet.jpg`, `stripe-bedsheet.jpg`, `pillow-cover.jpg`, `duvet.jpg`, `duvet-cover.jpg`, `pillow.jpg`). |
| `instruction.md` | Living project documentation & knowledge base for agents. |
| `core-fabric-price&logic.md` | Production formula & lookup tables specification. |

---

## 3. Business Rules & Pricing Logic

Implemented in `calculateTier(baseSubtotal)` in `app.js` (computed on **pre-GST base subtotal**, then `+5% GST` is added):

| Order Base Subtotal | Tier Label | Price Adjustment | Shipping Responsibility |
| :--- | :--- | :--- | :--- |
| `< ₹50,000` | Sampling / Sub-MOV | **+15% premium extra** | Shipping will be on us (Free) |
| `₹50,000 – ₹99,999` | Minimum Order Value (MOV) Met | `0%` (Standard wholesale rate) | Shipping will be on customer |
| `₹1,00,000 – ₹2,99,999` | Bulk Tier · 3% Off | **-3% additional discount** | Shipping will be on customer |
| `≥ ₹3,00,000` | Bulk Tier · 5% Off | **-5% additional discount** | Shipping will be on customer |

- **Taxation:** `+5% GST` is calculated on `adjustedSubtotal` (`baseSubtotal + adjustment`) and shown explicitly in both the single-item Cost Box and the combined Quotation List.
- **Combined Quotation Slab:** Adding multiple items to the Quotation List combines their base subtotals to unlock MOV (`₹50,000`) or bulk discounts (`₹1,00,000` / `₹3,00,000`).

---

## 4. Product Catalog & Specifications (`CATALOG` in `app.js`)

All products share **Color: Pure White** and heavy-duty stitching using **100% cotton thread (Vardhman / Pashupati)**.

### Active Categories (`Bedsheet` is active & open by default)
1. **Bedsheet (`bedsheet`, SKU `ROOST-BS-100`, default qty `80`)**
   - Thread Counts: `210 TC` (`1.0x`), `240 TC` (`1.12x`), `300 TC` (`1.28x`), `400 TC` (`1.54x`)
   - Styles: `Plain` (`1.0x`), `1cm Satin Stripe` (`1.08x`)
   - Sizes (exact from reference sheet):
     - `Super King` (`108" × 108"`) — Base ₹890
     - `King` (`100" × 108"`) — Base ₹810
     - `Queen / S.Q` (`90" × 108"`) — Base ₹720
     - `Single Jumbo` (`60" × 90"`) — Base ₹470
     - `Single Standard` (`54" × 90"`) — Base ₹420
2. **Pillow Cover (`pillow-cover`, SKU `ROOST-PC-200`, default qty `200`)**
   - Thread Counts: `210 TC` (`1.0x`), `240 TC` (`1.12x`), `300 TC` (`1.28x`), `400 TC` (`1.52x`)
   - Styles: `Plain` (`1.0x`), `1cm Satin Stripe` (`1.08x`)
   - Sizes: `Standard (17" × 27")` ₹115, `Queen (18" × 28")` ₹130, `King (20" × 30")` ₹155
3. **Comforter / Duvet (`comforter-duvet`, SKU `ROOST-DV-300`, default qty `40`)**
   - Filling GSM: `200 GSM` (`1.0x`), `250 GSM` (`1.15x`), `300 GSM` (`1.3x`), `400 GSM` (`1.5x`)
   - Shell Styles: `Plain 100% Cotton Shell` (`1.0x`), `1cm Satin Stripe Cotton Shell` (`1.1x`)
   - Sizes: `Super King (108" × 108")` ₹1850, `King (100" × 108")` ₹1650, `Queen / S.Q (90" × 108")` ₹1450, `Single (60" × 90")` ₹950
4. **Duvet Cover (`duvet-cover`, SKU `ROOST-DC-400`, default qty `50`)**
   - Thread Counts: `210 TC` (`1.0x`), `240 TC` (`1.12x`), `300 TC` (`1.28x`), `400 TC` (`1.54x`)
   - Styles: `Plain` (`1.0x`), `1cm Satin Stripe` (`1.08x`)
   - Sizes: `Super King (108" × 108")` ₹1580, `King (100" × 108")` ₹1420, `Queen / S.Q (90" × 108")` ₹1250, `Single (60" × 90")` ₹780
5. **Pillow (`pillow`, SKU `ROOST-PL-500`, default qty `100`)**
   - Fill Weight: `700g` (`1.0x`), `900g` (`1.18x`), `1100g` (`1.35x`)
   - Outer Shell: `Plain Cotton Percale` (`1.0x`), `1cm Satin Stripe Cotton` (`1.08x`)
   - Sizes: `Standard (17" × 27")` ₹320, `Queen (18" × 28")` ₹380, `King (20" × 30")` ₹450

> **Formula:** `unitRate = Math.round(size.basePrice * thread.multiplier * style.multiplier)`

---

## 5. Bilingual Terms & Conditions (`TERMS_TRANSLATIONS`)

- **Left Column:** Fixed English 6-point Terms & Conditions in `index.html`.
- **Right Column:** Dynamic regional translation rendered by `renderRegionalTerms(langKey)` in `app.js`, controlled by `#language-select`:
  - `hi` — Hindi (हिन्दी) *(default)*
  - `mr` — Marathi (मराठी)
  - `bn` — Bengali (বাংলা)
  - `kn` — Kannada (ಕನ್ನಡ)
  - `gu` — Gujarati (ગુજરાતી)
  - `ta` — Tamil (தமிழ்)

---

## 6. WhatsApp Integration & Configuration

- **Constant:** `WHATSAPP_NUMBER` at line 2 of `app.js` (currently placeholder `"919999999999"`). Format: country code + number, no `+` or spaces.
- **Direct Inquiry (`#whatsapp-btn`):** Pre-fills product title, color, spec, style, size, quantity, base unit rate, applied tier, estimated total (incl. 5% GST), and shipping note via `https://wa.me/${WHATSAPP_NUMBER}?text=...`.
- **Full Quotation (`#bag-whatsapp-btn`):** Pre-fills all line items in `quoteBag` plus combined subtotal, tier, GST total, and shipping note.

---

## 7. Local Preview & Verification

- **IDE Extensions:** Microsoft **Live Preview** (`ms-vscode.live-server`) or Ritwick Dey **Live Server** (`ritwickdey.LiveServer`).
- **CLI / Direct:** Open `index.html` directly in a browser, or run `npx serve .` in `c:\dhyaniv-code\roost`.
- **Quick Static Checks:**
  - Syntax check: `node --check app.js`
  - DOM ID & asset check: verify every `getElementById` in `app.js` exists in `index.html` and all `assets/*` paths resolve.

---

## 8. Update Log

> Append new entries chronologically below whenever changes are made.

- **2026-12-13 (Initial Build):**
  - Created `index.html`, `styles.css`, and `app.js` implementing the pure black-and-white Vercel-inspired light UI for Roost pure white hotel linen.
  - Added hero banner, wholesale/sampling policy cards (`₹50,000` MOV, `3%` off at `₹1,00,000`, `5%` off at `₹3,00,000`, `15%` sampling premium below `₹50,000` with free shipping), bilingual T&C split (English + Hindi default with Marathi/Bengali/Kannada/Gujarati/Tamil selector), 5 category tabs with `Bedsheet` open by default, live cost calculator (`+5% GST`), multi-item quotation bag, and WhatsApp redirect links.
  - Generated studio product & banner images in `assets/` (`banner-linen.jpg`, `bedsheet.jpg`, `pillow-cover.jpg`, `duvet.jpg`, `duvet-cover.jpg`, `pillow.jpg`).
- **2026-12-13 (Logo Update):**
  - Integrated user-provided `assets/logo.png` (*Roost — Hotel Luxury by House of Owlet*) into the centered header in `index.html` and as the favicon, styled via `.brand-logo` in `styles.css`.
- **2026-12-13 (Documentation):**
  - Created `instruction.md` capturing architecture, pricing rules, catalog specs, asset inventory, and append-only update workflow for future agents.
- **2026-12-13 (Category Preview Cards):**
  - Upgraded `.category-tabs` in `index.html` and `styles.css` from text-only pills to 5 clickable pure black-and-white preview cards (`.cat-card-thumb` + `.cat-card-body`) displaying each category's studio image above its title and starting price (`From ₹420`, `From ₹115`, `From ₹950`, `From ₹780`, `From ₹320`).
- **2026-12-13 (Larger Header Logo):**
  - Increased `.brand-logo` in `styles.css` to `120px` height on desktop (`84px` on mobile) and changed `.site-header` to `position: relative` so the large centered logo doesn't obscure content while scrolling.
- **2026-12-13 (Git Repository):**
  - Initialized Git repository on `main`, connected `origin` to `https://github.com/dhyanivj/roost.git`, and pushed the project files.
- **2026-12-13 (Bedsheet Plain & Stripe Photos):**
  - Wired `assets/white-bedsheet.jpg` as the default Bedsheet thumbnail & `Plain` configurator image, and `assets/stripe-bedsheet.jpg` to switch dynamically in `updateConfiguratorCost()` when `1cm Satin Stripe` is selected (`index.html`, `styles.css`, `app.js`). Applied `object-position: center 72%` framing via `.bed-shot` and `.cat-tab[data-category="bedsheet"]`.
- **2026-12-13 (Pure White Checked Swatch):**
  - Replaced the empty `.swatch-white` circle in `index.html` and `styles.css` with a solid black filled circle containing a white SVG checkmark (`✓`) next to **Pure White**.
- **2026-12-13 (Full-Width Layout, Fixed Navbar, Reordered Sections & Terms Header):**
  - Restored white SVG tick inside `.swatch-white` in `index.html`.
  - Made `.site-header` `position: fixed` (`92px` desktop / `64px` mobile logo height) and removed `max-width: 1200px` caps across `.header-inner`, `.page-container`, and `.footer-inner` for a full-width edge-to-edge layout (`32px` desktop / `16px` mobile side padding).
  - Reordered `<main class="page-container">` so the 5 category switching cards + configurator/calculation (`.catalog-section`) and Quotation List (`.quote-section`) appear directly below the fixed navbar, followed by the Hero Banner/Policy Grid and Terms & Conditions.
  - Moved the **Terms & Conditions** heading into the left column header above **English / EN**, and placed the **LOCALES** dropdown row at the top of the right column above the regional title and translated terms.
- **2026-12-13 (Fixed Left Sidebar for Terms & Conditions):**
  - Moved Terms & Conditions (both **English / EN** and **LOCALES** regional switcher) into a fixed left sidebar (`.terms-sidebar`, `360px` desktop / `310px` at `≤1240px`, scrollable internally) pinned below the fixed navbar, with `.main-shell` occupying the remaining full width on the right (`calc(100% - var(--sidebar-w))`). On screens `≤1024px`, the sidebar stacks cleanly below the main configurator.
- **2026-12-13 (Mobile Terms Placement & Quotation PDF Download):**
  - Updated `@media (max-width: 1024px)` in `styles.css` using `display: contents` on `.main-shell` / `.page-container` and explicit flex `order` so **Terms & Conditions** (`.terms-sidebar`) renders directly below the **Quotation List** (`.quote-section`) and above the Hero Banner on mobile/tablet screens.
  - Added PDF quotation export (`downloadQuotationPdf` in `app.js` using `jsPDF` CDN with an automatic printable-window fallback when offline) for both a **single configured item** (`#single-pdf-btn` "Download PDF") and the **full Quotation List** (`#bag-pdf-btn` "Download Quotation PDF").
- **2026-12-13 (PDF Layout & Font Encoding Fix):**
  - Added `sanitizePdfText()` in `app.js` to normalize non-WinAnsi characters (`₹` -> `Rs.`, `×` -> `x`, `·` -> `-`) so `jsPDF` Helvetica never triggers broken character-spacing or right-edge overflow.
  - Separated header lines cleanly, placed Quote Type / Color / Tier / Shipping inside a structured 2-row metadata card, and widened the `SIZE` table column so dimensions like `Super King (108" x 108")` fit cleanly on one line.
- **2026-12-13 (Mobile Scrollable Category Cards & Terms Navbar Button):**
  - Converted `.category-tabs` on screens `≤960px` into a horizontal snap-scrollable row with compact `148px` (`156px` tablet) preview cards so the configurator appears immediately below on mobile.
  - Added `#header-terms-btn` ("Terms" pill on the left side of the navbar, visible at `≤1024px`) matching the right-side "Quotation" pill to smoothly scroll to `#terms-sidebar` with `scroll-margin-top` offset below the fixed navbar.
- **2026-12-13 (Horizontal Logo Sizing):**
  - Updated `styles.css` for the updated `600×225` horizontal `assets/logo.png` lockup (`--header-h: 89px` / `.brand-logo` `68px` on desktop; `--header-h: 69px` / `.brand-logo` `48px` with `grid-template-columns: auto 1fr auto` on mobile `≤640px`).
- **2026-12-13 (Social Share & SEO Meta Tags):**
  - Added SEO meta tags, Open Graph (`og:*` for WhatsApp/LinkedIn/Facebook), Twitter/X `summary_large_image` card, `apple-touch-icon`, and Schema.org JSON-LD in `index.html` using `https://dhyanivj.github.io/roost/` and `assets/banner-linen.jpg` (`1344×756`). Update those URLs if hosting on a custom domain.
- **2026-12-27 (Removed 6th Terms Point Across All Locales):**
  - Removed the 6th Terms & Conditions item ("Specification & Stitching...") from English in `index.html` and from all 6 regional translations (`hi`, `mr`, `bn`, `kn`, `gu`, `ta`) in `TERMS_TRANSLATIONS` in `app.js`.
- **2026-12-27 (Warm Hospitality Color Palette):**
  - Replaced the monochrome black-and-white palette in `styles.css` with Roost's warm hospitality palette: warm ivory background (`#fcfaf7`), Roost Espresso brand accent (`#5c3419` for active category cards, size pills, cost box, and totals), WhatsApp/Botanical Green (`#16a34a` / `#15803d` for WhatsApp CTAs, Pure White verified checkmark, "Made to Spec", and wholesale met badges), and warm Amber (`#b45309` on `#fffbeb` for the Sampling `< ₹50,000` tier). Removed `grayscale(100%)` from all product and banner images so photos render in natural color.
- **2026-12-27 (Removed Standard Size Reference Box):**
  - Removed `#size-reference-box` / `renderSizeReferenceGrid()` from `index.html`, `app.js`, and `styles.css` to keep size selection solely in the `#spec-size` form dropdown.
- **2026-12-27 (Pillow Quantity Stepper = 1):**
  - Updated `qtyMinus` and `qtyPlus` in `app.js` so **Pillow** increments/decrements by `1` (other categories remain `5`).
- **2026-12-27 (Interactive Tier Progress Bar & Micro-Animations):**
  - Added animated wholesale slab progress bars (`updateTierProgress` in `app.js`) inside `.cost-box` and `.quote-summary-notes` showing exact remaining amount to unlock MOV (`₹50,000`), `3% Off` (`₹1,00,000`), and `5% Off` (`₹3,00,000`).
  - Added slate-blue (`--slate: #1e3a5f`) and amber-gold accents, top accent borders on cards, tactile press feedback (`scale(0.97)`), and CSS keyframe animations (`imageReveal`, `pricePop`, `badgePop`, `toastIn`, `rowSlideIn`) with `prefers-reduced-motion` support.
- **2026-12-27 (All Categories Quantity Stepper = 1):**
  - Updated `qtyMinus` and `qtyPlus` in `app.js` so `+` and `-` always step by `1` across every product category.
- **2026-12-27 (Inline Quotation Qty Editing, localStorage Auto-Save & Shareable Quote URL):**
  - Added inline `-` / `+` and numeric quantity editing (`.bag-qty-stepper`, `.bag-qty-input`) inside `#quote-tbody` in `app.js` & `styles.css`.
  - Added `localStorage` persistence (`roost_quote_bag_v1`) via `saveQuoteBag()` / `loadInitialQuoteBag()` so the Quotation List survives page reloads.
  - Added **Copy Quote Link** (`#bag-copy-link-btn`) in `index.html` & `app.js` encoding items into `?q=category:threadIdx:styleIdx:sizeIdx:qty,...` and hydrating shared links on load.
- **2026-12-27 (Production GLR Pricing Formula & Meterage Table):**
  - Integrated `PRODUCT_CONFIG`, `FABRIC_RATES` (`210/300/400 TC` × `PLAIN / STRIPE 1CM / STRIPE 2CM` across `WHITE / LIGHT / MEDIUM / DARK`), `MTR_REQUIREMENT`, and `calculateProductRate()` (`baseCost = fabric + stitching + packaging`, `overhead = baseCost * 1.075`, `glr = Math.ceil(overhead / 0.95)`) into `app.js` for **Bedsheet** (`ONLY BEDSHEET`), **Pillow Cover** (`SINGLE PILLOW COVER`), and **Duvet Cover** (`DUVET COVER`) using `WHITE` shade by default.
  - Added `syncAvailableStyles()` so invalid TC/Style combos (e.g., `210 TC STRIPE 2CM`, `400 TC STRIPE 2CM`) are filtered dynamically. Updated `"From ₹..."` card labels in `index.html`.
- **2026-12-27 (Next.js Migration + Firebase Backend + `/admin` Portal):**
  - Migrated the entire static HTML/CSS/JS app into **Next.js 15 (App Router) + React 19 + TypeScript** (`src/app/`, `src/components/`, `src/lib/`, `public/assets/`) while preserving the exact UI, warm hospitality color palette, micro-animations, PDF export (`jspdf`), WhatsApp integration, and shareable quotation logic.
  - Connected Firebase project `roost-rate` (`roost-rate-web` app), initialized and deployed Firestore rules (`firestore.rules`), and seeded `config/fabricRates` and `config/adminAuth` (initial passcode: `ROOST2026`).
  - Built `/admin` (`src/app/admin/page.tsx`) with passcode login against Firebase `config/adminAuth`, live editor for the 7 `WHITE` fabric rates (`210 TC PLAIN` 193, `300 TC PLAIN` 233, `400 TC PLAIN` 289, `210 TC STRIPE 1CM` 177, `300 TC STRIPE 1CM` 235, `400 TC STRIPE 1CM` 295, `300 TC STRIPE 2CM` 239), real-time sync to `/` via `onSnapshot`, passcode management, and an immutable `priceHistory` audit trail. Removed obsolete root `index.html`, `styles.css`, and `app.js`.
- **2026-12-27 (Refined `/admin` Passcode Login UI):**
  - Removed internal Firestore collection/document references from `/admin` UI copy and upgraded the `/admin` login card with a centered lock badge, show/hide passcode toggle, and Roost Espresso `.btn-brand` submit styling.
- **2026-12-27 (Removed Load Sheet Defaults Button):**
  - Removed the **Load Sheet Defaults** button and `handleResetDefaults` from `src/app/admin/page.tsx`.
- **2026-12-27 (PDF Lead Capture Modal, Inquiries Tab & Image Compression):**
  - Compressed `white-bedsheet.jpg` (`15.8 MB` -> `266 KB`) and `stripe-bedsheet.jpg` (`19.0 MB` -> `212 KB`) in `public/assets/` and `assets/`.
  - Added a buyer details popup modal in `RoostCatalogApp.tsx` (Name / Property, Phone, City) triggered before single or combined PDF downloads, saving leads to Firestore `inquiries` (`saveInquiry`) and embedding `Prepared For` details into the generated PDF (`pdfExport.ts`).
  - Updated `firestore.rules` (deployed to `roost-rate`) and added an **Inquiries / Leads** tab in `src/app/admin/page.tsx` with clickable WhatsApp phone links.
- **2026-12-27 (Clearer Sampling / Tier Cost Breakdown Copy):**
  - Updated `calculateTier()` (`linenData.ts`) and `getTierProgressInfo()` (`RoostCatalogApp.tsx`) (`Sample Order · Free Shipping` badge, `Sampling Premium (+15%)` amber-highlighted line item, and `Add ₹... more for Wholesale Rate (saves 15% fee)` progress bar). Added `.adj-fee` / `.adj-discount` colors in `globals.css`.
- **2026-12-27 (User-Friendly PDF Modal & Downloading Animation):**
  - Updated the PDF lead modal in `RoostCatalogApp.tsx` with a clearer title (`To Download Quotation PDF, Enter Your Details`), PDF icon badge, live quote summary pill, and a 2-step downloading animation (`.btn-downloading` spinner + shimmer → `.btn-downloaded` green checkmark) in `globals.css`.
- **2026-12-27 (Lead Status Tracking & Discussion Notes in `/admin`):**
  - Added `status` (`new`, `followed_up`, `in_talk`, `closed_won`, `closed_lost`) and `adminNote` fields to `inquiries` in `ratesService.ts` and allowed `update` on `/inquiries/{inquiryId}` in `firestore.rules`.
  - Added color-coded status dropdowns, a status filter, and inline editable discussion note inputs with **Save** button (and Enter-to-save) in `src/app/admin/page.tsx`.
- **2026-12-27 (Wider Quotation Summary Box & WhatsApp Icon):**
  - Widened `.quote-totals-block` in `globals.css` (`minmax(430px, 490px)`) with `white-space: nowrap` on action buttons so **Download PDF**, **Copy Quote Link**, and **Talk to Agent with Full Quotation on WhatsApp** sit cleanly on single lines. Added the WhatsApp SVG icon and `.adj-fee`/`.adj-discount` coloring in `RoostCatalogApp.tsx`.
- **2026-12-27 (Email Lead Notifications via `/api/notify-lead`):**
  - Added Next.js API route `src/app/api/notify-lead/route.ts` using `nodemailer` (Hostinger SMTP `smtp.hostinger.com:465`, sender `roost@houseofowlet.com` → recipient `enquiry@houseofowlet.in` in `.env.local`) and wired `RoostCatalogApp.tsx` to fire an instant email alert whenever a buyer submits a quotation PDF lead.
- **2026-12-27 (Removed Hardcoded Default Passcode):**
  - Removed `DEFAULT_ADMIN_PASSCODE` from `src/lib/linenData.ts` and `src/lib/ratesService.ts` prior to deployment; `/admin` login now strictly verifies against the passcode stored in Firestore `config/adminAuth`.
- **2026-12-27 (50+ Custom Colors WhatsApp CTA):**
  - Added a `.custom-color-bar` below **Pure White** in `RoostCatalogApp.tsx` with multi-color swatch dots, *"We have 50+ colors — for more colors, talk to our team"*, and a WhatsApp pill button (`.color-wa-btn`) pre-filling the active product & spec.

- **2026-12-27 (Base Fabric Rates Excl. Transport, Multi-Shade Firestore Sync & Admin Quotation Desk):**
  - Updated `DEFAULT_FABRIC_RATES` in `src/lib/linenData.ts` to store base fabric rates excluding transport (`WHITE`, `LIGHT`, `MEDIUM`, `DARK`) and added `DEFAULT_TRANSPORT_PER_METER = 3`, `SHADE_KEYS`, and `transportPerMeter` parameter in `calculateProductRate`, `computeCatalogUnitRate`, and `getMinCatalogPrice` (`ratePerMtr = baseRatePerMtr + transportPerMeter`).
  - Updated `src/lib/ratesService.ts` (`subscribeToFabricRates`, `saveAllFabricRates`, `PriceHistoryEntry.shade`) and seeded Firestore `config/fabricRates` (`roost-rate`) with all 4 shades (`WHITE`, `LIGHT`, `MEDIUM`, `DARK`) plus `transportPerMeter: 3` (`400 TC STRIPE 1CM` has `WHITE` only).
  - Upgraded `/admin` **Fabric Rates & History** (`src/app/admin/page.tsx`) to edit all 4 shades (`WHITE`, `LIGHT`, `MEDIUM`, `DARK`) and transport (`₹/mtr`), preview live Super King GLR by shade, and track per-shade + transport changes in **Price Change History** with fabric & shade filters.
  - Added **Quotation Price** tab (`src/components/AdminQuotationPanel.tsx`) in `/admin` with a Live GLR Price Matrix across all products & shades and an Agent Direct Quotation Builder (PDF export, WhatsApp quote sharing, and direct Save as Lead).
- **2026-12-27 (Server-Side Admin Auth & Legacy Cleanup):**
  - Added HMAC-signed `HttpOnly` admin session cookies in `src/lib/adminSession.ts` and server-side API routes `/api/admin/auth`, `/api/admin/passcode`, `/api/admin/rates`, and `/api/admin/leads/[id]`.
  - Updated `src/app/admin/page.tsx` to authenticate and perform all rate, passcode, and lead mutations via the server API routes instead of `sessionStorage` or direct client writes.
  - Removed duplicate legacy root `assets/` folder and sample PDF (`index.html` and `styles.css` were already removed).
- **2026-12-27 (Colorful Modern Homepage Redesign):**
  - Added `Plus Jakarta Sans` display typography in `src/app/layout.tsx` and created scoped stylesheet `src/app/home-redesign.css` (leaving `/admin` untouched).
  - Redesigned `src/components/RoostCatalogApp.tsx` with a floating pill navbar, gradient Showcase Hero with 3 clickable live-price product collage cards + 3-color stat highlight band (`₹50K`, `50+ Colors`, `Free Ship`), numbered pastel category cards (`01`–`05`), elevated studio configurator, Sky Blue Quotation band, Blush Pink Terms & Conditions band (placed directly above the editorial banner), Warm Apricot editorial banner & vibrant Wholesale/Sampling cards, and modern dark footer.
- **2026-12-27 (Cohesive Botanical Forest + Terracotta Full-Bleed Redesign):**
  - Replaced the previous clashing rainbow pastel cards & floating pill header in `src/app/home-redesign.css` and `src/components/RoostCatalogApp.tsx` with a cohesive full-bleed alternating band design harmonized with `logo.png`: **Deep Forest (`#0c3b2b`)**, **Sage Mint (`#eaf4ee`)**, **Terracotta Coral (`#e06338`)**, **Linen Sand (`#f6efe6`)**, and **Mist Blue (`#edf3f7`)**.
  - Fixed header logo breathing room (`height: 54px` on full-width sticky header), fixed hero collage image aspect ratios (`16/9` + `16/10` pair), fixed selector bugs targeting real `.cost-box` (dark forest card) and `#add-quote-btn` (terracotta pill), upgraded **Thread Count** & **Style** to tactile clickable pill chips, and overrode legacy `globals.css` mobile `display: contents` / `order` rules so responsive stacking stays clean.
- **2026-12-27 (Phase 1 — Pricing & Formula Engine):**
  - Added `FormulaConfig`, `RoundingMode`, `DEFAULT_FORMULA_CONFIG`, and `applyRounding` to `src/lib/linenData.ts`; updated `calculateProductRate`, `computeCatalogUnitRate`, `getMinCatalogPrice`, and `calculateTier` to use live `FormulaConfig`.
  - Added Firestore `config/formulaConfig` sync (`subscribeToFormulaConfig`, `saveFormulaConfig`) in `src/lib/ratesService.ts`, protected API route `/api/admin/formula`, and validation rules in `firestore.rules`.
  - Added **Formula Engine** tab (`src/components/AdminFormulaPanel.tsx`) in `/admin` with editable stitching/packaging costs, overhead %, margin divisor, GST %, rounding mode, wholesale/sampling slabs, reset-to-defaults, and live step-by-step Formula Simulator.
  - Wired live `formulaConfig` into `/`, `/admin` (`Fabric Rates & History` preview + `Quotation Price`), and `src/lib/pdfExport.ts`.
- **2026-12-27 (Phase 2 — Product & Image Manager):**
  - Exported Firebase Storage (`storage = getStorage(app)`) in `src/lib/firebase.ts`.
  - Added `DynamicProduct`, `getDefaultDynamicCatalog`, `computeDynamicUnitRate`, and `getMinDynamicPrice` in `src/lib/linenData.ts`.
  - Created `src/lib/catalogService.ts` (`subscribeToCatalogProducts`, `saveCatalogProducts`, `uploadProductImage` with client-side JPEG compression via `<canvas>`) and protected route `POST /api/admin/catalog`.
  - Added **Products & Images** tab (`src/components/AdminCatalogPanel.tsx`) in `/admin` with full product CRUD, show/hide toggle, reorder arrows, Firebase Storage image upload + URL fallback, and variant/size editors.
  - Wired live `catalogProducts` into `src/components/RoostCatalogApp.tsx` (hero collage, tabs, configurator, URL share & localStorage bag restoration).
  - Updated `firestore.rules` for `config/catalogProducts`.
- **2026-12-27 (Phase 3 — Site Content, Branding & PDF Settings):**
  - Added `SiteSettings`, `SiteTermItem`, and `DEFAULT_SITE_SETTINGS` in `src/lib/linenData.ts`.
  - Created `src/lib/siteSettingsService.ts` (`config/siteSettings`), protected API route `POST /api/admin/settings`, and updated `firestore.rules`.
  - Added **Site & PDF** tab (`src/components/AdminSettingsPanel.tsx`) in `/admin` to edit hero headline/subtitle, editorial banner copy, WhatsApp number, PDF brand/tagline/GSTIN/footer note, and English Terms & Conditions clauses live.
  - Wired live `siteSettings` into `RoostCatalogApp.tsx`, `AdminQuotationPanel.tsx`, and `src/lib/pdfExport.ts`.
