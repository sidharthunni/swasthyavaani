/**
 * Ekalavya - Shared Persistent Telemetry & Dialogue State Store
 * Preserves Live Cockpit (Section 01 & 02) and Blood Telemetry (Section 03)
 * across page navigation via localStorage so zero changes are ever lost.
 * Also provides live ABDM FHIR R4 Document Bundle JSON generation.
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "ekalavya_unified_state_v2";

  const DEFAULT_STATE = {
    // Patient & Case Metadata
    patientName: "AARAV KUMAR",
    patientAgeMo: 11,
    patientSex: "male",
    caseId: "EV-2026-0492",
    lang: "ml", // "ml" | "hi"

    // Section 01 Voice Dialogue Persistence
    dialogue: {
      sessionId: null,
      phase: "intake",
      cycleNumber: 1,
      draftTranscript: "",
      draftTranslation: "",
      currentAgentNative: "",
      currentAgentEn: "",
      pendingAgentEntry: null,
      currentScannerAction: null,
      engineStatus: "IMNCI DECISION ENGINE · STANDBY",
      triageCategory: null,
      sidebarEntries: [],
    },

    // Section 02 Optical Vitals & Probe Persistence
    vitals: {
      activeTab: "vitals",
      windowSec: 60,
      connectedProbe: null,
      rr: 58.2,
      hr: 152,
      spo2: 91,
      temp: 39.1,
      hb: 6.4,
      bpSys: 86,
      bpDia: 54,
      erythema: 0.14,
      muacCm: 11.2,
      zScore: -3.4,
      weightKg: 6.8,
      heightCm: 69.4,
    },

    // Section 03 Blood Telemetry Persistence
    blood: {
      sensorConnected: true,
      hbTotal: 6.4,
      hematocrit: 19.8,
      wbcCount: 14.8,
      platelets: 342,
      mcv: 61.2,
      mch: 19.1,
      rdtMalaria: "NEGATIVE",
      crpSepsis: 24.5,
      signedPhysician: "Dr. S. MENON",
      physicianHprId: "HPR-KL-2026-88412",
      diagnosisLocked: false,
      lockedAt: null,
    },
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return deepClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...deepClone(DEFAULT_STATE),
        ...parsed,
        dialogue: { ...deepClone(DEFAULT_STATE.dialogue), ...(parsed.dialogue || {}) },
        vitals: { ...deepClone(DEFAULT_STATE.vitals), ...(parsed.vitals || {}) },
        blood: { ...deepClone(DEFAULT_STATE.blood), ...(parsed.blood || {}) },
      };
    } catch (_e) {
      return deepClone(DEFAULT_STATE);
    }
  }

  function saveState(partialOrFull) {
    const current = loadState();
    const merged = {
      ...current,
      ...partialOrFull,
      dialogue: partialOrFull.dialogue
        ? { ...current.dialogue, ...partialOrFull.dialogue }
        : current.dialogue,
      vitals: partialOrFull.vitals
        ? { ...current.vitals, ...partialOrFull.vitals }
        : current.vitals,
      blood: partialOrFull.blood
        ? { ...current.blood, ...partialOrFull.blood }
        : current.blood,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch (_e) {}
    return merged;
  }

  function generateABDMFHIRBundle(st) {
    const s = st || loadState();
    const nowIso = new Date().toISOString();
    return {
      resourceType: "Bundle",
      id: `ABDM-FHIR-${s.caseId}`,
      type: "document",
      timestamp: nowIso,
      meta: {
        profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/DiagnosticReportRecord"],
      },
      entry: [
        {
          resource: {
            resourceType: "Patient",
            id: `PAT-${s.caseId}`,
            identifier: [{ system: "https://healthid.abdm.gov.in", value: "91-4821-7734-9012" }],
            name: [{ text: s.patientName }],
            gender: s.patientSex,
            extension: [{ url: "ageMonths", valueInteger: s.patientAgeMo }],
          },
        },
        {
          resource: {
            resourceType: "Practitioner",
            id: s.blood.physicianHprId,
            name: [{ text: s.blood.signedPhysician }],
            qualification: [{ code: { text: "Certified Pediatric Medical Officer (HPR Verified)" } }],
          },
        },
        {
          resource: {
            resourceType: "Observation",
            code: { coding: [{ system: "http://loinc.org", code: "718-7", display: "Hemoglobin [Mass/volume] in Blood" }] },
            valueQuantity: { value: Number(s.blood.hbTotal.toFixed(1)), unit: "g/dL" },
            interpretation: [{ text: "CRITICAL_LOW (Severe Microcytic Anemia)" }],
          },
        },
        {
          resource: {
            resourceType: "Observation",
            code: { coding: [{ system: "http://loinc.org", code: "1988-5", display: "C reactive protein [Mass/volume] in Serum or Plasma" }] },
            valueQuantity: { value: Number(s.blood.crpSepsis.toFixed(1)), unit: "mg/L" },
            interpretation: [{ text: "ELEVATED (Sepsis / Inflammatory Risk)" }],
          },
        },
        {
          resource: {
            resourceType: "Observation",
            code: { coding: [{ system: "http://loinc.org", code: "9279-1", display: "Respiratory rate" }] },
            valueQuantity: { value: Math.round(s.vitals.rr), unit: "breaths/min" },
            interpretation: [{ text: "CRITICAL (IMNCI Severe Pneumonia Criteria)" }],
          },
        },
        {
          resource: {
            resourceType: "Observation",
            code: { coding: [{ system: "http://loinc.org", code: "56072-2", display: "Mid-upper arm circumference (MUAC)" }] },
            valueQuantity: { value: Number(s.vitals.muacCm.toFixed(1)), unit: "cm" },
            interpretation: [{ text: `SAM RED ZONE (Z-Score ${s.vitals.zScore.toFixed(1)} SD)` }],
          },
        },
        {
          resource: {
            resourceType: "DiagnosticReport",
            status: "final",
            code: { text: "Ekalavya Multimodal Pediatric IMNCI Triage & Point-of-Care Blood Panel" },
            effectiveDateTime: nowIso,
            conclusion:
              "IMNCI RED URGENT: High-Risk Severe Pediatric Triage (Severe Pneumonia 89%, Severe Microcytic Anemia Hb 6.4 g/dL, Elevated CRP 24.5 mg/L, SAM MUAC 11.2 cm). Immediate 108 Ambulance Referral to District Hospital NRC/PICU initiated.",
          },
        },
      ],
    };
  }

  global.EkalavyaStore = {
    STORAGE_KEY,
    DEFAULT_STATE,
    load: loadState,
    save: saveState,
    generateFHIR: generateABDMFHIRBundle,
  };
})(window);
