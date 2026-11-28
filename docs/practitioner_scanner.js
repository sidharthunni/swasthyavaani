/**
 * SwasthyaVaani - Medical Practitioner Credential Verification Gateway
 * Simulates ABDM Healthcare Professional Registry (HPR) & Government ID Verification
 * Strictly Zero Emojis.
 */

const PractitionerGate = {
  SESSION_KEY: "swasthya_practitioner_session",

  // Authentic Sample Government Health IDs
  SAMPLE_CREDENTIALS: {
    asha_varanasi: {
      type: "ASHA",
      name: "Smt. Sunita Devi",
      reg_id: "ASHA-UP-VNS-042",
      authority: "National Health Mission, Govt of Uttar Pradesh",
      designation: "Certified Accredited Social Health Activist (ASHA)",
      district: "Varanasi (Chiraigaon GP)",
      status: "ACTIVE_VERIFIED",
      valid_thru: "2028-12-31",
      badge_color: "#10B981",
      get id_svg() {
        return createIdCardSvg("ASHA", "Smt. Sunita Devi", "ASHA-UP-VNS-042", "Govt of Uttar Pradesh - NHM", "#059669");
      }
    },
    anm_dahod: {
      type: "ANM",
      name: "Smt. Rekha Ben Patel",
      reg_id: "ANM-GJ-DHD-088",
      authority: "Gujarat Nursing Council / Health & Family Welfare Dept",
      designation: "Auxiliary Nurse Midwife (ANM Grade 1)",
      district: "Dahod (Dhanpur PHC)",
      status: "ACTIVE_VERIFIED",
      valid_thru: "2027-08-15",
      badge_color: "#06B6D4",
      get id_svg() {
        return createIdCardSvg("ANM", "Smt. Rekha Ben Patel", "ANM-GJ-DHD-088", "Govt of Gujarat - Health Dept", "#0891B2");
      }
    },
    doctor_pediatric: {
      type: "DOCTOR",
      name: "Dr. Rajeshwar Rao, MD",
      reg_id: "NMC-2017-84920",
      authority: "National Medical Commission (NMC India)",
      designation: "Medical Officer / Rural Pediatric Specialist",
      district: "Ranchi District Hospital (NRC Ward)",
      status: "ACTIVE_VERIFIED",
      valid_thru: "2030-05-30",
      badge_color: "#3B82F6",
      get id_svg() {
        return createIdCardSvg("DOCTOR", "Dr. Rajeshwar Rao, MD", "NMC-2017-84920", "National Medical Commission", "#2563EB");
      }
    }
  },

  getCurrentSession() {
    try {
      const data = localStorage.getItem(this.SESSION_KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  },

  setSession(credential) {
    localStorage.setItem(this.SESSION_KEY, JSON.stringify(credential));
    this.updateUI();
  },

  clearSession() {
    localStorage.removeItem(this.SESSION_KEY);
    this.updateUI();
  },

  isVerified() {
    const session = this.getCurrentSession();
    return session !== null && session.status === "ACTIVE_VERIFIED";
  },

  init() {
    this.setupListeners();
    this.updateUI();
  },

  setupListeners() {
    const verifyModalBtn = document.getElementById("openVerifyModalBtn");
    const closeVerifyBtn = document.getElementById("closeVerifyModalBtn");
    const verifyModal = document.getElementById("verifyModal");
    const unlockTerminalBtn = document.getElementById("unlockTerminalBtn");
    const lockTerminalBtn = document.getElementById("lockTerminalBtn");
    const evaluatorBypassBtn = document.getElementById("evaluatorBypassBtn");
    const evaluatorBypassBtnModal = document.getElementById("evaluatorBypassBtnModal");
    const sampleIdSelect = document.getElementById("sampleIdSelect");
    const scanIdCardBtn = document.getElementById("scanIdCardBtn");
    const idCardPreview = document.getElementById("idCardPreview");
    const heroTerminalCta = document.getElementById("heroTerminalCta");
    const launchCockpitBtn = document.getElementById("launchCockpitBtn");

    const openModal = () => { if (verifyModal) verifyModal.style.display = "flex"; };
    const closeModal = () => { if (verifyModal) verifyModal.style.display = "none"; };

    if (verifyModalBtn) verifyModalBtn.addEventListener("click", openModal);
    if (unlockTerminalBtn) unlockTerminalBtn.addEventListener("click", openModal);
    if (closeVerifyBtn) closeVerifyBtn.addEventListener("click", closeModal);

    // Gated entry from landing page buttons
    const handleTerminalLaunch = (e) => {
      if (!this.isVerified()) {
        e.preventDefault();
        openModal();
      }
    };
    if (heroTerminalCta) heroTerminalCta.addEventListener("click", handleTerminalLaunch);
    if (launchCockpitBtn) launchCockpitBtn.addEventListener("click", handleTerminalLaunch);

    if (lockTerminalBtn) {
      lockTerminalBtn.addEventListener("click", () => {
        this.clearSession();
        alert("Clinical session locked. Returning to Public Showcase mode.");
        if (window.location.pathname.includes("terminal.html")) {
          window.location.href = "index.html";
        }
      });
    }

    if (sampleIdSelect && idCardPreview) {
      sampleIdSelect.addEventListener("change", (e) => {
        const cred = this.SAMPLE_CREDENTIALS[e.target.value];
        if (cred) {
          idCardPreview.src = cred.id_svg;
        }
      });
      idCardPreview.src = this.SAMPLE_CREDENTIALS.asha_varanasi.id_svg;
    }

    if (scanIdCardBtn) {
      scanIdCardBtn.addEventListener("click", () => {
        const selectedKey = sampleIdSelect ? sampleIdSelect.value : "asha_varanasi";
        const cred = this.SAMPLE_CREDENTIALS[selectedKey];
        scanIdCardBtn.innerHTML = `<span>Verifying Hologram &amp; ABDM HPR Registry...</span>`;
        
        setTimeout(() => {
          this.setSession(cred);
          scanIdCardBtn.innerHTML = `<span>Verification Confirmed</span>`;
          setTimeout(() => {
            closeModal();
            scanIdCardBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/></svg> <span>Scan &amp; Verify Working Card</span>`;
            alert(`Medical Practitioner Verified\n\nName: ${cred.name}\nDesignation: ${cred.designation}\nRegistry ID: ${cred.reg_id}\nDistrict: ${cred.district}\n\nTransitioning to Clinical Operating Terminal.`);
            if (!window.location.pathname.includes("terminal.html")) {
              window.location.href = "terminal.html";
            }
          }, 400);
        }, 700);
      });
    }

    const triggerEvaluatorPass = () => {
      const cred = this.SAMPLE_CREDENTIALS.asha_varanasi;
      this.setSession(cred);
      closeModal();
      alert(`Institutional Evaluator Pass Activated\n\nLogged in as: ${cred.name} (${cred.reg_id})\nRedirecting to Clinical Terminal.`);
      if (!window.location.pathname.includes("terminal.html")) {
        window.location.href = "terminal.html";
      }
    };

    if (evaluatorBypassBtn) evaluatorBypassBtn.addEventListener("click", triggerEvaluatorPass);
    if (evaluatorBypassBtnModal) evaluatorBypassBtnModal.addEventListener("click", triggerEvaluatorPass);
  },

  updateUI() {
    const verified = this.isVerified();
    const session = this.getCurrentSession();

    const lockedOverlay = document.getElementById("terminalLockedOverlay");
    const terminalGrid = document.getElementById("terminalActiveGrid");
    const statusPill = document.getElementById("practitionerStatusPill");
    const statusText = document.getElementById("practitionerStatusText");
    const lockBtn = document.getElementById("lockTerminalBtn");
    const verifyBtn = document.getElementById("openVerifyModalBtn");

    if (verified && session) {
      if (lockedOverlay) lockedOverlay.style.display = "none";
      if (terminalGrid) {
        terminalGrid.style.filter = "none";
        terminalGrid.style.pointerEvents = "auto";
        terminalGrid.style.opacity = "1";
      }
      if (statusPill) {
        statusPill.className = "practitioner-status-pill pill-verified";
      }
      if (statusText) {
        statusText.innerHTML = `<span class="status-indicator-dot dot-verified"></span> <b>${session.name}</b> (${session.reg_id}) &bull; Verified ${session.type}`;
      }
      if (lockBtn) lockBtn.style.display = "inline-flex";
      if (verifyBtn) verifyBtn.style.display = "none";
    } else {
      if (lockedOverlay) lockedOverlay.style.display = "flex";
      if (terminalGrid) {
        terminalGrid.style.filter = "blur(4px)";
        terminalGrid.style.pointerEvents = "none";
        terminalGrid.style.opacity = "0.45";
      }
      if (statusPill) {
        statusPill.className = "practitioner-status-pill";
      }
      if (statusText) {
        statusText.innerHTML = `<span class="status-indicator-dot dot-locked"></span> Public Showcase &bull; Gated`;
      }
      if (lockBtn) lockBtn.style.display = "none";
      if (verifyBtn) verifyBtn.style.display = "inline-flex";
    }
  }
};

function createIdCardSvg(type, name, regId, authority, headerColor) {
  const rawSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
    <rect width="600" height="360" rx="18" fill="#09090b" stroke="#27272a" stroke-width="2"/>
    <rect width="600" height="72" rx="18" fill="#18181b"/>
    <rect y="54" width="600" height="18" fill="#18181b"/>
    <line x1="0" y1="72" x2="600" y2="72" stroke="#3f3f46" stroke-width="1"/>
    
    <text x="300" y="38" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" font-weight="800" fill="#ffffff" text-anchor="middle" letter-spacing="2">GOVERNMENT HEALTH SERVICE CREDENTIAL</text>
    <text x="300" y="58" font-family="'Geist', sans-serif" font-size="11" font-weight="600" fill="#a1a1aa" text-anchor="middle" letter-spacing="1">${authority.toUpperCase()}</text>
    
    <!-- Photo Box -->
    <rect x="36" y="96" width="120" height="145" rx="10" fill="#18181b" stroke="#3f3f46" stroke-width="1.5"/>
    <circle cx="96" cy="150" r="34" fill="#3f3f46"/>
    <ellipse cx="96" cy="215" rx="48" ry="30" fill="#3f3f46"/>
    
    <rect x="36" y="252" width="120" height="28" rx="6" fill="#18181b" stroke="#52525b" stroke-width="1"/>
    <text x="96" y="271" font-family="'Geist Mono', monospace" font-size="12" font-weight="700" fill="#ffffff" text-anchor="middle">${type} CADRE</text>

    <!-- Details Box -->
    <text x="180" y="125" font-family="'Geist Mono', monospace" font-size="10" font-weight="600" fill="#71717a" letter-spacing="1">PRACTITIONER NAME</text>
    <text x="180" y="148" font-family="'Plus Jakarta Sans', sans-serif" font-size="18" font-weight="800" fill="#ffffff">${name}</text>

    <text x="180" y="184" font-family="'Geist Mono', monospace" font-size="10" font-weight="600" fill="#71717a" letter-spacing="1">OFFICIAL HEALTH REGISTRATION ID</text>
    <text x="180" y="206" font-family="'Geist Mono', monospace" font-size="15" font-weight="700" fill="#ffffff">${regId}</text>

    <text x="180" y="240" font-family="'Geist', sans-serif" font-size="12" font-weight="600" fill="#10b981">ABDM HPR STATUS: VERIFIED ACTIVE</text>
    <text x="180" y="260" font-family="'Geist', sans-serif" font-size="11" fill="#71717a">Digital Health Identification Authority of India (DISHA / NDHM)</text>

    <!-- Seal -->
    <rect x="470" y="105" width="95" height="95" rx="12" fill="#18181b" stroke="#3f3f46" stroke-dasharray="4"/>
    <text x="517" y="156" font-family="'Geist Mono', monospace" font-size="11" font-weight="700" fill="#ffffff" text-anchor="middle">OFFICIAL</text>
    <text x="517" y="172" font-family="'Geist Mono', monospace" font-size="11" font-weight="700" fill="#ffffff" text-anchor="middle">SEAL</text>

    <!-- Barcode -->
    <rect x="36" y="296" width="528" height="34" fill="#000000" rx="6" stroke="#27272a"/>
    <text x="300" y="318" font-family="'Geist Mono', monospace" font-size="15" letter-spacing="6" fill="#71717a" text-anchor="middle">||| | ||||| | ||| |||| | || | ||| || |||</text>
  </svg>`;

  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(rawSvg);
}

document.addEventListener("DOMContentLoaded", () => {
  PractitionerGate.init();
});
