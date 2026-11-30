/**
 * Ekalavya - Crystal-Clear Neural Voice Engine (Malayalam, Hindi, English)
 * Uses chunked Google Neural TTS audio playback at slow, crisp clinical pacing (0.88x)
 * so doctors and nurses understand every word clearly without robotic Linux espeak distortion.
 */
(function () {
  "use strict";

  let currentAudio = null;
  let activePlayToken = 0;

  const PACE_MAP = {
    slow: 0.95,
    medium: 1.12,
    fast: 1.28,
  };
  let currentPace = "medium";

  function setPace(level) {
    if (PACE_MAP[level]) currentPace = level;
  }

  function getPace() {
    return currentPace;
  }

  function getPaceRate() {
    return PACE_MAP[currentPace] || 1.12;
  }

  function splitIntoChunks(text, maxLen) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    const sentences = clean.split(/(?<=[.!?।])\s+|(?<=,)\s+(?=.{40,})/);
    const chunks = [];
    let buf = "";

    for (const part of sentences) {
      if ((buf + " " + part).trim().length <= maxLen) {
        buf = (buf + " " + part).trim();
      } else {
        if (buf) chunks.push(buf);
        if (part.length <= maxLen) {
          buf = part;
        } else {
          // Word-wrap long segment
          const words = part.split(" ");
          let wbuf = "";
          for (const w of words) {
            if ((wbuf + " " + w).trim().length <= maxLen) {
              wbuf = (wbuf + " " + w).trim();
            } else {
              if (wbuf) chunks.push(wbuf);
              wbuf = w;
            }
          }
          buf = wbuf;
        }
      }
    }
    if (buf) chunks.push(buf);
    return chunks;
  }

  function stop() {
    activePlayToken += 1;
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.src = "";
      } catch (_e) {}
      currentAudio = null;
    }
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_e) {}
    }
  }

  function playGoogleNeuralChunk(chunk, langCode, playbackRate) {
    return new Promise((resolve, reject) => {
      const tl = langCode === "ml" ? "ml" : langCode === "hi" ? "hi" : "en";
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(chunk)}`;
      const audio = new Audio(url);
      audio.playbackRate = playbackRate;
      currentAudio = audio;

      let settled = false;
      const done = (ok, err) => {
        if (settled) return;
        settled = true;
        if (currentAudio === audio) currentAudio = null;
        if (ok) resolve();
        else reject(err || new Error("Audio playback failed"));
      };

      audio.onended = () => done(true);
      audio.onerror = (e) => done(false, e);

      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch((e) => done(false, e));
      }
    });
  }

  function fallbackWebSpeech(text, langCode, opts) {
    return new Promise((resolve) => {
      if (!("speechSynthesis" in window)) {
        setTimeout(resolve, 2500);
        return;
      }
      const bcp47 = langCode === "ml" ? "ml-IN" : langCode === "hi" ? "hi-IN" : "en-IN";
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = bcp47;
      utter.rate = (opts && opts.rate) || 0.82;
      utter.pitch = 1.0;

      // Prefer Google/Microsoft neural voices over robotic espeak
      const voices = window.speechSynthesis.getVoices() || [];
      const prefix = langCode === "ml" ? "ml" : langCode === "hi" ? "hi" : "en";
      const preferred =
        voices.find((v) => v.lang.toLowerCase().startsWith(prefix) && /google|microsoft|natural|neural|swara|sobhana/i.test(v.name)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(prefix) && !/espeak/i.test(v.name));
      if (preferred) utter.voice = preferred;

      utter.onend = () => resolve();
      utter.onerror = () => resolve();
      window.speechSynthesis.speak(utter);
    });
  }

  /**
   * Speak text clearly in Malayalam ("ml"), Hindi ("hi"), or English ("en").
   * @param {string} text
   * @param {string} langCode - "ml" | "hi" | "en"
   * @param {object} opts - { rate, onStart, onEnd }
   */
  async function speak(text, langCode, opts) {
    stop();
    const myToken = activePlayToken;
    const rate = (opts && opts.rate) || getPaceRate();
    const onStart = opts && opts.onStart;
    const onEnd = opts && opts.onEnd;

    if (onStart) onStart();

    // 1. Try local FastAPI /api/tts ONLY when not on static GitHub Pages / file://
    const isStaticHost =
      window.location.protocol === "file:" ||
      /github\.io$/i.test(window.location.hostname);

    if (!isStaticHost) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 350);
        const resp = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ctrl.signal,
          body: JSON.stringify({ text, language: langCode }),
        });
        clearTimeout(tid);
        if (resp.ok && myToken === activePlayToken) {
          const blob = await resp.blob();
          const url = URL.createObjectURL(blob);
          await new Promise((resolve, reject) => {
            const audio = new Audio(url);
            audio.playbackRate = rate;
            currentAudio = audio;
            audio.onended = () => {
              URL.revokeObjectURL(url);
              resolve();
            };
            audio.onerror = () => {
              URL.revokeObjectURL(url);
              reject(new Error("Local TTS failed"));
            };
            audio.play().catch(reject);
          });
          if (myToken === activePlayToken && onEnd) onEnd();
          return;
        }
      } catch (_e) {}
    }

    // 2. Primary: Chunked Google Neural TTS (slow, crisp, natural Malayalam / Hindi / English)
    const chunks = splitIntoChunks(text, 155);
    let neuralWorked = chunks.length > 0;
    for (const chunk of chunks) {
      if (myToken !== activePlayToken) return;
      try {
        await playGoogleNeuralChunk(chunk, langCode, rate);
      } catch (_err) {
        neuralWorked = false;
        break;
      }
    }

    if (neuralWorked) {
      if (myToken === activePlayToken && onEnd) onEnd();
      return;
    }

    // 3. Offline Fallback: Web Speech API at slow clinical pacing
    if (myToken === activePlayToken) {
      await fallbackWebSpeech(text, langCode, { rate: 0.82 });
      if (myToken === activePlayToken && onEnd) onEnd();
    }
  }

  // Persistent Fullscreen helper (works seamlessly inside shell.html without dropping across pages!)
  function togglePersistentFullscreen() {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: "EKALAVYA_TOGGLE_FULLSCREEN" }, "*");
      return;
    }
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  // All 22 Eighth Schedule Official Languages of India + English
  const INDIAN_LANGUAGES = [
    { code: "ml", label: "മലയാളം — Malayalam", active: true },
    { code: "hi", label: "हिन्दी — Hindi", active: true },
    { code: "en", label: "English (Clinical)", active: true },
    { code: "as", label: "অসমীয়া — Assamese" },
    { code: "bn", label: "বাংলা — Bengali" },
    { code: "brx", label: "बड़ो — Bodo" },
    { code: "doi", label: "डोगरी — Dogri" },
    { code: "gu", label: "ગુજરાતી — Gujarati" },
    { code: "kn", label: "ಕನ್ನಡ — Kannada" },
    { code: "ks", label: "کٲشُر — Kashmiri" },
    { code: "kok", label: "कोंकणी — Konkani" },
    { code: "mai", label: "मैथिली — Maithili" },
    { code: "mni", label: "মৈতৈলোন্ — Manipuri" },
    { code: "mr", label: "मराठी — Marathi" },
    { code: "ne", label: "नेपाली — Nepali" },
    { code: "or", label: "ଓଡ଼ିଆ — Odia" },
    { code: "pa", label: "ਪੰਜਾਬੀ — Punjabi" },
    { code: "sa", label: "संस्कृतम् — Sanskrit" },
    { code: "sat", label: "ᱥᱟᱱᱛᱟᱲᱤ — Santali" },
    { code: "sd", label: "सिंधी — Sindhi" },
    { code: "ta", label: "தமிழ் — Tamil" },
    { code: "te", label: "తెలుగు — Telugu" },
    { code: "ur", label: "اردو — Urdu" },
  ];

  function populateLanguageSelect(selectEl, defaultCode) {
    if (!selectEl) return;
    selectEl.innerHTML = "";

    const primaryGroup = document.createElement("optgroup");
    primaryGroup.label = "Active Voice Languages";
    INDIAN_LANGUAGES.slice(0, 3).forEach((l) => {
      const opt = document.createElement("option");
      opt.value = l.code;
      opt.textContent = l.label;
      if (l.code === defaultCode) opt.selected = true;
      primaryGroup.appendChild(opt);
    });
    selectEl.appendChild(primaryGroup);

    const indicGroup = document.createElement("optgroup");
    indicGroup.label = "All 22 Official Indian Languages (Indic ASR)";
    INDIAN_LANGUAGES.slice(3).forEach((l) => {
      const opt = document.createElement("option");
      opt.value = l.code;
      opt.textContent = l.label;
      if (l.code === defaultCode) opt.selected = true;
      indicGroup.appendChild(opt);
    });
    selectEl.appendChild(indicGroup);
  }

  function normalizeSupportedLang(code) {
    if (code === "ml" || code === "hi" || code === "en") return code;
    return "en";
  }

  window.EkalavyaVoice = {
    speak,
    stop,
    setPace,
    getPace,
    getPaceRate,
    populateLanguageSelect,
    normalizeSupportedLang,
    togglePersistentFullscreen,
  };
})();
