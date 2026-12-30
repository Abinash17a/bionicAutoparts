// src/lib/seo/topModelsData.ts

export interface TopModelSeoProfile {
  makeSlug: string;
  makeName: string;
  modelSlug: string;
  modelName: string;
  popularYears: string;
  engineOptions: string[];
  transmissionOptions: string[];
  interchangeNote: string;
}

export const TOP_US_MODELS: TopModelSeoProfile[] = [
  // Ford
  {
    makeSlug: 'ford',
    makeName: 'Ford',
    modelSlug: 'f-150',
    modelName: 'F-150',
    popularYears: '2011–2023',
    engineOptions: ['3.5L EcoBoost V6 (Gen 1 & Gen 2)', '5.0L Coyote V8', '2.7L EcoBoost V6', '3.3L / 3.5L Ti-VCT V6'],
    transmissionOptions: ['10R80 10-Speed Automatic (2WD & 4WD)', '6R80 6-Speed Automatic (2WD & 4WD)'],
    interchangeNote: 'F-150 3.5L EcoBoost Gen 1 (2011–2016) and Gen 2 (2017+) are not interchangeable; 10R80 bellhousings also differ between 2.7L, 3.5L, and 5.0L blocks.',
  },
  {
    makeSlug: 'ford',
    makeName: 'Ford',
    modelSlug: 'explorer',
    modelName: 'Explorer',
    popularYears: '2011–2023',
    engineOptions: ['3.5L Ti-VCT V6 (VIN 8)', '3.5L EcoBoost V6 (VIN T)', '2.3L EcoBoost I4', '3.0L EcoBoost V6'],
    transmissionOptions: ['6F50 / 6F55 6-Speed (FWD & AWD)', '10R60 10-Speed Automatic (2020+ RWD/AWD)'],
    interchangeNote: '2011–2019 Explorers use transverse FWD/AWD powertrains while 2020+ models switched to longitudinal RWD/AWD layouts.',
  },
  {
    makeSlug: 'ford',
    makeName: 'Ford',
    modelSlug: 'escape',
    modelName: 'Escape',
    popularYears: '2013–2022',
    engineOptions: ['1.5L EcoBoost I4', '1.6L EcoBoost I4', '2.0L EcoBoost I4', '2.5L Duratec I4'],
    transmissionOptions: ['6F35 6-Speed Automatic (FWD & AWD)', '8F35 8-Speed Automatic (2020+)'],
    interchangeNote: '2017–2019 1.5L EcoBoost engines require matching block revision and turbo oil-line routing verified by VIN.',
  },
  {
    makeSlug: 'ford',
    makeName: 'Ford',
    modelSlug: 'mustang',
    modelName: 'Mustang',
    popularYears: '2011–2023',
    engineOptions: ['5.0L Coyote V8 (Gen 1/2/3)', '2.3L EcoBoost I4', '3.7L Cyclone V6'],
    transmissionOptions: ['10R80 10-Speed Automatic', '6R80 6-Speed Automatic', 'MT-82 6-Speed Manual'],
    interchangeNote: 'Mustang 5.0L Coyote Gen 1 (2011–2014), Gen 2 (2015–2017), and Gen 3 (2018+) differ in cam timing, compression, and direct/port injection.',
  },
  // Chevrolet
  {
    makeSlug: 'chevrolet',
    makeName: 'Chevrolet',
    modelSlug: 'silverado-1500',
    modelName: 'Silverado 1500',
    popularYears: '2007–2023',
    engineOptions: ['5.3L EcoTec3 V8 (L83 / L84)', '5.3L Vortec V8 (LC9 / LMG)', '6.2L V8 (L86 / L87)', '4.3L EcoTec3 V6 (LV3)'],
    transmissionOptions: ['6L80 6-Speed Automatic (2WD & 4WD)', '8L90 8-Speed Automatic', '10L80 10-Speed Automatic'],
    interchangeNote: 'Verify AFM vs. DFM (2019+) and VIN 8th digit (C, R, J, L) plus 2WD vs. 4WD output shafts before ordering.',
  },
  {
    makeSlug: 'chevrolet',
    makeName: 'Chevrolet',
    modelSlug: 'equinox',
    modelName: 'Equinox',
    popularYears: '2010–2023',
    engineOptions: ['2.4L Ecotec I4 (LEA / LAF)', '1.5L Turbo I4 (LYX)', '2.0L Turbo I4 (LTG)', '3.6L V6'],
    transmissionOptions: ['6T45 / 6T40 6-Speed Automatic (FWD & AWD)', '9T50 9-Speed Automatic'],
    interchangeNote: '2010–2017 2.4L LAF (gas) vs. LEA (flex-fuel) engines differ in high-pressure fuel pump and injector calibration.',
  },
  {
    makeSlug: 'chevrolet',
    makeName: 'Chevrolet',
    modelSlug: 'tahoe',
    modelName: 'Tahoe',
    popularYears: '2007–2023',
    engineOptions: ['5.3L V8 (L83 / L84 / LMG / LC9)', '6.2L V8 (L86 / L87)'],
    transmissionOptions: ['6L80 6-Speed Automatic', '10L80 10-Speed Automatic (2018+ / 2021+)'],
    interchangeNote: 'Tahoe 5.3L engines share GM full-size truck architecture; we match aluminum vs. iron block and AFM/DFM specs via VIN.',
  },
  {
    makeSlug: 'chevrolet',
    makeName: 'Chevrolet',
    modelSlug: 'malibu',
    modelName: 'Malibu',
    popularYears: '2013–2023',
    engineOptions: ['1.5L Turbo I4 (LFV)', '2.5L Ecotec I4 (LCV / LKW)', '2.0L Turbo I4 (LTG)'],
    transmissionOptions: ['6T40 / 6T45 6-Speed Automatic', 'VT40 CVT (2019+ 1.5T)', '9T50 9-Speed (2.0T)'],
    interchangeNote: '2016–2018 Malibu 1.5T used the 6T40 6-speed automatic, while 2019+ switched to the VT40 CVT—confirmed via VIN.',
  },
  // Toyota
  {
    makeSlug: 'toyota',
    makeName: 'Toyota',
    modelSlug: 'camry',
    modelName: 'Camry',
    popularYears: '2007–2023',
    engineOptions: ['2.5L 4-Cyl (2AR-FE / A25A-FKS)', '3.5L V6 (2GR-FE / 2GR-FKS)', '2.4L 4-Cyl (2AZ-FE)'],
    transmissionOptions: ['U760E 6-Speed Automatic', 'UA80E 8-Speed Automatic (2018+)', 'U660E 6-Speed (V6)'],
    interchangeNote: 'Toyota Camry 2.5L switched from 2AR-FE (2010–2017) to A25A-FKS Dynamic Force (2018+) along with the UA80E 8-speed.',
  },
  {
    makeSlug: 'toyota',
    makeName: 'Toyota',
    modelSlug: 'rav4',
    modelName: 'RAV4',
    popularYears: '2009–2023',
    engineOptions: ['2.5L 4-Cyl (2AR-FE / A25A-FKS)', '3.5L V6 (2GR-FE)', '2.5L Hybrid (A25A-FXS)'],
    transmissionOptions: ['U760E / U760F 6-Speed (FWD & AWD)', 'UA80E / UA80F 8-Speed (2019+)'],
    interchangeNote: 'RAV4 AWD (F-suffix) and FWD (E-suffix) transmissions use different transfer-case outputs; share your VIN for exact match.',
  },
  {
    makeSlug: 'toyota',
    makeName: 'Toyota',
    modelSlug: 'corolla',
    modelName: 'Corolla',
    popularYears: '2009–2023',
    engineOptions: ['1.8L 4-Cyl (2ZR-FE / 2ZR-FAE)', '2.0L Dynamic Force (M20A-FKS)'],
    transmissionOptions: ['K313 CVT Automatic', 'K120 Direct-Shift CVT (2020+)', 'U341E 4-Speed Automatic'],
    interchangeNote: '2014–2019 Corolla 1.8L LE Eco uses Valvematic (2ZR-FAE) while standard trims use 2ZR-FE—verify via VIN.',
  },
  {
    makeSlug: 'toyota',
    makeName: 'Toyota',
    modelSlug: 'tacoma',
    modelName: 'Tacoma',
    popularYears: '2005–2023',
    engineOptions: ['3.5L V6 (2GR-FKS)', '4.0L V6 (1GR-FE)', '2.7L 4-Cyl (2TR-FE)'],
    transmissionOptions: ['AC60E / AC60F 6-Speed Automatic', 'A750E / A750F 5-Speed Automatic', 'RC62F 6-Speed Manual'],
    interchangeNote: '2nd-gen Tacoma (2005–2015) uses the 4.0L 1GR-FE + A750, while 3rd-gen (2016–2023) uses 3.5L 2GR-FKS + AC60.',
  },
  {
    makeSlug: 'toyota',
    makeName: 'Toyota',
    modelSlug: '4runner',
    modelName: '4Runner',
    popularYears: '2005–2023',
    engineOptions: ['4.0L V6 (1GR-FE Dual VVT-i & Single VVT-i)', '4.7L V8 (2UZ-FE)'],
    transmissionOptions: ['A750E (2WD) / A750F (4WD) 5-Speed Automatic'],
    interchangeNote: '2010+ 5th-gen 4Runner 4.0L engines use Dual VVT-i (270 hp) and do not interchange with 2003–2009 Single VVT-i blocks.',
  },
  // Honda
  {
    makeSlug: 'honda',
    makeName: 'Honda',
    modelSlug: 'accord',
    modelName: 'Accord',
    popularYears: '2008–2023',
    engineOptions: ['1.5L Turbo (L15BE)', '2.4L Earth Dreams (K24W1)', '2.0L Turbo (K20C4)', '3.5L V6 (J35Y1 / J35Z2)'],
    transmissionOptions: ['LL-CVT / M3WC CVT', '10-Speed Automatic (2.0T)', '6-Speed Automatic (V6)'],
    interchangeNote: 'Honda Accord 2.4L K24W1 (2013–2017) requires matching CVT vs. 6-speed manual crank flange and emissions spec.',
  },
  {
    makeSlug: 'honda',
    makeName: 'Honda',
    modelSlug: 'civic',
    modelName: 'Civic',
    popularYears: '2012–2023',
    engineOptions: ['1.5L Turbo (L15B7)', '2.0L i-VTEC (K20C2)', '1.8L i-VTEC (R18Z1)'],
    transmissionOptions: ['LL-CVT / M3WC CVT (1.5T & 2.0L)', '5-Speed Automatic (2012–2013)'],
    interchangeNote: '10th-gen Civic (2016–2021) 1.5T and 2.0L CVT units use different torque ratings and bellhousing bolt patterns.',
  },
  {
    makeSlug: 'honda',
    makeName: 'Honda',
    modelSlug: 'cr-v',
    modelName: 'CR-V',
    popularYears: '2010–2023',
    engineOptions: ['1.5L Turbo (L15BE)', '2.4L Earth Dreams (K24W9)', '2.4L i-VTEC (K24Z6 / K24Z7)'],
    transmissionOptions: ['M3WC / G2AA CVT (FWD & AWD)', '5-Speed Automatic (2010–2014)'],
    interchangeNote: 'CR-V AWD vs. FWD CVT cases are distinct; we verify your VIN and transfer-assembly bolt pattern prior to dispatch.',
  },
  {
    makeSlug: 'honda',
    makeName: 'Honda',
    modelSlug: 'pilot',
    modelName: 'Pilot',
    popularYears: '2009–2022',
    engineOptions: ['3.5L V6 Earth Dreams (J35Y6)', '3.5L V6 VCM (J35Z4)'],
    transmissionOptions: ['6-Speed Automatic (2016–2020 LX/EX)', 'ZF 9HP 9-Speed Automatic (Touring/Elite/2021+)'],
    interchangeNote: '2016–2022 Honda Pilots came with either the Honda 6-speed or ZF 9-speed automatic depending on trim—always match via VIN.',
  },
  // Nissan
  {
    makeSlug: 'nissan',
    makeName: 'Nissan',
    modelSlug: 'altima',
    modelName: 'Altima',
    popularYears: '2007–2023',
    engineOptions: ['2.5L 4-Cyl (QR25DE / PR25DD)', '3.5L V6 (VQ35DE)', '2.0L VC-Turbo'],
    transmissionOptions: ['Jatco JF011E CVT (2007–2012)', 'Jatco JF016E / RE0F10D CVT (2013–2018)', 'RE0F10J CVT (2019+ FWD/AWD)'],
    interchangeNote: 'Nissan Altima CVTs must match exact Jatco model (JF011E vs. JF016E) and whether the unit has an external oil cooler.',
  },
  {
    makeSlug: 'nissan',
    makeName: 'Nissan',
    modelSlug: 'rogue',
    modelName: 'Rogue',
    popularYears: '2008–2023',
    engineOptions: ['2.5L 4-Cyl (QR25DE / PR25DD)', '1.5L VC-Turbo (2022+)'],
    transmissionOptions: ['Jatco JF011E CVT (2008–2013)', 'Jatco JF016E CVT (2014–2020 FWD & AWD)'],
    interchangeNote: 'Rogue AWD and FWD CVT transmissions use different differential housings—provide your VIN for guaranteed fit.',
  },
  {
    makeSlug: 'nissan',
    makeName: 'Nissan',
    modelSlug: 'sentra',
    modelName: 'Sentra',
    popularYears: '2013–2023',
    engineOptions: ['1.8L 4-Cyl (MRA8DE)', '2.0L 4-Cyl (MR20DD)', '1.6L Turbo (MR16DDT)'],
    transmissionOptions: ['Jatco JF015E / RE0F11A CVT (2013–2019)', 'RE0F10D / JF016E CVT (2020+)'],
    interchangeNote: '2013–2019 Sentra 1.8L uses the compact JF015E CVT with a 2-speed sub-planetary gearset—match by VIN and tag code.',
  },
  // Jeep
  {
    makeSlug: 'jeep',
    makeName: 'Jeep',
    modelSlug: 'grand-cherokee',
    modelName: 'Grand Cherokee',
    popularYears: '2011–2023',
    engineOptions: ['3.6L Pentastar V6 (ERB / ERC)', '5.7L HEMI V8 (EZH)', '3.0L EcoDiesel V6'],
    transmissionOptions: ['845RE / 850RE 8-Speed Automatic (3.6L)', '8HP70 8-Speed Automatic (5.7L)', 'W5A580 5-Speed (2011–2013)'],
    interchangeNote: '2016+ Grand Cherokee 3.6L Pentastar engines added Engine Stop-Start (ESS) and revised cylinder heads—not interchangeable with 2011–2015.',
  },
  {
    makeSlug: 'jeep',
    makeName: 'Jeep',
    modelSlug: 'wrangler',
    modelName: 'Wrangler',
    popularYears: '2007–2023',
    engineOptions: ['3.6L Pentastar V6 (JK 2012–2018 & JL 2018+)', '2.0L Turbo I4 (JL)', '3.8L V6 (2007–2011)'],
    transmissionOptions: ['W5A580 5-Speed Automatic (JK)', '850RE 8-Speed Automatic (JL)', 'NSG370 / AL6 6-Speed Manual'],
    interchangeNote: 'JK Wrangler (2012–2018) and JL Wrangler (2018+) 3.6L engines have different intake, cooling, and ESS/eTorque hardware.',
  },
  // Dodge
  {
    makeSlug: 'dodge',
    makeName: 'Dodge',
    modelSlug: 'charger',
    modelName: 'Charger',
    popularYears: '2011–2023',
    engineOptions: ['3.6L Pentastar V6', '5.7L HEMI V8', '6.4L 392 HEMI V8'],
    transmissionOptions: ['845RE / 850RE 8-Speed (V6)', '8HP70 8-Speed (5.7L / 6.4L)', 'W5A580 5-Speed (2011–2014)'],
    interchangeNote: 'Verify RWD vs. AWD transmission tailhousing and 3.6L oil-cooler/sensor revisions via your 17-digit VIN.',
  },
  {
    makeSlug: 'dodge',
    makeName: 'Dodge',
    modelSlug: 'grand-caravan',
    modelName: 'Grand Caravan',
    popularYears: '2011–2020',
    engineOptions: ['3.6L Pentastar V6 (ERB)'],
    transmissionOptions: ['62TE 6-Speed Automatic'],
    interchangeNote: '2011–2020 Grand Caravan uses the transverse 3.6L Pentastar paired with the 62TE 6-speed transaxle.',
  },
  // Ram
  {
    makeSlug: 'ram',
    makeName: 'Ram',
    modelSlug: 'ram-1500',
    modelName: 'Ram 1500',
    popularYears: '2011–2023',
    engineOptions: ['5.7L HEMI V8 (Standard & eTorque)', '3.6L Pentastar V6', '3.0L EcoDiesel V6'],
    transmissionOptions: ['8HP70 / 8HP75 8-Speed Automatic (5.7L)', '845RE / 850RE 8-Speed (3.6L)', '65RFE 6-Speed'],
    interchangeNote: '2019+ DT-body Ram 1500 vs. DS Classic models use different engine mounts and eTorque vs. standard accessory drives.',
  },
  // GMC
  {
    makeSlug: 'gmc',
    makeName: 'GMC',
    modelSlug: 'sierra-1500',
    modelName: 'Sierra 1500',
    popularYears: '2007–2023',
    engineOptions: ['5.3L EcoTec3 V8 (L83 / L84)', '6.2L V8 (L86 / L87)', '3.0L Duramax Diesel (LM2 / LZ0)'],
    transmissionOptions: ['6L80 6-Speed Automatic', '8L90 8-Speed Automatic', '10L80 10-Speed Automatic'],
    interchangeNote: 'Match your Sierra 1500 RPO engine/transmission code (L83 vs. L84, 6L80 vs. 8L90 vs. 10L80) via VIN.',
  },
  // Hyundai & Kia
  {
    makeSlug: 'hyundai',
    makeName: 'Hyundai',
    modelSlug: 'sonata',
    modelName: 'Sonata',
    popularYears: '2011–2023',
    engineOptions: ['2.4L Theta II GDI (VIN C / F)', '2.0L Turbo GDI', '2.5L Smartstream (2020+)', '1.6L Turbo'],
    transmissionOptions: ['A6MF1 / A6MF2 6-Speed Automatic', '8-Speed Automatic (2020+)'],
    interchangeNote: 'Hyundai Sonata 2.4L Theta II engines vary by VIN 8th digit and 2011–2014 vs. 2015–2019 oil pan/sensor revisions.',
  },
  {
    makeSlug: 'hyundai',
    makeName: 'Hyundai',
    modelSlug: 'santa-fe',
    modelName: 'Santa Fe',
    popularYears: '2013–2023',
    engineOptions: ['2.4L Theta II GDI', '2.0L Turbo GDI', '3.3L Lambda V6', '2.5L Smartstream'],
    transmissionOptions: ['A6MF1 / A6LF2 6-Speed Automatic (FWD & AWD)', '8-Speed Automatic / 8-Speed DCT'],
    interchangeNote: 'Santa Fe Sport (2.4L / 2.0T) and 3-row Santa Fe (3.3L V6) use different transmissions and AWD transfer cases.',
  },
  {
    makeSlug: 'kia',
    makeName: 'Kia',
    modelSlug: 'sorento',
    modelName: 'Sorento',
    popularYears: '2011–2023',
    engineOptions: ['2.4L Theta II GDI', '3.3L V6 GDI', '2.0L Turbo', '2.5L Smartstream'],
    transmissionOptions: ['A6MF1 / A6LF2 6-Speed Automatic (FWD & AWD)', '8-Speed Automatic'],
    interchangeNote: 'Verify 2.4L GDI vs. MPI (2011–2013) and AWD vs. FWD transaxle spline match using your 17-digit VIN.',
  },
  // Subaru
  {
    makeSlug: 'subaru',
    makeName: 'Subaru',
    modelSlug: 'outback',
    modelName: 'Outback',
    popularYears: '2010–2023',
    engineOptions: ['2.5L Boxer (FB25 / EJ253)', '2.4L Turbo Boxer (FA24)', '3.6L Flat-6 (EZ36D)'],
    transmissionOptions: ['TR580 Lineartronic CVT (2.5L)', 'TR690 High-Torque CVT (2.4T / 3.6R)'],
    interchangeNote: '2013+ Outback 2.5L switched from timing-belt EJ253 to timing-chain FB25; TR580 CVT tag codes must match exact year.',
  },
];

export function getTopModelBySlugs(makeSlug: string, modelSlug: string): TopModelSeoProfile | undefined {
  const mk = makeSlug.toLowerCase();
  const md = modelSlug.toLowerCase();
  return TOP_US_MODELS.find((m) => m.makeSlug === mk && m.modelSlug === md);
}

export function getTopModelsForMake(makeSlug: string): TopModelSeoProfile[] {
  const mk = makeSlug.toLowerCase();
  return TOP_US_MODELS.filter((m) => m.makeSlug === mk);
}
