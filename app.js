// Replace with your business WhatsApp number (country code + number, no '+' or spaces)
const WHATSAPP_NUMBER = "919999999999";

const TERMS_TRANSLATIONS = {
  hi: {
    title: "नियम एवं शर्तें",
    items: [
      {
        label: "न्यूनतम ऑर्डर मूल्य (MOV):",
        text: "₹50,000/- और उससे अधिक के ऑर्डर पर मानक थोक (होलसेल) दरें लागू होती हैं।"
      },
      {
        label: "बल्क ऑर्डर छूट:",
        text: "₹1,00,000/- और उससे अधिक के ऑर्डर पर अतिरिक्त 3% की छूट और ₹3,00,000/- और उससे अधिक के ऑर्डर पर अतिरिक्त 5% की छूट मिलती है।"
      },
      {
        label: "सैंपलिंग और छोटे ऑर्डर:",
        text: "सैंपल या ₹50,000/- से कम के ऑर्डर पर ग्राहक को 15% अतिरिक्त प्रीमियम देना होगा और शिपिंग हमारी (Roost) तरफ से मुफ्त होगी।"
      },
      {
        label: "थोक ऑर्डर शिपिंग:",
        text: "₹50,000/- और उससे अधिक के सभी ऑर्डर पर शिपिंग/ट्रांसपोर्ट का खर्च ग्राहक द्वारा वहन किया जाएगा।"
      },
      {
        label: "जीएसटी (GST):",
        text: "सभी उद्धृत कीमतें 5% GST के बिना हैं; अंतिम बिल पर 5% GST अतिरिक्त लागू होगा।"
      }
    ]
  },
  mr: {
    title: "अटी आणि शर्ती",
    items: [
      {
        label: "किमान ऑर्डर मूल्य (MOV):",
        text: "₹50,000/- आणि त्यावरील ऑर्डरवर मानक घाऊक दर लागू होतात."
      },
      {
        label: "मोठ्या ऑर्डरवर सूट:",
        text: "₹1,00,000/- आणि त्यावरील ऑर्डरवर अतिरिक्त 3% सूट आणि ₹3,00,000/- व त्यावरील ऑर्डरवर अतिरिक्त 5% सूट मिळेल."
      },
      {
        label: "सॅम्पलिंग व लहान ऑर्डर:",
        text: "सॅम्पलिंग किंवा ₹50,000/- पेक्षा कमी ऑर्डरसाठी ग्राहकाला 15% अतिरिक्त प्रीमियम द्यावा लागेल आणि शिपिंग खर्च आमच्याकडून (Roost) असेल."
      },
      {
        label: "घाऊक शिपिंग:",
        text: "₹50,000/- आणि त्यावरील ऑर्डरसाठी शिपिंगचा खर्च ग्राहकाने भरायचा आहे."
      },
      {
        label: "जीएसटी (GST):",
        text: "दर्शविलेल्या सर्व किमती 5% GST वगळून आहेत; अंतिम बिलावर 5% GST स्वतंत्र आकारला जाईल."
      }
    ]
  },
  bn: {
    title: "শর্তাবলী",
    items: [
      {
        label: "সর্বনিম্ন অর্ডার মূল্য (MOV):",
        text: "₹50,000/- বা তার বেশি মূল্যের অর্ডারে সাধারণ পাইকারি (হোলসেল) দর প্রযোজ্য।"
      },
      {
        label: "বাল্ক অর্ডার ছাড়:",
        text: "₹1,00,000/- বা তার বেশি অর্ডারে অতিরিক্ত 3% ছাড় এবং ₹3,00,000/- বা তার বেশি অর্ডারে অতিরিক্ত 5% ছাড় প্রযোজ্য।"
      },
      {
        label: "স্যাম্পলিং ও ছোট অর্ডার:",
        text: "স্যাম্পলিং বা ₹50,000/- এর কম অর্ডারের ক্ষেত্রে গ্রাহককে 15% অতিরিক্ত প্রিমিয়াম দিতে হবে এবং শিপিং খরচ আমাদের (Roost) থাকবে।"
      },
      {
        label: "পাইকারি শিপিং:",
        text: "₹50,000/- বা তার বেশি অর্ডারের ক্ষেত্রে শিপিং খরচ গ্রাহককে বহন করতে হবে।"
      },
      {
        label: "জিএসটি (GST):",
        text: "সমস্ত উদ্ধৃত মূল্য 5% GST ব্যতীত; চূড়ান্ত বিলে 5% GST অতিরিক্ত যোগ হবে।"
      }
    ]
  },
  kn: {
    title: "ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು",
    items: [
      {
        label: "ಕನಿಷ್ಠ ಆರ್ಡರ್ ಮೌಲ್ಯ (MOV):",
        text: "₹50,000/- ಮತ್ತು ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗಳಿಗೆ ಪ್ರಮಾಣಿತ ಹೋಲ್‌ಸೇಲ್ ದರಗಳು ಅನ್ವಯವಾಗುತ್ತವೆ."
      },
      {
        label: "ಬಲ್ಕ್ ಆರ್ಡರ್ ರಿಯಾಯಿತಿ:",
        text: "₹1,00,000/- ಮತ್ತು ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗಳಿಗೆ ಹೆಚ್ಚುವರಿ 3% ರಿಯಾಯಿತಿ ಮತ್ತು ₹3,00,000/- ಮತ್ತು ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗಳಿಗೆ ಹೆಚ್ಚುವರಿ 5% ರಿಯಾಯಿತಿ ಲಭ್ಯವಿದೆ."
      },
      {
        label: "ಸ್ಯಾಂಪ್ಲಿಂಗ್ ಮತ್ತು ಸಣ್ಣ ಆರ್ಡರ್‌ಗಳು:",
        text: "ಸ್ಯಾಂಪ್ಲಿಂಗ್ ಅಥವಾ ₹50,000/- ಕ್ಕಿಂತ ಕಡಿಮೆ ಆರ್ಡರ್‌ಗಳಿಗೆ ಗ್ರಾಹಕರು 15% ಹೆಚ್ಚುವರಿ ಪ್ರೀಮಿಯಂ ಪಾವತಿಸಬೇಕು ಮತ್ತು ಶಿಪ್ಪಿಂಗ್ ವೆಚ್ಚವನ್ನು ನಾವೇ (Roost) ಭರಿಸುತ್ತೇವೆ."
      },
      {
        label: "ಬಲ್ಕ್ ಶಿಪ್ಪಿಂಗ್:",
        text: "₹50,000/- ಮತ್ತು ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗಳಿಗೆ ಶಿಪ್ಪಿಂಗ್ ವೆಚ್ಚವನ್ನು ಗ್ರಾಹಕರೇ ಭರಿಸಬೇಕು."
      },
      {
        label: "ಜಿಎಸ್‌ಟಿ (GST):",
        text: "ಎಲ್ಲಾ ದರಗಳು 5% GST ಹೊರತುಪಡಿಸಿ ಇರುತ್ತವೆ; ಅಂತಿಮ ಬಿಲ್‌ನಲ್ಲಿ 5% GST ಹೆಚ್ಚುವರಿಯಾಗಿ ಸೇರಿಸಲಾಗುತ್ತದೆ."
      }
    ]
  },
  gu: {
    title: "નિયમો અને શરતો",
    items: [
      {
        label: "લઘુત્તમ ઓર્ડર મૂલ્ય (MOV):",
        text: "₹50,000/- અને તેથી વધુના ઓર્ડર પર પ્રમાણભૂત જથ્થાબંધ ભાવ લાગુ પડે છે."
      },
      {
        label: "બલ્ક ઓર્ડર ડિસ્કાઉન્ટ:",
        text: "₹1,00,000/- અને તેથી વધુના ઓર્ડર પર વધારાનું 3% ડિસ્કાઉન્ટ અને ₹3,00,000/- અને તેથી વધુના ઓર્ડર પર વધારાનું 5% ડિસ્કાઉન્ટ મળશે."
      },
      {
        label: "સેમ્પલિંગ અને નાના ઓર્ડર:",
        text: "સેમ્પલિંગ અથવા ₹50,000/- થી ઓછા ઓર્ડર માટે ગ્રાહકે 15% વધારાનું પ્રીમિયમ ચૂકવવું પડશે અને શિપિંગ અમારી (Roost) તરફથી રહેશે."
      },
      {
        label: "જથ્થાબંધ શિપિંગ:",
        text: "₹50,000/- અને તેથી વધુના ઓર્ડર માટે શિપિંગ ખર્ચ ગ્રાહકે ભોગવવાનો રહેશે."
      },
      {
        label: "જીએસટી (GST):",
        text: "બધા દર્શાવેલ ભાવ 5% GST સિવાયના છે; અંતિમ બિલમાં 5% GST અલગથી ઉમેરાશે."
      }
    ]
  },
  ta: {
    title: "விதிமுறைகள் மற்றும் நிபந்தனைகள்",
    items: [
      {
        label: "குறைந்தபட்ச ஆர்டர் மதிப்பு (MOV):",
        text: "₹50,000/- மற்றும் அதற்கு மேற்பட்ட ஆர்டர்களுக்கு நிலையான மொத்த விற்பனை விலை பொருந்தும்."
      },
      {
        label: "மொத்த ஆர்டர் தள்ளுபடி:",
        text: "₹1,00,000/- மற்றும் அதற்கு மேற்பட்ட ஆர்டர்களுக்கு கூடுதல் 3% தள்ளுபடியும், ₹3,00,000/- மற்றும் அதற்கு மேற்பட்ட ஆர்டர்களுக்கு கூடுதல் 5% தள்ளுபடியும் வழங்கப்படும்."
      },
      {
        label: "மாதிரி மற்றும் சிறிய ஆர்டர்கள்:",
        text: "மாதிரி அல்லது ₹50,000/-க்கு கீழ் உள்ள ஆர்டர்களுக்கு வாடிக்கையாளர் 15% கூடுதல் கட்டணம் செலுத்த வேண்டும்; ஷிப்பிங் கட்டணத்தை நாங்களே (Roost) ஏற்போம்."
      },
      {
        label: "மொத்த ஷிப்பிங்:",
        text: "₹50,000/- மற்றும் அதற்கு மேற்பட்ட ஆர்டர்களுக்கான ஷிப்பிங் கட்டணத்தை வாடிக்கையாளர் ஏற்க வேண்டும்."
      },
      {
        label: "ஜிஎஸ்டி (GST):",
        text: "குறிப்பிடப்பட்டுள்ள அனைத்து விலைகளும் 5% GST தவிர்த்தவை; இறுதி பில்லில் 5% GST சேர்க்கப்படும்."
      }
    ]
  }
};

const PRODUCT_CONFIG = {
  "ONLY BEDSHEET": { stitching: 18, packaging: 3 },
  "SINGLE PILLOW COVER": { stitching: 18, packaging: 1 },
  "DUVET COVER": { stitching: 105.5, packaging: 6 }
};

// Rates already include +3 transport per meter
const FABRIC_RATES = {
  "210 TC PLAIN":      { WHITE: 193, LIGHT: 201, MEDIUM: 205, DARK: 213 },
  "300 TC PLAIN":      { WHITE: 233, LIGHT: 243, MEDIUM: 249, DARK: 255 },
  "400 TC PLAIN":      { WHITE: 289, LIGHT: 299, MEDIUM: 305, DARK: 311 },
  "210 TC STRIPE 1CM": { WHITE: 177, LIGHT: 189, MEDIUM: 193, DARK: 201 },
  "300 TC STRIPE 1CM": { WHITE: 235, LIGHT: 245, MEDIUM: 251, DARK: 257 },
  "400 TC STRIPE 1CM": { WHITE: 295 }, // Only WHITE rate exists in sheet
  "300 TC STRIPE 2CM": { WHITE: 239, LIGHT: 249, MEDIUM: 253, DARK: 261 }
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
  'DUVET COVER (90" 108") SUPER QUEEN': 4.91
};

function calculateProductRate(product, threadCount, shade, size) {
  const { stitching, packaging } = PRODUCT_CONFIG[product];
  const mtr = MTR_REQUIREMENT[size];
  const ratePerMtr = FABRIC_RATES[threadCount]?.[shade];

  if (mtr == null || ratePerMtr == null) {
    return null;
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
    glr
  };
}

function computeCatalogUnitRate(cat, threadObj, styleObj, sizeObj) {
  if (cat.calcProduct) {
    const fabricKey = `${threadObj.code} ${styleObj.code}`;
    const res = calculateProductRate(cat.calcProduct, fabricKey, cat.shade || "WHITE", sizeObj.mtrKey);
    return res ? res.glr : 0;
  }
  return Math.round(sizeObj.basePrice * threadObj.multiplier * styleObj.multiplier);
}

const CATALOG = {
  bedsheet: {
    name: "Bedsheet",
    title: "Hotel Cotton Bedsheet",
    sku: "ROOST-BS-100",
    calcProduct: "ONLY BEDSHEET",
    shade: "WHITE",
    image: "assets/white-bedsheet.jpg",
    imageAlt: "Pure white plain 100% cotton hotel bedsheet",
    stitching: 'Heavy duty 4-sided 1" stitched with 100% cotton thread  ',
    threadLabel: "Thread Count",
    styleLabel: "Style",
    defaultQty: 1,
    threads: [
      { label: "210 TC (100% Cotton)", code: "210 TC" },
      { label: "300 TC (100% Cotton)", code: "300 TC" },
      { label: "400 TC (100% Cotton)", code: "400 TC" }
    ],
    styles: [
      {
        label: "Plain",
        code: "PLAIN",
        image: "assets/white-bedsheet.jpg",
        imageAlt: "Pure white plain 100% cotton hotel bedsheet"
      },
      {
        label: "1cm Satin Stripe",
        code: "STRIPE 1CM",
        image: "assets/stripe-bedsheet.jpg",
        imageAlt: "Pure white 1cm satin stripe 100% cotton hotel bedsheet"
      },
      {
        label: "2cm Satin Stripe",
        code: "STRIPE 2CM",
        image: "assets/stripe-bedsheet.jpg",
        imageAlt: "Pure white 2cm satin stripe 100% cotton hotel bedsheet"
      }
    ],
    sizes: [
      { name: "Super King", dims: '108" × 108"', mtrKey: 'SUPER KING (108" X 108")' },
      { name: "King", dims: '100" × 108"', mtrKey: 'KING (100" X 108")' },
      { name: "Super Queen", dims: '90" × 108"', mtrKey: 'SUPER QUEEN (90" X 108")' },
      { name: "Single Jumbo", dims: '60" × 90"', mtrKey: 'SINGLE JUMBO (60" X 90")' },
      { name: "Single Standard", dims: '54" × 90"', mtrKey: 'SINGLE STANDARD (54" X 90")' }
    ]
  },
  "pillow-cover": {
    name: "Pillow Cover",
    title: "Hotel Cotton Pillow Cover",
    sku: "ROOST-PC-200",
    calcProduct: "SINGLE PILLOW COVER",
    shade: "WHITE",
    image: "assets/pillow-cover.jpg",
    imageAlt: "Pure white 100% cotton hotel pillow covers",
    stitching: 'Heavy duty 4-sided 1" flange & envelope lock stitched with 100% cotton thread  ',
    threadLabel: "Thread Count",
    styleLabel: "Style",
    defaultQty: 200,
    threads: [
      { label: "210 TC (100% Cotton)", code: "210 TC" },
      { label: "300 TC (100% Cotton)", code: "300 TC" },
      { label: "400 TC (100% Cotton)", code: "400 TC" }
    ],
    styles: [
      { label: "Plain", code: "PLAIN" },
      { label: "1cm Satin Stripe", code: "STRIPE 1CM" },
      { label: "2cm Satin Stripe", code: "STRIPE 2CM" }
    ],
    sizes: [
      { name: "Standard", dims: '17" × 27"', mtrKey: 'PILLOW COVER (17" X 27")' },
      { name: "King (Without Border)", dims: '20" × 30"', mtrKey: 'PILLOW COVER (20" X 30") WITHOUT BORDER' },
      { name: "King (With Border)", dims: '20" × 30"', mtrKey: 'PILLOW COVER (20" X 30") WITH BORDER' }
    ]
  },
  "comforter-duvet": {
    name: "Comforter / Duvet",
    title: "Hotel Comforter / Duvet",
    sku: "ROOST-DV-300",
    image: "assets/duvet.jpg",
    imageAlt: "Pure white box-stitched hotel comforter duvet",
    stitching: 'Box-quilted baffle construction with 4-sided 1" reinforced piping using Vardhman / Pashupati cotton thread',
    threadLabel: "Filling GSM",
    styleLabel: "Shell Fabric",
    defaultQty: 40,
    threads: [
      { label: "200 GSM (All-Season)", multiplier: 1.0 },
      { label: "250 GSM (Medium Warmth)", multiplier: 1.15 },
      { label: "300 GSM (Winter Plush)", multiplier: 1.3 },
      { label: "400 GSM (Heavy Luxury)", multiplier: 1.5 }
    ],
    styles: [
      { label: "Plain 100% Cotton Shell", multiplier: 1.0 },
      { label: "1cm Satin Stripe Cotton Shell", multiplier: 1.1 }
    ],
    sizes: [
      { name: "Super King", dims: '108" × 108"', basePrice: 1850 },
      { name: "King", dims: '100" × 108"', basePrice: 1650 },
      { name: "Queen / S.Q", dims: '90" × 108"', basePrice: 1450 },
      { name: "Single", dims: '60" × 90"', basePrice: 950 }
    ]
  },
  "duvet-cover": {
    name: "Duvet Cover",
    title: "Hotel Cotton Duvet Cover",
    sku: "ROOST-DC-400",
    calcProduct: "DUVET COVER",
    shade: "WHITE",
    image: "assets/duvet-cover.jpg",
    imageAlt: "Pure white 100% cotton hotel duvet cover",
    stitching: 'Heavy duty 4-sided 1" stitched with corner ties & 100% cotton thread  ',
    threadLabel: "Thread Count",
    styleLabel: "Style",
    defaultQty: 50,
    threads: [
      { label: "210 TC (100% Cotton)", code: "210 TC" },
      { label: "300 TC (100% Cotton)", code: "300 TC" },
      { label: "400 TC (100% Cotton)", code: "400 TC" }
    ],
    styles: [
      { label: "Plain", code: "PLAIN" },
      { label: "1cm Satin Stripe", code: "STRIPE 1CM" },
      { label: "2cm Satin Stripe", code: "STRIPE 2CM" }
    ],
    sizes: [
      { name: "Single", dims: '60" × 90"', mtrKey: 'DUVET COVER (60" X 90") SINGLE' },
      { name: "Double", dims: '90" × 100"', mtrKey: 'DUVET COVER (90" X 100") DOUBLE' },
      { name: "Super Queen", dims: '90" × 108"', mtrKey: 'DUVET COVER (90" 108") SUPER QUEEN' }
    ]
  },
  pillow: {
    name: "Pillow",
    title: "Hotel Sleeping Pillow",
    sku: "ROOST-PL-500",
    image: "assets/pillow.jpg",
    imageAlt: "Pure white luxury hotel sleeping pillows",
    stitching: 'Double-needle 1" piped edge with 100% cotton shell & Vardhman / Pashupati thread',
    threadLabel: "Fill Weight",
    styleLabel: "Outer Shell",
    defaultQty: 100,
    threads: [
      { label: "700g (Soft / Standard)", multiplier: 1.0 },
      { label: "900g (Medium-Firm)", multiplier: 1.18 },
      { label: "1100g (Firm Luxury)", multiplier: 1.35 }
    ],
    styles: [
      { label: "Plain Cotton Percale", multiplier: 1.0 },
      { label: "1cm Satin Stripe Cotton", multiplier: 1.08 }
    ],
    sizes: [
      { name: "Standard", dims: '17" × 27"', basePrice: 320 },
      { name: "Queen", dims: '18" × 28"', basePrice: 380 },
      { name: "King", dims: '20" × 30"', basePrice: 450 }
    ]
  }
};

// State
let activeCategory = "bedsheet";
const quoteBag = [];

// DOM refs
const languageSelect = document.getElementById("language-select");
const regionalTitle = document.getElementById("regional-terms-title");
const regionalList = document.getElementById("terms-regional");

const categoryTabs = document.querySelectorAll(".cat-tab");
const productImage = document.getElementById("product-image");
const photoCategoryLabel = document.getElementById("photo-category-label");
const photoSizeLabel = document.getElementById("photo-size-label");
const photoSpecLabel = document.getElementById("photo-spec-label");

const formSkuTag = document.getElementById("form-sku-tag");
const formTitle = document.getElementById("form-title");
const specStitching = document.getElementById("spec-stitching");
const labelThread = document.getElementById("label-thread");
const labelStyle = document.getElementById("label-style");
const selectThread = document.getElementById("spec-thread");
const selectStyle = document.getElementById("spec-style");
const selectSize = document.getElementById("spec-size");
const inputQty = document.getElementById("spec-qty");
const qtyMinus = document.getElementById("qty-minus");
const qtyPlus = document.getElementById("qty-plus");
const presetBtns = document.querySelectorAll(".preset-btn");

const tierStatusBadge = document.getElementById("tier-status-badge");
const costUnit = document.getElementById("cost-unit");
const costQtyLabel = document.getElementById("cost-qty-label");
const costSubtotal = document.getElementById("cost-subtotal");
const costAdjustmentLabel = document.getElementById("cost-adjustment-label");
const costAdjustmentValue = document.getElementById("cost-adjustment-value");
const costGst = document.getElementById("cost-gst");
const costTotal = document.getElementById("cost-total");
const costShippingNote = document.getElementById("cost-shipping-note");
const tierProgressText = document.getElementById("tier-progress-text");
const tierProgressPct = document.getElementById("tier-progress-pct");
const tierProgressFill = document.getElementById("tier-progress-fill");
const whatsappBtn = document.getElementById("whatsapp-btn");
const addQuoteBtn = document.getElementById("add-quote-btn");
const singlePdfBtn = document.getElementById("single-pdf-btn");

const headerQuoteBtn = document.getElementById("header-quote-btn");
const headerTermsBtn = document.getElementById("header-terms-btn");
const headerQuoteCount = document.getElementById("header-quote-count");
const termsSidebar = document.getElementById("terms-sidebar");
const quoteSection = document.getElementById("quote-section");
const quoteEmpty = document.getElementById("quote-empty");
const quoteFilled = document.getElementById("quote-filled");
const quoteTbody = document.getElementById("quote-tbody");
const clearQuoteBtn = document.getElementById("clear-quote-btn");
const bagTierBadge = document.getElementById("bag-tier-badge");
const bagShippingNote = document.getElementById("bag-shipping-note");
const bagSubtotal = document.getElementById("bag-subtotal");
const bagAdjLabel = document.getElementById("bag-adj-label");
const bagAdjVal = document.getElementById("bag-adj-val");
const bagGst = document.getElementById("bag-gst");
const bagTotal = document.getElementById("bag-total");
const bagProgressText = document.getElementById("bag-progress-text");
const bagProgressPct = document.getElementById("bag-progress-pct");
const bagProgressFill = document.getElementById("bag-progress-fill");
const bagWhatsappBtn = document.getElementById("bag-whatsapp-btn");
const bagPdfBtn = document.getElementById("bag-pdf-btn");
const bagCopyLinkBtn = document.getElementById("bag-copy-link-btn");
const toastEl = document.getElementById("toast");

// Helpers
function formatINR(amount) {
  return "₹" + Math.round(amount).toLocaleString("en-IN");
}

function calculateTier(baseSubtotal) {
  if (baseSubtotal < 50000) {
    const adjustment = baseSubtotal * 0.15;
    return {
      badge: "Sampling (< ₹50,000)",
      badgeOutline: true,
      adjLabel: "Sampling Premium (+15%)",
      adjustment,
      adjustedSubtotal: baseSubtotal + adjustment,
      shipping: "Shipping will be on us (Free)"
    };
  }
  if (baseSubtotal >= 300000) {
    const adjustment = -(baseSubtotal * 0.05);
    return {
      badge: "Bulk Tier · 5% Off",
      badgeOutline: false,
      adjLabel: "Additional Bulk Discount (-5%)",
      adjustment,
      adjustedSubtotal: baseSubtotal + adjustment,
      shipping: "Shipping will be on customer"
    };
  }
  if (baseSubtotal >= 100000) {
    const adjustment = -(baseSubtotal * 0.03);
    return {
      badge: "Bulk Tier · 3% Off",
      badgeOutline: false,
      adjLabel: "Additional Bulk Discount (-3%)",
      adjustment,
      adjustedSubtotal: baseSubtotal + adjustment,
      shipping: "Shipping will be on customer"
    };
  }
  return {
    badge: "Wholesale MOV Met",
    badgeOutline: false,
    adjLabel: "Tier Adjustment",
    adjustment: 0,
    adjustedSubtotal: baseSubtotal,
    shipping: "Shipping will be on customer"
  };
}

let toastTimer = null;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2600);
}

// Render Regional Terms
function renderRegionalTerms(langKey) {
  const data = TERMS_TRANSLATIONS[langKey] || TERMS_TRANSLATIONS.hi;
  regionalTitle.textContent = data.title;
  regionalList.innerHTML = "";

  data.items.forEach((item) => {
    const li = document.createElement("li");
    const strong = document.createElement("strong");
    strong.textContent = item.label + " ";
    li.appendChild(strong);
    li.appendChild(document.createTextNode(item.text));
    regionalList.appendChild(li);
  });
}

function syncAvailableStyles(cat) {
  const prevStyleIdx = selectStyle.value;
  const threadObj = cat.threads[Number(selectThread.value) || 0];
  selectStyle.innerHTML = "";

  cat.styles.forEach((s, idx) => {
    if (cat.calcProduct) {
      const fabricKey = `${threadObj.code} ${s.code}`;
      if (FABRIC_RATES[fabricKey]?.[cat.shade || "WHITE"] == null) {
        return;
      }
    }
    const opt = document.createElement("option");
    opt.value = String(idx);
    opt.textContent = s.label;
    selectStyle.appendChild(opt);
  });

  const stillValid = [...selectStyle.options].some((o) => o.value === prevStyleIdx);
  selectStyle.value = stillValid ? prevStyleIdx : (selectStyle.options[0]?.value || "0");
}

// Populate Configurator for Active Category
function loadCategory(categoryKey) {
  activeCategory = categoryKey;
  const cat = CATALOG[categoryKey];

  categoryTabs.forEach((tab) => {
    const isActive = tab.dataset.category === categoryKey;
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
  });

  productImage.src = cat.image;
  productImage.alt = cat.imageAlt;
  photoCategoryLabel.textContent = cat.name;

  formSkuTag.textContent = cat.sku;
  formTitle.textContent = cat.title;
  specStitching.textContent = cat.stitching;
  labelThread.textContent = cat.threadLabel;
  labelStyle.textContent = cat.styleLabel;

  // Populate Thread / GSM select
  selectThread.innerHTML = "";
  cat.threads.forEach((t, idx) => {
    const opt = document.createElement("option");
    opt.value = String(idx);
    opt.textContent = t.label;
    selectThread.appendChild(opt);
  });
  selectThread.value = "0";

  // Populate Style select (filtered by valid FABRIC_RATES when applicable)
  syncAvailableStyles(cat);

  // Populate Size select
  selectSize.innerHTML = "";
  cat.sizes.forEach((sz, idx) => {
    const opt = document.createElement("option");
    opt.value = String(idx);
    opt.textContent = `${sz.name} (${sz.dims})`;
    selectSize.appendChild(opt);
  });
  selectSize.value = "0";

  inputQty.value = String(cat.defaultQty);

  updateConfiguratorCost();
}

function getCurrentSelection() {
  const cat = CATALOG[activeCategory];
  const threadObj = cat.threads[Number(selectThread.value) || 0];
  const styleObj = cat.styles[Number(selectStyle.value) || 0];
  const sizeObj = cat.sizes[Number(selectSize.value) || 0];
  const qty = Math.max(1, parseInt(inputQty.value, 10) || 1);

  const unitRate = computeCatalogUnitRate(cat, threadObj, styleObj, sizeObj);
  const baseSubtotal = unitRate * qty;
  const tier = calculateTier(baseSubtotal);
  const gst = tier.adjustedSubtotal * 0.05;
  const total = tier.adjustedSubtotal + gst;

  return {
    categoryKey: activeCategory,
    categoryName: cat.name,
    title: cat.title,
    threadLabel: threadObj.label,
    styleLabel: styleObj.label,
    sizeName: sizeObj.name,
    sizeDims: sizeObj.dims,
    qty,
    unitRate,
    baseSubtotal,
    tier,
    gst,
    total
  };
}

function triggerAnim(el, className) {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

function updateTierProgress(baseSubtotal, textEl, pctEl, fillEl) {
  if (!textEl || !pctEl || !fillEl) return;

  fillEl.classList.remove("tier-wholesale", "tier-bulk");

  if (baseSubtotal < 50000) {
    const pct = Math.min(99, Math.max(4, Math.round((baseSubtotal / 50000) * 100)));
    const remaining = Math.max(0, 50000 - baseSubtotal);
    textEl.textContent = `Add ${formatINR(remaining)} more for Wholesale MOV (avoid 15% premium)`;
    pctEl.textContent = `${pct}%`;
    fillEl.style.width = `${pct}%`;
  } else if (baseSubtotal < 100000) {
    const pct = Math.min(99, Math.max(15, Math.round((baseSubtotal / 100000) * 100)));
    const remaining = Math.max(0, 100000 - baseSubtotal);
    textEl.textContent = `Add ${formatINR(remaining)} more to unlock Additional 3% Off`;
    pctEl.textContent = `${pct}%`;
    fillEl.style.width = `${pct}%`;
    fillEl.classList.add("tier-wholesale");
  } else if (baseSubtotal < 300000) {
    const pct = Math.min(99, Math.max(33, Math.round((baseSubtotal / 300000) * 100)));
    const remaining = Math.max(0, 300000 - baseSubtotal);
    textEl.textContent = `Add ${formatINR(remaining)} more to unlock Additional 5% Off`;
    pctEl.textContent = `${pct}%`;
    fillEl.style.width = `${pct}%`;
    fillEl.classList.add("tier-bulk");
  } else {
    textEl.textContent = "Maximum 5% Bulk Discount Unlocked!";
    pctEl.textContent = "100%";
    fillEl.style.width = "100%";
    fillEl.classList.add("tier-bulk");
  }
}

function updateConfiguratorCost() {
  const sel = getCurrentSelection();
  const cat = CATALOG[activeCategory];
  const styleObj = cat.styles[Number(selectStyle.value) || 0];

  // Switch product photo when style provides a dedicated image (e.g. Plain vs 1cm Satin Stripe bedsheet)
  const targetImage = (styleObj && styleObj.image) || cat.image;
  const targetAlt = (styleObj && styleObj.imageAlt) || cat.imageAlt;
  if (!productImage.getAttribute("src") || productImage.getAttribute("src") !== targetImage) {
    productImage.src = targetImage;
    triggerAnim(productImage, "is-switching");
  }
  productImage.alt = targetAlt;
  productImage.classList.toggle("bed-shot", activeCategory === "bedsheet");

  // Update photo metadata strip
  photoSizeLabel.textContent = sel.sizeDims;
  const shortThread = sel.threadLabel.split(" (")[0];
  photoSpecLabel.textContent = `${shortThread} · ${sel.styleLabel}`;

  // Update active preset pill highlight
  presetBtns.forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.qty) === sel.qty);
  });

  // Update Cost Box
  tierStatusBadge.textContent = sel.tier.badge;
  tierStatusBadge.classList.toggle("outline", sel.tier.badgeOutline);

  costUnit.textContent = `${formatINR(sel.unitRate)} / pc`;
  costQtyLabel.textContent = String(sel.qty);
  costSubtotal.textContent = formatINR(sel.baseSubtotal);

  costAdjustmentLabel.textContent = sel.tier.adjLabel;
  if (sel.tier.adjustment > 0) {
    costAdjustmentValue.textContent = `+${formatINR(sel.tier.adjustment)}`;
  } else if (sel.tier.adjustment < 0) {
    costAdjustmentValue.textContent = `-${formatINR(Math.abs(sel.tier.adjustment))}`;
  } else {
    costAdjustmentValue.textContent = "₹0";
  }

  costGst.textContent = formatINR(sel.gst);
  costTotal.textContent = formatINR(sel.total);
  triggerAnim(costTotal, "is-updated");
  costShippingNote.textContent = sel.tier.shipping;
  updateTierProgress(sel.baseSubtotal, tierProgressText, tierProgressPct, tierProgressFill);

  // Update WhatsApp Direct Link
  const waMessage = [
    "Hello Roost Team, I would like to inquire about Pure White Hotel Linen:",
    "",
    `• Product: ${sel.title}`,
    `• Color: Pure White (100% Cotton)`,
    `• Spec: ${sel.threadLabel}`,
    `• Style: ${sel.styleLabel}`,
    `• Size: ${sel.sizeName} (${sel.sizeDims})`,
    `• Quantity: ${sel.qty} pcs`,
    `• Base Unit Rate: ${formatINR(sel.unitRate)}/pc`,
    `• Tier Applied: ${sel.tier.badge}`,
    `• Estimated Total (incl. 5% GST): ${formatINR(sel.total)}`,
    `• ${sel.tier.shipping}`,
    "",
    "Please share availability and dispatch timeline."
  ].join("\n");

  whatsappBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;
}

// Quotation Persistence & Shareable URL Helpers
const QUOTE_STORAGE_KEY = "roost_quote_bag_v1";

function resolveItemIndices(item) {
  const cat = CATALOG[item.categoryKey];
  if (!cat) return null;
  const threadIdx = Number.isInteger(item.threadIdx)
    ? item.threadIdx
    : Math.max(0, cat.threads.findIndex((t) => t.label === item.threadLabel));
  const styleIdx = Number.isInteger(item.styleIdx)
    ? item.styleIdx
    : Math.max(0, cat.styles.findIndex((s) => s.label === item.styleLabel));
  const sizeIdx = Number.isInteger(item.sizeIdx)
    ? item.sizeIdx
    : Math.max(0, cat.sizes.findIndex((sz) => sz.name === item.sizeName));
  return { threadIdx, styleIdx, sizeIdx };
}

function buildQuoteItem(catKey, threadIdx, styleIdx, sizeIdx, qty) {
  const cat = CATALOG[catKey];
  if (!cat) return null;
  const tIdx = Math.min(Math.max(0, Number(threadIdx) || 0), cat.threads.length - 1);
  const sIdx = Math.min(Math.max(0, Number(styleIdx) || 0), cat.styles.length - 1);
  const szIdx = Math.min(Math.max(0, Number(sizeIdx) || 0), cat.sizes.length - 1);
  const safeQty = Math.max(1, parseInt(qty, 10) || 1);

  const threadObj = cat.threads[tIdx];
  const styleObj = cat.styles[sIdx];
  const sizeObj = cat.sizes[szIdx];
  const unitRate = computeCatalogUnitRate(cat, threadObj, styleObj, sizeObj);

  return {
    categoryKey: catKey,
    categoryName: cat.name,
    threadIdx: tIdx,
    styleIdx: sIdx,
    sizeIdx: szIdx,
    threadLabel: threadObj.label,
    styleLabel: styleObj.label,
    sizeName: sizeObj.name,
    sizeDims: sizeObj.dims,
    qty: safeQty,
    unitRate
  };
}

function saveQuoteBag() {
  try {
    const compact = quoteBag.map((item) => {
      const idx = resolveItemIndices(item);
      return {
        c: item.categoryKey,
        t: idx ? idx.threadIdx : 0,
        s: idx ? idx.styleIdx : 0,
        z: idx ? idx.sizeIdx : 0,
        q: item.qty
      };
    });
    localStorage.setItem(QUOTE_STORAGE_KEY, JSON.stringify(compact));
  } catch (_) {
    // Ignore storage quota or sandbox restrictions
  }
}

function encodeShareQuery(items) {
  return items
    .map((item) => {
      const idx = resolveItemIndices(item);
      if (!idx) return null;
      return `${item.categoryKey}:${idx.threadIdx}:${idx.styleIdx}:${idx.sizeIdx}:${item.qty}`;
    })
    .filter(Boolean)
    .join(",");
}

function loadInitialQuoteBag() {
  const params = new URLSearchParams(window.location.search);
  const sharedParam = params.get("q");

  if (sharedParam) {
    const parsed = sharedParam
      .split(",")
      .map((chunk) => {
        const [catKey, t, s, z, q] = chunk.split(":");
        return buildQuoteItem(catKey, t, s, z, q);
      })
      .filter(Boolean);

    if (parsed.length > 0) {
      quoteBag.push(...parsed);
      saveQuoteBag();
      return { source: "shared", count: parsed.length };
    }
  }

  try {
    const raw = localStorage.getItem(QUOTE_STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (Array.isArray(saved)) {
        saved.forEach((entry) => {
          const item = buildQuoteItem(entry.c, entry.t, entry.s, entry.z, entry.q);
          if (item) quoteBag.push(item);
        });
        if (quoteBag.length > 0) {
          return { source: "storage", count: quoteBag.length };
        }
      }
    }
  } catch (_) {
    // Ignore corrupted storage
  }

  return null;
}

// Quotation Bag Logic
function renderQuoteBag() {
  headerQuoteCount.textContent = String(quoteBag.length);
  saveQuoteBag();

  if (quoteBag.length === 0) {
    quoteEmpty.hidden = false;
    quoteFilled.hidden = true;
    clearQuoteBtn.hidden = true;
    return;
  }

  quoteEmpty.hidden = true;
  quoteFilled.hidden = false;
  clearQuoteBtn.hidden = false;

  quoteTbody.innerHTML = "";
  let combinedBase = 0;

  quoteBag.forEach((item, index) => {
    const lineBase = item.unitRate * item.qty;
    combinedBase += lineBase;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${item.categoryName}</strong></td>
      <td>${item.threadLabel.split(" (")[0]} · ${item.styleLabel}</td>
      <td class="mono">${item.sizeName} (${item.sizeDims})</td>
      <td class="num">
        <div class="bag-qty-stepper">
          <button type="button" class="bag-qty-btn" data-action="dec" data-index="${index}" aria-label="Decrease ${item.categoryName} quantity">&minus;</button>
          <input type="number" class="bag-qty-input mono" data-index="${index}" value="${item.qty}" min="1" max="100000" aria-label="Quantity for ${item.categoryName}" />
          <button type="button" class="bag-qty-btn" data-action="inc" data-index="${index}" aria-label="Increase ${item.categoryName} quantity">+</button>
        </div>
      </td>
      <td class="num">${formatINR(item.unitRate)}</td>
      <td class="num"><strong>${formatINR(lineBase)}</strong></td>
      <td class="num"><button type="button" class="remove-item-btn" data-index="${index}">Remove</button></td>
    `;
    quoteTbody.appendChild(tr);
  });

  const tier = calculateTier(combinedBase);
  const gst = tier.adjustedSubtotal * 0.05;
  const grandTotal = tier.adjustedSubtotal + gst;

  bagTierBadge.textContent = tier.badge;
  bagTierBadge.classList.toggle("outline", tier.badgeOutline);
  bagShippingNote.textContent = tier.shipping;
  bagSubtotal.textContent = formatINR(combinedBase);
  bagAdjLabel.textContent = tier.adjLabel;

  if (tier.adjustment > 0) {
    bagAdjVal.textContent = `+${formatINR(tier.adjustment)}`;
  } else if (tier.adjustment < 0) {
    bagAdjVal.textContent = `-${formatINR(Math.abs(tier.adjustment))}`;
  } else {
    bagAdjVal.textContent = "₹0";
  }

  bagGst.textContent = formatINR(gst);
  bagTotal.textContent = formatINR(grandTotal);
  updateTierProgress(combinedBase, bagProgressText, bagProgressPct, bagProgressFill);

  const lines = quoteBag.map(
    (item, i) =>
      `${i + 1}. ${item.categoryName} | ${item.threadLabel.split(" (")[0]} | ${item.styleLabel} | ${item.sizeName} (${item.sizeDims}) × ${item.qty} pcs @ ${formatINR(item.unitRate)} = ${formatINR(item.unitRate * item.qty)}`
  );

  const bagMsg = [
    "Hello Roost Team, please confirm this Hotel Linen Quotation:",
    "",
    ...lines,
    "",
    `• Combined Base Subtotal: ${formatINR(combinedBase)}`,
    `• Tier Applied: ${tier.badge}`,
    `• Grand Estimated Total (incl. 5% GST): ${formatINR(grandTotal)}`,
    `• ${tier.shipping}`
  ].join("\n");

  bagWhatsappBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(bagMsg)}`;
}

// Event Listeners
languageSelect.addEventListener("change", (e) => {
  renderRegionalTerms(e.target.value);
});

categoryTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    loadCategory(tab.dataset.category);
    tab.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  });
});

selectThread.addEventListener("change", () => {
  syncAvailableStyles(CATALOG[activeCategory]);
  updateConfiguratorCost();
});
selectStyle.addEventListener("change", updateConfiguratorCost);
selectSize.addEventListener("change", updateConfiguratorCost);

inputQty.addEventListener("input", updateConfiguratorCost);
inputQty.addEventListener("blur", () => {
  if (!inputQty.value || parseInt(inputQty.value, 10) < 1) {
    inputQty.value = "1";
    updateConfiguratorCost();
  }
});

qtyMinus.addEventListener("click", () => {
  const current = parseInt(inputQty.value, 10) || 1;
  inputQty.value = String(Math.max(1, current - 1));
  updateConfiguratorCost();
});

qtyPlus.addEventListener("click", () => {
  const current = parseInt(inputQty.value, 10) || 1;
  inputQty.value = String(current + 1);
  updateConfiguratorCost();
});

presetBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    inputQty.value = btn.dataset.qty;
    updateConfiguratorCost();
  });
});

addQuoteBtn.addEventListener("click", () => {
  const sel = getCurrentSelection();
  const existing = quoteBag.find(
    (item) =>
      item.categoryKey === sel.categoryKey &&
      item.threadLabel === sel.threadLabel &&
      item.styleLabel === sel.styleLabel &&
      item.sizeName === sel.sizeName
  );

  if (existing) {
    existing.qty += sel.qty;
  } else {
    quoteBag.push({
      categoryKey: sel.categoryKey,
      categoryName: sel.categoryName,
      threadIdx: Number(selectThread.value) || 0,
      styleIdx: Number(selectStyle.value) || 0,
      sizeIdx: Number(selectSize.value) || 0,
      threadLabel: sel.threadLabel,
      styleLabel: sel.styleLabel,
      sizeName: sel.sizeName,
      sizeDims: sel.sizeDims,
      qty: sel.qty,
      unitRate: sel.unitRate
    });
  }

  renderQuoteBag();
  triggerAnim(headerQuoteCount, "is-bumped");
  showToast(`Added ${sel.qty} × ${sel.categoryName} (${sel.sizeName}) to quotation`);
});

quoteTbody.addEventListener("click", (e) => {
  const qtyBtn = e.target.closest(".bag-qty-btn");
  if (qtyBtn) {
    const idx = Number(qtyBtn.dataset.index);
    const item = quoteBag[idx];
    if (!item) return;
    if (qtyBtn.dataset.action === "dec") {
      item.qty = Math.max(1, item.qty - 1);
    } else {
      item.qty += 1;
    }
    renderQuoteBag();
    return;
  }

  const removeBtn = e.target.closest(".remove-item-btn");
  if (!removeBtn) return;
  const idx = Number(removeBtn.dataset.index);
  quoteBag.splice(idx, 1);
  renderQuoteBag();
});

quoteTbody.addEventListener("change", (e) => {
  const qtyInput = e.target.closest(".bag-qty-input");
  if (!qtyInput) return;
  const idx = Number(qtyInput.dataset.index);
  const item = quoteBag[idx];
  if (!item) return;
  item.qty = Math.max(1, parseInt(qtyInput.value, 10) || 1);
  renderQuoteBag();
});

clearQuoteBtn.addEventListener("click", () => {
  quoteBag.length = 0;
  renderQuoteBag();
  showToast("Quotation list cleared");
});

function formatPdfRs(amount) {
  return "Rs. " + Math.round(amount).toLocaleString("en-IN");
}

function sanitizePdfText(value) {
  return String(value || "")
    .replace(/₹/g, "Rs. ")
    .replace(/×/g, "x")
    .replace(/·/g, "-")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/″/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^\x20-\x7E]/g, "");
}

function buildQuoteStamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
}

function openPrintFallback(items, summary) {
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) {
    showToast("Popup blocked — please allow popups to save PDF");
    return;
  }
  const rows = items
    .map(
      (item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${item.categoryName}</strong></td>
        <td>${item.threadLabel.split(" (")[0]} · ${item.styleLabel}</td>
        <td>${item.sizeName} (${item.sizeDims})</td>
        <td style="text-align:right">${item.qty}</td>
        <td style="text-align:right">${formatINR(item.unitRate)}</td>
        <td style="text-align:right"><strong>${formatINR(item.unitRate * item.qty)}</strong></td>
      </tr>`
    )
    .join("");

  const adjSign = summary.tier.adjustment > 0 ? "+" : summary.tier.adjustment < 0 ? "-" : "";
  const adjDisplay = summary.tier.adjustment === 0 ? "₹0" : `${adjSign}${formatINR(Math.abs(summary.tier.adjustment))}`;

  win.document.write(`<!DOCTYPE html>
  <html><head><meta charset="UTF-8"><title>${summary.filename}</title>
  <style>
    body{font-family:Inter,Arial,sans-serif;color:#000;margin:36px;font-size:13px;line-height:1.5}
    .head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #000;padding-bottom:14px;margin-bottom:20px}
    .brand{font-size:22px;font-weight:700;letter-spacing:0.14em}
    .sub{font-size:11px;color:#555;margin-top:4px}
    .meta{text-align:right;font-size:12px;color:#333}
    table{width:100%;border-collapse:collapse;margin:16px 0 22px}
    th,td{border:1px solid #ddd;padding:9px 10px;text-align:left}
    th{background:#f5f5f5;font-size:11px;text-transform:uppercase;letter-spacing:0.05em}
    .totals{width:340px;margin-left:auto;border:1px solid #000;padding:14px 16px;background:#fafafa}
    .line{display:flex;justify-content:space-between;margin-bottom:6px}
    .grand{border-top:1px solid #000;padding-top:8px;margin-top:8px;font-weight:700;font-size:15px}
    .terms{margin-top:26px;padding-top:12px;border-top:1px solid #ddd;font-size:11.5px;color:#444}
  </style></head><body>
    <div class="head">
      <div>
        <div class="brand">ROOST</div>
        <div class="sub">HOTEL LUXURY BY HOUSE OF OWLET · PURE WHITE 100% COTTON</div>
      </div>
      <div class="meta">
        <div><strong>Quotation Ref:</strong> ${summary.ref}</div>
        <div><strong>Date:</strong> ${summary.dateStr}</div>
      </div>
    </div>
    <table>
      <thead><tr><th>#</th><th>Item</th><th>Specification</th><th>Size</th><th style="text-align:right">Qty</th><th style="text-align:right">Unit Rate</th><th style="text-align:right">Base Amount</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="totals">
      <div class="line"><span>Combined Base Subtotal</span><span>${formatINR(summary.baseSubtotal)}</span></div>
      <div class="line"><span>${summary.tier.adjLabel}</span><span>${adjDisplay}</span></div>
      <div class="line"><span>GST (+5%)</span><span>${formatINR(summary.gst)}</span></div>
      <div class="line grand"><span>Grand Total</span><span>${formatINR(summary.grandTotal)}</span></div>
      <div class="sub" style="margin-top:6px">${summary.tier.shipping}</div>
    </div>
    <div class="terms">
      <strong>Terms Summary:</strong> MOV ₹50,000/- · 3% Off ≥ ₹1,00,000/- · 5% Off ≥ ₹3,00,000/- (shipping on customer) · Sampling &lt; ₹50,000/-: +15% premium &amp; free shipping · 5% GST extra.
    </div>
    <script>window.onload=function(){window.print();};</script>
  </body></html>`);
  win.document.close();
}

function downloadQuotationPdf(items, modeLabel) {
  if (!items || items.length === 0) {
    showToast("Add at least one item to download a quotation PDF");
    return;
  }

  let baseSubtotal = 0;
  items.forEach((item) => {
    baseSubtotal += item.unitRate * item.qty;
  });

  const tier = calculateTier(baseSubtotal);
  const gst = tier.adjustedSubtotal * 0.05;
  const grandTotal = tier.adjustedSubtotal + gst;
  const stamp = buildQuoteStamp();
  const ref = `ROOST-QT-${stamp}`;
  const dateStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
  const filename = `${ref}.pdf`;

  const summary = { baseSubtotal, tier, gst, grandTotal, ref, dateStr, filename };

  if (!window.jspdf || !window.jspdf.jsPDF) {
    openPrintFallback(items, summary);
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentW = pageW - margin * 2;
  let y = 44;

  // Header (Left: Brand, Right: Quote Ref & Date)
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("ROOST", margin, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(80, 80, 80);
  doc.text("HOTEL LUXURY BY HOUSE OF OWLET", margin, y + 14);
  doc.setFontSize(8);
  doc.setTextColor(110, 110, 110);
  doc.text("Pure White 100% Cotton Hospitality Linen", margin, y + 25);

  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("WHOLESALE QUOTATION", pageW - margin, y, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(80, 80, 80);
  doc.text(`Ref: ${ref}`, pageW - margin, y + 14, { align: "right" });
  doc.text(`Date: ${dateStr}`, pageW - margin, y + 25, { align: "right" });

  y += 36;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.2);
  doc.line(margin, y, pageW - margin, y);
  y += 14;

  // Structured 2-row Metadata Card
  doc.setFillColor(250, 250, 250);
  doc.rect(margin, y, contentW, 40, "F");
  doc.setDrawColor(225, 225, 225);
  doc.setLineWidth(0.6);
  doc.rect(margin, y, contentW, 40);

  const metaLeftX = margin + 12;
  const metaRightX = pageW - margin - 12;
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.text(`Quote Type: ${sanitizePdfText(modeLabel)}`, metaLeftX, y + 15);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(70, 70, 70);
  doc.text("Color: Pure White (100% Cotton)", metaLeftX, y + 29);

  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.text(`Tier: ${sanitizePdfText(tier.badge)}`, metaRightX, y + 15, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setTextColor(70, 70, 70);
  doc.text(sanitizePdfText(tier.shipping), metaRightX, y + 29, { align: "right" });

  y += 54;

  // Table Header
  const cols = {
    num: margin + 8,
    item: margin + 28,
    spec: margin + 112,
    size: margin + 234,
    qty: margin + 374,
    rate: margin + 438,
    amt: pageW - margin - 8
  };

  doc.setFillColor(245, 245, 245);
  doc.rect(margin, y, contentW, 24, "F");
  doc.setDrawColor(210, 210, 210);
  doc.setLineWidth(0.6);
  doc.rect(margin, y, contentW, 24);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(60, 60, 60);
  const thY = y + 15;
  doc.text("#", cols.num, thY);
  doc.text("ITEM", cols.item, thY);
  doc.text("SPECIFICATION", cols.spec, thY);
  doc.text("SIZE", cols.size, thY);
  doc.text("QTY", cols.qty, thY, { align: "right" });
  doc.text("UNIT RATE", cols.rate, thY, { align: "right" });
  doc.text("BASE AMOUNT", cols.amt, thY, { align: "right" });
  y += 24;

  // Table Rows
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);

  items.forEach((item, idx) => {
    const specText = sanitizePdfText(`${item.threadLabel.split(" (")[0]} - ${item.styleLabel}`);
    const sizeText = sanitizePdfText(`${item.sizeName} (${item.sizeDims})`);
    const specLines = doc.splitTextToSize(specText, 114);
    const sizeLines = doc.splitTextToSize(sizeText, 114);
    const rowLines = Math.max(specLines.length, sizeLines.length, 1);
    const rowH = rowLines * 11 + 13;

    if (y + rowH > pageH - 170) {
      doc.addPage();
      y = 44;
    }

    doc.setDrawColor(230, 230, 230);
    doc.rect(margin, y, contentW, rowH);

    const textY = y + 15;
    doc.text(String(idx + 1), cols.num, textY);
    doc.setFont("helvetica", "bold");
    doc.text(sanitizePdfText(item.categoryName), cols.item, textY);
    doc.setFont("helvetica", "normal");
    doc.text(specLines, cols.spec, textY);
    doc.text(sizeLines, cols.size, textY);
    doc.text(String(item.qty), cols.qty, textY, { align: "right" });
    doc.text(formatPdfRs(item.unitRate), cols.rate, textY, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.text(formatPdfRs(item.unitRate * item.qty), cols.amt, textY, { align: "right" });
    doc.setFont("helvetica", "normal");

    y += rowH;
  });

  y += 18;
  if (y > pageH - 160) {
    doc.addPage();
    y = 44;
  }

  // Totals Box
  const boxW = 268;
  const boxX = pageW - margin - boxW;
  const boxH = 104;
  doc.setFillColor(250, 250, 250);
  doc.rect(boxX, y, boxW, boxH, "F");
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.9);
  doc.rect(boxX, y, boxW, boxH);

  const lx = boxX + 12;
  const rx = boxX + boxW - 12;
  let ty = y + 18;

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(40, 40, 40);
  doc.text("Base Subtotal", lx, ty);
  doc.text(formatPdfRs(baseSubtotal), rx, ty, { align: "right" });

  ty += 16;
  const adjPrefix = tier.adjustment > 0 ? "+" : tier.adjustment < 0 ? "-" : "";
  const adjStr = tier.adjustment === 0 ? "Rs. 0" : `${adjPrefix}${formatPdfRs(Math.abs(tier.adjustment))}`;
  doc.text(sanitizePdfText(tier.adjLabel), lx, ty);
  doc.text(adjStr, rx, ty, { align: "right" });

  ty += 16;
  doc.text("GST (+5%)", lx, ty);
  doc.text(formatPdfRs(gst), rx, ty, { align: "right" });

  ty += 10;
  doc.setDrawColor(200, 200, 200);
  doc.line(lx, ty, rx, ty);

  ty += 16;
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Grand Total (incl. 5% GST)", lx, ty);
  doc.text(formatPdfRs(grandTotal), rx, ty, { align: "right" });

  ty += 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(80, 80, 80);
  doc.text(sanitizePdfText(tier.shipping), lx, ty);

  // Footer Terms
  const footerY = y + boxH + 24;
  doc.setDrawColor(225, 225, 225);
  doc.setLineWidth(0.5);
  doc.line(margin, footerY, pageW - margin, footerY);
  doc.setFontSize(8);
  doc.setTextColor(90, 90, 90);
  const termsSummary = doc.splitTextToSize(
    "Terms Summary: MOV Rs. 50,000/- | Additional 3% Off >= Rs. 1,00,000/- | Additional 5% Off >= Rs. 3,00,000/- (shipping on customer). Sampling or orders below Rs. 50,000/- carry a 15% premium with shipping borne by Roost. All quoted rates exclude 5% GST until added above.",
    contentW
  );
  doc.text(termsSummary, margin, footerY + 14);

  doc.save(filename);
  showToast(`Downloaded ${filename}`);
}

singlePdfBtn.addEventListener("click", () => {
  const sel = getCurrentSelection();
  downloadQuotationPdf([sel], `Single Item (${sel.categoryName})`);
});

bagPdfBtn.addEventListener("click", () => {
  downloadQuotationPdf(quoteBag, `Combined Quotation (${quoteBag.length} items)`);
});

if (bagCopyLinkBtn) {
  bagCopyLinkBtn.addEventListener("click", () => {
    if (quoteBag.length === 0) {
      showToast("Add items to your quotation list first");
      return;
    }
    const baseUrl = window.location.href.split("?")[0].split("#")[0];
    const shareUrl = `${baseUrl}?q=${encodeShareQuery(quoteBag)}`;

    const finishCopy = () => {
      showToast("Shareable quote link copied!");
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(finishCopy).catch(() => {
        const ta = document.createElement("textarea");
        ta.value = shareUrl;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        finishCopy();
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
      finishCopy();
    }
  });
}

headerQuoteBtn.addEventListener("click", () => {
  quoteSection.scrollIntoView({ behavior: "smooth", block: "start" });
});

if (headerTermsBtn && termsSidebar) {
  headerTermsBtn.addEventListener("click", () => {
    termsSidebar.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

// Initialize on load (Hindi Terms + Bedsheet open by default)
renderRegionalTerms("hi");
loadCategory("bedsheet");
const initBagStatus = loadInitialQuoteBag();
renderQuoteBag();
if (initBagStatus && initBagStatus.source === "shared") {
  showToast(`Loaded shared quotation (${initBagStatus.count} items)`);
  setTimeout(() => {
    quoteSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 200);
}
