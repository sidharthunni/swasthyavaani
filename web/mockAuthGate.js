/**
 * Ekalavya - Gate 00 Practitioner Registration & Credential Verification Engine
 * Interactive 1.84s Optical ID Scan -> ABDM HPR Verification -> Sequential Module Unlock
 */

(function () {
  "use strict";

  const PROFILES = {
    physician: {
      name: "DR. MEERA NAIR, MD (PEDIATRICS)",
      cardSub: "DR. MEERA NAIR, MD",
      cardHeader: "MEDICIAN / NURSE REGISTERED · PHYSICIAN",
      license: "NMC-KL-48291",
      role: "CERTIFIED PRACTITIONER",
      facility: "PHC KOLLAM",
      registryType: "ABDM HPR",
      hprId: "IN-HPR-2026-88419",
      registry: "NMC / INC INDIA",
      ocrMatch: "99.4% MATCH",
      stamp: "NMC-HPR-2026-AUTH",
    },
    nurse: {
      name: "ANITHA KUMARI, RN / ANM",
      cardSub: "ANITHA KUMARI, RN",
      cardHeader: "INDIAN NURSING COUNCIL · REGISTERED NURSE",
      license: "INC-KL-77310",
      role: "FRONTLINE NURSE / ANM",
      facility: "SUB-CENTRE ALAPPUZHA",
      registryType: "ABDM HPR",
      hprId: "IN-HPR-2026-54102",
      registry: "INC / ABDM INDIA",
      ocrMatch: "99.1% MATCH",
      stamp: "INC-HPR-2026-AUTH",
    },
  };

  const authState = {
    isAuthenticated: false,
    isScanning: false,
    profileKey: "physician",
    webcamStream: null,
    waveActive: false,
  };

  const el = {
    navAuthPill: document.getElementById("navAuthPill"),
    navAuthText: document.getElementById("navAuthText"),
    navLiveCockpitTab: document.getElementById("navLiveCockpitTab"),
    latencyHeader: document.getElementById("gateLatencyHeader"),
    statusDot: document.getElementById("gateStatusDot"),
    statusText: document.getElementById("gateStatusText"),
    viewfinder: document.getElementById("gateViewfinder"),
    camVideo: document.getElementById("gateCamVideo"),
    idCanvas: document.getElementById("gateIdCanvas"),
    laserLine: document.getElementById("gateLaserLine"),
    btnMobileCam: document.getElementById("btnGateMobileCam"),
    btnHwProbe: document.getElementById("btnGateHwProbe"),
    btnSimulateScan: document.getElementById("btnSimulateIdScan"),
    gateVoiceLangSelect: document.getElementById("gateVoiceLangSelect"),
    profileRoleSelect: document.getElementById("profileRoleSelect"),
    // Metadata fields
    gmHprId: document.getElementById("gmHprId"),
    gmVerifiedTag: document.getElementById("gmVerifiedTag"),
    gmRegistry: document.getElementById("gmRegistry"),
    gmStatus: document.getElementById("gmStatus"),
    gmOcr: document.getElementById("gmOcr"),
    gmRetry: document.getElementById("gmRetry"),
    gmLink: document.getElementById("gmLink"),
    gmVerifyTime: document.getElementById("gmVerifyTime"),
    gmSecurity: document.getElementById("gmSecurity"),
    gmTrust: document.getElementById("gmTrust"),
    gmStamp: document.getElementById("gmStamp"),
    gmGate: document.getElementById("gmGate"),
    // Agent mini wave & text
    miniWave: document.getElementById("gateMiniWave"),
    agentMsg: document.getElementById("gateAgentMsg"),
    // Right column stepper, profile, modules, CTA
    step01: document.getElementById("step01Pill"),
    step02: document.getElementById("step02Pill"),
    step03: document.getElementById("step03Pill"),
    profileBlock: document.getElementById("clinicianProfileBlock"),
    clinicianName: document.getElementById("clinicianName"),
    verifiedBadge: document.getElementById("verifiedBadgePill"),
    licenseLine: document.getElementById("clinicianLicenseLine"),
    modRows: [
      document.getElementById("modRow01"),
      document.getElementById("modRow02"),
      document.getElementById("modRow03"),
      document.getElementById("modRow04"),
    ],
    btnEnterCockpit: document.getElementById("btnEnterCockpit"),
    toggleFullscreenBtn: document.getElementById("toggleFullscreenBtn"),
  };

  // =========================================================================
  // 1. Grayscale Medical ID Badge Viewfinder Renderer (Canvas 2D)
  // =========================================================================
  const idCtx = el.idCanvas.getContext("2d");

  function drawDemoIdBadge() {
    if (authState.webcamStream) return;
    const w = el.idCanvas.width;
    const h = el.idCanvas.height;
    const prof = PROFILES[authState.profileKey];

    // Dark grayscale studio background
    const bg = idCtx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.7);
    bg.addColorStop(0, "#2C2C32");
    bg.addColorStop(0.65, "#141418");
    bg.addColorStop(1, "#060608");
    idCtx.fillStyle = bg;
    idCtx.fillRect(0, 0, w, h);

    // ID Card body
    const cw = 320;
    const ch = 196;
    const cx = (w - cw) / 2;
    const cy = (h - ch) / 2;

    idCtx.save();
    idCtx.shadowColor = "rgba(0,0,0,0.85)";
    idCtx.shadowBlur = 28;
    idCtx.fillStyle = "#D4D4D8";
    idCtx.beginPath();
    idCtx.roundRect(cx, cy, cw, ch, 12);
    idCtx.fill();
    idCtx.restore();

    // Card header bar
    idCtx.fillStyle = "#27272A";
    idCtx.font = "bold 9px monospace";
    idCtx.textAlign = "center";
    idCtx.fillText(prof.cardHeader, cx + cw / 2, cy + 24);

    idCtx.strokeStyle = "#A1A1AA";
    idCtx.lineWidth = 1;
    idCtx.beginPath();
    idCtx.moveTo(cx + 16, cy + 34);
    idCtx.lineTo(cx + cw - 16, cy + 34);
    idCtx.stroke();

    // Portrait frame
    idCtx.fillStyle = "#A1A1AA";
    idCtx.fillRect(cx + 20, cy + 48, 72, 86);
    // Stylized silhouette
    idCtx.fillStyle = "#3F3F46";
    idCtx.beginPath();
    idCtx.arc(cx + 56, cy + 78, 16, 0, Math.PI * 2);
    idCtx.fill();
    idCtx.beginPath();
    idCtx.ellipse(cx + 56, cy + 122, 24, 20, 0, Math.PI, Math.PI * 2);
    idCtx.fill();

    // Card clinician text
    idCtx.fillStyle = "#18181B";
    idCtx.font = "bold 12px monospace";
    idCtx.textAlign = "left";
    idCtx.fillText(prof.cardSub, cx + 106, cy + 68);
    idCtx.fillStyle = "#3F3F46";
    idCtx.font = "10px monospace";
    idCtx.fillText(`LIC: ${prof.license}`, cx + 106, cy + 88);
    idCtx.fillText(`HPR: ${prof.hprId}`, cx + 106, cy + 106);
    idCtx.fillText(prof.facility, cx + 106, cy + 124);

    // Barcode strip at bottom of card
    idCtx.fillStyle = "#18181B";
    const bx = cx + 68;
    const by = cy + 148;
    for (let i = 0; i < 46; i++) {
      const bw = (i * 7) % 3 === 0 ? 3 : 1.5;
      if ((i * 11) % 5 !== 0) {
        idCtx.fillRect(bx + i * 4, by, bw, 28);
      }
    }

    // Inner teal OCR targeting box around card
    idCtx.strokeStyle = "rgba(45, 212, 191, 0.7)";
    idCtx.lineWidth = 1.5;
    idCtx.strokeRect(cx - 8, cy - 8, cw + 16, ch + 16);
  }

  // =========================================================================
  // 2. Mini Monochrome Agent Audio Waveform
  // =========================================================================
  const miniCtx = el.miniWave.getContext("2d");
  let wavePhase = 0;

  function drawWaveLoop() {
    requestAnimationFrame(drawWaveLoop);
    const w = el.miniWave.width;
    const h = el.miniWave.height;
    miniCtx.clearRect(0, 0, w, h);
    const bars = 68;
    const gap = w / bars;
    wavePhase += authState.waveActive ? 0.16 : 0.03;

    for (let i = 0; i < bars; i++) {
      const env = Math.sin((i / bars) * Math.PI);
      const v = Math.abs(Math.sin(i * 0.48 + wavePhase) * Math.cos(i * 0.24 - wavePhase * 0.65));
      const amp = authState.waveActive ? (3 + v * 26 * env) : (2 + v * 9 * env);
      miniCtx.fillStyle = authState.waveActive ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.28)";
      miniCtx.fillRect(i * gap + gap * 0.5, (h - amp) / 2, 2, amp);
    }
  }

  // =========================================================================
  // 3. Interactive 1.84s Optical Verification Flow
  // =========================================================================
  function runVerificationSequence() {
    if (authState.isScanning) return;
    authState.isScanning = true;
    authState.isAuthenticated = false;

    const prof = PROFILES[authState.profileKey];

    // Reset modules to LOCKED
    el.modRows.forEach((row) => {
      row.classList.remove("unlocked");
      row.querySelector(".module-state").textContent = "LOCKED";
    });
    el.btnEnterCockpit.classList.add("is-disabled");
    el.btnSimulateScan.disabled = true;
    el.btnSimulateScan.textContent = "Scanning ID & Verifying...";

    // Navbar & Status -> Verifying (Amber)
    el.navAuthPill.className = "nav-auth-pill state-verifying";
    el.navAuthText.textContent = "Verifying ID...";
    el.statusDot.className = "gate-status-dot verifying";
    el.statusText.textContent = "SCANNING BARCODE & OCR...";
    el.laserLine.classList.add("is-scanning");

    // Stepper -> Step 1 Active
    el.step01.className = "stepper-step is-active";
    el.step01.textContent = "01. OPTICAL ID SCAN (SCANNING)";
    el.step02.className = "stepper-step";
    el.step02.textContent = "02. REGISTRY VERIFICATION";
    el.step03.className = "stepper-step";
    el.step03.textContent = "03. CORE ACCESS UNLOCKED";

    el.agentMsg.textContent = "Reading NMC / ABDM HPR barcode and performing biometric OCR match...";

    // Animate live optical scan & registry verification over 5.00s (5000ms)
    const startTs = performance.now();
    const durationMs = 5000;

    function tickTimer(now) {
      const elapsed = Math.min(durationMs, now - startTs);
      const secs = (elapsed / 1000).toFixed(2);
      const remaining = Math.max(0, (durationMs - elapsed) / 1000).toFixed(1);
      el.latencyHeader.textContent = `${secs}s / 5.0s`;
      el.btnSimulateScan.textContent = `Scanning ID (${remaining}s)...`;

      if (elapsed >= 2200 && !el.step01.classList.contains("is-done")) {
        el.step01.className = "stepper-step is-done";
        el.step01.textContent = "01. OPTICAL ID SCAN (COMPLETE)";
        el.step02.className = "stepper-step is-active";
        el.step02.textContent = "02. REGISTRY VERIFICATION...";
        el.statusText.textContent = "QUERYING ABDM HPR GATEWAY...";
      }

      if (elapsed < durationMs) {
        requestAnimationFrame(tickTimer);
      } else {
        completeVerification(prof);
      }
    }

    requestAnimationFrame(tickTimer);
  }

  function completeVerification(prof) {
    authState.isScanning = false;
    authState.isAuthenticated = true;

    // 1. Stop laser & lock verified states
    el.laserLine.classList.remove("is-scanning");
    el.navAuthPill.className = "nav-auth-pill state-verified";
    el.navAuthText.textContent = "HPR Verified";
    el.statusDot.className = "gate-status-dot verified";
    el.statusText.textContent = "ID LOCKED · OPTICAL OCR & BARCODE VERIFIED";
    el.latencyHeader.textContent = "5.00s";
    el.btnSimulateScan.disabled = false;
    el.btnSimulateScan.textContent = "Re-Scan ID Badge";

    // 2. Populate Raw Credential Metadata Grid
    setMeta(el.gmHprId, prof.hprId, "");
    setMeta(el.gmVerifiedTag, "[VERIFIED]", "teal");
    setMeta(el.gmRegistry, prof.registry, "");
    setMeta(el.gmStatus, "ACTIVE", "teal");
    setMeta(el.gmOcr, prof.ocrMatch, "teal");
    setMeta(el.gmRetry, "0", "");
    setMeta(el.gmLink, "ABDM_HPR_GATEWAY", "");
    setMeta(el.gmVerifyTime, "5.00s", "teal");
    setMeta(el.gmSecurity, "ENCRYPTED_JWT", "");
    setMeta(el.gmTrust, "HIGH", "teal");
    setMeta(el.gmStamp, prof.stamp, "");
    setMeta(el.gmGate, "00 / VALID", "teal");

    // 3. Stepper -> All Verified + Step 03 Solid White
    el.step01.className = "stepper-step is-done";
    el.step01.textContent = "01. OPTICAL ID SCAN (COMPLETE)";
    el.step02.className = "stepper-step is-done";
    el.step02.textContent = "02. REGISTRY VERIFICATION (5.0s)";
    el.step03.className = "stepper-step is-final-unlocked";
    el.step03.textContent = "03. CORE ACCESS UNLOCKED";

    // 4. Fade in Verified Clinician Profile
    el.profileBlock.classList.remove("is-locked");
    el.clinicianName.textContent = prof.name;
    el.verifiedBadge.textContent = "VERIFIED PRACTITIONER";
    el.verifiedBadge.classList.add("is-verified");
    el.licenseLine.innerHTML =
      `LICENSE: <strong>${prof.license}</strong> &bull; ROLE: <strong>${prof.role}</strong> &bull; FACILITY: <strong>${prof.facility}</strong> &bull; REGISTRY TYPE: <strong>${prof.registryType}</strong>`;

    // 5. Cascade 4 Core Cockpit Modules into UNLOCKED (150ms stagger each)
    el.modRows.forEach((row, idx) => {
      setTimeout(() => {
        row.classList.add("unlocked");
        row.querySelector(".module-state").textContent = "UNLOCKED";
      }, idx * 150);
    });

    // 6. Unlock CTA + Persist Verified Practitioner into EkalavyaStore
    setTimeout(() => {
      el.btnEnterCockpit.classList.remove("is-disabled");
      el.navLiveCockpitTab.href = "cockpit.html";
    }, 620);

    if (window.EkalavyaStore) {
      window.EkalavyaStore.save({
        authVerified: true,
        verifiedPractitioner: prof,
      });
    }

    // 7. Agent Confirmation Text + Crisp Neural Voice Readout (Hindi / Malayalam / English)
    const rawLang = (el.gateVoiceLangSelect && el.gateVoiceLangSelect.value) || "hi";
    const voiceLang = window.EkalavyaVoice ? window.EkalavyaVoice.normalizeSupportedLang(rawLang) : "hi";
    const confirmMsgs = {
      hi: {
        spoken: "एबीडीएम एचपीआर रजिस्ट्री से आपकी पहचान सत्यापित हो गई है। लाइव कॉकपिट के सभी चार मॉड्यूल अनलॉक हो गए हैं।",
        display: "एबीडीएम एचपीआर रजिस्ट्री से पहचान सत्यापित। (EN: Identity verified against ABDM HPR Registry. Core cockpit modules unlocked.)",
      },
      ml: {
        spoken: "എബിഡിഎം എച്ച്പിആർ രജിസ്ട്രിയിലൂടെ നിങ്ങളുടെ ഐഡന്റിറ്റി സ്ഥിരീകരിച്ചു. ലൈവ് കോക്ക്പിറ്റിന്റെ എല്ലാ മൊഡ്യൂളുകളും അൺലോക്ക് ചെയ്തു.",
        display: "എബിഡിഎം എച്ച്പിആർ രജിസ്ട്രിയിലൂടെ ഐഡന്റിറ്റി സ്ഥിരീകരിച്ചു. (EN: Identity verified against ABDM HPR Registry. Core cockpit modules unlocked.)",
      },
      en: {
        spoken: "Identity verified against ABDM Healthcare Professional Registry. All core cockpit modules are now unlocked.",
        display: "Identity verified against ABDM Healthcare Professional Registry. All core cockpit modules are now unlocked.",
      },
    };
    const chosen = confirmMsgs[voiceLang] || confirmMsgs.hi;
    el.agentMsg.textContent = chosen.display;
    if (window.EkalavyaVoice) {
      window.EkalavyaVoice.speak(chosen.spoken, voiceLang, {
        rate: 1.16,
        onStart: () => { authState.waveActive = true; },
        onEnd: () => { authState.waveActive = false; },
      });
    } else {
      authState.waveActive = true;
      setTimeout(() => { authState.waveActive = false; }, 3500);
    }
  }

  function setMeta(node, text, cls) {
    node.textContent = text;
    node.className = "gm-val" + (cls ? ` ${cls}` : "");
  }

  // =========================================================================
  // 4. Event Listeners
  // =========================================================================
  el.btnSimulateScan.addEventListener("click", runVerificationSequence);
  el.viewfinder.addEventListener("click", runVerificationSequence);

  el.profileRoleSelect.addEventListener("change", (e) => {
    authState.profileKey = e.target.value;
    drawDemoIdBadge();
    if (authState.isAuthenticated) {
      completeVerification(PROFILES[authState.profileKey]);
    }
  });

  el.btnMobileCam.addEventListener("click", () => {
    el.btnMobileCam.classList.add("active");
    el.btnHwProbe.classList.remove("active");
  });

  el.btnHwProbe.addEventListener("click", () => {
    el.btnHwProbe.classList.add("active");
    el.btnMobileCam.classList.remove("active");
  });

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

  // Populate all 22 official Indian languages + English in Gate 00 dropdown
  if (el.gateVoiceLangSelect && window.EkalavyaVoice) {
    window.EkalavyaVoice.populateLanguageSelect(el.gateVoiceLangSelect, "hi");
    el.gateVoiceLangSelect.addEventListener("change", (e) => {
      const normalized = window.EkalavyaVoice.normalizeSupportedLang(e.target.value);
      if (window.EkalavyaStore) window.EkalavyaStore.save({ lang: normalized });
    });
  }

  // Boot
  drawDemoIdBadge();
  drawWaveLoop();
})();
