1. Core Calculation Pipeline (Used by All 3 Products)

Every product (Only Bedsheet, Single Pillow Cover, and Duvet Cover) follows the exact same 4-step formula:
Meter Requirement (mtrRequirement)
Looks up the selected Size in the BEDSHEET FABRIC REQUIREMENT table (Column B: FABRIC IN MTR (PLAIN)).
(Note: In the current sheet, the formula always pulls from the Plain column, even if a Stripe thread count is selected.)
Fabric Cost (fabricCost)

$$\text{Fabric Cost} = \text{Meter Requirement} \times (\text{Actual Fabric Rate} + 3)$$
Looks up the Thread Count (row) and Shade / W/L/M/D (column) in FABRIC RATE.
Adds 3 per meter for transport (RATE + TRANSPORT (@3 PER MTR)).
Overhead (overhead)

$$\text{Base Cost} = \text{Fabric Cost} + \text{Stitching} + \text{Packaging}$$

$$\text{Overhead} = \text{Base Cost} + (\text{Base Cost} \times 7.5%) = \text{Base Cost} \times 1.075$$
GLR / Final Rate (glr)

$$\text{GLR} = \lceil \text{Overhead} \div 0.95 \rceil$$
Uses ROUNDUP(Overhead / 0.95) (rounds up to the next whole integer, equivalent to a 5% margin on the final rate).
Note: Rates exclude GST, and packaging is institutional LD type.
2. Product-Specific Fixed Costs & Current Sheet Examples
Product	Stitching	Packaging	Example Inputs	Example Output
Only Bedsheet	18	3	210 TC STRIPE 1CM, LIGHT, KING (100" X 108")	Mtr: 2.64 → Fabric: 498.96 → Overhead: 558.957 → GLR: 589
Single Pillow Cover	18	1	400 TC PLAIN, LIGHT, PILLOW COVER (20" X 30") WITHOUT BORDER	Mtr: 0.4 → Fabric: 119.6 → Overhead: 148.995 → GLR: 157
Duvet Cover	105.5	6	300 TC PLAIN, DARK, DUVET COVER (90" 108") SUPER QUEEN	Mtr: 4.91 → Fabric: 1252.05 → Overhead: 1465.81625 → GLR: 1543
3. Lookup Data TablesA. Fabric Rates (FABRIC RATE tab)

The sheet uses Actual Rate + 3 (transport) for all calculations:
Thread Count (TC)	WHITE (+3)	LIGHT (+3)	MEDIUM (+3)	DARK (+3)
210 TC PLAIN	193 (190+3)	201 (198+3)	205 (202+3)	213 (210+3)
300 TC PLAIN	233 (230+3)	243 (240+3)	249 (246+3)	255 (252+3)
400 TC PLAIN	289 (286+3)	299 (296+3)	305 (302+3)	311 (308+3)
210 TC STRIPE 1CM	177 (174+3)	189 (186+3)	193 (190+3)	201 (198+3)
300 TC STRIPE 1CM	235 (232+3)	245 (242+3)	251 (248+3)	257 (254+3)
400 TC STRIPE 1CM	295 (292+3)	—	—	—
300 TC STRIPE 2CM	239 (236+3)	249 (246+3)	253 (250+3)	261 (258+3)
B. Meter Requirements (BEDSHEET FABRIC REQUIREMENT tab)
Size	Fabric in Mtr (Plain) (Used by sheet)	Fabric in Mtr (210 TC Stripe)
SUPER KING (108" X 108")	2.85	2.85
KING (100" X 108")	2.64	2.64
SUPER QUEEN (90" X 108")	2.38	2.38
SINGLE JUMBO (60" X 90")	1.29	1.48
SINGLE STANDARD (54" X 90")	1.19	1.19
PILLOW COVER (17" X 27")	0.37	0.37
PILLOW COVER (20" X 30") WITHOUT BORDER	0.40	0.40
PILLOW COVER (20" X 30") WITH BORDER	0.50	0.50
DUVET COVER (60" X 90") SINGLE	2.75	3.31
DUVET COVER (90" X 100") DOUBLE	4.45	4.91
DUVET COVER (90" 108") SUPER QUEEN	4.91	4.91
4. Ready-to-Use JavaScript Logic for Your Webpage

You can drop this directly into your frontend code:
JavaScript
const PRODUCT_CONFIG = {
  "ONLY BEDSHEET": { stitching: 18, packaging: 3 },
  "SINGLE PILLOW COVER": { stitching: 18, packaging: 1 },
  "DUVET COVER": { stitching: 105.5, packaging: 6 },
};

// Rates already include +3 transport per meter
const FABRIC_RATES = {
  "210 TC PLAIN":       { WHITE: 193, LIGHT: 201, MEDIUM: 205, DARK: 213 },
  "300 TC PLAIN":       { WHITE: 233, LIGHT: 243, MEDIUM: 249, DARK: 255 },
  "400 TC PLAIN":       { WHITE: 289, LIGHT: 299, MEDIUM: 305, DARK: 311 },
  "210 TC STRIPE 1CM":  { WHITE: 177, LIGHT: 189, MEDIUM: 193, DARK: 201 },
  "300 TC STRIPE 1CM":  { WHITE: 235, LIGHT: 245, MEDIUM: 251, DARK: 257 },
  "400 TC STRIPE 1CM":  { WHITE: 295 }, // Only WHITE rate exists in sheet
  "300 TC STRIPE 2CM":  { WHITE: 239, LIGHT: 249, MEDIUM: 253, DARK: 261 },
};

const MTR_REQUIREMENT = {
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

function calculateProductRate(product, threadCount, shade, size) {
  const { stitching, packaging } = PRODUCT_CONFIG[product];
  const mtr = MTR_REQUIREMENT[size];
  const ratePerMtr = FABRIC_RATES[threadCount]?.[shade];

  if (mtr == null || ratePerMtr == null) {
    return null; // Invalid combination (e.g., 400 TC STRIPE 1CM in DARK)
  }

  const fabric = mtr * ratePerMtr;
  const baseCost = fabric + stitching + packaging;
  const overhead = baseCost * 1.075; // +7.5%
  const glr = Math.ceil(overhead / 0.95); // ROUNDUP(overhead / 0.95)

  return {
    mtrRequirement: mtr,
    fabric: Number(fabric.toFixed(2)),
    stitching,
    packaging,
    overhead: Number(overhead.toFixed(5)),
    glr,
  };
}