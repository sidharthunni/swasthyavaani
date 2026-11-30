/**
 * Ekalavya - Section 02: Optical Scanner, Live 6-Vital X-Y Graph,
 * WHO Growth / MUAC Curve, Bayesian Risk Ranking, and Hardware Probe Bridge
 * (Butterfly iQ+ & Philips Lumify)
 */

(function () {
  "use strict";

  // =========================================================================
  // 1. State & Localized Scan Agent Responses (Malayalam + Hindi + English)
  // =========================================================================
  const vState = {
    activeTab: "vitals",       // "vitals" | "muac" | "risk"
    activeVitalFilter: "all",  // "all" | "rr" | "hr" | "spo2" | "temp" | "hb" | "bp"
    activeMuacMetric: "muac",  // "muac" | "wfa" | "hfa"
    patientAgeMo: 11,
    patientSex: "male",
    windowSec: 60,
    scannerSource: "probe",    // "probe" | "camera"
    connectedProbe: null,      // null | "butterfly" | "lumify"
    connectedDevices: {
      butterfly: false,
      lumify: false,
      band: false,
    },
    isScanning10s: false,
    scanCompleted: false,
    scanPhaseTick: 0,
    lang: "ml",
    miniWaveActive: false,

    // Live-varying 6 Pediatric Vitals
    vitals: {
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
      conf: 96.2,
    },

    // Time-series buffers (normalized 0.0 Normal -> 1.0 Critical)
    series: {
      rr:   [0.36, 0.37, 0.42, 0.48, 0.50, 0.56, 0.86, 0.90, 0.84, 0.78],
      hr:   [0.58, 0.55, 0.54, 0.60, 0.58, 0.62, 0.72, 0.75, 0.71, 0.68],
      spo2: [0.46, 0.39, 0.36, 0.35, 0.33, 0.25, 0.16, 0.14, 0.18, 0.24],
      temp: [0.30, 0.42, 0.56, 0.62, 0.59, 0.57, 0.63, 0.65, 0.64, 0.62],
      hb:   [0.72, 0.74, 0.75, 0.73, 0.76, 0.78, 0.77, 0.79, 0.76, 0.77],
      bp:   [0.32, 0.34, 0.35, 0.33, 0.36, 0.38, 0.37, 0.36, 0.35, 0.36],
    },
  };

  const SCAN_RESPONSES = {
    vitals: {
      ml: "സ്കാൻ പൂർത്തിയായി: താഴത്തെ കൺപോളയിൽ വിളർച്ചയും (Hb 6.4 g/dL) ഉയർന്ന ശ്വാസനിരക്കും (58/min) കണ്ടെത്തി. 6 വൈറ്റലുകൾ പ്ലോട്ട് ചെയ്യുന്നു.",
      hi: "स्कैन पूरा हुआ: निचली पलक में गंभीर पीलापन (Hb 6.4 g/dL) और तेज सांस (58/min) दर्ज की गई। 6 वाइटल्स प्लॉट किए जा रहे हैं।",
      en: "Scan complete: Pallor (Hb 6.4 g/dL) & elevated respiratory rate (58/min) detected. Plotting 6 live vitals.",
    },
    muac: {
      ml: "MUAC അളവ് 11.2 cm ആയി രേഖപ്പെടുത്തി (Z-Score -3.4 SD). WHO SAM റെഡ് കർവിൽ പ്ലോട്ട് ചെയ്യുകയും അടിയന്തര റഫറൽ അപ്ഡേറ്റ് ചെയ്യുകയും ചെയ്യുന്നു.",
      hi: "MUAC माप 11.2 cm दर्ज किया गया (Z-Score -3.4 SD)। WHO SAM रेड कर्व पर प्लॉट कर रेफरल अलर्ट अपडेट किया जा रहा है।",
      en: "MUAC measured at 11.2 cm (Z-Score -3.4 SD). Plotting on WHO SAM curve and updating referral alert.",
    },
    risk: {
      ml: "ബയേഷ്യൻ റിസ്ക് മോഡൽ അപ്ഡേറ്റ് ചെയ്തു: ഗുരുതര ന്യൂമോണിയ (89%), ഗുരുതര അനീമിയ (74%) എന്നിവ സ്ഥിരീകരിച്ചു. 108 റഫറലിന് തയ്യാറാണ്.",
      hi: "बायेसियन रिस्क मॉडल अपडेट हुआ: गंभीर निमोनिया (89%) और गंभीर एनीमिया (74%) की पुष्टि हुई। 108 रेफरल के लिए तैयार।",
      en: "Risk model updated: Severe Pneumonia (89%) and Severe Anemia (74%) flagged. Ready for 108 escalation.",
    },
    probe_butterfly: {
      ml: "Butterfly iQ+ പ്രോബ് USB-C വഴി കണക്ട് ചെയ്തു. ശ്വാസകോശവും പീഡിയാട്രിക് വൈറ്റൽ ടെലിമെട്രിയും ലൈവായി സ്ട്രീം ചെയ്യുന്നു.",
      hi: "Butterfly iQ+ प्रोब USB-C के माध्यम से जुड़ गया है। पीडियाट्रिक अल्ट्रासाउंड और वाइटल टेलीमेट्री लाइव स्ट्रीम हो रही है।",
      en: "Butterfly iQ+ probe connected via USB-C. Streaming certified pediatric ultrasound & vital telemetry.",
    },
    probe_lumify: {
      ml: "Philips Lumify L12-4 പ്രോബ് കണക്ട് ചെയ്തു. ഉയർന്ന റെസല്യൂഷൻ പീഡിയാട്രിക് സ്കാൻ ടെലിമെട്രി സജീവമാണ്.",
      hi: "Philips Lumify L12-4 प्रोब जुड़ गया है। उच्च-रिज़ॉल्यूशन पीडियाट्रिक स्कैन टेलीमेट्री सक्रिय है।",
      en: "Philips Lumify L12-4 probe connected. High-resolution pediatric scan telemetry active.",
    },
    probe_band: {
      ml: "Omron / BPL ബൈസെപ് വൈറ്റൽ കഫ് കണക്ട് ചെയ്തു. രക്തസമ്മർദ്ദം, SpO2, ഹൃദയമിടിപ്പ് എന്നിവ സ്ട്രീം ചെയ്യാൻ തയ്യാറാണ്.",
      hi: "Omron / BPL बांह का वाइटल्स कफ जुड़ गया है। बीपी, SpO2 और हार्ट रेट लाइव स्ट्रीम के लिए तैयार हैं।",
      en: "Omron / BPL bicep vitals cuff connected. Ready to stream BP, SpO2, HR, RR, and Temp.",
    },
    scan_complete: {
      ml: "10 സെക്കൻഡ് ഹാർഡ്‌വെയർ സ്കാനും വൈറ്റൽ പരിശോധനയും പൂർത്തിയായി. എല്ലാ 3 ഗ്രാഫുകളും അപ്ഡേറ്റ് ചെയ്തു. ഇനി ഡിസീസ് റിസ്ക് ഗ്രാഫ് പരിശോധിച്ച് രക്തപരിശോധന അംഗീകരിക്കുക.",
      hi: "10 सेकंड का हार्डवेयर स्कैन और वाइटल परीक्षण पूरा हुआ। तीनों ग्राफ अपडेट हो गए हैं। अब डिजीज रिस्क ग्राफ देखकर रक्त परीक्षण को स्वीकृति दें।",
      en: "10-second hardware scan & vitals test complete. All 3 graphs updated. Review Disease Risk Ranking to approve prioritized blood test.",
    },
  };

  // =========================================================================
  // 2. DOM Elements
  // =========================================================================
  const el = {
    ageSelect: document.getElementById("patientAgeSelect"),
    windowSelect: document.getElementById("telemetryWindowSelect"),
    sexSelect: document.getElementById("patientSexSelect"),
    btnSourceCamera: document.getElementById("btnSourceCamera"),
    btnSourceProbe: document.getElementById("btnSourceProbe"),
    cameraPane: document.getElementById("cameraViewfinderPane"),
    probePane: document.getElementById("hardwareProbePane"),
    liveCamVideo: document.getElementById("liveCameraVideo"),
    demoOpticalCanvas: document.getElementById("demoOpticalCanvas"),
    btnEnableLiveCam: document.getElementById("btnEnableLiveCam"),
    hudCaption: document.getElementById("hudViewfinderCaption"),
    probeConnState: document.getElementById("probeConnectionState"),
    probeCardButterfly: document.getElementById("probeCardButterfly"),
    probeCardLumify: document.getElementById("probeCardLumify"),
    probeCardBand: document.getElementById("probeCardBand"),
    scanStatusLabel: document.getElementById("sec02ScanStatusLabel"),
    scanCountdown: document.getElementById("sec02ScanCountdown"),
    btnRunSimulatedScan: document.getElementById("btnRunSimulatedScan"),
    roGrid: document.getElementById("opticalReadoutsGrid"),
    miniWaveCanvas: document.getElementById("miniAgentWaveCanvas"),
    sec02AgentNative: document.getElementById("sec02AgentNative"),
    sec02AgentEnglish: document.getElementById("sec02AgentEnglish"),
    btnReplayScanVoice: document.getElementById("btnReplayScanVoice"),
    tabBtnVitals: document.getElementById("tabBtnVitals"),
    tabBtnMuac: document.getElementById("tabBtnMuac"),
    tabBtnRisk: document.getElementById("tabBtnRisk"),
    paneVitals: document.getElementById("vtabPaneVitals"),
    paneMuac: document.getElementById("vtabPaneMuac"),
    paneRisk: document.getElementById("vtabPaneRisk"),
    liveVitalsCanvas: document.getElementById("liveVitalsCanvas"),
    whoMuacCanvas: document.getElementById("whoMuacCanvas"),
    riskRowsMount: document.getElementById("riskRowsMount"),
    riskConfidenceVal: document.getElementById("riskConfidenceVal"),
    sec02ActiveModelTag: document.getElementById("sec02ActiveModelTag"),
    // Pill & Tooltip Readouts
    pillValRR: document.getElementById("pillValRR"),
    pillValHR: document.getElementById("pillValHR"),
    pillValSpO2: document.getElementById("pillValSpO2"),
    pillValTemp: document.getElementById("pillValTemp"),
    pillValHb: document.getElementById("pillValHb"),
    pillValBP: document.getElementById("pillValBP"),
    tooltipPatientHead: document.getElementById("tooltipPatientHead"),
    ttRR: document.getElementById("ttRR"),
    ttHR: document.getElementById("ttHR"),
    ttSpO2: document.getElementById("ttSpO2"),
    ttTemp: document.getElementById("ttTemp"),
    ttHb: document.getElementById("ttHb"),
    ttBP: document.getElementById("ttBP"),
  };

  if (!el.liveVitalsCanvas) return;

  // =========================================================================
  // 3. Language Sync & Audio Synthesis for Section 02 Agent Box
  // =========================================================================
  let currentSec02Audio = null;

  function getActiveLang() {
    const enBtn = document.getElementById("langBtnEn");
    if (enBtn && enBtn.classList.contains("active")) return "en";
    const hiBtn = document.getElementById("langBtnHi");
    if (hiBtn && hiBtn.classList.contains("active")) return "hi";
    return "ml";
  }

  function updateSection02AgentText(key, speakNow) {
    vState.lang = getActiveLang();
    const pack = SCAN_RESPONSES[key] || SCAN_RESPONSES.vitals;
    const nativeText = vState.lang === "ml" ? pack.ml : vState.lang === "hi" ? pack.hi : pack.en;
    el.sec02AgentNative.textContent = nativeText;
    el.sec02AgentEnglish.textContent = `EN: ${pack.en}`;
    if (speakNow) {
      speakSection02Audio(nativeText, vState.lang);
    }
  }

  async function speakSection02Audio(text, lang) {
    if (window.EkalavyaVoice) {
      window.EkalavyaVoice.speak(text, lang, {
        rate: 1.16,
        onStart: () => { vState.miniWaveActive = true; },
        onEnd: () => { vState.miniWaveActive = false; },
      });
      return;
    }
    fallbackSpeak(text, lang);
  }

  function fallbackSpeak(text, lang) {
    if (!("speechSynthesis" in window)) {
      setTimeout(() => { vState.miniWaveActive = false; }, 3200);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "ml" ? "ml-IN" : "hi-IN";
    u.rate = 0.94;
    u.onend = () => { vState.miniWaveActive = false; };
    u.onerror = () => { vState.miniWaveActive = false; };
    window.speechSynthesis.speak(u);
  }

  // Listen to Section 01 language toggles (Malayalam, Hindi, English + 22-language dropdown)
  const langBtnMl = document.getElementById("langBtnMl");
  const langBtnHi = document.getElementById("langBtnHi");
  const langBtnEn = document.getElementById("langBtnEn");
  const cockpitLangDropdown = document.getElementById("cockpitLangDropdown");
  if (langBtnMl) langBtnMl.addEventListener("click", () => setTimeout(() => updateSection02AgentText(vState.activeTab, false), 30));
  if (langBtnHi) langBtnHi.addEventListener("click", () => setTimeout(() => updateSection02AgentText(vState.activeTab, false), 30));
  if (langBtnEn) langBtnEn.addEventListener("click", () => setTimeout(() => updateSection02AgentText(vState.activeTab, false), 30));
  if (cockpitLangDropdown) cockpitLangDropdown.addEventListener("change", () => setTimeout(() => updateSection02AgentText(vState.activeTab, false), 30));

  el.btnReplayScanVoice.addEventListener("click", () => {
    const lang = getActiveLang();
    speakSection02Audio(el.sec02AgentNative.textContent, lang);
  });

  // =========================================================================
  // 4. Procedural Clinical Optical Viewfinder (Eye Conjunctiva / MUAC Tape)
  // =========================================================================
  const optCtx = el.demoOpticalCanvas.getContext("2d");
  let optPhase = 0;

  function drawDemoOpticalViewfinder() {
    requestAnimationFrame(drawDemoOpticalViewfinder);
    if (vState.scannerSource !== "camera" || vState.liveCamStream) return;

    const w = el.demoOpticalCanvas.width;
    const h = el.demoOpticalCanvas.height;
    optPhase += 0.025;

    // Subtle monochrome medical camera background
    const bg = optCtx.createRadialGradient(w * 0.5, h * 0.46, 30, w * 0.5, h * 0.5, w * 0.65);
    bg.addColorStop(0, "#2C2C32");
    bg.addColorStop(0.55, "#141418");
    bg.addColorStop(1, "#060608");
    optCtx.fillStyle = bg;
    optCtx.fillRect(0, 0, w, h);

    if (vState.activeTab === "muac") {
      // Clinical MUAC Arm & Graduated Tape Visualization
      optCtx.save();
      // Pediatric arm contour
      optCtx.fillStyle = "rgba(180, 180, 190, 0.22)";
      optCtx.beginPath();
      optCtx.ellipse(w * 0.5, h * 0.46, 130, 175, -0.18, 0, Math.PI * 2);
      optCtx.fill();

      // MUAC Tape band across arm
      optCtx.translate(w * 0.5, h * 0.46);
      optCtx.rotate(0.18);
      optCtx.fillStyle = "rgba(240, 240, 245, 0.85)";
      optCtx.fillRect(-138, -28, 290, 56);

      // Millimeter graduation ticks
      optCtx.strokeStyle = "#18181B";
      optCtx.lineWidth = 2;
      for (let x = -125; x <= 140; x += 12) {
        const tall = x % 24 === 0 ? 22 : 12;
        optCtx.beginPath();
        optCtx.moveTo(x, -28);
        optCtx.lineTo(x, -28 + tall);
        optCtx.stroke();
      }

      // Highlighted reading window (11.2 cm)
      optCtx.strokeStyle = "#09090B";
      optCtx.lineWidth = 3;
      optCtx.strokeRect(-26, -22, 52, 44);
      optCtx.fillStyle = "#09090B";
      optCtx.font = "bold 16px monospace";
      optCtx.textAlign = "center";
      optCtx.fillText(`${vState.vitals.muacCm.toFixed(1)}`, 0, 6);
      optCtx.restore();
    } else {
      // Clinical Lower Eyelid Conjunctiva & Pupil Optical View
      optCtx.save();
      const cx = w * 0.5;
      const cy = h * 0.46;

      // Almond eye sclera
      optCtx.fillStyle = "rgba(225, 225, 232, 0.28)";
      optCtx.beginPath();
      optCtx.moveTo(cx - 145, cy);
      optCtx.quadraticCurveTo(cx, cy - 95, cx + 145, cy);
      optCtx.quadraticCurveTo(cx, cy + 95, cx - 145, cy);
      optCtx.closePath();
      optCtx.fill();

      // Iris & Pupil with subtle micro-saccade
      const dx = Math.sin(optPhase * 0.9) * 3;
      const dy = Math.cos(optPhase * 0.7) * 2;
      const irisGrad = optCtx.createRadialGradient(cx + dx, cy + dy, 8, cx + dx, cy + dy, 54);
      irisGrad.addColorStop(0, "#050507");
      irisGrad.addColorStop(0.55, "#18181D");
      irisGrad.addColorStop(0.9, "#3F3F46");
      irisGrad.addColorStop(1, "rgba(255,255,255,0.2)");
      optCtx.fillStyle = irisGrad;
      optCtx.beginPath();
      optCtx.arc(cx + dx, cy + dy, 54, 0, Math.PI * 2);
      optCtx.fill();

      // Specular catchlight
      optCtx.fillStyle = "rgba(255,255,255,0.75)";
      optCtx.beginPath();
      optCtx.arc(cx + dx + 16, cy + dy - 16, 7, 0, Math.PI * 2);
      optCtx.fill();

      // Lower palpebral conjunctiva ROI arc
      optCtx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      optCtx.lineWidth = 1.5;
      optCtx.setLineDash([4, 4]);
      optCtx.beginPath();
      optCtx.arc(cx, cy + 16, 76, 0.25 * Math.PI, 0.75 * Math.PI);
      optCtx.stroke();
      optCtx.restore();
    }

    // Subtle film telemetry grain grid
    optCtx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    optCtx.lineWidth = 1;
    for (let x = 0; x < w; x += 64) {
      optCtx.beginPath();
      optCtx.moveTo(x, 0);
      optCtx.lineTo(x, h);
      optCtx.stroke();
    }
  }

  // =========================================================================
  // 5. Mini Horizontal Agent Audio Waveform
  // =========================================================================
  const miniCtx = el.miniWaveCanvas.getContext("2d");
  let miniPhase = 0;

  function drawMiniWaveLoop() {
    requestAnimationFrame(drawMiniWaveLoop);
    const w = el.miniWaveCanvas.width;
    const h = el.miniWaveCanvas.height;
    miniCtx.clearRect(0, 0, w, h);

    const bars = 64;
    const gap = w / bars;
    miniPhase += vState.miniWaveActive ? 0.14 : 0.035;

    for (let i = 0; i < bars; i++) {
      const env = Math.sin((i / bars) * Math.PI);
      const wave = Math.abs(Math.sin(i * 0.45 + miniPhase) * Math.cos(i * 0.22 - miniPhase * 0.7));
      const amp = vState.miniWaveActive ? (4 + wave * 32 * env) : (2 + wave * 12 * env);
      const x = i * gap + gap * 0.5;
      const y = (h - amp) / 2;

      miniCtx.fillStyle = vState.miniWaveActive
        ? "rgba(255, 255, 255, 0.85)"
        : "rgba(255, 255, 255, 0.35)";
      miniCtx.fillRect(x, y, 2.2, amp);
    }
  }

  // =========================================================================
  // 6. Live 6-Vital X-Y Graph (Canvas 2D)
  // =========================================================================
  const vitalsCtx = el.liveVitalsCanvas.getContext("2d");

  function drawLiveVitalsGraph() {
    const canvas = el.liveVitalsCanvas;
    const w = canvas.width;
    const h = canvas.height;
    const padL = 78;
    const padR = 46;
    const padT = 28;
    const padB = 48;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    vitalsCtx.clearRect(0, 0, w, h);

    // 1. Background Grid
    vitalsCtx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    vitalsCtx.lineWidth = 1;
    const yLabels = [
      { y: 0.0, label: "Normal" },
      { y: 0.25, label: "Watch" },
      { y: 0.50, label: "Elevated" },
      { y: 0.75, label: "Severe" },
      { y: 1.0, label: "Critical" },
    ];
    yLabels.forEach((item) => {
      const py = padT + plotH * (1 - item.y);
      vitalsCtx.beginPath();
      vitalsCtx.moveTo(padL, py);
      vitalsCtx.lineTo(padL + plotW, py);
      vitalsCtx.stroke();

      vitalsCtx.fillStyle = "#71717A";
      vitalsCtx.font = "11px monospace";
      vitalsCtx.textAlign = "right";
      vitalsCtx.fillText(item.label, padL - 12, py + 4);
    });

    const xTicks = 6;
    for (let i = 0; i <= xTicks; i++) {
      const px = padL + (plotW / xTicks) * i;
      vitalsCtx.beginPath();
      vitalsCtx.moveTo(px, padT);
      vitalsCtx.lineTo(px, padT + plotH);
      vitalsCtx.stroke();

      const secLabel = i === xTicks ? "LIVE" : `${Math.round((vState.windowSec / xTicks) * i)}s`;
      vitalsCtx.fillStyle = i === xTicks ? "#FFFFFF" : "#71717A";
      vitalsCtx.font = "11px monospace";
      vitalsCtx.textAlign = "center";
      vitalsCtx.fillText(secLabel, px, padT + plotH + 20);
    }

    // Axis titles
    vitalsCtx.save();
    vitalsCtx.translate(18, padT + plotH / 2);
    vitalsCtx.rotate(-Math.PI / 2);
    vitalsCtx.fillStyle = "#A1A1AA";
    vitalsCtx.font = "10.5px monospace";
    vitalsCtx.textAlign = "center";
    vitalsCtx.fillText(`AGE-NORMALIZED SCALE (${vState.patientAgeMo} MO)`, 0, 0);
    vitalsCtx.restore();

    vitalsCtx.fillStyle = "#A1A1AA";
    vitalsCtx.font = "10.5px monospace";
    vitalsCtx.textAlign = "center";
    vitalsCtx.fillText("TIME (00:00 -> LIVE)", padL + plotW / 2, h - 8);

    // 2. Normal Pediatric Band (hatched shading between 0.20 and 0.48)
    const bandTop = padT + plotH * (1 - 0.48);
    const bandBot = padT + plotH * (1 - 0.20);
    vitalsCtx.save();
    vitalsCtx.fillStyle = "rgba(255, 255, 255, 0.035)";
    vitalsCtx.fillRect(padL, bandTop, plotW, bandBot - bandTop);
    vitalsCtx.strokeStyle = "rgba(255, 255, 255, 0.07)";
    vitalsCtx.lineWidth = 1;
    vitalsCtx.beginPath();
    vitalsCtx.rect(padL, bandTop, plotW, bandBot - bandTop);
    vitalsCtx.clip();
    for (let x = padL - 100; x < padL + plotW + 100; x += 10) {
      vitalsCtx.beginPath();
      vitalsCtx.moveTo(x, bandBot);
      vitalsCtx.lineTo(x + 90, bandTop);
      vitalsCtx.stroke();
    }
    vitalsCtx.restore();

    vitalsCtx.fillStyle = "#71717A";
    vitalsCtx.font = "10px monospace";
    vitalsCtx.textAlign = "center";
    vitalsCtx.fillText("NORMAL PEDIATRIC BAND", padL + plotW * 0.52, (bandTop + bandBot) / 2 + 4);

    // 3. IMNCI Danger Threshold Line (at y = 0.75)
    const dangerY = padT + plotH * (1 - 0.75);
    vitalsCtx.save();
    vitalsCtx.strokeStyle = "rgba(255, 255, 255, 0.78)";
    vitalsCtx.lineWidth = 1.6;
    vitalsCtx.setLineDash([6, 6]);
    vitalsCtx.beginPath();
    vitalsCtx.moveTo(padL, dangerY);
    vitalsCtx.lineTo(padL + plotW, dangerY);
    vitalsCtx.stroke();
    vitalsCtx.restore();

    vitalsCtx.fillStyle = "#E4E4E7";
    vitalsCtx.font = "10.5px monospace";
    vitalsCtx.textAlign = "left";
    vitalsCtx.fillText("IMNCI DANGER THRESHOLD (CRITICAL)", padL + 8, dangerY - 8);

    // 4. Plot All 6 Vital Curves (Dark-Adapted Clinical Accents: Crimson RR, Amber HR, Teal SpO2)
    const curveSpecs = [
      { key: "rr",   stroke: "#EF4444", width: 2.8, dash: [] },
      { key: "hr",   stroke: "#F59E0B", width: 2.0, dash: [7, 5] },
      { key: "spo2", stroke: "#2DD4BF", width: 2.0, dash: [] },
      { key: "temp", stroke: "rgba(228, 228, 231, 0.78)", width: 1.5, dash: [2, 4] },
      { key: "hb",   stroke: "rgba(248, 113, 113, 0.65)", width: 1.5, dash: [10, 4, 2, 4] },
      { key: "bp",   stroke: "rgba(161, 161, 170, 0.6)", width: 1.3, dash: [3, 6] },
    ];

    const liveX = padL + plotW * 0.94;

    // Live vertical cursor line
    vitalsCtx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    vitalsCtx.lineWidth = 1.2;
    vitalsCtx.beginPath();
    vitalsCtx.moveTo(liveX, padT);
    vitalsCtx.lineTo(liveX, padT + plotH);
    vitalsCtx.stroke();

    curveSpecs.forEach((spec) => {
      const isFocused = vState.activeVitalFilter === "all" || vState.activeVitalFilter === spec.key;
      const pts = vState.series[spec.key];
      const stepX = (liveX - padL) / (pts.length - 1);

      vitalsCtx.save();
      vitalsCtx.globalAlpha = isFocused ? 1.0 : 0.14;
      vitalsCtx.strokeStyle = spec.stroke;
      vitalsCtx.lineWidth = vState.activeVitalFilter === spec.key ? 3.2 : spec.width;
      vitalsCtx.setLineDash(spec.dash);

      vitalsCtx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const px = padL + i * stepX;
        const py = padT + plotH * (1 - pts[i]);
        if (i === 0) {
          vitalsCtx.moveTo(px, py);
        } else {
          const prevX = padL + (i - 1) * stepX;
          const prevY = padT + plotH * (1 - pts[i - 1]);
          const midX = (prevX + px) / 2;
          vitalsCtx.bezierCurveTo(midX, prevY, midX, py, px, py);
        }
      }
      vitalsCtx.stroke();

      // Glowing terminal dot at LIVE cursor
      if (isFocused) {
        const lastY = padT + plotH * (1 - pts[pts.length - 1]);
        vitalsCtx.setLineDash([]);
        vitalsCtx.shadowColor = "#FFFFFF";
        vitalsCtx.shadowBlur = 12;
        vitalsCtx.fillStyle = "#FFFFFF";
        vitalsCtx.beginPath();
        vitalsCtx.arc(liveX, lastY, 4.2, 0, Math.PI * 2);
        vitalsCtx.fill();
      }
      vitalsCtx.restore();
    });
  }

  // =========================================================================
  // 7. WHO Growth / MUAC Curve (Canvas 2D - Live Varying Patient Marker)
  // =========================================================================
  const muacCtx = el.whoMuacCanvas.getContext("2d");

  function drawWhoMuacGraph() {
    const canvas = el.whoMuacCanvas;
    const w = canvas.width;
    const h = canvas.height;
    const padL = 72;
    const padR = 46;
    const padT = 26;
    const padB = 48;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    muacCtx.clearRect(0, 0, w, h);

    // Metric configuration (MUAC, Weight-for-Age, Height-for-Age)
    const sexOffset = vState.patientSex === "female" ? -0.2 : 0.0;
    let cfg;
    if (vState.activeMuacMetric === "wfa") {
      cfg = {
        yMin: 4, yMax: 22, yStep: 3, unit: "kg",
        yLabel: "WEIGHT-FOR-AGE (kg)",
        medianFn: (m) => 3.5 + 4.4 * Math.log(1 + m / 3.4) + sexOffset * 1.4,
        mamFn: (m) => 2.8 + 3.7 * Math.log(1 + m / 3.5) + sexOffset * 1.2,
        samFn: (m) => 2.3 + 3.1 * Math.log(1 + m / 3.6) + sexOffset * 1.0,
        patientVal: vState.vitals.weightKg,
        samLabel: "SEVERE UNDERWEIGHT (-3 SD)",
        mamLabel: "MODERATE UNDERWEIGHT (-2 SD)",
        statusTag: "UNDERWEIGHT (IMNCI RED)",
      };
    } else if (vState.activeMuacMetric === "hfa") {
      cfg = {
        yMin: 50, yMax: 115, yStep: 10, unit: "cm",
        yLabel: "HEIGHT-FOR-AGE (cm)",
        medianFn: (m) => 50 + 21.5 * Math.log(1 + m / 4.2) + sexOffset * 3.0,
        mamFn: (m) => 47 + 19.6 * Math.log(1 + m / 4.3) + sexOffset * 2.5,
        samFn: (m) => 44.5 + 18.0 * Math.log(1 + m / 4.4) + sexOffset * 2.0,
        patientVal: vState.vitals.heightCm,
        samLabel: "SEVERE STUNTING (-3 SD)",
        mamLabel: "MODERATE STUNTING (-2 SD)",
        statusTag: "STUNTED (IMNCI YELLOW)",
      };
    } else {
      cfg = {
        yMin: 10, yMax: 16, yStep: 1, unit: "cm",
        yLabel: "MUAC CIRCUMFERENCE (cm)",
        medianFn: (m) => 11.0 + 1.68 * Math.log(1 + m / 5.5) + sexOffset,
        mamFn: (m) => 10.55 + 1.32 * Math.log(1 + m / 5.5) + sexOffset,
        samFn: (m) => 10.1 + 0.98 * Math.log(1 + m / 5.5) + sexOffset,
        patientVal: vState.vitals.muacCm,
        samLabel: "SAM CRITICAL (<11.5 cm)",
        mamLabel: "MAM THRESHOLD (<12.5 cm)",
        statusTag: "SAM ZONE (IMNCI RED)",
      };
    }

    const mapX = (mo) => padL + (mo / 60) * plotW;
    const mapY = (val) => padT + plotH * (1 - (val - cfg.yMin) / (cfg.yMax - cfg.yMin));

    // Gridlines
    muacCtx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    muacCtx.lineWidth = 1;
    for (let y = cfg.yMin; y <= cfg.yMax; y += cfg.yStep) {
      const py = mapY(y);
      muacCtx.beginPath();
      muacCtx.moveTo(padL, py);
      muacCtx.lineTo(padL + plotW, py);
      muacCtx.stroke();

      muacCtx.fillStyle = "#71717A";
      muacCtx.font = "11px monospace";
      muacCtx.textAlign = "right";
      muacCtx.fillText(String(y), padL - 10, py + 4);
    }

    for (let m = 0; m <= 60; m += 10) {
      const px = mapX(m);
      muacCtx.beginPath();
      muacCtx.moveTo(px, padT);
      muacCtx.lineTo(px, padT + plotH);
      muacCtx.stroke();

      muacCtx.fillStyle = "#71717A";
      muacCtx.font = "11px monospace";
      muacCtx.textAlign = "center";
      muacCtx.fillText(String(m), px, padT + plotH + 20);
    }

    // Axis Labels
    muacCtx.save();
    muacCtx.translate(18, padT + plotH / 2);
    muacCtx.rotate(-Math.PI / 2);
    muacCtx.fillStyle = "#A1A1AA";
    muacCtx.font = "10.5px monospace";
    muacCtx.textAlign = "center";
    muacCtx.fillText(cfg.yLabel, 0, 0);
    muacCtx.restore();

    muacCtx.fillStyle = "#A1A1AA";
    muacCtx.font = "10.5px monospace";
    muacCtx.textAlign = "center";
    muacCtx.fillText("AGE IN MONTHS (0 -> 60 MO)", padL + plotW / 2, h - 8);

    // Hatched SAM Critical Zone under SAM curve
    muacCtx.save();
    muacCtx.beginPath();
    muacCtx.moveTo(mapX(0), mapY(cfg.yMin));
    for (let m = 0; m <= 60; m += 2) {
      muacCtx.lineTo(mapX(m), mapY(cfg.samFn(m)));
    }
    muacCtx.lineTo(mapX(60), mapY(cfg.yMin));
    muacCtx.closePath();
    muacCtx.fillStyle = "rgba(255, 255, 255, 0.03)";
    muacCtx.fill();
    muacCtx.clip();
    muacCtx.strokeStyle = "rgba(255, 255, 255, 0.075)";
    for (let x = padL - 200; x < padL + plotW + 200; x += 10) {
      muacCtx.beginPath();
      muacCtx.moveTo(x, padT + plotH);
      muacCtx.lineTo(x + 150, padT);
      muacCtx.stroke();
    }
    muacCtx.restore();

    // Helper to draw WHO reference curve
    function drawRefCurve(fn, stroke, width, dash, labelText) {
      muacCtx.save();
      muacCtx.strokeStyle = stroke;
      muacCtx.lineWidth = width;
      muacCtx.setLineDash(dash);
      muacCtx.beginPath();
      for (let m = 0; m <= 60; m += 2) {
        const px = mapX(m);
        const py = mapY(fn(m));
        if (m === 0) muacCtx.moveTo(px, py);
        else muacCtx.lineTo(px, py);
      }
      muacCtx.stroke();
      muacCtx.restore();

      const endY = mapY(fn(60));
      muacCtx.fillStyle = stroke;
      muacCtx.font = "10.5px monospace";
      muacCtx.textAlign = "right";
      muacCtx.fillText(labelText, padL + plotW - 6, endY - 8);
    }

    drawRefCurve(cfg.medianFn, "#2DD4BF", 2.0, [], "MEDIAN / 50th");
    drawRefCurve(cfg.mamFn, "#F59E0B", 1.7, [6, 5], cfg.mamLabel);
    drawRefCurve(cfg.samFn, "#EF4444", 2.3, [5, 5], cfg.samLabel);

    // Patient Plotted Point (Glowing Crimson Marker + Floating Callout Box)
    const px = mapX(vState.patientAgeMo);
    const py = mapY(cfg.patientVal);

    muacCtx.save();
    muacCtx.shadowColor = "#EF4444";
    muacCtx.shadowBlur = 20;
    muacCtx.fillStyle = "#EF4444";
    muacCtx.beginPath();
    muacCtx.arc(px, py, 6.4, 0, Math.PI * 2);
    muacCtx.fill();
    muacCtx.strokeStyle = "rgba(239, 68, 68, 0.5)";
    muacCtx.lineWidth = 2;
    muacCtx.beginPath();
    muacCtx.arc(px, py, 12, 0, Math.PI * 2);
    muacCtx.stroke();
    muacCtx.restore();

    // Floating Callout Box next to patient dot
    const boxW = 200;
    const boxH = 68;
    const boxX = Math.min(padL + plotW - boxW - 8, px + 18);
    const boxY = Math.max(padT + 8, py - 34);

    muacCtx.fillStyle = "rgba(8, 8, 10, 0.92)";
    muacCtx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    muacCtx.lineWidth = 1.2;
    muacCtx.beginPath();
    muacCtx.roundRect(boxX, boxY, boxW, boxH, 8);
    muacCtx.fill();
    muacCtx.stroke();

    muacCtx.fillStyle = "#FFFFFF";
    muacCtx.font = "bold 11px monospace";
    muacCtx.textAlign = "left";
    muacCtx.fillText(`PATIENT: ${vState.patientAgeMo} MO (${vState.patientSex.toUpperCase()})`, boxX + 12, boxY + 20);
    muacCtx.fillStyle = "#D4D4D8";
    muacCtx.font = "11px monospace";
    muacCtx.fillText(`• ${vState.activeMuacMetric.toUpperCase()} ${cfg.patientVal.toFixed(1)} ${cfg.unit}`, boxX + 12, boxY + 38);
    muacCtx.fillText(`• ${cfg.statusTag}`, boxX + 12, boxY + 54);
  }

  // =========================================================================
  // 8. Bayesian Disease Risk Ranking Board
  // =========================================================================
  function renderRiskRanking() {
    const v = vState.vitals;
    const pneu = Math.min(96, Math.max(82, Math.round(89 + (v.rr - 58) * 1.4)));
    const anem = Math.min(86, Math.max(66, Math.round(74 + (6.4 - v.hb) * 12)));
    const sam  = Math.min(70, Math.max(48, Math.round(58 + (11.2 - v.muacCm) * 14)));
    const mal  = Math.min(30, Math.max(15, Math.round(21 + (v.temp - 39.1) * 8)));
    const sep  = Math.min(22, Math.max(10, Math.round(14 + (v.hr - 152) * 0.6)));

    const items = [
      {
        title: "01 / SEVERE PNEUMONIA (IMNCI RED)",
        pct: pneu,
        tier: "tier-high",
        drivers: `DRIVERS: RR ${Math.round(v.rr)}/m · CHEST INDRAWING · FEVER 72H`,
      },
      {
        title: "02 / SEVERE ANEMIA WITH HEART FAILURE",
        pct: anem,
        tier: "tier-med",
        drivers: `DRIVERS: HB_EST ${v.hb.toFixed(1)} g/dL · PALLOR+ · HR ${Math.round(v.hr)} bpm`,
      },
      {
        title: "03 / SEVERE ACUTE MALNUTRITION (SAM)",
        pct: sam,
        tier: "tier-hatch",
        drivers: `DRIVERS: MUAC ${v.muacCm.toFixed(1)} cm · Z-SCORE ${v.zScore.toFixed(1)} SD`,
      },
      {
        title: "04 / CEREBRAL MALARIA",
        pct: mal,
        tier: "tier-low",
        drivers: `DRIVERS: FEVER ${v.temp.toFixed(1)}°C · RDT PENDING`,
      },
      {
        title: "05 / EARLY PEDIATRIC SEPSIS",
        pct: sep,
        tier: "tier-low",
        drivers: "DRIVERS: TACHYCARDIA · MONITORING",
      },
    ];

    el.riskRowsMount.innerHTML = items
      .map(
        (it) => `
        <div class="risk-row-item">
          <div class="risk-row-title">${it.title}</div>
          <div class="risk-bar-track-wrap">
            <div class="risk-bar-track">
              <div class="risk-bar-fill ${it.tier}" style="width: ${it.pct}%;"></div>
            </div>
            <div class="risk-pct-val">${it.pct}%</div>
          </div>
          <div class="risk-row-drivers">${it.drivers}</div>
        </div>
      `
      )
      .join("");
  }

  // =========================================================================
  // 9. Live Optical Readouts & Telemetry Heartbeat (Updates every 900ms)
  // =========================================================================
  function updateOpticalReadoutsPanel() {
    const v = vState.vitals;
    if (vState.activeTab === "muac") {
      el.hudCaption.innerHTML = "LIVE VIEWFINDER &bull; ALIGN MID-UPPER ARM TAPE<br />AUTO-FOCUS ACTIVE";
      el.roGrid.innerHTML = `
        <div class="readout-row"><span class="readout-key">MUAC_CV:</span><span class="readout-val val-critical">${(v.muacCm * 10).toFixed(1)} mm (${v.muacCm.toFixed(1)} cm)</span></div>
        <div class="readout-row"><span class="readout-key">TAPE_SEG:</span><span class="readout-val">LOCKED</span></div>
        <div class="readout-row"><span class="readout-key">Z_SCORE:</span><span class="readout-val val-critical">${v.zScore.toFixed(1)} SD [SAM RED]</span></div>
        <div class="readout-row"><span class="readout-key">WASTING:</span><span class="readout-val">HIGH &bull; CONF: 97.8%</span></div>
      `;
    } else {
      el.hudCaption.innerHTML = "LIVE VIEWFINDER &bull; ALIGN LOWER EYELID CONJUNCTIVA<br />AUTO-FOCUS ACTIVE";
      el.roGrid.innerHTML = `
        <div class="readout-row"><span class="readout-key">HB_EST:</span><span class="readout-val val-critical">${v.hb.toFixed(1)} g/dL [CRITICAL LOW]</span></div>
        <div class="readout-row"><span class="readout-key">OPTICAL_RR:</span><span class="readout-val">${v.rr.toFixed(1)} br/min</span></div>
        <div class="readout-row"><span class="readout-key">ERYTHEMA_IDX:</span><span class="readout-val">${v.erythema.toFixed(2)} (PALLOR+)</span></div>
        <div class="readout-row"><span class="readout-key">CAL_LUM:</span><span class="readout-val">5600K &bull; CONF: ${v.conf.toFixed(1)}%</span></div>
      `;
    }
  }

  function tickLiveTelemetry() {
    const v = vState.vitals;
    vState.scanPhaseTick += 1;
    const t = vState.scanPhaseTick * 0.65;

    // Dramatic, clearly visible variation during 10s active hardware scan;
    // appealing, clearly visible live physiological drift once final output is derived!
    const amp = vState.isScanning10s ? 2.8 : 1.35;

    v.rr = clamp(58.2 + Math.sin(t * 1.1) * (2.6 * amp) + (Math.random() - 0.5) * (1.8 * amp), 50.0, 66.0);
    v.hr = clamp(152 + Math.cos(t * 0.9) * (6.5 * amp) + (Math.random() - 0.5) * (4.0 * amp), 136, 170);
    v.spo2 = clamp(91.2 + Math.sin(t * 0.7 + 1.2) * (1.6 * amp) + (Math.random() - 0.5) * (0.9 * amp), 86.5, 95.5);
    v.temp = clamp(39.1 + Math.sin(t * 0.5) * (0.28 * amp) + (Math.random() - 0.5) * (0.12 * amp), 38.4, 39.9);
    v.hb = clamp(6.4 + Math.cos(t * 0.8) * (0.32 * amp) + (Math.random() - 0.5) * (0.16 * amp), 5.6, 7.4);
    v.bpSys = clamp(86 + Math.sin(t * 0.85) * (4.2 * amp) + (Math.random() - 0.5) * (2.2 * amp), 76, 98);
    v.bpDia = clamp(54 + Math.cos(t * 0.85) * (2.8 * amp) + (Math.random() - 0.5) * (1.5 * amp), 46, 63);
    v.erythema = clamp(0.14 + Math.sin(t) * (0.02 * amp), 0.10, 0.20);
    v.muacCm = clamp(11.2 + Math.sin(t * 0.9) * (0.18 * amp) + (Math.random() - 0.5) * (0.08 * amp), 10.7, 11.7);
    v.zScore = clamp(-3.4 + (v.muacCm - 11.2) * 1.4, -3.9, -2.9);
    v.weightKg = clamp(6.8 + Math.sin(t * 0.7) * (0.14 * amp), 6.4, 7.2);
    v.heightCm = clamp(69.4 + Math.cos(t * 0.6) * (0.35 * amp), 68.5, 70.3);
    v.conf = clamp(96.4 + Math.sin(t) * 1.1, 94.2, 98.8);

    // Push normalized values (0.0 -> 1.0) into rolling buffers with strong visual curve contrast
    pushSeries(vState.series.rr,   clamp((v.rr - 38) / 30, 0.22, 0.96));
    pushSeries(vState.series.hr,   clamp((v.hr - 110) / 65, 0.25, 0.88));
    pushSeries(vState.series.spo2, clamp((100 - v.spo2) / 16, 0.14, 0.78));
    pushSeries(vState.series.temp, clamp((v.temp - 37.2) / 3.0, 0.20, 0.88));
    pushSeries(vState.series.hb,   clamp((12.5 - v.hb) / 7.5, 0.30, 0.92));
    pushSeries(vState.series.bp,   clamp((v.bpSys - 68) / 42, 0.18, 0.72));

    // Update 6 Vital Pills & Live Tooltip
    el.pillValRR.textContent = `${Math.round(v.rr)}/m`;
    el.pillValHR.textContent = `${Math.round(v.hr)}`;
    el.pillValSpO2.textContent = `${Math.round(v.spo2)}%`;
    el.pillValTemp.textContent = `${v.temp.toFixed(1)}°C`;
    el.pillValHb.textContent = `${v.hb.toFixed(1)} g/dL`;
    el.pillValBP.textContent = `${Math.round(v.bpSys)}/${Math.round(v.bpDia)}`;

    el.tooltipPatientHead.innerHTML = `LIVE DATA &bull; ${vState.patientAgeMo} MO ${vState.patientSex.toUpperCase()}`;
    el.ttRR.textContent = `${Math.round(v.rr)}/min (CRITICAL)`;
    el.ttHR.textContent = `${Math.round(v.hr)} bpm (ELEVATED)`;
    el.ttSpO2.textContent = `${Math.round(v.spo2)}% (HYPOXIA RISK)`;
    el.ttTemp.textContent = `${v.temp.toFixed(1)}°C (FEVER)`;
    el.ttHb.textContent = `${v.hb.toFixed(1)} g/dL (SEVERE)`;
    el.ttBP.textContent = `${Math.round(v.bpSys)}/${Math.round(v.bpDia)}`;

    updateOpticalReadoutsPanel();

    // Update ALL 3 graphs live so switching tabs always shows fresh motion
    drawLiveVitalsGraph();
    drawWhoMuacGraph();
    renderRiskRanking();
  }

  function pushSeries(arr, val) {
    arr.shift();
    arr.push(val);
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  // =========================================================================
  // 10. Tab Switching, Camera Toggle & Hardware Probe Controls
  // =========================================================================
  function switchRightTab(tab) {
    vState.activeTab = tab;
    [el.tabBtnVitals, el.tabBtnMuac, el.tabBtnRisk].forEach((b) => {
      const active = b.dataset.vtab === tab;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });

    el.paneVitals.classList.toggle("active", tab === "vitals");
    el.paneMuac.classList.toggle("active", tab === "muac");
    el.paneRisk.classList.toggle("active", tab === "risk");

    if (tab === "vitals") {
      el.sec02ActiveModelTag.textContent = "LIVE MULTI-VITAL TELEMETRY";
      drawLiveVitalsGraph();
    } else if (tab === "muac") {
      el.sec02ActiveModelTag.textContent = "WHO CHILD GROWTH STANDARDS";
      drawWhoMuacGraph();
    } else {
      el.sec02ActiveModelTag.textContent = "BAYESIAN DIFFERENTIAL ENGINE";
      renderRiskRanking();
    }

    updateOpticalReadoutsPanel();
    updateSection02AgentText(tab, false);
  }

  el.tabBtnVitals.addEventListener("click", () => switchRightTab("vitals"));
  el.tabBtnMuac.addEventListener("click", () => switchRightTab("muac"));
  el.tabBtnRisk.addEventListener("click", () => switchRightTab("risk"));

  // Vital filter pills
  document.querySelectorAll(".vfilter-pill[data-vital]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".vfilter-pill[data-vital]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      vState.activeVitalFilter = btn.dataset.vital;
      drawLiveVitalsGraph();
    });
  });

  // MUAC metric filter pills
  document.querySelectorAll(".mfilter-pill[data-metric]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".mfilter-pill[data-metric]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      vState.activeMuacMetric = btn.dataset.metric;
      drawWhoMuacGraph();
    });
  });

  // Age, Window, Sex selectors
  el.ageSelect.addEventListener("change", (e) => {
    vState.patientAgeMo = parseInt(e.target.value, 10) || 11;
    tickLiveTelemetry();
  });

  el.windowSelect.addEventListener("change", (e) => {
    vState.windowSec = parseInt(e.target.value, 10) || 60;
    drawLiveVitalsGraph();
  });

  el.sexSelect.addEventListener("change", (e) => {
    vState.patientSex = e.target.value;
    tickLiveTelemetry();
  });

  // Source Switcher: Mobile Camera (Demo) vs Hardware Probe
  function setScannerSource(src) {
    vState.scannerSource = src;
    el.btnSourceCamera.classList.toggle("active", src === "camera");
    el.btnSourceProbe.classList.toggle("active", src === "probe");
    el.cameraPane.classList.toggle("active", src === "camera");
    el.probePane.classList.toggle("active", src === "probe");
  }

  el.btnSourceCamera.addEventListener("click", () => setScannerSource("camera"));
  el.btnSourceProbe.addEventListener("click", () => setScannerSource("probe"));

  // Hardware Connect Buttons (Butterfly iQ+, Philips Lumify & Omron/BPL Bicep Cuff)
  function updateHardwareStatusSummary() {
    const connectedNames = [];
    if (vState.connectedDevices.butterfly) connectedNames.push("Butterfly iQ+");
    if (vState.connectedDevices.lumify) connectedNames.push("Philips Lumify");
    if (vState.connectedDevices.band) connectedNames.push("Omron/BPL Cuff");

    if (connectedNames.length > 0) {
      el.probeConnState.textContent = `CONNECTED · ${connectedNames.join(" + ").toUpperCase()}`;
      el.probeConnState.classList.add("connected");
      if (el.scanStatusLabel && !vState.isScanning10s && !vState.scanCompleted) {
        el.scanStatusLabel.style.color = "#2DD4BF";
        el.scanStatusLabel.textContent = `HARDWARE READY (${connectedNames.join(" + ")}) · CLICK START 10S SCAN & TEST`;
      }
    } else {
      el.probeConnState.textContent = "STANDBY · CONNECT DEVICES";
      el.probeConnState.classList.remove("connected");
    }
  }

  document.querySelectorAll(".btn-probe-connect").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dev = btn.dataset.connect;
      vState.connectedDevices[dev] = !vState.connectedDevices[dev];
      const isNowConn = vState.connectedDevices[dev];

      btn.classList.toggle("is-connected", isNowConn);
      btn.textContent = isNowConn ? "Connected" : "Connect";

      if (dev === "butterfly" && el.probeCardButterfly) el.probeCardButterfly.classList.toggle("selected", isNowConn);
      if (dev === "lumify" && el.probeCardLumify) el.probeCardLumify.classList.toggle("selected", isNowConn);
      if (dev === "band" && el.probeCardBand) el.probeCardBand.classList.toggle("selected", isNowConn);

      updateHardwareStatusSummary();
      if (isNowConn) {
        const key = dev === "butterfly" ? "probe_butterfly" : dev === "lumify" ? "probe_lumify" : "probe_band";
        updateSection02AgentText(key, true);
      }
      tickLiveTelemetry();
    });
  });

  // 10-Second Active Hardware Scanning & Vitals Testing Engine
  let scanIntervalHandle = null;
  let fastTickHandle = null;

  function start10sHardwareScan() {
    if (vState.isScanning10s) return;

    const anyConnected =
      vState.connectedDevices.butterfly || vState.connectedDevices.lumify || vState.connectedDevices.band;
    if (!anyConnected) {
      if (el.scanStatusLabel) {
        el.scanStatusLabel.style.color = "#F59E0B";
        el.scanStatusLabel.textContent = "CONNECT AT LEAST ONE SCANNER OR BICEP CUFF ABOVE FIRST";
      }
      setScannerSource("probe");
      return;
    }

    vState.isScanning10s = true;
    vState.scanCompleted = false;
    setScannerSource("camera");
    el.btnRunSimulatedScan.disabled = true;
    el.btnRunSimulatedScan.textContent = "Scanning (10.0s)...";

    const startTime = performance.now();
    const totalMs = 10000;

    if (el.scanStatusLabel) {
      el.scanStatusLabel.style.color = "#F59E0B";
      el.scanStatusLabel.textContent = "LIVE HARDWARE SCAN & BICEP VITALS TEST IN PROGRESS...";
    }

    // Fast 320ms telemetry ticks during active 10s scan so all 3 graphs visibly respond!
    if (fastTickHandle) clearInterval(fastTickHandle);
    fastTickHandle = setInterval(tickLiveTelemetry, 320);

    if (scanIntervalHandle) clearInterval(scanIntervalHandle);
    scanIntervalHandle = setInterval(() => {
      const elapsed = performance.now() - startTime;
      const remaining = Math.max(0, (totalMs - elapsed) / 1000);
      if (el.scanCountdown) {
        el.scanCountdown.textContent = `${remaining.toFixed(1)}s`;
        el.scanCountdown.style.color = "#F59E0B";
      }
      el.btnRunSimulatedScan.textContent = `Scanning (${remaining.toFixed(1)}s)...`;

      if (elapsed >= totalMs) {
        clearInterval(scanIntervalHandle);
        clearInterval(fastTickHandle);
        scanIntervalHandle = null;
        fastTickHandle = null;

        vState.isScanning10s = false;
        vState.scanCompleted = true;
        el.btnRunSimulatedScan.disabled = false;
        el.btnRunSimulatedScan.textContent = "Re-Run 10s Scan";
        if (el.scanCountdown) {
          el.scanCountdown.textContent = "LOCKED · LIVE";
          el.scanCountdown.style.color = "#2DD4BF";
        }
        if (el.scanStatusLabel) {
          el.scanStatusLabel.style.color = "#2DD4BF";
          el.scanStatusLabel.textContent = "10S SCAN & TEST COMPLETE · FINAL TELEMETRY DERIVED (LIVE VARIATION ACTIVE)";
        }
        tickLiveTelemetry();
        updateSection02AgentText("scan_complete", true);
      }
    }, 100);
  }

  el.btnRunSimulatedScan.addEventListener("click", start10sHardwareScan);

  // =========================================================================
  // 11. Boot Section 02 Loops
  // =========================================================================
  updateOpticalReadoutsPanel();
  updateSection02AgentText("vitals", false);
  drawLiveVitalsGraph();
  drawWhoMuacGraph();
  renderRiskRanking();
  drawDemoOpticalViewfinder();
  drawMiniWaveLoop();
  setInterval(tickLiveTelemetry, 750);
})();
