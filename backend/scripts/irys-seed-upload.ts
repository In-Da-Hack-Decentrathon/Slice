/**
 * Bulk upload test documents to Irys devnet — one set per asset type.
 * Run: bun run scripts/irys-seed-upload.ts
 *
 * Outputs a TypeScript constant REAL_IRYS_TX that can be pasted into kz-data.ts.
 * Files < 100 KiB are free on devnet.
 */
import { Uploader } from "@irys/upload";
import { Solana } from "@irys/upload-solana";
import { readFileSync, writeFileSync } from "fs";

// Document templates per asset type (same as kz-data.ts DOC_TEMPLATES)
const DOC_TEMPLATES: Record<string, { key: string; name: string; mime: string; content: string }[]> = {
  apartment: [
    { key: "doc_deed_0", name: "title_deed.pdf", mime: "text/plain", content: "[MOCK] Title Deed — Apartment\nOwner: Test User\nAddress: Almaty, Bostandyk district\nCadastral number: 01:234:567:890\nRegistered: 2025-01-15\nArea: 95 m²\n\nThis document certifies ownership of the residential property." },
    { key: "doc_floor_plan_0", name: "floor_plan.pdf", mime: "text/plain", content: "[MOCK] Floor Plan — Apartment\nRooms: 3\nTotal area: 95 m²\nLiving area: 68 m²\nKitchen: 15 m²\nBathrooms: 2\nBalcony: 6 m²\nFloor: 7 of 12\n\nScale 1:100" },
    { key: "doc_cadastral_0", name: "cadastral_extract.pdf", mime: "text/plain", content: "[MOCK] Cadastral Extract\nCadastral number: 01:234:567:890\nCategory: Residential\nPermitted use: Apartment building\nArea: 95 m²\nCadastral value: 45,000,000 KZT\nLast updated: 2025-03-01" },
    { key: "photo_front_0", name: "photo_front.txt", mime: "text/plain", content: "[MOCK PHOTO] Front view of apartment building\nBuilding: 12-story residential complex\nYear built: 2022\nCondition: Excellent" },
    { key: "photo_interior_0", name: "photo_interior.txt", mime: "text/plain", content: "[MOCK PHOTO] Interior view — living room\nRenovation: Modern, 2024\nFlooring: Laminate\nCeiling height: 2.8m" },
  ],
  house: [
    { key: "doc_deed_0", name: "title_deed.pdf", mime: "text/plain", content: "[MOCK] Title Deed — Private House\nOwner: Test User\nAddress: Almaty Oblast, Medeu district\nLand area: 15 acres\nHouse area: 250 m²\nRegistered: 2024-06-20" },
    { key: "doc_land_survey_0", name: "land_survey.pdf", mime: "text/plain", content: "[MOCK] Land Survey Report\nSurveyor: KazGeoService LLC\nDate: 2024-05-15\nPlot boundaries: Confirmed\nTopography: Flat with 2° slope\nSoil type: Loam\nUtilities: Gas, water, electricity connected" },
    { key: "doc_utilities_0", name: "utilities_cert.pdf", mime: "text/plain", content: "[MOCK] Utilities Connection Certificate\nElectricity: 15 kW, 3-phase\nGas: Connected, meter #KZ-2024-456\nWater: Municipal supply\nSewage: Central\nInternet: Fiber optic available" },
    { key: "photo_front_0", name: "photo_front.txt", mime: "text/plain", content: "[MOCK PHOTO] Front view — private house\n2-story cottage, brick construction\nGarage: 2 cars\nGarden: Landscaped" },
    { key: "photo_aerial_0", name: "photo_aerial.txt", mime: "text/plain", content: "[MOCK PHOTO] Aerial/drone view\nPlot: 15 acres, fenced\nPool: Yes\nOutbuildings: Banya, gazebo" },
  ],
  vehicle: [
    { key: "doc_passport_0", name: "vehicle_passport.pdf", mime: "text/plain", content: "[MOCK] Vehicle Technical Passport\nMake: Toyota\nModel: Land Cruiser 300\nYear: 2023\nVIN: JTMHV05J504123456\nEngine: 3.5L V6 Twin-Turbo\nPower: 415 HP\nColor: Pearl White\nMileage: 15,000 km" },
    { key: "doc_insurance_0", name: "insurance_policy.pdf", mime: "text/plain", content: "[MOCK] Insurance Policy — CASCO\nInsurer: Halyk Insurance\nPolicy #: KZ-2025-789012\nCoverage: Full CASCO\nPeriod: 2025-01-01 to 2026-01-01\nPremium: 850,000 KZT\nDeductible: 1% of value" },
    { key: "doc_vin_check_0", name: "vin_check_report.pdf", mime: "text/plain", content: "[MOCK] VIN Check Report\nVIN: JTMHV05J504123456\nStatus: Clean title\nAccidents: None reported\nTheft records: None\nOwners: 1 (current)\nService history: Dealer-maintained" },
    { key: "photo_front_0", name: "photo_front.txt", mime: "text/plain", content: "[MOCK PHOTO] Front 3/4 view — Toyota Land Cruiser 300\nColor: Pearl White\nCondition: Like new\nAlloy wheels: 20 inch" },
    { key: "photo_side_0", name: "photo_side.txt", mime: "text/plain", content: "[MOCK PHOTO] Side profile view\nTinted windows\nRunning boards: Chrome\nRoof rails: Yes" },
  ],
  land: [
    { key: "doc_cadastral_0", name: "cadastral_map.pdf", mime: "text/plain", content: "[MOCK] Cadastral Map\nPlot ID: 01:567:890:123\nArea: 12 acres\nCategory: Agricultural / Residential\nBoundaries: GPS-verified\nRestrictions: None" },
    { key: "doc_survey_0", name: "land_survey.pdf", mime: "text/plain", content: "[MOCK] Land Survey\nSurveyor: KazGeoService LLC\nDate: 2025-02-10\nCoordinates: N43.2567 E76.9456\nElevation: 850m\nAccess road: Paved, 200m to main highway" },
    { key: "doc_ownership_0", name: "ownership_cert.pdf", mime: "text/plain", content: "[MOCK] Land Ownership Certificate\nOwner: Test User\nRegistered: 2024-08-15\nPurpose: Individual housing construction\nEncumbrances: None" },
    { key: "photo_aerial_0", name: "photo_aerial.txt", mime: "text/plain", content: "[MOCK PHOTO] Aerial view of land plot\nTerrain: Flat with mountain view\nVegetation: Grass, few trees\nNeighbors: Residential area" },
  ],
  commercial: [
    { key: "doc_lease_0", name: "commercial_lease.pdf", mime: "text/plain", content: "[MOCK] Commercial Lease Agreement\nLessor: Test User\nProperty: Office space, 200 m²\nAddress: Almaty, Nurly Tau BC\nTerm: 5 years\nRent: 2,500,000 KZT/month" },
    { key: "doc_floor_plan_0", name: "floor_plan.pdf", mime: "text/plain", content: "[MOCK] Floor Plan — Commercial Space\nTotal area: 200 m²\nOpen space: 150 m²\nMeeting rooms: 3\nServer room: 1\nKitchenette: 1\nParking: 5 spots" },
    { key: "doc_fire_safety_0", name: "fire_safety_cert.pdf", mime: "text/plain", content: "[MOCK] Fire Safety Certificate\nIssued by: KZ Fire Department\nDate: 2025-01-20\nClass: B (commercial)\nSprinklers: Yes\nFire exits: 2\nValid until: 2026-01-20" },
    { key: "photo_exterior_0", name: "photo_exterior.txt", mime: "text/plain", content: "[MOCK PHOTO] Building exterior — Nurly Tau Business Center\nClass A office\nFloor: 15\nParking: Underground" },
    { key: "photo_interior_0", name: "photo_interior.txt", mime: "text/plain", content: "[MOCK PHOTO] Interior — open plan office\nFurnished: Yes\nAC: Central\nInternet: Fiber 1 Gbps" },
  ],
  art: [
    { key: "doc_provenance_0", name: "provenance_cert.pdf", mime: "text/plain", content: "[MOCK] Certificate of Provenance\nArtist: Abilkhan Kasteev\nTitle: Steppe Sunset\nMedium: Oil on canvas\nDimensions: 120 x 80 cm\nYear: 1965\nProvenance: Private collection since 1970\nAuthenticity: Verified by National Museum of Kazakhstan" },
    { key: "doc_appraisal_0", name: "appraisal_report.pdf", mime: "text/plain", content: "[MOCK] Art Appraisal Report\nAppraiser: Christie's Kazakhstan\nDate: 2025-02-01\nEstimated value: 75,000,000 KZT\nCondition: Excellent\nInsurance value: 90,000,000 KZT" },
    { key: "photo_front_0", name: "photo_front.txt", mime: "text/plain", content: "[MOCK PHOTO] Artwork front view — Steppe Sunset by Kasteev\nFrame: Original gilded wood\nCondition: Minor age cracking (documented)" },
    { key: "photo_detail_0", name: "photo_detail.txt", mime: "text/plain", content: "[MOCK PHOTO] Detail — brush technique close-up\nPigment analysis confirmed period-appropriate materials" },
  ],
  equipment: [
    { key: "doc_cert_0", name: "equipment_cert.pdf", mime: "text/plain", content: "[MOCK] Equipment Certificate\nType: Drilling Rig ZJ-40\nSerial: AT-2024-001\nManufacturer: SinoMech\nYear: 2024\nCapacity: 4000m depth\nCertified until: 2027" },
    { key: "doc_maintenance_0", name: "maintenance_log.pdf", mime: "text/plain", content: "[MOCK] Maintenance Log\nLast service: 2025-03-15\nHours: 2,450\nNext service due: 3,000 hours\nAll systems: Operational\nHydraulics: Replaced at 2,000 hours" },
    { key: "doc_spec_0", name: "spec_sheet.pdf", mime: "text/plain", content: "[MOCK] Technical Specifications\nModel: ZJ-40\nDrilling depth: 4,000m\nHook load: 2,250 kN\nPower: 1,470 kW\nWeight: 85 tons\nCrew: 5 operators" },
    { key: "photo_front_0", name: "photo_front.txt", mime: "text/plain", content: "[MOCK PHOTO] Equipment front view — ZJ-40 drilling rig\nLocation: Atyrau oil field\nStatus: Operational" },
  ],
  intellectual_property: [
    { key: "doc_patent_0", name: "patent_cert.pdf", mime: "text/plain", content: "[MOCK] Patent Certificate\nPatent #: KZ-2024-0451\nTitle: IoT Pipeline Monitoring System\nInventor: Test User\nFiling date: 2024-03-15\nGrant date: 2024-11-20\nValid until: 2044-03-15\nClaims: 12" },
    { key: "doc_valuation_0", name: "valuation_report.pdf", mime: "text/plain", content: "[MOCK] IP Valuation Report\nMethod: Income approach (DCF)\nProjected revenue: 500M KZT over 10 years\nDiscount rate: 15%\nFair value: 180,000,000 KZT\nMarket comparables: 3 similar patents analyzed" },
    { key: "doc_spec_0", name: "technical_spec.pdf", mime: "text/plain", content: "[MOCK] Technical Specification\nSystem: IoT Pipeline Monitoring\nSensors: Temperature, pressure, vibration, acoustic\nConnectivity: LoRaWAN + Satellite\nDashboard: Real-time web interface\nAI: Predictive failure detection (98% accuracy)" },
  ],
  startup: [
    { key: "doc_incorporation_0", name: "incorporation_docs.pdf", mime: "text/plain", content: "[MOCK] Certificate of Incorporation\nCompany: PayQaz LLP\nRegistration: KZ-2024-00567\nAIFC resident: Yes\nFounded: 2024-01-10\nDirectors: 3\nAuthorized capital: 50,000,000 KZT" },
    { key: "doc_pitch_0", name: "pitch_deck.pdf", mime: "text/plain", content: "[MOCK] Pitch Deck — PayQaz\nSeries A: $2M target\nProblem: Cross-border payments in Central Asia\nSolution: Blockchain-based instant settlement\nTraction: 50K monthly active users\nRevenue: $120K MRR\nTeam: 50 employees, 15 engineers" },
    { key: "doc_financials_0", name: "financials_2025.pdf", mime: "text/plain", content: "[MOCK] Financial Statements 2025\nRevenue: 450,000,000 KZT\nGross margin: 65%\nNet income: 45,000,000 KZT\nCash: 180,000,000 KZT\nBurn rate: 25,000,000 KZT/month\nRunway: 7 months" },
    { key: "doc_cap_table_0", name: "cap_table.pdf", mime: "text/plain", content: "[MOCK] Cap Table\nFounders: 60%\nSeed investors: 15%\nAngels: 10%\nESOP: 10%\nReserved: 5%\nTotal shares: 1,000,000\nPost-money valuation: $10M" },
  ],
  company: [
    { key: "doc_registration_0", name: "registration_cert.pdf", mime: "text/plain", content: "[MOCK] Company Registration Certificate\nName: TransKaz LLC\nBIN: 240140000123\nActivity: Freight logistics\nEmployees: 120\nRegistered: 2020-05-15\nAddress: Almaty, Seifullin Ave 498" },
    { key: "doc_audit_0", name: "audit_report.pdf", mime: "text/plain", content: "[MOCK] Audit Report 2025\nAuditor: Deloitte Kazakhstan\nOpinion: Unqualified\nTotal assets: 2,500,000,000 KZT\nRevenue: 1,800,000,000 KZT\nNet profit: 280,000,000 KZT\nDebt/Equity: 0.4" },
    { key: "doc_balance_0", name: "balance_sheet.pdf", mime: "text/plain", content: "[MOCK] Balance Sheet\nFixed assets: 1,200,000,000 KZT (120 trucks)\nCash: 350,000,000 KZT\nReceivables: 450,000,000 KZT\nTotal liabilities: 700,000,000 KZT\nEquity: 1,800,000,000 KZT" },
    { key: "photo_office_0", name: "photo_office.txt", mime: "text/plain", content: "[MOCK PHOTO] Company headquarters\nAddress: Almaty, Seifullin Ave\n3-story building, own property" },
  ],
  taxi_fleet: [
    { key: "doc_registry_0", name: "fleet_registry.pdf", mime: "text/plain", content: "[MOCK] Fleet Registry\nCompany: AlmaRide LLP\nTotal vehicles: 350\nToyota Camry: 200\nHyundai Sonata: 100\nKia K5: 50\nAverage age: 2.1 years\nAll vehicles GPS-tracked" },
    { key: "doc_license_0", name: "transport_license.pdf", mime: "text/plain", content: "[MOCK] Transport License\nLicense #: KZ-TAXI-2024-001\nIssued: Ministry of Transport\nValid: 2024-2029\nRoutes: Almaty city + airport\nMaximum fleet: 500 vehicles" },
    { key: "doc_insurance_0", name: "fleet_insurance.pdf", mime: "text/plain", content: "[MOCK] Fleet Insurance Policy\nInsurer: Eurasia Insurance\nVehicles covered: 350\nCoverage: Third party + passenger\nAnnual premium: 52,500,000 KZT\nValid: 2025-2026" },
    { key: "photo_fleet_0", name: "photo_fleet.txt", mime: "text/plain", content: "[MOCK PHOTO] Taxi fleet parking lot\n50+ vehicles visible, branded yellow livery\nLocation: AlmaRide depot, Almaty" },
  ],
  data_center: [
    { key: "doc_facility_0", name: "facility_cert.pdf", mime: "text/plain", content: "[MOCK] Data Center Facility Certificate\nTier: III (Uptime Institute)\nRacks: 500\nPower: 10 MW\nPUE: 1.35\nUptime SLA: 99.982%\nCooling: Free cooling + chillers\nLocation: Astana IT Park" },
    { key: "doc_power_audit_0", name: "power_audit.pdf", mime: "text/plain", content: "[MOCK] Power Audit Report\nTotal capacity: 10 MW\nCurrent load: 6.5 MW (65%)\nRedundancy: N+1\nUPS: 2x 5MW\nDiesel generators: 3x 4MW\nFuel reserve: 72 hours" },
    { key: "doc_network_0", name: "network_diagram.pdf", mime: "text/plain", content: "[MOCK] Network Architecture\nUplinks: 2x 100 Gbps (Kazakhtelecom + TransTeleCom)\nInternal: 400 Gbps spine-leaf\nDDoS protection: Yes\nFirewall: Fortinet cluster\nLatency to Moscow: 45ms\nLatency to Frankfurt: 72ms" },
    { key: "photo_server_room_0", name: "photo_server_room.txt", mime: "text/plain", content: "[MOCK PHOTO] Server room — hot/cold aisle containment\n500 racks, 42U each\nRaised floor, cable management" },
  ],
  infrastructure: [
    { key: "doc_engineering_0", name: "engineering_report.pdf", mime: "text/plain", content: "[MOCK] Engineering Report — Solar Plant\nCapacity: 25 MW\nPanels: 62,500 x 400W monocrystalline\nInverters: 50 x 500kW string\nCapacity factor: 18.5%\nAnnual generation: 40.5 GWh\nGrid connection: 110 kV substation" },
    { key: "doc_environmental_0", name: "environmental_impact.pdf", mime: "text/plain", content: "[MOCK] Environmental Impact Assessment\nProject: Solar Power Plant\nCO2 avoided: 28,000 tons/year\nLand use: 50 hectares\nWater use: Minimal (dry cleaning)\nBiodiversity: Low impact zone\nApproved by: Ministry of Environment, 2025" },
    { key: "doc_ppa_0", name: "ppa_contract.pdf", mime: "text/plain", content: "[MOCK] Power Purchase Agreement\nSeller: SolarKaz LLP\nBuyer: KEGOC (Kazakhstan grid operator)\nTerm: 20 years\nTariff: 35 KZT/kWh (indexed)\nMinimum offtake: 35 GWh/year\nSigned: 2025-01-15" },
    { key: "photo_aerial_0", name: "photo_aerial.txt", mime: "text/plain", content: "[MOCK PHOTO] Aerial view — solar panel array\n50 hectares, Almaty Oblast\nRows of panels visible from 500m altitude" },
  ],
  hospitality: [
    { key: "doc_license_0", name: "hotel_license.pdf", mime: "text/plain", content: "[MOCK] Hotel Operating License\nName: Medeu Boutique Hotel\nStars: 4\nRooms: 45\nCapacity: 90 guests\nLicense #: KZ-HOTEL-2024-789\nValid: 2024-2029\nRestaurant: Licensed" },
    { key: "doc_rating_0", name: "star_rating_cert.pdf", mime: "text/plain", content: "[MOCK] Star Rating Certificate\nCategory: 4 stars\nIssued by: KZ Tourism Committee\nDate: 2024-12-01\nScore: 87/100\nHighlights: Location, service, cleanliness\nNext review: 2027-12-01" },
    { key: "doc_revenue_0", name: "revenue_report.pdf", mime: "text/plain", content: "[MOCK] Revenue Report 2025\nTotal revenue: 1,200,000,000 KZT\nADR: 45,000 KZT\nOccupancy: 72%\nRevPAR: 32,400 KZT\nF&B revenue: 280,000,000 KZT\nGOP margin: 42%" },
    { key: "photo_exterior_0", name: "photo_exterior.txt", mime: "text/plain", content: "[MOCK PHOTO] Hotel exterior — Medeu Boutique Hotel\nAlpine-style architecture\nMountain backdrop, ski lifts visible" },
    { key: "photo_lobby_0", name: "photo_lobby.txt", mime: "text/plain", content: "[MOCK PHOTO] Hotel lobby — modern Kazakh design\nMarble floors, traditional patterns\n24/7 reception" },
  ],
  agricultural: [
    { key: "doc_land_registry_0", name: "land_registry.pdf", mime: "text/plain", content: "[MOCK] Agricultural Land Registry\nPlot: 5,000 hectares\nCategory: Agricultural\nCrops: Wheat (hard winter), barley\nSoil type: Chernozem\nIrrigation: Rainfed\nYield: 18 centners/hectare (5-year avg)" },
    { key: "doc_crop_report_0", name: "crop_report.pdf", mime: "text/plain", content: "[MOCK] Crop Report 2025\nHarvested: 4,800 ha\nWheat yield: 19.2 c/ha\nTotal production: 9,216 tons\nGrade: 3rd class (export quality)\nSold: 7,500 tons @ 95,000 KZT/ton\nRemaining: 1,716 tons in elevator" },
    { key: "doc_irrigation_0", name: "irrigation_plan.pdf", mime: "text/plain", content: "[MOCK] Irrigation Development Plan\nCurrent: Rainfed (dryland farming)\nProposed: Center-pivot irrigation, 2,000 ha\nWater source: Underground wells\nExpected yield increase: +40%\nInvestment: 800,000,000 KZT\nROI: 4 years" },
    { key: "photo_aerial_0", name: "photo_aerial.txt", mime: "text/plain", content: "[MOCK PHOTO] Aerial view — wheat fields\nGolden harvest season, August\nGrain elevator visible on horizon" },
  ],
  mining: [
    { key: "doc_license_0", name: "mining_license.pdf", mime: "text/plain", content: "[MOCK] Mining License\nLicense #: KZ-MINE-2020-045\nType: Coal extraction\nDeposit: Karaganda basin\nArea: 2,500 hectares\nTerm: 50 years (2020-2070)\nAnnual capacity: 2,000,000 tons\nRoyalty: 5.7%" },
    { key: "doc_geological_0", name: "geological_survey.pdf", mime: "text/plain", content: "[MOCK] Geological Survey Report\nDeposit: Karaganda Coal Basin\nReserves: Proven 150M tons, Probable 80M tons\nSeam thickness: 1.2-4.5m\nDepth: 200-600m\nCoal grade: Bituminous (high volatile)\nAsh content: 12-18%\nCalorific value: 5,800 kcal/kg" },
    { key: "doc_environmental_0", name: "environmental_permit.pdf", mime: "text/plain", content: "[MOCK] Environmental Permit\nIssued by: Ministry of Ecology\nPermit #: KZ-ENV-2024-1234\nEmission limits: 50,000 tons CO2/year\nWater discharge: Treated to Class II\nReclamation plan: Approved\nBond: 500,000,000 KZT" },
    { key: "photo_site_0", name: "photo_site.txt", mime: "text/plain", content: "[MOCK PHOTO] Mine site — open pit overview\nConveyor belts, truck loading zone\nProcessing plant in background" },
  ],
};

async function main() {
  const keyPath = process.env.ORACLE_KEY_PATH ?? "~/.config/solana/id.json";
  const resolvedPath = keyPath.replace("~", process.env.HOME ?? "");
  const secretKey = JSON.parse(readFileSync(resolvedPath, "utf-8"));

  console.log("Connecting to Irys devnet...");
  const irys = await Uploader(Solana).withWallet(secretKey);
  irys.api.config.url = new URL("https://devnet.irys.xyz");
  console.log("Irys address:", irys.address);

  const result: Record<string, Record<string, string>> = {};
  let totalUploaded = 0;

  for (const [assetType, docs] of Object.entries(DOC_TEMPLATES)) {
    result[assetType] = {};
    console.log(`\n--- ${assetType} (${docs.length} docs) ---`);

    for (const doc of docs) {
      try {
        const buffer = Buffer.from(doc.content, "utf-8");
        const receipt = await irys.upload(buffer, {
          tags: [
            { name: "Content-Type", value: doc.mime },
            { name: "App-Name", value: "Slide-RWA" },
            { name: "App-Version", value: "0.1.0" },
            { name: "File-Name", value: doc.name },
            { name: "Asset-Type", value: assetType },
            { name: "Document-Key", value: doc.key },
            { name: "Environment", value: "devnet-seed" },
          ],
        });

        result[assetType][doc.key] = receipt.id;
        totalUploaded++;
        console.log(`  ✓ ${doc.key} → ${receipt.id} (${buffer.length} bytes)`);
      } catch (e) {
        console.log(`  ✗ ${doc.key}: ${e instanceof Error ? e.message : e}`);
      }
    }
  }

  // Output as TypeScript constant
  const tsOutput = `// Auto-generated by scripts/irys-seed-upload.ts — ${new Date().toISOString()}
// Real Irys devnet transaction IDs for seed documents.
// Gateway: https://gateway.irys.xyz/{txId}
export const REAL_IRYS_TX: Record<string, Record<string, string>> = ${JSON.stringify(result, null, 2)};
`;

  const outPath = "src/db/seeds/irys-tx-ids.ts";
  writeFileSync(outPath, tsOutput);
  console.log(`\n=== Done: ${totalUploaded} documents uploaded ===`);
  console.log(`TypeScript output: ${outPath}`);
}

main().catch((err) => {
  console.error("Irys seed upload failed:", err);
  process.exit(1);
});
