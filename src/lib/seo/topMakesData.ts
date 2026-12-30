// src/lib/seo/topMakesData.ts

export interface TopMakeSeoProfile {
  slug: string;
  name: string;
  popularModels: string[];
  popularEngines: string[];
  popularTransmissions: string[];
  fitmentTip: string;
}

export const TOP_US_MAKES: TopMakeSeoProfile[] = [
  {
    slug: 'ford',
    name: 'Ford',
    popularModels: ['F-150', 'Explorer', 'Escape', 'Mustang', 'Edge', 'Expedition', 'Fusion', 'F-250 Super Duty'],
    popularEngines: ['3.5L EcoBoost V6', '5.0L Coyote V8', '2.7L EcoBoost V6', '2.0L EcoBoost I4', '3.5L Ti-VCT V6', '6.7L Power Stroke Diesel'],
    popularTransmissions: ['10R80 10-Speed Automatic', '6R80 6-Speed Automatic', '6F35 6-Speed Automatic', '6R140 TorqShift', '8F35 8-Speed Automatic'],
    fitmentTip: 'Ford engines and transmissions frequently change mid-year by plant build date and VIN 8th digit. Share your 17-digit VIN so we match exact Hollander interchange and bellhousing/sensor revisions.',
  },
  {
    slug: 'chevrolet',
    name: 'Chevrolet',
    popularModels: ['Silverado 1500', 'Equinox', 'Tahoe', 'Suburban', 'Malibu', 'Traverse', 'Camaro', 'Colorado'],
    popularEngines: ['5.3L EcoTec3 / Vortec V8 (L83 / L84 / LC9)', '6.2L V8 (L86 / L87)', '3.6L V6 (LGX / LLT)', '1.5L Turbo I4', '2.4L Ecotec I4', '6.6L Duramax Diesel'],
    popularTransmissions: ['6L80 / 6L90 6-Speed Automatic', '8L90 8-Speed Automatic', '10L80 10-Speed Automatic', '6T40 / 6T45 6-Speed', '4L60E / 4L80E'],
    fitmentTip: 'GM Active Fuel Management (AFM/DFM) and RPO transmission codes (found on the glovebox sticker or decoded via VIN) determine exact compatibility across Chevrolet trucks and SUVs.',
  },
  {
    slug: 'toyota',
    name: 'Toyota',
    popularModels: ['Camry', 'RAV4', 'Corolla', 'Tacoma', 'Highlander', '4Runner', 'Tundra', 'Sienna'],
    popularEngines: ['2.5L 4-Cyl (2AR-FE / A25A-FKS)', '3.5L V6 (2GR-FE / 2GR-FKS)', '1.8L 4-Cyl (2ZR-FE)', '4.0L V6 (1GR-FE)', '5.7L V8 (3UR-FE)'],
    popularTransmissions: ['U660E / U760E 6-Speed Automatic', 'UA80E 8-Speed Automatic', 'AB60E / AB60F 6-Speed', 'K313 / K114 CVT', 'A750E / A750F 5-Speed'],
    fitmentTip: 'Toyota Japan-built (J-VIN) and US-built models can use different wiring harnesses and emissions sensors. We verify your VIN to ensure a drop-in OEM match.',
  },
  {
    slug: 'honda',
    name: 'Honda',
    popularModels: ['Accord', 'Civic', 'CR-V', 'Pilot', 'Odyssey', 'HR-V', 'Ridgeline', 'Fit'],
    popularEngines: ['1.5L Turbo (L15B7 / L15BE)', '2.4L i-VTEC (K24W / K24Z)', '3.5L V6 (J35Y / J35Z)', '2.0L i-VTEC (K20C2 / R20A)'],
    popularTransmissions: ['LL-CVT / M3WC CVT', 'ZF 9HP 9-Speed Automatic', '10-Speed Automatic (10AT)', '6-Speed Automatic (BYBA / B97A)'],
    fitmentTip: 'Honda K-series and J-series engines vary by VCM (Variable Cylinder Management) and California vs. Federal emissions specs—always confirm via VIN.',
  },
  {
    slug: 'nissan',
    name: 'Nissan',
    popularModels: ['Altima', 'Rogue', 'Sentra', 'Pathfinder', 'Frontier', 'Murano', 'Maxima', 'Titan'],
    popularEngines: ['2.5L 4-Cyl (QR25DE / PR25DD)', '3.5L V6 (VQ35DE / VQ35DD)', '2.0L 4-Cyl (MR20DD)', '4.0L V6 (VQ40DE)', '5.6L V8 (VK56VD)'],
    popularTransmissions: ['Jatco JF011E / JF016E / JF017E CVT', 'RE5R05A 5-Speed Automatic', 'RE7R01A 7-Speed Automatic', '9-Speed Automatic (JR913E)'],
    fitmentTip: 'Nissan Jatco CVT units require exact AWD vs. FWD case matching and TCM calibration verification. We match every transmission by VIN and OEM tag code.',
  },
  {
    slug: 'jeep',
    name: 'Jeep',
    popularModels: ['Grand Cherokee', 'Wrangler', 'Cherokee', 'Compass', 'Gladiator', 'Renegade', 'Patriot'],
    popularEngines: ['3.6L Pentastar V6', '5.7L HEMI V8', '2.0L Turbo I4', '2.4L Tigershark I4', '3.8L / 4.0L Inline-6'],
    popularTransmissions: ['845RE / 850RE 8-Speed Automatic', 'ZF 948TE 9-Speed Automatic', 'W5A580 5-Speed', '62TE / 42RLE Automatic'],
    fitmentTip: 'Jeep Pentastar 3.6L engines changed significantly in 2016+ (upgrade/ESS version) and differ between longitudinal (Wrangler/Grand Cherokee) and transverse layouts.',
  },
  {
    slug: 'dodge',
    name: 'Dodge',
    popularModels: ['Charger', 'Challenger', 'Durango', 'Grand Caravan', 'Journey', 'Hornet', 'Dakota'],
    popularEngines: ['3.6L Pentastar V6', '5.7L HEMI V8', '6.4L 392 HEMI V8', '2.4L 4-Cyl', '6.2L Supercharged HEMI'],
    popularTransmissions: ['8HP70 / 845RE 8-Speed Automatic', '62TE 6-Speed Automatic', 'NAG1 (W5A580) 5-Speed', '41TE / 42RLE'],
    fitmentTip: 'Dodge RWD vs. AWD transmission tailshafts and HEMI MDS (Multi-Displacement System) hardware must match your factory build sheet.',
  },
  {
    slug: 'ram',
    name: 'Ram',
    popularModels: ['Ram 1500', 'Ram 2500', 'Ram 3500', 'ProMaster 1500/2500', 'Ram 1500 Classic'],
    popularEngines: ['5.7L HEMI V8 (eTorque & Non-eTorque)', '3.6L Pentastar V6', '6.7L Cummins Turbo Diesel', '6.4L HEMI V8', '3.0L EcoDiesel V6'],
    popularTransmissions: ['8HP70 / 8HP75 8-Speed Automatic', '68RFE 6-Speed Automatic', 'Aisin AS69RC', '66RFE / 65RFE'],
    fitmentTip: 'Ram 1500 5.7L HEMI engines differ between eTorque and standard alternator setups, and 2WD vs. 4WD transmissions require exact transfer-case bolt patterns.',
  },
  {
    slug: 'gmc',
    name: 'GMC',
    popularModels: ['Sierra 1500', 'Terrain', 'Acadia', 'Yukon', 'Yukon XL', 'Canyon', 'Savana'],
    popularEngines: ['5.3L EcoTec3 V8', '6.2L V8', '3.6L V6', '1.5L / 2.0L Turbo I4', '3.0L Duramax Diesel', '6.6L Duramax V8'],
    popularTransmissions: ['6L80 / 6L90 6-Speed', '8L90 8-Speed', '10L80 / 10L1000 10-Speed', '9T45 / 9T50 9-Speed'],
    fitmentTip: 'GMC shares GM powertrain platforms with Chevrolet, but trim-specific cooling, axle ratios, and AFM/DFM configurations are verified by your VIN.',
  },
  {
    slug: 'hyundai',
    name: 'Hyundai',
    popularModels: ['Elantra', 'Sonata', 'Tucson', 'Santa Fe', 'Palisade', 'Kona', 'Accent'],
    popularEngines: ['2.4L Theta II GDI', '2.0L Nu / Theta Turbo', '2.5L Smartstream I4', '3.3L / 3.8L Lambda V6', '1.6L Gamma Turbo'],
    popularTransmissions: ['A6GF1 / A6MF1 6-Speed Automatic', '8-Speed Automatic (A8LF1)', '7-Speed DCT', 'IVT (Smartstream CVT)'],
    fitmentTip: 'Hyundai GDI vs. MPI cylinder heads and timing configurations vary closely by model year and VIN 8th digit—we match exact OEM long-blocks.',
  },
  {
    slug: 'kia',
    name: 'Kia',
    popularModels: ['Optima / K5', 'Sorento', 'Sportage', 'Forte', 'Soul', 'Telluride', 'Sedona / Carnival'],
    popularEngines: ['2.4L GDI I4', '2.0L Nu / Turbo I4', '1.6L GDI / Turbo', '3.3L / 3.8L V6', '2.5L Smartstream'],
    popularTransmissions: ['6-Speed Automatic (A6MF1/A6GF1)', '8-Speed Automatic', '7-Speed / 8-Speed DCT', 'IVT CVT'],
    fitmentTip: 'Kia and Hyundai share core engine families, yet accessory brackets, oil pans, and ECU sensors can differ—we confirm exact Kia OEM interchange.',
  },
  {
    slug: 'subaru',
    name: 'Subaru',
    popularModels: ['Outback', 'Forester', 'Crosstrek', 'Impreza', 'Legacy', 'WRX', 'Ascent'],
    popularEngines: ['2.5L Boxer (FB25 / EJ253)', '2.0L Boxer (FB20)', '2.4L Turbo Boxer (FA24)', '3.6L Flat-6 (EZ36D)'],
    popularTransmissions: ['TR580 Lineartronic CVT', 'TR690 High-Torque CVT', '4EAT / 5EAT Automatic', '6-Speed Manual'],
    fitmentTip: 'Subaru Lineartronic CVT units (TR580 vs. TR690) must match final-drive gear ratios and transmission ID codes stamped on the bellhousing.',
  },
  {
    slug: 'bmw',
    name: 'BMW',
    popularModels: ['3 Series (328i/330i/335i)', '5 Series (528i/535i/540i)', 'X3', 'X5', 'X1', '4 Series', '7 Series'],
    popularEngines: ['N20 / N26 2.0L Turbo', 'B46 / B48 2.0L Turbo', 'N55 / B58 3.0L Inline-6 Turbo', 'N63 4.4L Twin-Turbo V8'],
    popularTransmissions: ['ZF 8HP45 / 8HP50 / 8HP70 8-Speed', 'ZF 6HP19 / 6HP21 6-Speed', 'GA8G45AW Aisin 8-Speed'],
    fitmentTip: 'BMW N20 (Federal) vs. N26 (SULEV) engines and xDrive vs. RWD transmissions require strict VIN verification before shipment.',
  },
  {
    slug: 'mercedes-benz',
    name: 'Mercedes-Benz',
    popularModels: ['C-Class (C300)', 'E-Class (E350)', 'GLE / ML350', 'GLC300', 'GLS / GL450', 'S-Class', 'Sprinter'],
    popularEngines: ['M274 / M264 2.0L Turbo', 'M276 3.5L / 3.0L Biturbo V6', 'M272 3.5L V6', 'M278 4.7L Biturbo V8', 'OM642 3.0L Diesel'],
    popularTransmissions: ['7G-Tronic / 7G-Tronic Plus (722.9)', '9G-Tronic (725.0)', '722.6 5-Speed Automatic'],
    fitmentTip: 'Mercedes-Benz 4MATIC vs. RWD transmission cases and ISM/conductor-plate revisions are matched directly against your 17-digit VIN.',
  },
  {
    slug: 'audi',
    name: 'Audi',
    popularModels: ['A4', 'Q5', 'Q7', 'A6', 'A3', 'Q3', 'A5', 'S4'],
    popularEngines: ['2.0T TFSI (CAEB / CPMB / CYMC)', '3.0T Supercharged V6 (CTUB / CREC)', '3.0T Turbo V6 (EA839)', '4.0T V8'],
    popularTransmissions: ['ZF 8HP55A / 8HP65A Tiptronic', 'DL501 / DL382 S-Tronic Dual-Clutch', 'DQ250 / DQ381 DSG'],
    fitmentTip: 'Audi 4-letter engine codes (e.g. CAEB vs. CPMB flex-fuel) and Quattro gearbox codes are verified via VIN to guarantee exact plug-and-play fit.',
  },
  {
    slug: 'volkswagen',
    name: 'Volkswagen',
    popularModels: ['Jetta', 'Tiguan', 'Passat', 'Atlas', 'Golf / GTI', 'Taos', 'Beetle'],
    popularEngines: ['2.0T TSI (EA888 Gen 1/2/3)', '1.4T / 1.5T TSI', '1.8T TSI', '3.6L VR6', '2.5L 5-Cyl'],
    popularTransmissions: ['09G Aisin 6-Speed Automatic', '09P / AQ450 8-Speed Automatic', 'DQ250 / DQ381 6/7-Speed DSG'],
    fitmentTip: 'VW engine and transmission codes (stamped on the timing cover and trunk build sticker) are cross-checked with your VIN for exact emissions and mount fitment.',
  },
  {
    slug: 'lexus',
    name: 'Lexus',
    popularModels: ['RX 350', 'ES 350', 'IS 250 / IS 350', 'NX 200t / 300', 'GX 460', 'GS 350', 'LS 460'],
    popularEngines: ['3.5L V6 (2GR-FE / 2GR-FKS / 2GR-FSE)', '2.0L Turbo (8AR-FTS)', '4.6L V8 (1UR-FE / 1UR-FSE)', '2.5L V6 (4GR-FSE)'],
    popularTransmissions: ['U660E / U660F 6-Speed', 'UA80E / UA80F 8-Speed', 'AA80E / AA81E 8-Speed RWD', 'A760E / A760H 6-Speed'],
    fitmentTip: 'Lexus AWD vs. FWD/RWD transaxles and hybrid eCVT assemblies are sourced from low-mileage donor vehicles and verified via VIN.',
  },
  {
    slug: 'acura',
    name: 'Acura',
    popularModels: ['MDX', 'RDX', 'TLX', 'TL', 'ILX', 'TSX', 'Integra'],
    popularEngines: ['3.5L V6 (J35Y5 / J35Y6 / J35Z)', '2.0L Turbo (K20C4)', '2.4L i-VTEC (K24W7 / K24Z3)', '3.7L V6 (J37A)'],
    popularTransmissions: ['ZF 9HP 9-Speed Automatic', '10-Speed Automatic (10AT)', '8-Speed DCT', '6-Speed Automatic (SH-AWD & FWD)'],
    fitmentTip: 'Acura SH-AWD vs. FWD transmission housings and V6 cylinder-deactivation heads differ by trim; we match every unit to your VIN.',
  },
  {
    slug: 'cadillac',
    name: 'Cadillac',
    popularModels: ['Escalade', 'XT5', 'CTS', 'ATS', 'SRX', 'XT4', 'CT5'],
    popularEngines: ['6.2L V8 (L86 / L87 / L94)', '3.6L V6 (LFX / LGX / LLT)', '2.0L Turbo (LTG / LSY)', '4.6L Northstar V8'],
    popularTransmissions: ['6L80 6-Speed', '8L45 / 8L90 8-Speed', '10L80 10-Speed', 'AF50-8 / 9T65'],
    fitmentTip: 'Cadillac RWD, AWD, and 4WD powertrains use GM RPO codes to distinguish torque converters and transfer cases—verified on every quote.',
  },
  {
    slug: 'chrysler',
    name: 'Chrysler',
    popularModels: ['Pacifica', '300', 'Town & Country', '200', 'Voyager', 'PT Cruiser'],
    popularEngines: ['3.6L Pentastar V6', '5.7L HEMI V8', '2.4L Tigershark I4', '3.8L / 4.0L V6'],
    popularTransmissions: ['948TE 9-Speed Automatic', '845RE / 8HP70 8-Speed', '62TE 6-Speed Automatic', '41TE 4-Speed'],
    fitmentTip: 'Chrysler 3.6L Pentastar engines differ between front-wheel-drive minivan (Pacifica/Town & Country) and rear-wheel-drive (300) blocks.',
  },
];

export const TOP_US_MAKES_BY_SLUG: Record<string, TopMakeSeoProfile> = Object.fromEntries(
  TOP_US_MAKES.map((m) => [m.slug, m])
);

export function getTopMakeBySlug(slug: string): TopMakeSeoProfile | undefined {
  return TOP_US_MAKES_BY_SLUG[slug.toLowerCase()];
}

export const MAKE_HUB_ELIGIBLE_CATEGORIES = new Set(['used-engines', 'used-transmissions']);
