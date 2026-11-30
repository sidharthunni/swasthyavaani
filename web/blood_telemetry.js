/**
 * Ekalavya - Section 03: Point-of-Care Blood Telemetry Engine
 * Renders:
 *  - Grayscale Photo-Colorimetric RDT / Blood Strip Viewfinder with targeting reticle
 *  - Live-jittering 8-biomarker Certified Medical Analysis table
 *  - Dual-Axis X-Y Trend Graph (Hemoglobin Crimson declining + CRP Amber rising)
 *  - Historical Labs + Dr. S. Menon Physician Review + ABDM FHIR R4 JSON Download Modal
 *  - Full cross-page persistence via window.EkalavyaStore
 */

(function () {
  "use strict";

  const store = window.EkalavyaStore;
  let shared = store.load();
  let miniWaveActive = false;
  let btAudioEl = null;

  const AGENT_SUMMARY = {
    ml: "രക്തപരിശോധനയിൽ ഗുരുതര മൈക്രോസൈറ്റിക് അനീമിയയും (Hb 6.4 g/dL) ഉയർന്ന CRP അളവും (24.5 mg/L) സ്ഥിരീകരിച്ചു. അടിയന്തര റഫറൽ ആവശ്യമാണ്.",
    hi: "रक्त परीक्षण में गंभीर माइक्रोसाइटिक एनीमिया (Hb 6.4 g/dL) और बढ़ा हुआ CRP (24.5 mg/L) पुष्टि हुई है। तत्काल अस्पताल रेफरल आवश्यक है।",
    en: "Blood test confirms severe microcytic anemia (Hb 6.4 g/dL) and elevated inflammatory markers (CRP 24.5 mg/L). Confirming severe triage risk.",
  };

  const el = {
    patientSelect: document.getElementById("btPatientSelect"),
    caseSelect: document.getElementById("btCaseSelect"),
    sensorDot: document.getElementById("btSensorDot"),
    sensorText: document.getElementById("btSensorStatusText"),
    sensorSwitch: document.getElementById("btSensorSwitch"),
    rdtCanvas: document.getElementById("rdtSensorCanvas"),
    rdtCaption: document.getElementById("rdtHudCaption"),
    labTableBody: document.getElementById("btLabTableBody"),
    miniWaveCanvas: document.getElementById("btMiniWaveCanvas"),
    agentNative: document.getElementById("btAgentNative"),
    agentEn: document.getElementById("btAgentEn"),
    speakBtn: document.getElementById("btSpeakBtn"),
    chartCanvas: document.getElementById("bloodBiomarkerCanvas"),
    calloutHb: document.getElementById("btCalloutHb"),
    calloutCrp: document.getElementById("btCalloutCrp"),
    histBody: document.getElementById("btHistoricalTableBody"),
    btnLockTransfer: document.getElementById("btnLockTransfer"),
    modalBackdrop: document.getElementById("fhirModalBackdrop"),
    btnCloseModal: document.getElementById("btnCloseFhirModal"),
    fhirJsonPre: document.getElementById("fhirJsonPre"),
    btnCopyFhir: document.getElementById("btnCopyFhir"),
    btnDownloadFhir: document.getElementById("btnDownloadFhir"),
    toggleFullscreenBtn: document.getElementById("toggleFullscreenBtn"),
    fullscreenText: document.getElementById("fullscreenText"),
  };

  // =========================================================================
  // 1. Photo-Colorimetric RDT / Blood Strip Canvas
  // =========================================================================
  const rdtCtx = el.rdtCanvas.getContext("2d");
  let rdtPhase = 0;

  function drawRdtSensorLoop() {
    requestAnimationFrame(drawRdtSensorLoop);
    const w = el.rdtCanvas.width;
    const h = el.rdtCanvas.height;
    rdtPhase += 0.03;

    // Dark grayscale lab sensor chamber background
    const bg = rdtCtx.createRadialGradient(w * 0.5, h * 0.45, 30, w * 0.5, h * 0.5, w * 0.65);
    bg.addColorStop(0, "#27272C");
    bg.addColorStop(0.65, "#111114");
    bg.addColorStop(1, "#050507");
    rdtCtx.fillStyle = bg;
    rdtCtx.fillRect(0, 0, w, h);

    // RDT Cassette Body
    const cx = w / 2;
    const cy = h * 0.46;
    const cw = 360;
    const ch = 104;

    rdtCtx.save();
    rdtCtx.shadowColor = "rgba(0,0,0,0.8)";
    rdtCtx.shadowBlur = 24;
    rdtCtx.fillStyle = shared.blood.sensorConnected ? "#D4D4D8" : "#3F3F46";
    rdtCtx.beginPath();
    rdtCtx.roundRect(cx - cw / 2, cy - ch / 2, cw, ch, 14);
    rdtCtx.fill();
    rdtCtx.restore();

    // Reading window (C / T strip)
    rdtCtx.fillStyle = "#E4E4E7";
    rdtCtx.fillRect(cx - 105, cy - 22, 130, 44);
    rdtCtx.strokeStyle = "#71717A";
    rdtCtx.lineWidth = 2;
    rdtCtx.strokeRect(cx - 105, cy - 22, 130, 44);

    // Control band (Crimson dark-adapted optical marker)
    if (shared.blood.sensorConnected) {
      rdtCtx.fillStyle = "#B91C1C";
      rdtCtx.fillRect(cx - 66, cy - 18, 6, 36);
      // Sample blood well
      rdtCtx.fillStyle = "#18181B";
      rdtCtx.beginPath();
      rdtCtx.ellipse(cx + 108, cy, 24, 16, 0, 0, Math.PI * 2);
      rdtCtx.fill();
      rdtCtx.fillStyle = "#991B1B";
      rdtCtx.beginPath();
      rdtCtx.ellipse(cx + 108, cy, 17, 11, 0, 0, Math.PI * 2);
      rdtCtx.fill();
    }

    // Crisp White Corner Reticles & Center Target
    rdtCtx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    rdtCtx.lineWidth = 2;
    const drawCorner = (x, y, dx, dy) => {
      rdtCtx.beginPath();
      rdtCtx.moveTo(x + dx * 20, y);
      rdtCtx.lineTo(x, y);
      rdtCtx.lineTo(x, y + dy * 20);
      rdtCtx.stroke();
    };
    drawCorner(22, 22, 1, 1);
    drawCorner(w - 22, 22, -1, 1);
    drawCorner(22, h - 22, 1, -1);
    drawCorner(w - 22, h - 22, -1, -1);

    // Center photo-colorimetric target reticle
    drawCorner(cx - 125, cy - 64, 1, 1);
    drawCorner(cx + 125, cy - 64, -1, 1);
    drawCorner(cx - 125, cy + 64, 1, -1);
    drawCorner(cx + 125, cy + 64, -1, -1);

    // Subtle teal optical scan sweep line
    if (shared.blood.sensorConnected) {
      const scanX = cx - 115 + ((Math.sin(rdtPhase) + 1) / 2) * 230;
      rdtCtx.strokeStyle = "rgba(45, 212, 191, 0.55)";
      rdtCtx.lineWidth = 1.5;
      rdtCtx.beginPath();
      rdtCtx.moveTo(scanX, cy - 58);
      rdtCtx.lineTo(scanX, cy + 58);
      rdtCtx.stroke();
    }
  }

  // =========================================================================
  // 2. Certified Medical Analysis Table (8 Live-Varying Biomarkers)
  // =========================================================================
  function renderLabTable() {
    const b = shared.blood;
    const rows = [
      { name: "HB_TOTAL:",   val: `${b.hbTotal.toFixed(1)} g/dL`,       ref: "(11.0-14.0)", status: "CRITICAL_LOW", cls: "pill-critical" },
      { name: "HEMATOCRIT:", val: `${b.hematocrit.toFixed(1)} %`,       ref: "(29-41)",     status: "CRITICAL_LOW", cls: "pill-critical" },
      { name: "WBC_COUNT:",  val: `${b.wbcCount.toFixed(1)} x10³/µL`,   ref: "(6.0-17.5)",  status: "ELEVATED",     cls: "pill-elevated" },
      { name: "PLATELETS:",  val: `${Math.round(b.platelets)} x10³/µL`, ref: "(150-450)",   status: "NORMAL",       cls: "pill-normal" },
      { name: "MCV:",        val: `${b.mcv.toFixed(1)} fL`,             ref: "(70-86)",     status: "CRITICAL_LOW", cls: "pill-critical" },
      { name: "MCH:",        val: `${b.mch.toFixed(1)} pg`,             ref: "(23-31)",     status: "CRITICAL_LOW", cls: "pill-critical" },
      { name: "RDT_MALARIA:",val: b.rdtMalaria,                         ref: "",            status: "NORMAL",       cls: "pill-normal" },
      { name: "CRP (SEPSIS):",val: `${b.crpSepsis.toFixed(1)} mg/L`,    ref: "(<6.0)",      status: "ELEVATED",     cls: "pill-elevated" },
    ];

    el.labTableBody.innerHTML = rows
      .map(
        (r) => `
        <tr>
          <td class="lab-col-name">${r.name}</td>
          <td class="lab-col-val">${r.val}</td>
          <td class="lab-col-ref">${r.ref}</td>
          <td class="lab-col-badge"><span class="status-pill ${r.cls}">${r.status}</span></td>
        </tr>`
      )
      .join("");

    el.calloutHb.textContent = `${b.hbTotal.toFixed(1)} g/dL [CRITICAL ANEMIA]`;
    el.calloutCrp.textContent = `${b.crpSepsis.toFixed(1)} mg/L [ELEVATED]`;
  }

  function renderHistoricalTable() {
    const b = shared.blood;
    const days = [
      { day: "DAY 1", hb: "12.8", hct: "36.2", wbc: "9.4",  crp: "3.2",  st: "NORMAL",       cls: "pill-normal" },
      { day: "DAY 2", hb: "11.2", hct: "32.1", wbc: "10.8", crp: "5.4",  st: "NORMAL",       cls: "pill-normal" },
      { day: "DAY 3", hb: "9.6",  hct: "27.8", wbc: "12.4", crp: "11.2", st: "ELEVATED",     cls: "pill-elevated" },
      { day: "DAY 4", hb: "8.0",  hct: "23.5", wbc: "13.9", crp: "18.8", st: "ELEVATED",     cls: "pill-elevated" },
      { day: "DAY 5", hb: "7.2",  hct: "21.0", wbc: "14.5", crp: "22.9", st: "CRITICAL_LOW", cls: "pill-critical" },
      { day: "CURRENT / LIVE", hb: b.hbTotal.toFixed(1), hct: b.hematocrit.toFixed(1), wbc: b.wbcCount.toFixed(1), crp: b.crpSepsis.toFixed(1), st: "IMNCI RED", cls: "pill-critical" },
    ];
    el.histBody.innerHTML = days
      .map(
        (d) => `
        <tr>
          <td style="font-weight:700; color:#FFFFFF;">${d.day}</td>
          <td class="bt-text-red">${d.hb}</td>
          <td>${d.hct}</td>
          <td>${d.wbc}</td>
          <td class="bt-text-amber">${d.crp}</td>
          <td><span class="status-pill ${d.cls}">${d.st}</span></td>
        </tr>`
      )
      .join("");
  }

  // =========================================================================
  // 3. Dual-Axis X-Y Trend Graph (Hemoglobin Crimson + CRP Amber + Teal Band)
  // =========================================================================
  const chartCtx = el.chartCanvas.getContext("2d");

  function drawBloodBiomarkerChart() {
    const canvas = el.chartCanvas;
    const w = canvas.width;
    const h = canvas.height;
    const padL = 70;
    const padR = 72;
    const padT = 36;
    const padB = 56;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    chartCtx.clearRect(0, 0, w, h);

    const days = ["DAY 1", "DAY 2", "DAY 3", "DAY 4", "DAY 5", "CURRENT/LIVE"];
    const mapX = (idx) => padL + (idx / (days.length - 1)) * plotW;
    const mapHbY = (hb) => padT + plotH * (1 - (hb - 4) / (16 - 4));       // Left axis: 4..16 g/dL
    const mapCrpY = (crp) => padT + plotH * (1 - (crp - 0) / (50 - 0));    // Right axis: 0..50 mg/L

    // Gridlines (Horizontal)
    chartCtx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    chartCtx.lineWidth = 1;
    for (let hb = 4; hb <= 16; hb += 2) {
      const py = mapHbY(hb);
      chartCtx.beginPath();
      chartCtx.moveTo(padL, py);
      chartCtx.lineTo(padL + plotW, py);
      chartCtx.stroke();

      chartCtx.fillStyle = "#71717A";
      chartCtx.font = "11px monospace";
      chartCtx.textAlign = "right";
      chartCtx.fillText(String(hb), padL - 12, py + 4);
    }

    // Right Y-axis ticks (CRP 0..50)
    for (let crp = 0; crp <= 50; crp += 10) {
      const py = mapCrpY(crp);
      chartCtx.fillStyle = "#71717A";
      chartCtx.font = "11px monospace";
      chartCtx.textAlign = "left";
      chartCtx.fillText(String(crp), padL + plotW + 12, py + 4);
    }

    // Vertical Day Gridlines
    days.forEach((d, i) => {
      const px = mapX(i);
      chartCtx.strokeStyle = i === days.length - 1 ? "rgba(255, 255, 255, 0.3)" : "rgba(255, 255, 255, 0.07)";
      chartCtx.beginPath();
      chartCtx.moveTo(px, padT);
      chartCtx.lineTo(px, padT + plotH);
      chartCtx.stroke();

      chartCtx.fillStyle = i === days.length - 1 ? "#FFFFFF" : "#71717A";
      chartCtx.font = "10.5px monospace";
      chartCtx.textAlign = "center";
      chartCtx.fillText(d, px, padT + plotH + 22);
      if (i > 0) {
        chartCtx.fillStyle = "#52525B";
        chartCtx.fillText(d, px, padT - 12);
      }
    });

    // Axis Titles
    chartCtx.save();
    chartCtx.translate(18, padT + plotH / 2);
    chartCtx.rotate(-Math.PI / 2);
    chartCtx.fillStyle = "#A1A1AA";
    chartCtx.font = "10.5px monospace";
    chartCtx.textAlign = "center";
    chartCtx.fillText("HEMOGLOBIN (Hb g/dL)", 0, 0);
    chartCtx.restore();

    chartCtx.save();
    chartCtx.translate(w - 16, padT + plotH / 2);
    chartCtx.rotate(Math.PI / 2);
    chartCtx.fillStyle = "#A1A1AA";
    chartCtx.font = "10.5px monospace";
    chartCtx.textAlign = "center";
    chartCtx.fillText("CRP INFLAMMATORY (mg/L)", 0, 0);
    chartCtx.restore();

    chartCtx.fillStyle = "#71717A";
    chartCtx.font = "10.5px monospace";
    chartCtx.textAlign = "center";
    chartCtx.fillText("TIMELINE / HISTORY", padL + plotW / 2, h - 8);

    // 1. Normal Hemoglobin Band (11.0 - 14.0 g/dL) in Muted Teal #2DD4BF
    const hbBandTop = mapHbY(13.2);
    const hbBandBot = mapHbY(11.0);
    chartCtx.save();
    chartCtx.fillStyle = "rgba(45, 212, 191, 0.08)";
    chartCtx.fillRect(padL, hbBandTop, plotW, hbBandBot - hbBandTop);
    chartCtx.strokeStyle = "rgba(45, 212, 191, 0.16)";
    chartCtx.beginPath();
    chartCtx.rect(padL, hbBandTop, plotW, hbBandBot - hbBandTop);
    chartCtx.clip();
    for (let x = padL - 100; x < padL + plotW + 100; x += 10) {
      chartCtx.beginPath();
      chartCtx.moveTo(x, hbBandBot);
      chartCtx.lineTo(x + 80, hbBandTop);
      chartCtx.stroke();
    }
    chartCtx.restore();
    chartCtx.fillStyle = "#2DD4BF";
    chartCtx.font = "10px monospace";
    chartCtx.textAlign = "left";
    chartCtx.fillText("Hb: 11.0-14.0 g/dL (NORMAL)", padL + 8, hbBandTop - 6);

    // 2. Normal CRP Band (< 6.0 mg/L) hatched bottom band
    const crpNormY = mapCrpY(10.0);
    chartCtx.fillStyle = "rgba(255, 255, 255, 0.025)";
    chartCtx.fillRect(padL, crpNormY, plotW, padT + plotH - crpNormY);
    chartCtx.fillStyle = "#71717A";
    chartCtx.fillText("CRP: <6.0 mg/L", padL + 8, crpNormY - 6);

    // 3. Sepsis / Critical Danger Threshold Dashed Crimson Line
    const threshY = mapHbY(14.0);
    chartCtx.save();
    chartCtx.strokeStyle = "rgba(239, 68, 68, 0.78)";
    chartCtx.lineWidth = 1.5;
    chartCtx.setLineDash([6, 5]);
    chartCtx.beginPath();
    chartCtx.moveTo(padL, threshY);
    chartCtx.lineTo(padL + plotW, threshY);
    chartCtx.stroke();
    chartCtx.restore();
    chartCtx.fillStyle = "#F87171";
    chartCtx.font = "10.5px monospace";
    chartCtx.textAlign = "right";
    chartCtx.fillText("SEPSIS/CRITICAL DANGER THRESHOLD (Hb < 7.0 / CRP > 15)", padL + plotW - 6, threshY - 8);

    // 4. Hemoglobin Declining Curve (Crimson #EF4444)
    const hbPoints = [12.8, 11.2, 9.6, 8.0, 7.2, shared.blood.hbTotal];
    drawSmoothCurve(
      hbPoints.map((v, i) => ({ x: mapX(i), y: mapHbY(v) })),
      "#EF4444",
      "rgba(239, 68, 68, 0.16)"
    );

    // 5. CRP Rising Curve (Amber #F59E0B)
    const crpPoints = [3.2, 5.4, 11.2, 18.8, 22.9, shared.blood.crpSepsis];
    drawSmoothCurve(
      crpPoints.map((v, i) => ({ x: mapX(i), y: mapCrpY(v) })),
      "#F59E0B",
      "rgba(245, 158, 11, 0.14)"
    );
  }

  function drawSmoothCurve(pts, strokeColor, fillGlow) {
    // Soft gradient area under curve
    const grad = chartCtx.createLinearGradient(0, 40, 0, el.chartCanvas.height - 50);
    grad.addColorStop(0, fillGlow);
    grad.addColorStop(1, "rgba(0,0,0,0)");

    chartCtx.save();
    chartCtx.beginPath();
    pts.forEach((p, i) => {
      if (i === 0) chartCtx.moveTo(p.x, p.y);
      else {
        const prev = pts[i - 1];
        const mx = (prev.x + p.x) / 2;
        chartCtx.bezierCurveTo(mx, prev.y, mx, p.y, p.x, p.y);
      }
    });
    chartCtx.strokeStyle = strokeColor;
    chartCtx.lineWidth = 2.6;
    chartCtx.shadowColor = strokeColor;
    chartCtx.shadowBlur = 10;
    chartCtx.stroke();

    // Fill area
    chartCtx.shadowBlur = 0;
    chartCtx.lineTo(pts[pts.length - 1].x, el.chartCanvas.height - 56);
    chartCtx.lineTo(pts[0].x, el.chartCanvas.height - 56);
    chartCtx.closePath();
    chartCtx.fillStyle = grad;
    chartCtx.fill();

    // Nodes + pulsing live endpoint
    pts.forEach((p, idx) => {
      const isLast = idx === pts.length - 1;
      chartCtx.beginPath();
      chartCtx.fillStyle = strokeColor;
      chartCtx.shadowColor = strokeColor;
      chartCtx.shadowBlur = isLast ? 18 : 6;
      chartCtx.arc(p.x, p.y, isLast ? 6 : 3.8, 0, Math.PI * 2);
      chartCtx.fill();
      if (isLast) {
        chartCtx.strokeStyle = "rgba(255,255,255,0.6)";
        chartCtx.lineWidth = 2;
        chartCtx.beginPath();
        chartCtx.arc(p.x, p.y, 11, 0, Math.PI * 2);
        chartCtx.stroke();
      }
    });
    chartCtx.restore();
  }

  // =========================================================================
  // 4. Mini Audio Waveform & Regional Language Voice Response
  // =========================================================================
  const miniCtx = el.miniWaveCanvas.getContext("2d");
  let miniPhase = 0;

  function drawMiniWave() {
    requestAnimationFrame(drawMiniWave);
    const w = el.miniWaveCanvas.width;
    const h = el.miniWaveCanvas.height;
    miniCtx.clearRect(0, 0, w, h);
    const bars = 56;
    const gap = w / bars;
    miniPhase += miniWaveActive ? 0.15 : 0.035;
    for (let i = 0; i < bars; i++) {
      const env = Math.sin((i / bars) * Math.PI);
      const val = Math.abs(Math.sin(i * 0.45 + miniPhase) * Math.cos(i * 0.25 - miniPhase * 0.6));
      const amp = miniWaveActive ? (4 + val * 26 * env) : (2 + val * 10 * env);
      miniCtx.fillStyle = miniWaveActive ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.32)";
      miniCtx.fillRect(i * gap + gap * 0.5, (h - amp) / 2, 2, amp);
    }
  }

  function updateAgentSummaryText() {
    const lang = window.EkalavyaVoice ? window.EkalavyaVoice.normalizeSupportedLang(shared.lang || "hi") : "hi";
    el.agentNative.textContent = AGENT_SUMMARY[lang] || AGENT_SUMMARY.en;
    el.agentEn.textContent = `EN: ${AGENT_SUMMARY.en}`;
  }

  const btLangDropdown = document.getElementById("btLangDropdown");
  if (btLangDropdown && window.EkalavyaVoice) {
    const initLang = window.EkalavyaVoice.normalizeSupportedLang(shared.lang || "hi");
    window.EkalavyaVoice.populateLanguageSelect(btLangDropdown, initLang);
    btLangDropdown.addEventListener("change", (e) => {
      shared.lang = window.EkalavyaVoice.normalizeSupportedLang(e.target.value);
      store.save({ lang: shared.lang });
      updateAgentSummaryText();
    });
  }

  async function speakSummary() {
    const lang = window.EkalavyaVoice ? window.EkalavyaVoice.normalizeSupportedLang(shared.lang || "hi") : "hi";
    const text = AGENT_SUMMARY[lang] || AGENT_SUMMARY.en;
    if (window.EkalavyaVoice) {
      window.EkalavyaVoice.speak(text, lang, {
        rate: 1.16,
        onStart: () => { miniWaveActive = true; },
        onEnd: () => { miniWaveActive = false; },
      });
      return;
    }
    miniWaveActive = true;
    setTimeout(() => { miniWaveActive = false; }, 3000);
  }

  // =========================================================================
  // 5. Blood Analyzer Hardware Connect + 10s Active Testing + Live Telemetry
  // =========================================================================
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  let connectedBloodDevice = null;
  let isBloodTesting10s = false;
  let btPhaseTick = 0;
  let btScanTimer = null;
  let btFastTimer = null;

  const btnStartBloodTest = document.getElementById("btnStartBloodTest");
  const btTestCountdown = document.getElementById("btTestCountdown");
  const btActiveDeviceStage = document.getElementById("btActiveDeviceStage");
  const btActiveDeviceImg = document.getElementById("btActiveDeviceImg");
  const btActiveLaser = document.getElementById("btActiveLaser");

  document.querySelectorAll(".bt-hw-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dev = btn.dataset.btdev;
      const imgSrc = btn.dataset.img;
      connectedBloodDevice = dev;
      shared.blood.sensorConnected = true;

      document.querySelectorAll(".bt-hw-btn").forEach((b) => {
        const active = b.dataset.btdev === dev;
        b.classList.toggle("is-connected", active);
        const st = b.querySelector(".bt-hw-state");
        if (st) {
          st.textContent = active ? "CONNECTED" : "CONNECT";
        }
      });

      // Bring the clicked 3D PoC Blood Machine smoothly into the Blood Sample Sensor Box!
      if (btActiveDeviceStage && btActiveDeviceImg && imgSrc) {
        btActiveDeviceImg.src = imgSrc;
        btActiveDeviceImg.alt = dev;
        btActiveDeviceStage.classList.add("visible");
      }

      el.sensorSwitch.classList.remove("off");
      el.sensorDot.classList.remove("disconnected");
      el.sensorText.innerHTML = `CONNECTED (${dev.toUpperCase()}) &bull; BLOOD SAMPLE INSERTED`;
      el.rdtCaption.innerHTML = `${dev.toUpperCase()} SYNCED &bull; CLICK START 10S BLOOD ANALYSIS`;
      store.save({ blood: shared.blood });

      // Crisp brisk voice confirmation in active language (Hindi / Malayalam / English)
      if (window.EkalavyaVoice) {
        const lang = window.EkalavyaVoice.normalizeSupportedLang(shared.lang || "hi");
        const connectText =
          lang === "ml"
            ? `${dev} ബ്ലഡ് അനലൈസർ കണക്ട് ചെയ്തു. 10 സെക്കൻഡ് രക്തപരിശോധനയ്ക്ക് തയ്യാറാണ്.`
            : lang === "en"
            ? `${dev} point-of-care blood analyzer connected. Ready to start 10-second blood analysis.`
            : `${dev} ब्लड एनालाइज़र जुड़ गया है। 10 सेकंड रक्त परीक्षण शुरू करने के लिए तैयार है।`;
        window.EkalavyaVoice.speak(connectText, lang, {
          rate: 1.18,
          onStart: () => { miniWaveActive = true; },
          onEnd: () => { miniWaveActive = false; },
        });
      }
      tickBloodTelemetry();
    });
  });

  function start10sBloodTest() {
    if (isBloodTesting10s) return;
    if (!connectedBloodDevice) {
      const firstBtn = document.querySelector('.bt-hw-btn[data-btdev="Molbio Truenat"]');
      if (firstBtn) firstBtn.click();
    }

    isBloodTesting10s = true;
    shared.blood.sensorConnected = true;
    const startMs = performance.now();
    const totalMs = 10000;

    if (btActiveLaser) btActiveLaser.classList.add("scanning");

    if (btnStartBloodTest) {
      btnStartBloodTest.disabled = true;
      btnStartBloodTest.textContent = `Testing on ${connectedBloodDevice} (10.0s)...`;
    }
    el.sensorText.innerHTML = `TESTING ON ${connectedBloodDevice.toUpperCase()} &bull; LIVE ASSAY RUNNING`;
    el.rdtCaption.innerHTML = `ANALYZING BLOOD SAMPLE ON ${connectedBloodDevice.toUpperCase()}<br />LIVE BIOMARKER STREAM ACTIVE`;

    if (btFastTimer) clearInterval(btFastTimer);
    btFastTimer = setInterval(tickBloodTelemetry, 300);

    if (btScanTimer) clearInterval(btScanTimer);
    btScanTimer = setInterval(() => {
      const elapsed = performance.now() - startMs;
      const rem = Math.max(0, (totalMs - elapsed) / 1000);
      if (btTestCountdown) {
        btTestCountdown.textContent = `${rem.toFixed(1)}s`;
        btTestCountdown.style.color = "#F59E0B";
      }
      if (btnStartBloodTest) {
        btnStartBloodTest.textContent = `Analyzing (${rem.toFixed(1)}s)...`;
      }

      if (elapsed >= totalMs) {
        clearInterval(btScanTimer);
        clearInterval(btFastTimer);
        btScanTimer = null;
        btFastTimer = null;
        isBloodTesting10s = false;
        if (btActiveLaser) btActiveLaser.classList.remove("scanning");

        if (btnStartBloodTest) {
          btnStartBloodTest.disabled = false;
          btnStartBloodTest.textContent = "Re-Run 10s PoC Blood Analysis";
        }
        if (btTestCountdown) {
          btTestCountdown.textContent = "LOCKED · LIVE";
          btTestCountdown.style.color = "#2DD4BF";
        }
        el.sensorText.innerHTML = `ANALYSIS COMPLETE (${connectedBloodDevice.toUpperCase()}) &bull; LIVE STREAMING`;
        el.rdtCaption.innerHTML = `READING COMPLETE (${connectedBloodDevice.toUpperCase()})<br />CONFIRMATORY BIOMARKERS SYNCED`;
        tickBloodTelemetry();
        speakSummary();
      }
    }, 100);
  }

  if (btnStartBloodTest) {
    btnStartBloodTest.addEventListener("click", start10sBloodTest);
  }

  function tickBloodTelemetry() {
    if (!shared.blood.sensorConnected) return;
    btPhaseTick += 1;
    const t = btPhaseTick * 0.7;
    const amp = isBloodTesting10s ? 3.0 : 1.45;

    const b = shared.blood;
    b.hbTotal = clamp(6.4 + Math.cos(t * 0.9) * (0.35 * amp) + (Math.random() - 0.5) * (0.18 * amp), 5.6, 7.6);
    b.hematocrit = clamp(19.8 + Math.sin(t * 0.8) * (0.75 * amp) + (Math.random() - 0.5) * (0.35 * amp), 18.0, 22.2);
    b.wbcCount = clamp(14.8 + Math.sin(t * 1.1) * (0.65 * amp) + (Math.random() - 0.5) * (0.3 * amp), 13.2, 16.9);
    b.platelets = Math.round(clamp(342 + Math.cos(t * 0.7) * (12 * amp), 305, 385));
    b.mcv = clamp(61.2 + Math.sin(t * 0.6) * (0.9 * amp), 58.5, 64.2);
    b.mch = clamp(19.1 + Math.cos(t * 0.6) * (0.45 * amp), 17.8, 20.5);
    b.crpSepsis = clamp(24.5 + Math.sin(t * 1.0) * (1.8 * amp) + (Math.random() - 0.5) * (0.8 * amp), 20.2, 30.8);
    store.save({ blood: b, vitals: { hb: b.hbTotal } });

    renderLabTable();
    renderHistoricalTable();
    drawBloodBiomarkerChart();
  }

  // Tab switching
  document.querySelectorAll(".bt-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.dataset.bttab;
      document.querySelectorAll(".bt-tab-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.bttab === t);
        b.setAttribute("aria-selected", b.dataset.bttab === t ? "true" : "false");
      });
      document.getElementById("btPaneLab").classList.toggle("active", t === "lab");
      document.getElementById("btPaneHist").classList.toggle("active", t === "hist");
      document.getElementById("btPaneReview").classList.toggle("active", t === "review");
      if (t === "lab") drawBloodBiomarkerChart();
    });
  });

  // Sensor toggle
  el.sensorSwitch.addEventListener("click", () => {
    shared.blood.sensorConnected = !shared.blood.sensorConnected;
    el.sensorSwitch.classList.toggle("off", !shared.blood.sensorConnected);
    el.sensorDot.classList.toggle("disconnected", !shared.blood.sensorConnected);
    el.sensorText.innerHTML = shared.blood.sensorConnected
      ? "SENSOR CONNECTED &bull; BLOOD SAMPLE INSERTED"
      : "SENSOR STANDBY &bull; INSERT CARTRIDGE";
    el.rdtCaption.innerHTML = shared.blood.sensorConnected
      ? "READING COMPLETE &bull; PHOTO-COLORIMETRIC<br />SENSOR SYNCED"
      : "AWAITING BLOOD CARTRIDGE INSERTION";
    store.save({ blood: shared.blood });
  });

  // Patient & Case selectors sync back to shared store
  el.patientSelect.addEventListener("change", (e) => {
    const [name, ageStr] = e.target.value.split("|");
    shared.patientName = name;
    shared.patientAgeMo = parseInt(ageStr, 10) || 11;
    store.save({ patientName: shared.patientName, patientAgeMo: shared.patientAgeMo });
  });

  el.caseSelect.addEventListener("change", (e) => {
    shared.caseId = e.target.value;
    store.save({ caseId: shared.caseId });
  });

  el.speakBtn.addEventListener("click", speakSummary);

  // Lock Diagnosis & ABDM FHIR R4 Referral Modal
  let lastFhirJsonStr = "";
  el.btnLockTransfer.addEventListener("click", () => {
    shared.blood.diagnosisLocked = true;
    shared.blood.lockedAt = new Date().toISOString();
    store.save({ blood: shared.blood });

    const bundle = store.generateFHIR(shared);
    lastFhirJsonStr = JSON.stringify(bundle, null, 2);
    el.fhirJsonPre.textContent = lastFhirJsonStr;
    el.modalBackdrop.classList.add("open");
  });

  el.btnCloseModal.addEventListener("click", () => el.modalBackdrop.classList.remove("open"));
  el.modalBackdrop.addEventListener("click", (e) => {
    if (e.target === el.modalBackdrop) el.modalBackdrop.classList.remove("open");
  });

  el.btnCopyFhir.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(lastFhirJsonStr);
      el.btnCopyFhir.textContent = "Copied!";
      setTimeout(() => { el.btnCopyFhir.textContent = "Copy JSON"; }, 1800);
    } catch (_e) {}
  });

  el.btnDownloadFhir.addEventListener("click", () => {
    const blob = new Blob([lastFhirJsonStr], { type: "application/fhir+json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Ekalavya_ABDM_FHIR_${shared.caseId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // Fullscreen toggle (zero-drop when inside shell.html)
  if (el.toggleFullscreenBtn) {
    el.toggleFullscreenBtn.addEventListener("click", () => {
      if (window.EkalavyaVoice) {
        window.EkalavyaVoice.togglePersistentFullscreen();
      } else if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });
  }

  // Boot
  updateAgentSummaryText();
  renderLabTable();
  renderHistoricalTable();
  drawBloodBiomarkerChart();
  drawRdtSensorLoop();
  drawMiniWave();
  setInterval(tickBloodTelemetry, 750);
})();
