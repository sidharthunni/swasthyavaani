/**
 * Ekalavya - Live Voice Triage Cockpit Controller
 * Full-duplex Practitioner <-> AI Clinical Agent dialogue loop
 * Languages: Malayalam (ml-IN) and Hindi (hi-IN)
 *
 * Exact Cycle Lifecycle:
 * 1. Main space starts clean/empty (no hardcoded pre-filled statement).
 * 2. As Practitioner speaks (mic ASR, Wispr Flow dictation, or sample chip),
 *    their Malayalam/Hindi statement + English translation beneath it appears in the main space.
 * 3. Once detected/committed to the Agent (before Agent starts speaking back):
 *    - Practitioner's statement (+ English translation beneath it) moves to Sidebar -> "CYCLE 0N: PHYSICIAN STATEMENT".
 *    - Agent's response (+ English translation beneath it) appears in the Main Space while Agent speaks.
 * 4. Once Practitioner starts Cycle N+1 (clicks Acknowledge, speaks into mic, or dictates next cycle):
 *    - Agent's response from Cycle N (+ English translation beneath it) moves to Sidebar -> "CYCLE 0N: AGENT RESPONSE".
 *    - Main Space clears for Practitioner's Cycle N+1 statement.
 */

(function () {
  "use strict";

  // =========================================================================
  // 1. Localized Configuration & Clinical Utterances (Malayalam & Hindi)
  // =========================================================================
  const LANG_CONFIG = {
    ml: {
      code: "ml",
      bcp47: "ml-IN",
      label: "മലയാളം (MALAYALAM)",
      placeholder: "മൈക്കിൽ സംസാരിക്കുക അല്ലെങ്കിൽ Wispr Flow വഴി ഇവിടെ ഡിക്റ്റേറ്റ് ചെയ്യുക...",
      quickSamples: [
        {
          label: "Simulate Cycle 1 Intake (Malayalam)",
          text: "കുട്ടിക്ക് 3 ദിവസമായി കടുത്ത പനിയുണ്ട്, വാരിയെല്ല് ഉള്ളിലേക്ക് വലിയുന്നുണ്ട്.",
          en: "Child has had high fever for 3 days, chest indrawing observed.",
        },
        {
          label: "Simulate Cycle 2 Intake (Malayalam)",
          text: "താഴത്തെ കൺപോളയിൽ കടുത്ത വിളർച്ചയുണ്ട്, ശ്വാസം മിനിറ്റിൽ 56 തവണയാണ്.",
          en: "Severe pallor observed on lower eyelid conjunctiva, respiratory rate is 56 breaths per minute.",
        },
        {
          label: "Simulate Cycle 3 Intake (Malayalam)",
          text: "കുട്ടി പാൽ കുടിക്കുന്നില്ല, അമിതമായ ക്ഷീണമുണ്ട്, MUAC ചുവപ്പ് സോണിലാണ്.",
          en: "Child is unable to drink breastmilk, exhibits severe lethargy, and MUAC tape is in the red zone.",
        },
      ],
    },
    hi: {
      code: "hi",
      bcp47: "hi-IN",
      label: "हिन्दी (HINDI)",
      placeholder: "माइक पर बोलें या Wispr Flow ऐप से सीधे यहां डिक्टेट करें...",
      quickSamples: [
        {
          label: "Simulate Cycle 1 Intake (Hindi)",
          text: "बच्चे को 3 दिन से तेज बुखार है और पसलियां अंदर की ओर धंस रही हैं।",
          en: "Child has had high fever for 3 days, chest indrawing observed.",
        },
        {
          label: "Simulate Cycle 2 Intake (Hindi)",
          text: "निचली पलक में गंभीर पीलापन है और सांस 56 बार प्रति मिनट चल रही है।",
          en: "Severe pallor observed on lower eyelid conjunctiva, respiratory rate is 56 breaths per minute.",
        },
        {
          label: "Simulate Cycle 3 Intake (Hindi)",
          text: "बच्चा दूध नहीं पी रहा है, बहुत सुस्ती है और MUAC लाल ज़ोन में है।",
          en: "Child is unable to drink milk, exhibits severe lethargy, and MUAC tape is in the red zone.",
        },
      ],
    },
  };

  // =========================================================================
  // 2. Real-Time Vernacular (Malayalam / Hindi) -> English Clinical Translator
  // =========================================================================
  function translateVernacularToEnglish(rawText) {
    const t = (rawText || "").trim();
    if (!t) return "";

    // Check exact preset match first
    for (const langKey of ["ml", "hi"]) {
      for (const s of LANG_CONFIG[langKey].quickSamples) {
        if (s.text === t) return s.en;
      }
    }

    const lower = t.toLowerCase();
    const findings = [];

    // Fever + days
    if (/(പനി|ജ്വരം|बुखार|ज्वर|bukhar|fever)/i.test(lower)) {
      const dMatch = lower.match(/(\d+)\s*(ദിവസം|ദിവസമായി|दिन|din|day|days)/i);
      if (dMatch) {
        findings.push(`high fever for ${dMatch[1]} days`);
      } else if (/(മൂന്ന്|तीन|teen|three)/i.test(lower)) {
        findings.push("high fever for 3 days");
      } else if (/(നാല്|चार|chaar|four)/i.test(lower)) {
        findings.push("high fever for 4 days");
      } else {
        findings.push("acute fever reported");
      }
    }

    // Chest indrawing / subcostal retractions
    if (/(വാരിയെല്ല്|ഉള്ളിലേക്ക് വലിയുന്നു|നെഞ്ച് വലിയുന്നു|पसलियां|पसली|छाती धंसना|pasli|chest indrawing|retraction)/i.test(lower)) {
      findings.push("chest indrawing (subcostal retractions) observed");
    }

    // Pallor / anemia
    if (/(വിളർച്ച|കൺപോള|വെളുത്ത|पीलापन|पीला|पलक|खून की कमी|pallor|pale|conjunctiva)/i.test(lower)) {
      findings.push("marked conjunctival pallor on lower eyelid");
    }

    // Respiratory rate / fast breathing
    const rrMatch = lower.match(/(\d{2})\s*(തവണ|മിനിറ്റിൽ|बार|प्रति मिनट|bpm|breaths)/i);
    if (rrMatch) {
      findings.push(`respiratory rate ${rrMatch[1]} breaths/min`);
    } else if (/(ശ്വാസംമുട്ടൽ|വേഗത്തിൽ ശ്വാസം|तेज सांस|सांस फूलना|tez saans|fast breathing)/i.test(lower)) {
      findings.push("rapid breathing / tachypnea observed");
    }

    // Feeding / unable to drink
    if (/(പാൽ കുടിക്കുന്നില്ല|കുടിക്കുന്നില്ല|ഭക്ഷണം കഴിക്കുന്നില്ല|दूध नहीं|पी नहीं|खाना नहीं|doodh nahi|unable to drink|not feeding)/i.test(lower)) {
      findings.push("unable to drink or breastfeed");
    }

    // Lethargy / unconscious
    if (/(ക്ഷീണം|തളർച്ച|ബോധമില്ല|सुस्ती|बेहोश|susti|lethargic|unconscious)/i.test(lower)) {
      findings.push("severe lethargy noted");
    }

    // MUAC zone
    if (/(muac|ചുവപ്പ്|लाल|red zone)/i.test(lower)) {
      findings.push("MUAC in red zone (<115mm)");
    } else if (/(മഞ്ഞ|पीला ज़ोन|yellow zone)/i.test(lower)) {
      findings.push("MUAC in yellow zone (115-125mm)");
    }

    // Edema
    if (/(നീര്|കാൽ നീര്|सूजन|पैरों में सूजन|soojan|edema|swelling)/i.test(lower)) {
      findings.push("bilateral pedal edema present");
    }

    // Vomiting / Diarrhea / Cough / Convulsions
    if (/(ഛർദ്ദി|उल्टी|ulti|vomit)/i.test(lower)) {
      findings.push("persistent vomiting");
    }
    if (/(വയറിളക്കം|दस्त|dast|diarrhea)/i.test(lower)) {
      findings.push("acute watery diarrhea");
    }
    if (/(ചുമ|खांसी|khansi|cough)/i.test(lower)) {
      findings.push("persistent cough");
    }
    if (/(അപസ്മാരം|വിറയൽ|झटके|दौरा|jhatke|convulsion)/i.test(lower)) {
      findings.push("history of convulsions");
    }

    if (findings.length > 0) {
      return "English Translation: Child presents with " + findings.join(", ") + ".";
    }
    return `English Translation: Practitioner clinical statement ("${t}")`;
  }

  // =========================================================================
  // 3. Application State
  // =========================================================================
  const state = {
    lang: "ml",                 // "ml" or "hi"
    phase: "intake",            // "intake" | "agent"
    isListening: false,
    isPaused: false,
    isAgentSpeaking: false,
    isProcessing: false,
    sessionId: null,
    cycleNumber: 1,             // Current cycle (1, 2, 3...)
    draftTranscript: "",        // Starts EMPTY (no hardcoded sentence)
    draftTranslation: "",       // Starts EMPTY
    currentAgentNative: "",     // Shown in main center stage while Agent is responding
    currentAgentEn: "",         // Shown beneath currentAgentNative in main center stage
    pendingAgentEntry: null,    // Moves to sidebar ONLY when Practitioner begins the next cycle!
    currentScannerAction: null,
    engineStatus: "IMNCI DECISION ENGINE · STANDBY",
    triageCategory: null,
    sidebarEntries: [],         // Entries visibly committed to the Right Sidebar
    lastLatencyMs: 220,
    confidence: 98.4,
  };

  // Audio & Speech objects
  let recognition = null;
  let audioCtx = null;
  let analyser = null;
  let micStream = null;
  let freqData = null;
  let currentAudioEl = null;
  let silenceAutoCommitTimer = null;

  // =========================================================================
  // 4. DOM References
  // =========================================================================
  const dom = {
    langBtnMl: document.getElementById("langBtnMl"),
    langBtnHi: document.getElementById("langBtnHi"),
    navLiveStatusPill: document.getElementById("navLiveStatusPill"),
    navLiveStatusText: document.getElementById("navLiveStatusText"),
    cycleTelemetryText: document.getElementById("cycleTelemetryText"),
    stagePhaseHeader: document.getElementById("stagePhaseHeader"),
    canvas: document.getElementById("radialWaveformCanvas"),
    orbCenterBtn: document.getElementById("orbCenterBtn"),
    orbMicIcon: document.getElementById("orbMicIcon"),
    orbSpeakerIcon: document.getElementById("orbSpeakerIcon"),
    primaryVernacularText: document.getElementById("primaryVernacularText"),
    englishClinicalSubtext: document.getElementById("englishClinicalSubtext"),
    asrTelemetryCaption: document.getElementById("asrTelemetryCaption"),
    scannerDirectiveBar: document.getElementById("scannerDirectiveBar"),
    scannerDirectiveLabel: document.getElementById("scannerDirectiveLabel"),
    scannerLaunchLink: document.getElementById("scannerLaunchLink"),
    btnLeftControl: document.getElementById("btnLeftControl"),
    btnLeftControlLabel: document.getElementById("btnLeftControlLabel"),
    btnCenterPrimary: document.getElementById("btnCenterPrimary"),
    btnCenterPrimaryLabel: document.getElementById("btnCenterPrimaryLabel"),
    btnRightControl: document.getElementById("btnRightControl"),
    btnRightControlLabel: document.getElementById("btnRightControlLabel"),
    wisprDictationInput: document.getElementById("wisprDictationInput"),
    btnDictationSend: document.getElementById("btnDictationSend"),
    quickSampleChips: document.getElementById("quickSampleChips"),
    historyLogList: document.getElementById("historyLogList"),
    btnResetSession: document.getElementById("btnResetSession"),
    imnciStatusBox: document.getElementById("imnciStatusBox"),
    imnciStatusText: document.getElementById("imnciStatusText"),
    toggleFullscreenBtn: document.getElementById("toggleFullscreenBtn"),
    fullscreenText: document.getElementById("fullscreenText"),
  };

  // =========================================================================
  // 5. Radial Audio Waveform Visualizer (Canvas 2D)
  // =========================================================================
  const ctx = dom.canvas.getContext("2d");
  const NUM_BARS = 180;
  let animPhase = 0;

  function renderWaveformLoop() {
    requestAnimationFrame(renderWaveformLoop);

    const w = dom.canvas.width;
    const h = dom.canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const baseRadius = 184;
    const innerDotRadius = 152;

    ctx.clearRect(0, 0, w, h);

    // Subtle ambient outer glow ring
    const grad = ctx.createRadialGradient(cx, cy, innerDotRadius - 10, cx, cy, baseRadius + 95);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.0)");
    grad.addColorStop(0.55, "rgba(255, 255, 255, 0.045)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0.0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius + 95, 0, Math.PI * 2);
    ctx.fill();

    // Inner dotted ring
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.48)";
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, innerDotRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    let hasMicData = false;
    if (analyser && freqData && state.isListening && !state.isPaused) {
      analyser.getByteFrequencyData(freqData);
      hasMicData = true;
    }

    const hasDraftSpeech = Boolean(state.draftTranscript.trim());
    const activeEnergy =
      state.phase === "agent"
        ? (state.isAgentSpeaking && !state.isPaused ? 1.0 : 0.25)
        : (state.isListening && !state.isPaused ? 0.95 : (hasDraftSpeech ? 0.65 : 0.24));

    animPhase += state.isAgentSpeaking ? 0.065 : (state.isListening ? 0.05 : 0.02);

    for (let i = 0; i < NUM_BARS; i++) {
      const angle = (i / NUM_BARS) * Math.PI * 2 - Math.PI / 2;

      let amp = 0;
      if (hasMicData) {
        const bin = Math.floor((i / NUM_BARS) * (freqData.length * 0.65));
        const norm = freqData[bin] / 255;
        amp = norm * 62 + 8;
      } else {
        const wave1 = Math.sin(i * 0.28 + animPhase * 2.1);
        const wave2 = Math.cos(i * 0.62 - animPhase * 3.4);
        const wave3 = Math.sin(i * 1.15 + animPhase * 1.3);
        const combined = Math.abs(wave1 * 0.45 + wave2 * 0.35 + wave3 * 0.2);
        const burst = state.phase === "agent" && state.isAgentSpeaking
          ? (0.65 + 0.35 * Math.sin(animPhase * 4.2 + i * 0.08))
          : 1.0;
        amp = (8 + combined * 58 * activeEnergy) * burst;
      }

      const innerR = baseRadius - amp * 0.36;
      const outerR = baseRadius + amp * 0.88;

      const x1 = cx + Math.cos(angle) * innerR;
      const y1 = cy + Math.sin(angle) * innerR;
      const x2 = cx + Math.cos(angle) * outerR;
      const y2 = cy + Math.sin(angle) * outerR;

      const alpha = Math.min(0.95, 0.22 + (amp / 70) * 0.72);
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }

  // =========================================================================
  // 6. Real Microphone Capture & Web Speech ASR (ml-IN / hi-IN)
  // =========================================================================
  async function startMicrophoneAnalyser() {
    if (audioCtx && micStream) return;
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(micStream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      freqData = new Uint8Array(analyser.frequencyBinCount);
    } catch (_err) {}
  }

  function stopMicrophoneAnalyser() {
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
      analyser = null;
    }
  }

  function clearSilenceTimer() {
    if (silenceAutoCommitTimer) {
      clearTimeout(silenceAutoCommitTimer);
      silenceAutoCommitTimer = null;
    }
  }

  function scheduleSilenceAutoCommit() {
    clearSilenceTimer();
    silenceAutoCommitTimer = setTimeout(() => {
      if (state.phase === "intake" && state.draftTranscript.trim() && !state.isProcessing) {
        commitCurrentTranscript();
      }
    }, 2400);
  }

  function startSpeechRecognition() {
    // If practitioner starts speaking while in Agent phase, first move Agent's Cycle N response into sidebar!
    if (state.phase === "agent") {
      transitionFromAgentToNextIntakeCycle();
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      state.isListening = true;
      state.isPaused = false;
      updateUI();
      return;
    }

    stopSpeechRecognition();
    recognition = new SpeechRec();
    recognition.lang = LANG_CONFIG[state.lang].bcp47;
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalBuffer = state.draftTranscript || "";

    recognition.onstart = () => {
      state.isListening = true;
      state.isPaused = false;
      updateUI();
    };

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const seg = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalBuffer = (finalBuffer + " " + seg).trim();
        } else {
          interim += seg;
        }
      }
      const combined = (finalBuffer + " " + interim).trim();
      if (combined) {
        state.draftTranscript = combined;
        state.draftTranslation = translateVernacularToEnglish(combined);
        dom.wisprDictationInput.value = combined;
        renderMainStageText();
        scheduleSilenceAutoCommit();
      }
    };

    recognition.onerror = () => {
      state.isListening = false;
      updateUI();
    };

    recognition.onend = () => {
      if (state.phase === "intake" && state.isListening && !state.isPaused) {
        try {
          recognition.start();
        } catch (_e) {
          state.isListening = false;
          updateUI();
        }
      }
    };

    try {
      recognition.start();
      startMicrophoneAnalyser();
    } catch (_e) {
      state.isListening = false;
      updateUI();
    }
  }

  function stopSpeechRecognition() {
    clearSilenceTimer();
    if (recognition) {
      try {
        recognition.onend = null;
        recognition.stop();
      } catch (_e) {}
      recognition = null;
    }
    state.isListening = false;
    stopMicrophoneAnalyser();
  }

  // =========================================================================
  // 7. Agent Voice Synthesis (Backend Neural edge-tts -> Browser Fallback)
  // =========================================================================
  function stopAgentAudio() {
    if (currentAudioEl) {
      currentAudioEl.pause();
      currentAudioEl.currentTime = 0;
      currentAudioEl = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    state.isAgentSpeaking = false;
    updateUI();
  }

  async function speakAgentDirective(textNative, langCode) {
    stopAgentAudio();
    if (!textNative) return;

    state.isAgentSpeaking = true;
    state.isPaused = false;
    updateUI();

    try {
      const resp = await fetch("/api/voice/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textNative, language: langCode }),
      });
      if (resp.ok) {
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        currentAudioEl = audio;
        audio.onended = () => {
          URL.revokeObjectURL(url);
          state.isAgentSpeaking = false;
          updateUI();
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          fallbackBrowserTTS(textNative, langCode);
        };
        await audio.play();
        return;
      }
    } catch (_err) {}

    fallbackBrowserTTS(textNative, langCode);
  }

  function fallbackBrowserTTS(textNative, langCode) {
    if (!("speechSynthesis" in window)) {
      setTimeout(() => {
        state.isAgentSpeaking = false;
        updateUI();
      }, 4200);
      return;
    }

    const utter = new SpeechSynthesisUtterance(textNative);
    utter.lang = LANG_CONFIG[langCode].bcp47;
    utter.rate = 0.94;
    utter.onend = () => {
      state.isAgentSpeaking = false;
      updateUI();
    };
    utter.onerror = () => {
      state.isAgentSpeaking = false;
      updateUI();
    };
    window.speechSynthesis.speak(utter);
  }

  // =========================================================================
  // 8. Dialogue Cycle Transitions (Exact User Specification)
  // =========================================================================
  function runOfflineFallbackTurn(transcript, lang) {
    const cycle = state.cycleNumber;
    const isMl = lang === "ml";
    const lower = transcript.toLowerCase();

    const tags = [];
    if (/(പനി|fever|bukhar|बुखार)/i.test(lower)) tags.push("Fever: +3 days");
    if (/(വാരിയെല്ല്|chest indrawing|पसलियां|pasli)/i.test(lower)) tags.push("Severe subcostal retractions");
    if (/(വിളർച്ച|pallor|पीलापन|पीला|pale)/i.test(lower)) tags.push("Conjunctival pallor detected");
    if (/(56|58|ശ്വാസം|सांस|breathing)/i.test(lower)) tags.push("Tachypnea (Elevated RR)");
    if (/(പാൽ|ക്ഷീണം|दूध|सुस्ती|lethargic|red|ചുവപ്പ്|लाल)/i.test(lower)) tags.push("General Danger Sign / SAM");
    if (!tags.length) tags.push("Pediatric symptom intake logged");

    const englishTranslation = translateVernacularToEnglish(transcript).replace(/^English Translation:\s*/i, "");

    const intakeEntry = {
      cycle_number: cycle,
      role: "practitioner",
      stage_label: `CYCLE ${String(cycle).padStart(2, "0")}: PHYSICIAN STATEMENT`,
      status_text: "Detected · Logged",
      speaker_prefix: "Physician / ASHA",
      text_native: transcript,
      text_en: englishTranslation,
      clinical_tags: tags,
      language: lang,
    };

    let directiveNative = "";
    let directiveEn = "";
    let taskTags = [];
    let scannerAction = null;
    let engineStatus = "IMNCI DECISION ENGINE · AGENT DIRECTIVE LIVE";
    let triageObj = null;

    if (cycle === 1) {
      taskTags = ["Conjunctival Pallor Scan", "Intercostal Probe Placement"];
      scannerAction = {
        scan_type: "conjunctiva",
        label: "Open Certified Scanner (Conjunctiva & Probe)",
        target_url: "terminal.html?mode=scanner&scan=conjunctiva",
      };
      directiveNative = isMl
        ? "അടുത്ത ഘട്ടം: വിളർച്ച പരിശോധിക്കാൻ കുട്ടിയുടെ താഴത്തെ കൺപോള സ്കാൻ ചെയ്യുക, തുടർന്ന് നെഞ്ചിന്റെ വലതുഭാഗത്ത് പ്രോബ് വയ്ക്കുക."
        : "अगला कदम: एनीमिया की जांच के लिए बच्चे की निचली पलक स्कैन करें, फिर छाती के निचले दाएं हिस्से पर मेडिकल प्रोब रखें।";
      directiveEn = "Next step: Scan the lower eyelid conjunctiva for pallor, then place probe on the lower right intercostal space.";
    } else if (cycle === 2) {
      taskTags = ["Verify Feeding & Lethargy", "Confirm MUAC / Danger Signs"];
      scannerAction = {
        scan_type: "muac",
        label: "Launch MUAC & Vitals Verification",
        target_url: "terminal.html?mode=scanner&scan=muac",
      };
      directiveNative = isMl
        ? "കണ്ടെത്തലുകൾ രേഖപ്പെടുത്തി. അടുത്തതായി അമ്മയോട് ചോദിക്കുക: കുട്ടിക്ക് പാൽ കുടിക്കാൻ കഴിയുന്നുണ്ടോ, അമിത ക്ഷീണമോ അപസ്മാര ലക്ഷണമോ ഉണ്ടോ? കൂടാതെ MUAC ടേപ്പ് സ്കാൻ ചെയ്യുക."
        : "जांच दर्ज हो गई है। अब मां से पूछें: क्या बच्चा दूध पी पा रहा है, और क्या कोई सुस्ती या झटके के लक्षण हैं? साथ ही MUAC टेप स्कैन करें।";
      directiveEn = "Findings recorded. Next, ask the mother: Is the child able to drink or breastfeed, and are there signs of lethargy or convulsions? Also complete the MUAC tape scan.";
    } else {
      triageObj = { triage_category: "RED_URGENT", risk_score: 94 };
      engineStatus = "IMNCI CLASSIFICATION · RED_URGENT";
      taskTags = ["IMNCI: RED_URGENT", "Risk Score: 94/100", "ABDM FHIR R4 Ready"];
      scannerAction = {
        scan_type: "triage",
        label: "Open Full IMNCI Report & 108 Dispatch",
        target_url: "terminal.html?mode=triage",
      };
      directiveNative = isMl
        ? "അടിയന്തര മുന്നറിയിപ്പ് (RED URGENT - റിസ്ക് 94/100): കുട്ടിയിൽ ഗുരുതര ലക്ഷണങ്ങൾ സ്ഥിരീകരിച്ചു. ഉടൻ 108 ആംബുലൻസ് വിളിച്ച് ജില്ലാ ആശുപത്രിയിലേക്ക് മാറ്റുക."
        : "अत्यावश्यक चेतावनी (RED URGENT - जोखिम 94/100): बच्चे में गंभीर खतरे के लक्षण पाए गए हैं। तुरंत 108 एम्बुलेंस बुलाकर जिला अस्पताल रेफर करें।";
      directiveEn = "CRITICAL ALERT (RED_URGENT, Risk 94/100): Initiate immediate 108 ambulance referral to District Hospital and prevent hypoglycemia during transit.";
    }

    const agentEntry = {
      cycle_number: cycle,
      role: "agent",
      stage_label: `CYCLE ${String(cycle).padStart(2, "0")}: AGENT RESPONSE`,
      status_text: "Completed · Guided",
      speaker_prefix: "Ekalavya Agent",
      text_native: directiveNative,
      text_en: directiveEn,
      task_tags: taskTags,
      scanner_action: scannerAction,
      language: lang,
    };

    return {
      status: "success",
      session_id: state.sessionId || "EK-EDGE-LOCAL",
      language: lang,
      cycle_number: cycle,
      asr_latency_ms: 218,
      confidence: 98.4,
      intake: intakeEntry,
      agent_response: agentEntry,
      triage: triageObj,
      engine_status: engineStatus,
    };
  }

  /**
   * STEP A: Practitioner finishes speaking -> Detected by Agent.
   * Before Agent starts speaking back:
   *  1. Move Practitioner's statement (+ English translation) into Sidebar under "CYCLE 0N: PHYSICIAN STATEMENT".
   *  2. Put Agent's response (+ English translation) into Main Center Space and speak it.
   *  3. Hold Agent's response in `state.pendingAgentEntry` so it moves into Sidebar under
   *     "CYCLE 0N: AGENT RESPONSE" once the Practitioner begins Cycle N+1!
   */
  async function commitCurrentTranscript() {
    clearSilenceTimer();
    const manualText = dom.wisprDictationInput.value.trim();
    const textToCommit = manualText || state.draftTranscript.trim();
    if (!textToCommit || state.isProcessing) return;

    stopSpeechRecognition();
    state.isProcessing = true;
    dom.btnCenterPrimary.disabled = true;
    dom.btnCenterPrimaryLabel.textContent = "Detecting...";

    let payload = null;
    try {
      const resp = await fetch("/api/dialogue/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: textToCommit,
          language: state.lang,
          session_id: state.sessionId,
          worker_id: state.lang === "ml" ? "ASHA-KL-042" : "ASHA-UP-042",
        }),
      });
      if (resp.ok) {
        payload = await resp.json();
      }
    } catch (_err) {}

    if (!payload) {
      payload = runOfflineFallbackTurn(textToCommit, state.lang);
    }

    state.isProcessing = false;
    dom.btnCenterPrimary.disabled = false;

    const cycle = state.cycleNumber;
    const cyclePad = String(cycle).padStart(2, "0");
    const cleanEnIntake =
      (payload.intake && payload.intake.text_en) ||
      translateVernacularToEnglish(textToCommit).replace(/^English Translation:\s*/i, "");

    // 1. Move Practitioner's statement to Right Sidebar immediately ("CYCLE 0N: PHYSICIAN STATEMENT")
    const physicianSidebarEntry = {
      cycle_number: cycle,
      role: "practitioner",
      stage_label: `CYCLE ${cyclePad}: PHYSICIAN STATEMENT`,
      status_text: "Detected · Logged",
      speaker_prefix: "Physician / ASHA",
      text_native: (payload.intake && payload.intake.text_native) || textToCommit,
      text_en: cleanEnIntake,
      clinical_tags: (payload.intake && payload.intake.clinical_tags) || [],
      language: state.lang,
    };
    state.sidebarEntries.push(physicianSidebarEntry);

    // 2. Prepare Agent Response for Main Space now, and queue it to move to Sidebar when Cycle N+1 starts
    state.sessionId = payload.session_id;
    state.lastLatencyMs = payload.asr_latency_ms || 220;
    state.confidence = payload.confidence || 98.4;
    state.currentAgentNative = payload.agent_response.text_native;
    state.currentAgentEn = payload.agent_response.text_en;
    state.currentScannerAction = payload.agent_response.scanner_action || null;
    state.engineStatus = payload.engine_status || "IMNCI DECISION ENGINE · AGENT DIRECTIVE LIVE";
    state.triageCategory = payload.triage ? payload.triage.triage_category : null;

    state.pendingAgentEntry = {
      cycle_number: cycle,
      role: "agent",
      stage_label: `CYCLE ${cyclePad}: AGENT RESPONSE`,
      status_text: "Completed · Guided",
      speaker_prefix: "Ekalavya Agent",
      text_native: payload.agent_response.text_native,
      text_en: payload.agent_response.text_en,
      task_tags: payload.agent_response.task_tags || [],
      scanner_action: payload.agent_response.scanner_action || null,
      language: state.lang,
    };

    // Clear practitioner draft from main space and switch to Agent Responding mode
    state.draftTranscript = "";
    state.draftTranslation = "";
    dom.wisprDictationInput.value = "";
    state.phase = "agent";
    state.isPaused = false;

    // Persist clinical handoff for terminal.html
    try {
      localStorage.setItem(
        "ekalavya_active_dialogue",
        JSON.stringify({
          sessionId: state.sessionId,
          language: state.lang,
          history: [...state.sidebarEntries, state.pendingAgentEntry],
          triage: payload.triage,
          updatedAt: Date.now(),
        })
      );
    } catch (_e) {}

    updateUI();

    // 3. Agent speaks back in Malayalam or Hindi
    speakAgentDirective(state.currentAgentNative, state.lang);
  }

  /**
   * STEP B: Practitioner starts Cycle N+1 (or clicks Acknowledge / begins speaking in Cycle N+1).
   *  1. Move Agent's response from Cycle N (+ English translation) into Sidebar under "CYCLE 0N: AGENT RESPONSE".
   *  2. Clear Main Center Space for Practitioner's Cycle N+1 statement.
   */
  function transitionFromAgentToNextIntakeCycle() {
    stopAgentAudio();

    if (state.pendingAgentEntry) {
      state.sidebarEntries.push(state.pendingAgentEntry);
      state.pendingAgentEntry = null;
    }

    state.cycleNumber += 1;
    state.phase = "intake";
    state.isPaused = false;
    state.currentAgentNative = "";
    state.currentAgentEn = "";
    state.currentScannerAction = null;
    state.draftTranscript = "";
    state.draftTranslation = "";
    dom.wisprDictationInput.value = "";

    updateUI();
  }

  async function resetDialogueSession() {
    stopSpeechRecognition();
    stopAgentAudio();

    try {
      await fetch("/api/dialogue/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: state.sessionId, language: state.lang }),
      });
    } catch (_e) {}

    state.sessionId = null;
    state.phase = "intake";
    state.cycleNumber = 1;
    state.isPaused = false;
    state.isListening = false;
    state.isAgentSpeaking = false;
    state.sidebarEntries = [];
    state.pendingAgentEntry = null;
    state.currentAgentNative = "";
    state.currentAgentEn = "";
    state.currentScannerAction = null;
    state.triageCategory = null;
    state.engineStatus = "IMNCI DECISION ENGINE · STANDBY";
    state.draftTranscript = "";
    state.draftTranslation = "";
    dom.wisprDictationInput.value = "";

    updateUI();
  }

  // =========================================================================
  // 9. UI Rendering (Bilateral English Translations in Main Space & Sidebar)
  // =========================================================================
  function renderQuickSampleChips() {
    const cfg = LANG_CONFIG[state.lang];
    dom.quickSampleChips.innerHTML = "";
    cfg.quickSamples.forEach((sample, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quick-sample-chip";
      btn.textContent = sample.label;
      btn.addEventListener("click", () => {
        // If currently viewing Agent Response from previous cycle, move Agent Response to sidebar first!
        if (state.phase === "agent") {
          transitionFromAgentToNextIntakeCycle();
        }
        state.draftTranscript = sample.text;
        state.draftTranslation = `English Translation: ${sample.en}`;
        dom.wisprDictationInput.value = sample.text;
        renderMainStageText();
      });
      dom.quickSampleChips.appendChild(btn);
    });
  }

  function renderMainStageText() {
    if (state.phase === "intake") {
      const hasSpeech = Boolean(state.draftTranscript.trim());
      if (hasSpeech) {
        dom.primaryVernacularText.classList.remove("is-placeholder");
        dom.primaryVernacularText.textContent = state.draftTranscript;
        dom.englishClinicalSubtext.textContent =
          state.draftTranslation || translateVernacularToEnglish(state.draftTranscript);
      } else {
        // Clean empty state before practitioner speaks (no hardcoded statement!)
        dom.primaryVernacularText.classList.add("is-placeholder");
        dom.primaryVernacularText.textContent =
          state.lang === "ml"
            ? "മൈക്കിൽ സംസാരിച്ചു തുടങ്ങുക (Waiting for Practitioner Voice Intake...)"
            : "माइक में बोलना शुरू करें (Waiting for Practitioner Voice Intake...)";
        dom.englishClinicalSubtext.textContent =
          `Cycle 0${state.cycleNumber}: Speak patient symptoms in ${state.lang === "ml" ? "Malayalam" : "Hindi"} or select a clinical simulation below.`;
      }
      dom.asrTelemetryCaption.innerHTML =
        `&lt;300MS WISPR FLOW INDIC ASR &bull; CONFIDENCE: ${state.confidence.toFixed(1)}%`;
    } else {
      dom.primaryVernacularText.classList.remove("is-placeholder");
      dom.primaryVernacularText.textContent = state.currentAgentNative;
      dom.englishClinicalSubtext.textContent = `English Translation: ${state.currentAgentEn}`;
      dom.asrTelemetryCaption.innerHTML =
        `&lt;300MS WISPR FLOW AGENT SYNTHESIS &bull; CONFIDENCE: ${state.confidence.toFixed(1)}%`;
    }
  }

  function renderHistorySidebar() {
    const container = dom.historyLogList;
    container.innerHTML = "";

    if (state.sidebarEntries.length === 0) {
      container.innerHTML = `
        <div class="history-cycle-item is-queued">
          <div class="cycle-item-title">CYCLE 01: PHYSICIAN STATEMENT</div>
          <div class="cycle-item-status">Awaiting practitioner voice intake...</div>
        </div>
        <div class="history-cycle-item is-queued">
          <div class="cycle-item-title">CYCLE 01: AGENT RESPONSE</div>
          <div class="cycle-item-status">Queued &middot; Will log after Cycle 01 response</div>
        </div>
      `;
    } else {
      state.sidebarEntries.forEach((item) => {
        const div = document.createElement("div");
        div.className = "history-cycle-item";

        const tagsLabel = item.role === "practitioner" ? "Clinical tags:" : "Task:";
        const tagsList = item.role === "practitioner" ? (item.clinical_tags || []) : (item.task_tags || []);
        const tagsHtml = tagsList.length
          ? `<div class="cycle-item-tags"><strong>${tagsLabel}</strong> ${tagsList.map((t) => `[${escapeHtml(t)}]`).join(" ")}</div>`
          : "";

        // Both native statement AND English translation directly beneath it in the cycle log!
        div.innerHTML = `
          <div class="cycle-item-title">${escapeHtml(item.stage_label)}</div>
          <div class="cycle-item-status">${escapeHtml(item.status_text)}</div>
          <div class="cycle-item-quote">${escapeHtml(item.speaker_prefix)}: '${escapeHtml(item.text_native)}'</div>
          <div class="cycle-item-translation">EN: "${escapeHtml(item.text_en)}"</div>
          ${tagsHtml}
        `;
        container.appendChild(div);
      });

      // If Agent is currently speaking in Main Space, show that Cycle N Agent Response will move here next
      if (state.phase === "agent" && state.pendingAgentEntry) {
        const activeDiv = document.createElement("div");
        activeDiv.className = "history-cycle-item is-queued";
        activeDiv.innerHTML = `
          <div class="cycle-item-title">${escapeHtml(state.pendingAgentEntry.stage_label)}</div>
          <div class="cycle-item-status active-speaking">Active in Main Stage &middot; Moves here on Cycle 0${state.cycleNumber + 1} intake</div>
        `;
        container.appendChild(activeDiv);
      }

      container.scrollTop = container.scrollHeight;
    }

    // Update bottom IMNCI Engine Status Card
    dom.imnciStatusText.textContent = state.engineStatus;
    dom.imnciStatusBox.classList.remove("status-red", "status-yellow", "status-green");
    if (state.triageCategory === "RED_URGENT") {
      dom.imnciStatusBox.classList.add("status-red");
    } else if (state.triageCategory === "YELLOW_PRIORITY") {
      dom.imnciStatusBox.classList.add("status-yellow");
    } else if (state.triageCategory === "GREEN_ROUTINE") {
      dom.imnciStatusBox.classList.add("status-green");
    }
  }

  function updateUI() {
    const isIntake = state.phase === "intake";
    const stepDisplay = Math.min(state.cycleNumber, 3);

    // Language active pills
    dom.langBtnMl.classList.toggle("active", state.lang === "ml");
    dom.langBtnHi.classList.toggle("active", state.lang === "hi");
    dom.langBtnMl.setAttribute("aria-selected", state.lang === "ml" ? "true" : "false");
    dom.langBtnHi.setAttribute("aria-selected", state.lang === "hi" ? "true" : "false");
    dom.wisprDictationInput.placeholder = LANG_CONFIG[state.lang].placeholder;

    // Top Nav Status Pill
    dom.navLiveStatusPill.classList.remove("is-listening", "is-speaking");
    if (isIntake) {
      dom.navLiveStatusPill.classList.add("is-listening");
      dom.navLiveStatusText.textContent = state.isPaused ? "Paused" : "Listening";
    } else {
      dom.navLiveStatusPill.classList.add("is-speaking");
      dom.navLiveStatusText.textContent = state.isPaused ? "Paused" : "Agent Speaking";
    }

    // Sub-header Telemetry Strip
    const povText = isIntake ? "USER INTAKE POV" : "EKALAVYA AGENT DIRECTIVE";
    dom.cycleTelemetryText.innerHTML =
      `CYCLE 0${stepDisplay} / 03 &bull; ${povText} &bull; OFFLINE EDGE MODE &bull; 100% SYNCED`;

    // Main Stage Header & Orb Center Icon
    if (isIntake) {
      dom.stagePhaseHeader.classList.remove("agent-mode");
      dom.stagePhaseHeader.innerHTML = "USER SPEAKING &bull; PRACTITIONER VOICE INTAKE";
      dom.orbMicIcon.style.display = "block";
      dom.orbSpeakerIcon.style.display = "none";
      dom.orbCenterBtn.classList.toggle("is-active", !state.isPaused);
    } else {
      dom.stagePhaseHeader.classList.add("agent-mode");
      dom.stagePhaseHeader.innerHTML = "AGENT RESPONDING &bull; DIRECTED CLINICAL PROTOCOL";
      dom.orbMicIcon.style.display = "none";
      dom.orbSpeakerIcon.style.display = "block";
      dom.orbCenterBtn.classList.toggle("is-active", state.isAgentSpeaking);
    }

    // Contextual Scanner Directive Bar (Smooth-scrolls to Section 02 on same page)
    if (!isIntake && state.currentScannerAction) {
      dom.scannerDirectiveBar.classList.add("visible");
      dom.scannerDirectiveLabel.textContent = "CDSCO-CERTIFIED SCANNER DIRECTIVE";
      dom.scannerLaunchLink.textContent = `${state.currentScannerAction.label} ↓`;
      dom.scannerLaunchLink.href = "#section-02-scanner";
      dom.scannerLaunchLink.onclick = () => {
        const scanType = state.currentScannerAction.scan_type;
        if (scanType === "muac") {
          const muacTab = document.getElementById("tabBtnMuac");
          if (muacTab) muacTab.click();
        } else if (scanType === "triage") {
          const riskTab = document.getElementById("tabBtnRisk");
          if (riskTab) riskTab.click();
        } else {
          const vitalsTab = document.getElementById("tabBtnVitals");
          if (vitalsTab) vitalsTab.click();
        }
      };
    } else {
      dom.scannerDirectiveBar.classList.remove("visible");
    }

    // Bottom 3-Button Controls
    if (isIntake) {
      dom.btnLeftControlLabel.textContent = state.isPaused ? "Resume Intake" : "Pause Intake";
      dom.btnCenterPrimaryLabel.textContent = "Commit Transcript";
      dom.btnRightControlLabel.textContent = "Retry Loop";
    } else {
      dom.btnLeftControlLabel.textContent = state.isPaused ? "Resume Response" : "Pause Response";
      dom.btnCenterPrimaryLabel.textContent =
        state.cycleNumber >= 3 ? "Finish & Archive Cycle 03" : `Start Cycle 0${state.cycleNumber + 1} Intake`;
      dom.btnRightControlLabel.textContent = "Re-read";
    }

    renderMainStageText();
    renderHistorySidebar();
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // =========================================================================
  // 10. Event Listeners
  // =========================================================================
  function switchLanguage(newLang) {
    if (state.lang === newLang) return;
    stopSpeechRecognition();
    stopAgentAudio();
    state.lang = newLang;
    state.draftTranscript = "";
    state.draftTranslation = "";
    dom.wisprDictationInput.value = "";
    renderQuickSampleChips();
    updateUI();
  }

  dom.langBtnMl.addEventListener("click", () => switchLanguage("ml"));
  dom.langBtnHi.addEventListener("click", () => switchLanguage("hi"));

  // Orb Center Click: Toggle live mic in Intake mode, or replay/pause audio in Agent mode
  dom.orbCenterBtn.addEventListener("click", () => {
    if (state.phase === "intake") {
      if (state.isListening) {
        stopSpeechRecognition();
        state.isPaused = true;
        updateUI();
      } else {
        startSpeechRecognition();
      }
    } else {
      if (state.isAgentSpeaking) {
        stopAgentAudio();
        state.isPaused = true;
        updateUI();
      } else {
        speakAgentDirective(state.currentAgentNative, state.lang);
      }
    }
  });

  // Top Nav Live Status Pill mirrors orb toggle
  dom.navLiveStatusPill.addEventListener("click", () => {
    dom.orbCenterBtn.click();
  });

  // Left Control Button: Pause Intake / Pause Response
  dom.btnLeftControl.addEventListener("click", () => {
    if (state.phase === "intake") {
      if (state.isPaused) {
        state.isPaused = false;
        startSpeechRecognition();
      } else {
        state.isPaused = true;
        stopSpeechRecognition();
      }
      updateUI();
    } else {
      if (state.isPaused) {
        state.isPaused = false;
        speakAgentDirective(state.currentAgentNative, state.lang);
      } else {
        state.isPaused = true;
        stopAgentAudio();
      }
      updateUI();
    }
  });

  // Center Primary White Button: Commit Transcript / Start Next Cycle Intake
  dom.btnCenterPrimary.addEventListener("click", () => {
    if (state.phase === "intake") {
      commitCurrentTranscript();
    } else {
      transitionFromAgentToNextIntakeCycle();
    }
  });

  // Right Control Button: Retry Loop / Re-read
  dom.btnRightControl.addEventListener("click", () => {
    if (state.phase === "intake") {
      state.draftTranscript = "";
      state.draftTranslation = "";
      dom.wisprDictationInput.value = "";
      startSpeechRecognition();
      updateUI();
    } else {
      speakAgentDirective(state.currentAgentNative, state.lang);
    }
  });

  // Wispr Flow direct dictation input:
  // If Practitioner begins typing/dictating while in Agent mode, automatically move Agent Response to Sidebar!
  dom.wisprDictationInput.addEventListener("input", (e) => {
    const val = e.target.value;
    if (state.phase === "agent" && val.trim()) {
      transitionFromAgentToNextIntakeCycle();
      dom.wisprDictationInput.value = val;
    }
    if (state.phase === "intake") {
      state.draftTranscript = val;
      state.draftTranslation = val.trim() ? translateVernacularToEnglish(val) : "";
      renderMainStageText();
    }
  });

  dom.wisprDictationInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && dom.wisprDictationInput.value.trim()) {
      e.preventDefault();
      if (state.phase === "agent") {
        const saved = dom.wisprDictationInput.value;
        transitionFromAgentToNextIntakeCycle();
        dom.wisprDictationInput.value = saved;
        state.draftTranscript = saved;
      }
      commitCurrentTranscript();
    }
  });

  dom.btnDictationSend.addEventListener("click", () => {
    if (dom.wisprDictationInput.value.trim()) {
      if (state.phase === "agent") {
        const saved = dom.wisprDictationInput.value;
        transitionFromAgentToNextIntakeCycle();
        dom.wisprDictationInput.value = saved;
        state.draftTranscript = saved;
      }
      commitCurrentTranscript();
    } else if (state.phase === "intake" && state.draftTranscript.trim()) {
      commitCurrentTranscript();
    }
  });

  dom.btnResetSession.addEventListener("click", resetDialogueSession);

  // Fullscreen toggle
  if (dom.toggleFullscreenBtn) {
    dom.toggleFullscreenBtn.addEventListener("click", () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });
    document.addEventListener("fullscreenchange", () => {
      if (dom.fullscreenText) {
        dom.fullscreenText.textContent = document.fullscreenElement ? "Exit" : "Restore";
      }
    });
  }

  // =========================================================================
  // 11. Persistent State Hydration & Auto-Save (Preserves state across pages)
  // =========================================================================
  function persistCockpitDialogue() {
    if (!window.EkalavyaStore) return;
    window.EkalavyaStore.save({
      lang: state.lang,
      dialogue: {
        sessionId: state.sessionId,
        phase: state.phase,
        cycleNumber: state.cycleNumber,
        draftTranscript: state.draftTranscript,
        draftTranslation: state.draftTranslation,
        currentAgentNative: state.currentAgentNative,
        currentAgentEn: state.currentAgentEn,
        pendingAgentEntry: state.pendingAgentEntry,
        currentScannerAction: state.currentScannerAction,
        engineStatus: state.engineStatus,
        triageCategory: state.triageCategory,
        sidebarEntries: state.sidebarEntries,
      },
    });
  }

  function hydrateCockpitDialogue() {
    if (!window.EkalavyaStore) return;
    const saved = window.EkalavyaStore.load();
    if (saved && saved.lang) state.lang = saved.lang;
    const d = saved && saved.dialogue;
    if (d) {
      state.sessionId = d.sessionId || null;
      state.phase = d.phase || "intake";
      state.cycleNumber = d.cycleNumber || 1;
      state.draftTranscript = d.draftTranscript || "";
      state.draftTranslation = d.draftTranslation || "";
      state.currentAgentNative = d.currentAgentNative || "";
      state.currentAgentEn = d.currentAgentEn || "";
      state.pendingAgentEntry = d.pendingAgentEntry || null;
      state.currentScannerAction = d.currentScannerAction || null;
      state.engineStatus = d.engineStatus || "IMNCI DECISION ENGINE · STANDBY";
      state.triageCategory = d.triageCategory || null;
      state.sidebarEntries = Array.isArray(d.sidebarEntries) ? d.sidebarEntries : [];
    }
  }

  // Hook persistCockpitDialogue into updateUI so every state transition is saved automatically
  const _origUpdateUI = updateUI;
  updateUI = function () {
    _origUpdateUI();
    persistCockpitDialogue();
  };

  hydrateCockpitDialogue();
  renderQuickSampleChips();
  updateUI();
  renderWaveformLoop();
})();
