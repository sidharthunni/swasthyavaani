/**
 * SwasthyaVaani - Luxury Editorial Clinical Terminal & 60fps Spectral Motion Engine
 * Multi-page architecture: Handles both index.html and dedicated terminal.html seamlessly.
 * Strictly Zero Emojis.
 */

document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements (Terminal specific)
  const scenarioSelector = document.getElementById("scenarioSelector");
  const micBtn = document.getElementById("micBtn");
  const micStatus = document.getElementById("micStatus");
  const transcriptBox = document.getElementById("transcriptBox");
  const entityPills = document.getElementById("entityPills");
  const directiveText = document.getElementById("directiveText");
  const playDirectiveBtn = document.getElementById("playDirectiveBtn");

  const hudTargetImg = document.getElementById("hudTargetImg");
  const hudTelemetry = document.getElementById("hudTelemetry");
  const scanBiomarkerBtn = document.getElementById("scanBiomarkerBtn");

  const triageBadge = document.getElementById("triageBadge");
  const triageAlertCard = document.getElementById("triageAlertCard");
  const triageTitle = document.getElementById("triageTitle");
  const riskScore = document.getElementById("riskScore");
  const triageActionsList = document.getElementById("triageActionsList");
  const dispatchAmbulanceBtn = document.getElementById("dispatchAmbulanceBtn");
  const viewFhirModalBtn = document.getElementById("viewFhirModalBtn");

  // Modals
  const fhirModal = document.getElementById("fhirModal");
  const fhirJson = document.getElementById("fhirJson");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const copyFhirBtn = document.getElementById("copyFhirBtn");

  const pilotModal = document.getElementById("pilotModal");
  const openPilotBtn = document.getElementById("openPilotBtn");
  const openHeroPilotBtn = document.getElementById("openHeroPilotBtn");
  const closePilotModalBtn = document.getElementById("closePilotModalBtn");
  const pilotForm = document.getElementById("pilotForm");

  // ROI Calculator
  const panchayatSlider = document.getElementById("panchayatSlider");
  const panchayatVal = document.getElementById("panchayatVal");
  const capexSaved = document.getElementById("capexSaved");
  const livesProtected = document.getElementById("livesProtected");

  // Fullscreen / Maximise
  const toggleFullscreenBtn = document.getElementById("toggleFullscreenBtn");
  const fullscreenText = document.getElementById("fullscreenText");

  // Hardware Tab Switcher (index.html)
  const hwTabs = document.querySelectorAll(".hw-tab-pill");
  if (hwTabs.length > 0) {
    hwTabs.forEach(tab => {
      tab.addEventListener("click", () => {
        hwTabs.forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        const placeholderNotice = document.getElementById("hwPlaceholderNotice");
        if (placeholderNotice) {
          const modelName = tab.getAttribute("data-model");
          const titles = {
            tablet: "Diagnostic Master Tablet (3D Motion Model Standby)",
            probe: "Spectral Conjunctival Probe (3D Motion Model Standby)",
            caliper: "Digital MUAC Arm Caliper (3D Motion Model Standby)"
          };
          const h3 = placeholderNotice.querySelector("h3");
          if (h3 && titles[modelName]) h3.textContent = titles[modelName];
        }
      });
    });
  }

  // Synthetic Test Target SVGs (Strictly Zero Emojis)
  const sampleImages = {
    conjunctiva: createConjunctivaSvg("#fca5a5", "#ef4444", "Severe Pallor (Hb: 5.8 g/dL)"),
    muac: createMuacSvg("red", 110, "RED ZONE (<115mm) - SAM"),
    rdt: createRdtSvg(true, "Malaria Pf Positive (C + T lines)")
  };

  function createConjunctivaSvg(innerColor, vascularColor, text) {
    const rawSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
      <rect width="600" height="400" fill="#000000"/>
      <ellipse cx="300" cy="200" rx="190" ry="120" fill="#fde68a" opacity="0.15"/>
      <path d="M 130 200 Q 300 80 470 200 Q 300 320 130 200 Z" fill="#ffffff" stroke="#27272a" stroke-width="2"/>
      <circle cx="300" cy="200" r="65" fill="#27272a"/>
      <circle cx="300" cy="200" r="28" fill="#000000"/>
      <path d="M 160 215 Q 300 310 440 215 Q 300 270 160 215 Z" fill="${innerColor}" stroke="${vascularColor}" stroke-width="2"/>
      <text x="300" y="360" font-family="'Geist Mono', monospace" font-size="14" font-weight="bold" fill="#ffffff" text-anchor="middle">${text}</text>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(rawSvg);
  }

  function createMuacSvg(colorZone, mm, text) {
    const rawSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
      <rect width="600" height="400" fill="#000000"/>
      <path d="M 120 70 Q 220 190 240 340 L 360 340 Q 380 190 480 70 Z" fill="#27272a" opacity="0.4"/>
      <rect x="180" y="180" width="240" height="46" rx="6" fill="#18181b" stroke="#3f3f46" stroke-width="2"/>
      <rect x="180" y="180" width="80" height="46" fill="#ef4444"/>
      <rect x="260" y="180" width="40" height="46" fill="#f59e0b"/>
      <rect x="300" y="180" width="120" height="46" fill="#10b981"/>
      <rect x="235" y="175" width="20" height="56" fill="none" stroke="#ffffff" stroke-width="3"/>
      <text x="300" y="275" font-family="'Geist Mono', monospace" font-size="16" font-weight="bold" fill="#ef4444" text-anchor="middle">${mm} mm [${colorZone.toUpperCase()}]</text>
      <text x="300" y="310" font-family="'Geist Mono', monospace" font-size="12" fill="#a1a1aa" text-anchor="middle">${text}</text>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(rawSvg);
  }

  function createRdtSvg(isPositive, text) {
    const tLine = isPositive ? '<line x1="280" y1="210" x2="320" y2="210" stroke="#dc2626" stroke-width="4"/><text x="265" y="215" font-family="monospace" font-size="12" fill="#ef4444">T</text>' : '';
    const rawSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
      <rect width="600" height="400" fill="#000000"/>
      <rect x="200" y="50" width="200" height="300" rx="12" fill="#18181b" stroke="#3f3f46" stroke-width="2"/>
      <circle cx="300" cy="95" r="20" fill="#27272a" stroke="#52525b" stroke-width="2"/>
      <rect x="275" y="140" width="50" height="140" rx="6" fill="#09090b" stroke="#3f3f46" stroke-width="1.5"/>
      <line x1="280" y1="180" x2="320" y2="180" stroke="#ef4444" stroke-width="4"/>
      <text x="265" y="185" font-family="monospace" font-size="12" fill="#71717a">C</text>
      ${tLine}
      <text x="300" y="325" font-family="'Geist Mono', monospace" font-size="13" font-weight="bold" fill="#ffffff" text-anchor="middle">${text}</text>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(rawSvg);
  }

  // Pre-loaded Scenarios
  const scenarios = {
    case_1: {
      patient: "Aarav Kumar (14 months)",
      guardian: "Sunita Devi",
      panchayat: "Chiraigaon GP, Varanasi",
      worker: "ASHA-UP-VNS-042",
      raw_speech: "Bacha do din se doodh nahi pee raha hai, bahut sust hai, matlab aankhein safed dikh rahi hain aur bukhar bhi hai.",
      cleaned: "Bacha do din se doodh nahi pee raha hai, bahut sust hai, aankhein safed dikh rahi hain aur bukhar bhi hai.",
      entities: [
        { label: "Age: 14m", alert: false },
        { label: "Fever: 3d", alert: false },
        { label: "Lethargy", alert: true, warning: false },
        { label: "Unable to Feed", alert: true, warning: false },
        { label: "Pallor Suspected", alert: true, warning: false }
      ],
      directive: "सावधान: बच्चे में गंभीर कुपोषण और एनीमिया के लक्षण हैं। कृपया आँख की निचली पलक और ऊपरी बांह (MUAC) का तुरंत कैमरा स्कैन करें।",
      scan_type: "conjunctiva",
      telemetry: "NORM-R: 0.354 | PALLOR: SEVERE (91.2%)",
      triage_severity: "RED_URGENT",
      triage_title: "RED ALERT: SEVERE ACUTE MALNUTRITION + SEVERE ANEMIA",
      risk_score: "94 / 100",
      actions: [
        "Do NOT force feed solid foods; immediate risk of aspiration.",
        "Administer initial 10% Dextrose (50ml) to avert hypoglycemic coma.",
        "Keep child warm with blanket / direct skin contact to prevent hypothermia.",
        "Trigger immediate 108 Ambulance referral to District Hospital Nutrition Rehabilitation Centre (NRC)."
      ]
    },
    case_2: {
      patient: "Ananya Patel (28 months)",
      guardian: "Meena Patel",
      panchayat: "Dhanpur GP, Dahod",
      worker: "ASHA-GJ-DHD-019",
      raw_speech: "Bachi ko teen din se tez bukhar hai, matlab pasli chal rahi hai aur saans lene me dikat hai.",
      cleaned: "Bachi ko teen din se tez bukhar hai, pasli chal rahi hai aur saans lene me dikat hai.",
      entities: [
        { label: "Age: 28m", alert: false },
        { label: "Fever: 3d", alert: false },
        { label: "Fast Breathing", alert: false, warning: true },
        { label: "Chest Indrawing", alert: true, warning: false }
      ],
      directive: "छाती में खिंचाव और तेज सांस दर्ज की गई है। श्वसन दर की पुष्टि करें और ऑक्सीजन संतृप्ति की जांच करें।",
      scan_type: "muac",
      telemetry: "YELLOW BAND DETECTED | MUAC: 121.0 mm (MAM)",
      triage_severity: "YELLOW_PRIORITY",
      triage_title: "YELLOW ALERT: SEVERE PNEUMONIA WITH MODERATE WASTING",
      risk_score: "78 / 100",
      actions: [
        "Administer first dose of dispersible Amoxicillin (250mg) immediately.",
        "Soothe throat with warm fluids; clear pediatric airway.",
        "Arrange priority transport to Community Health Centre (CHC) within 4 hours.",
        "Instruct mother on danger signs: stridor or peripheral cyanosis."
      ]
    },
    case_3: {
      patient: "Priya Murmu (36 months)",
      guardian: "Shanti Murmu",
      panchayat: "Bariatu GP, Ranchi",
      worker: "ASHA-JH-RNC-104",
      raw_speech: "Bachi ko kampkamp ke sath tez bukhar aata hai, ulti ho rahi hai, khana chhod diya hai.",
      cleaned: "Bachi ko kampkamp ke sath tez bukhar aata hai, ulti ho rahi hai, khana chhod diya hai.",
      entities: [
        { label: "Age: 36m", alert: false },
        { label: "Rigors / Chills", alert: false, warning: true },
        { label: "Vomiting", alert: false, warning: true },
        { label: "RDT Indicated", alert: true, warning: false }
      ],
      directive: "मलेरिया स्थानिक क्षेत्र में कंपकंपी के साथ बुखार। तुरंत उंगली से रक्त की बूंद लेकर रैपिड डायग्नोस्टिक टेस्ट (RDT) स्ट्रिप को स्कैन करें।",
      scan_type: "rdt",
      telemetry: "MALARIA PF POSITIVE | C+T BANDS CONFIRMED",
      triage_severity: "RED_URGENT",
      triage_title: "RED ALERT: FALCIPARUM MALARIA WITH DANGER SIGNS",
      risk_score: "91 / 100",
      actions: [
        "Administer first dose of Artemisinin-based Combination Therapy (ACT).",
        "Give single dose of Paracetamol (10-15mg/kg) for high fever (>38.5C).",
        "Provide frequent sips of ORS to prevent dehydration from vomiting.",
        "Emergency referral to District Hospital; initiate zero-delay 108 protocol."
      ]
    }
  };

  let activeCase = scenarios.case_1;
  let isRecording = false;

  function loadCase(caseKey) {
    activeCase = scenarios[caseKey];
    if (!activeCase) return;

    if (transcriptBox) {
      transcriptBox.innerHTML = `<span style="color: #71717A; text-decoration: line-through;">Um,</span> "${activeCase.cleaned}"`;
    }
    if (entityPills) {
      entityPills.innerHTML = activeCase.entities.map(e => {
        let cls = "entity-pill";
        if (e.alert) cls += " entity-pill-alert";
        else if (e.warning) cls += " entity-pill-warning";
        return `<span class="${cls}">${e.label}</span>`;
      }).join("");
    }
    if (directiveText) directiveText.textContent = activeCase.directive;

    if (hudTargetImg) hudTargetImg.src = sampleImages[activeCase.scan_type];
    if (hudTelemetry) hudTelemetry.textContent = activeCase.telemetry;

    if (triageBadge) {
      triageBadge.textContent = activeCase.triage_severity.replace("_", " ");
      triageBadge.className = `status-badge ${activeCase.triage_severity === 'RED_URGENT' ? 'badge-urgent' : 'badge-live'}`;
    }
    if (triageTitle) triageTitle.textContent = activeCase.triage_title;
    if (riskScore) riskScore.textContent = `RISK: ${activeCase.risk_score}`;

    if (triageAlertCard) {
      if (activeCase.triage_severity === 'RED_URGENT') {
        triageAlertCard.className = "triage-urgent-banner urgent-red";
      } else {
        triageAlertCard.className = "triage-urgent-banner priority-yellow";
      }
    }

    if (triageActionsList) {
      triageActionsList.innerHTML = activeCase.actions.map(a => `<li>${a}</li>`).join("");
    }
  }

  // Switch Case
  if (scenarioSelector) {
    scenarioSelector.addEventListener("change", (e) => {
      loadCase(e.target.value);
    });
  }

  function checkPractitionerAccess() {
    if (window.PractitionerGate && !window.PractitionerGate.isVerified()) {
      const verifyModal = document.getElementById("verifyModal");
      if (verifyModal) verifyModal.style.display = "flex";
      return false;
    }
    return true;
  }

  // =========================================================================
  // 60FPS ACOUSTIC SPECTRAL MOTION CANVAS (terminal.html)
  // =========================================================================
  const canvas = document.getElementById("spectralMotionCanvas");
  let ctx = null;
  let animFrameId = null;

  if (canvas) {
    ctx = canvas.getContext("2d");
    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * (window.devicePixelRatio || 1);
      canvas.height = rect.height * (window.devicePixelRatio || 1);
    }
    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    let phase = 0;
    function renderSpectrum() {
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Background telemetry grid
      ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < w; x += 30) {
        ctx.moveTo(x, 0); ctx.lineTo(x, h);
      }
      for (let y = 0; y < h; y += 20) {
        ctx.moveTo(0, y); ctx.lineTo(w, y);
      }
      ctx.stroke();

      const centerY = h / 2;
      const ampMult = isRecording ? 1.8 : 0.6;

      // Layer 1: Muted Gray Spectral Waveform
      ctx.beginPath();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
      ctx.lineWidth = 1.5;
      for (let x = 0; x < w; x += 2) {
        const norm = x / w;
        const envelope = Math.sin(norm * Math.PI);
        const y = centerY + Math.sin(x * 0.04 + phase * 2) * 16 * envelope * ampMult
                          + Math.cos(x * 0.08 - phase) * 8 * envelope;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Layer 2: High-Contrast Crisp White Primary Acoustic Waveform
      ctx.beginPath();
      ctx.strokeStyle = isRecording ? "#EF4444" : "#FFFFFF";
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 2) {
        const norm = x / w;
        const envelope = Math.sin(norm * Math.PI);
        const y = centerY + Math.sin(x * 0.06 - phase * 3) * 22 * envelope * ampMult
                          + Math.sin(x * 0.12 + phase * 4) * 6 * envelope;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Telemetry Header on Canvas
      ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
      ctx.font = "10px 'Geist Mono', monospace";
      const statusStr = isRecording ? "LIVE AUDIO STREAM // 16kHz MONO // WISPR-ACTIVE" : "WISPR FLOW SPECTRAL ASR // IDLE LATENCY < 280ms";
      ctx.fillText(statusStr, 12, 18);

      phase += isRecording ? 0.08 : 0.03;
      animFrameId = requestAnimationFrame(renderSpectrum);
    }
    renderSpectrum();
  }

  // Microphone Dictation Toggle
  if (micBtn) {
    micBtn.addEventListener("click", () => {
      if (!checkPractitionerAccess()) return;
      isRecording = !isRecording;
      if (isRecording) {
        micBtn.style.background = "#EF4444";
        micBtn.style.color = "#FFFFFF";
        micBtn.style.borderColor = "#EF4444";
        if (micStatus) {
          micStatus.textContent = "Wispr Flow Listening...";
          micStatus.className = "status-badge badge-urgent";
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
          const recognition = new SpeechRecognition();
          recognition.lang = "hi-IN";
          recognition.interimResults = true;
          recognition.onresult = (ev) => {
            const text = Array.from(ev.results).map(r => r[0].transcript).join("");
            if (transcriptBox) {
              transcriptBox.innerHTML = `<span style="color:#FFFFFF; font-weight:600;">Live Intake:</span> "${text}"`;
            }
          };
          try { recognition.start(); micBtn._rec = recognition; } catch(e){}
        }
      } else {
        micBtn.style.background = "#FFFFFF";
        micBtn.style.color = "#000000";
        micBtn.style.borderColor = "#FFFFFF";
        if (micStatus) {
          micStatus.textContent = "Intake recorded & parsed.";
          micStatus.className = "status-badge badge-live";
        }
        if (micBtn._rec) { try { micBtn._rec.stop(); } catch(e){} }
      }
    });
  }

  // TTS Voice directive
  if (playDirectiveBtn) {
    playDirectiveBtn.addEventListener("click", () => {
      if (!checkPractitionerAccess()) return;
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(directiveText.textContent);
        utt.lang = "hi-IN";
        utt.rate = 0.95;
        window.speechSynthesis.speak(utt);
      } else {
        alert(directiveText.textContent);
      }
    });
  }

  // Optical scan
  if (scanBiomarkerBtn) {
    scanBiomarkerBtn.addEventListener("click", () => {
      if (!checkPractitionerAccess()) return;
      scanBiomarkerBtn.textContent = "Processing pixel histogram...";
      setTimeout(() => {
        scanBiomarkerBtn.textContent = "Scan & Analyze Biomarker";
        alert(`Optical CV Analysis Complete:\n\nTelemetry: ${hudTelemetry.textContent}`);
      }, 600);
    });
  }

  // Emergency dispatch (Strictly zero emojis)
  if (dispatchAmbulanceBtn) {
    dispatchAmbulanceBtn.addEventListener("click", () => {
      if (!checkPractitionerAccess()) return;
      alert(
        `[EMERGENCY 108 DISPATCH CONFIRMED]\n\n` +
        `Patient: ${activeCase.patient}\n` +
        `Location: ${activeCase.panchayat}\n` +
        `Primary Finding: ${activeCase.triage_title}\n` +
        `Immediate Destination: District Hospital Nutrition Rehabilitation Centre (NRC).\n` +
        `Status: Ambulance en route with pediatric paramedic crew.`
      );
    });
  }

  // ABDM FHIR JSON modal
  if (viewFhirModalBtn && fhirModal && fhirJson) {
    viewFhirModalBtn.addEventListener("click", () => {
      const fhirDoc = {
        resourceType: "Bundle",
        id: "bundle-" + Math.random().toString(36).substr(2, 9),
        meta: {
          versionId: "1",
          lastUpdated: new Date().toISOString(),
          profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/DocumentBundle"]
        },
        type: "document",
        entry: [
          {
            fullUrl: "urn:uuid:patient-1",
            resource: {
              resourceType: "Patient",
              name: [{ text: activeCase.patient }],
              address: [{ district: "Rural District", line: [activeCase.panchayat] }]
            }
          },
          {
            fullUrl: "urn:uuid:practitioner-asha",
            resource: {
              resourceType: "Practitioner",
              identifier: [{ system: "https://nhsrcindia.gov.in/asha", value: activeCase.worker }],
              name: [{ text: "Smt. Sunita Devi (ASHA)" }]
            }
          },
          {
            fullUrl: "urn:uuid:composition-triage",
            resource: {
              resourceType: "Composition",
              status: "final",
              title: activeCase.triage_title,
              section: [
                { title: "Voice Intake", text: { status: "generated", div: `<div>Spoken: ${activeCase.cleaned}</div>` } },
                { title: "Biomarker Telemetry", text: { status: "generated", div: `<div>${activeCase.telemetry}</div>` } },
                { title: "Clinical Actions", text: { status: "generated", div: `<div>${activeCase.actions.join("; ")}</div>` } }
              ]
            }
          }
        ]
      };

      fhirJson.textContent = JSON.stringify(fhirDoc, null, 2);
      fhirModal.style.display = "flex";
    });

    if (closeModalBtn) closeModalBtn.addEventListener("click", () => { fhirModal.style.display = "none"; });
    if (copyFhirBtn) {
      copyFhirBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(fhirJson.textContent);
        copyFhirBtn.textContent = "Copied!";
        setTimeout(() => { copyFhirBtn.textContent = "Copy JSON"; }, 2000);
      });
    }
  }

  // Panchayat Hub ROI Calculator (index.html)
  if (panchayatSlider && panchayatVal && capexSaved && livesProtected) {
    function updateCalculator() {
      const count = parseInt(panchayatSlider.value, 10);
      panchayatVal.textContent = count.toLocaleString("en-IN");
      const savingsInrCr = ((count * 45000) / 10000000).toFixed(2);
      capexSaved.textContent = `₹${savingsInrCr} Cr`;
      const lives = Math.round(count * 4.2);
      livesProtected.textContent = lives.toLocaleString("en-IN");
    }

    panchayatSlider.addEventListener("input", updateCalculator);
    updateCalculator();
  }

  // Pilot Modal (index.html)
  if (pilotModal && pilotForm) {
    [openPilotBtn, openHeroPilotBtn].forEach(btn => {
      if (btn) btn.addEventListener("click", () => { pilotModal.style.display = "flex"; });
    });

    if (closePilotModalBtn) {
      closePilotModalBtn.addEventListener("click", () => { pilotModal.style.display = "none"; });
    }

    pilotForm.addEventListener("submit", (e) => {
      e.preventDefault();
      alert("Thank you! Your Gram Panchayat Pilot Request has been received. Our health-tech deployment team will contact you within 24 hours.");
      pilotModal.style.display = "none";
    });
  }

  // =========================================================================
  // PERSISTENT MAXIMISE / FULLSCREEN CONTROLLER
  // =========================================================================
  const MAXIMISE_KEY = "swasthya_maximised";
  function applyMaximiseState(isMax) {
    if (isMax) {
      document.body.classList.add("maximised-mode");
      if (fullscreenText) fullscreenText.textContent = "Restore";
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else {
      document.body.classList.remove("maximised-mode");
      if (fullscreenText) fullscreenText.textContent = "Restore";
      if (document.exitFullscreen && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }

  const savedMaximise = localStorage.getItem(MAXIMISE_KEY) === "true";
  if (savedMaximise) {
    applyMaximiseState(true);
  } else {
    if (fullscreenText) fullscreenText.textContent = "Restore";
  }

  if (toggleFullscreenBtn) {
    toggleFullscreenBtn.addEventListener("click", () => {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: "EKALAVYA_TOGGLE_FULLSCREEN" }, "*");
        return;
      }
      const isCurrentlyMax = document.body.classList.contains("maximised-mode") || !!document.fullscreenElement;
      const nextState = !isCurrentlyMax;
      localStorage.setItem(MAXIMISE_KEY, String(nextState));
      applyMaximiseState(nextState);
    });
  }

  // Initial Case load if on terminal page
  if (scenarioSelector) {
    loadCase("case_1");
  }
});


// =========================================================================
// 3D MOTION HARDWARE PARALLAX & VIDEO PROGRESS ENGINE
// =========================================================================
(function init3DHardwareMotion() {
  const showcase = document.getElementById("hardwareMotionShowcase");
  if (!showcase) return;

  const cards = showcase.querySelectorAll("[data-tilt]");
  const video = document.getElementById("durabilityVideoElem");
  const progressFill = document.getElementById("videoProgressFill");

  if (video && progressFill) {
    video.addEventListener("timeupdate", () => {
      if (video.duration) {
        const pct = (video.currentTime / video.duration) * 100;
        progressFill.style.width = pct + "%";
      }
    });
  }

  // Smooth Interactive 3D Perspective Tilt Tracking
  let mouseX = 0, mouseY = 0;
  let targetRx = 0, targetRy = 0;
  let currentRx = 0, currentRy = 0;

  showcase.addEventListener("mousemove", (e) => {
    const rect = showcase.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const midX = rect.width / 2;
    const midY = rect.height / 2;

    targetRy = ((x - midX) / midX) * 12; // degrees
    targetRx = -((y - midY) / midY) * 10; // degrees
  });

  showcase.addEventListener("mouseleave", () => {
    targetRx = 0;
    targetRy = 0;
  });

  function renderTilt() {
    currentRx += (targetRx - currentRx) * 0.08;
    currentRy += (targetRy - currentRy) * 0.08;

    cards.forEach((card, idx) => {
      const depthFactor = idx === 1 ? 1.15 : 0.95;
      const rx = currentRx * depthFactor;
      const ry = currentRy * depthFactor;
      card.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    });

    requestAnimationFrame(renderTilt);
  }

  requestAnimationFrame(renderTilt);
})();


// Drive Hero Showcase Video Progress Bar
(function initHeroShowcaseVideo() {
  const heroVid = document.getElementById("heroShowcaseVideo");
  const heroProg = document.getElementById("heroVideoProgressFill");
  if (heroVid && heroProg) {
    heroVid.addEventListener("timeupdate", () => {
      if (heroVid.duration) {
        const pct = (heroVid.currentTime / heroVid.duration) * 100;
        heroProg.style.width = pct + "%";
      }
    });
  }
})();
