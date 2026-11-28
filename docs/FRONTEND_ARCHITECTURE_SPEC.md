# SwasthyaVaani: Frontend Architecture & Editorial Design System Specification
### Complete Technical & Visual Reference Manual for Rural Bharat's Voice-Directed Pediatric Triage OS
*Scaler x Wispr Flow Hackathon 2026 | Round 2 Architecture Standard*

---

## 1. Executive Summary & Design Philosophy

SwasthyaVaani's frontend represents an intersection between **clinical rigor** and **luxury editorial typography**. Built specifically for rural primary healthcare sub-centres, the user interface rejects the generic "AI-generated" dashboard aesthetic in favor of a stark, high-contrast black-and-white editorial design system inspired by the OmniFlag standard, the AntiGravity Awwwards Blueprint, and contemporary Scandinavian minimalism.

### Key Tenets
1. **High-Contrast Dark / Light Rhythm:** Alternating pitch-black (`#000000` / `#09090B`) and pure-white (`#FFFFFF` / `#F4F4F5`) sections create visual pacing and focus during intense clinical evaluations.
2. **Strictly Zero Emojis:** Medical software requires professional authority. All UI feedback, telemetry, status badges, and interactive controls use crisp SVG vector graphics or geometric typography.
3. **Sub-300ms Conversational Latency Visuals:** Voice intake is visualized via an ultra-smooth 60fps acoustic spectral motion canvas with real-time formant wave tracking.
4. **Offline-First & Screen Flexibility:** The interface features a persistent fullscreen/maximise controller that preserves state across page navigation and interactions.
5. **Team Attribution:** Equal co-founders Sidharth Unni, Karthikeya Chowdary Mannam, and Kashinadh Nair with zero hierarchy.

---

## 2. Global Design Tokens & Typography

All tokens are declared as CSS custom properties in `web/styles.css` and mirrored in `docs/styles.css`:

```css
:root {
  /* Editorial Palette: Pure Black, Crisp White, & Nuanced Grays */
  --bg-dark: #000000;
  --bg-dark-surface: #09090B;
  --bg-dark-elevated: #121215;
  --bg-light: #FFFFFF;
  --bg-light-surface: #F4F4F5;
  --bg-light-elevated: #E4E4E7;

  --text-dark-primary: #FFFFFF;
  --text-dark-secondary: #A1A1AA;
  --text-dark-muted: #71717A;

  --text-light-primary: #09090B;
  --text-light-secondary: #52525B;
  --text-light-muted: #A1A1AA;

  --border-dark-subtle: rgba(255, 255, 255, 0.12);
  --border-dark-strong: rgba(255, 255, 255, 0.24);
  --border-light-subtle: rgba(0, 0, 0, 0.08);
  --border-light-strong: rgba(0, 0, 0, 0.18);

  /* Clinical Severity & Telemetry Accents */
  --accent-emerald: #10B981;
  --accent-crimson: #EF4444;
  --accent-cyan: #06B6D4;
  --accent-amber: #F59E0B;
  --accent-blue: #3B82F6;

  /* Typography */
  --font-display: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-body: 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-mono: 'Geist Mono', 'Space Mono', monospace;

  /* Nested Radii */
  --radius-pill: 9999px;
  --radius-card: 20px;
  --radius-inner: 12px;
  --radius-sm: 8px;

  /* Motion */
  --ease-editorial: cubic-bezier(0.16, 1, 0.3, 1);
  --duration-base: 300ms;
}
```

### Font Hierarchy
* **Display Headings (`--font-display`):** `Plus Jakarta Sans` (weights 700 and 800) with `-0.03em` to `-0.04em` letter-spacing and `text-wrap: balance`.
* **Body Prose (`--font-body`):** `Geist` (weights 400 and 500) with `1.6` line-height and `-webkit-font-smoothing: antialiased`.
* **Telemetry & Codes (`--font-mono`):** `Geist Mono` for all GPS coordinates, timestamps, FHIR JSON payloads, and clinical biomarker ratios.

---

## 3. Structural Breakdown by Component

### Component 1: Floating Cyber-Glass Capsule Navigation Bar
* **DOM Container:** `.top-nav-wrapper` > `nav.top-nav`
* **CSS Properties:**
  * `position: fixed; top: 14px; left: 50%; transform: translateX(-50%);`
  * `border-radius: 9999px;`
  * `background: rgba(10, 10, 10, 0.85); backdrop-filter: blur(24px);`
  * `border: 1px solid rgba(255, 255, 255, 0.12);`
  * `box-shadow: 0 20px 48px -10px rgba(0, 0, 0, 0.8);`
* **Sub-elements:**
  1. **Brand Cluster:** SWASTHYAVAANI badge with 18px SVG microphone and uppercase caption `VOICE-FIRST PEDIATRIC TRIAGE`.
  2. **View Switcher (`.nav-view-switcher`):** Pill-segmented radio links (`Live Triage`, `The Reality`, `Architecture & CV`, `Panchayat ROI`, `GitHub`). Active state receives `background: #FFFFFF; color: #000000;`.
  3. **Practitioner Status Badge (`#practitionerStatusPill`):** Displays current authentication status (`Public Showcase - Gated` or `Verified ASHA / ANM`).
  4. **Login Button (`#openVerifyModalBtn`):** Opens the ABDM HPR Verification modal.
  5. **Persistent Maximise / Fullscreen Button (`#toggleFullscreenBtn`):** Toggles document fullscreen and `.maximised-mode` on `body`. State persists across reloads via `localStorage.getItem("swasthya_maximised")`.

---

### Component 2: Pitch-Black Hero Section (`#000000`)
* **DOM Container:** `section.section-dark.hero-editorial`
* **Elements:**
  1. **Overline Pill Badge:** Monospace badge with a continuous 2-second pulsating beacon dot (`.pulse-dot-white`) displaying `POWERED BY WISPR FLOW * ABDM FHIR R4 NATIVE`.
  2. **Hero Title:** 72px bold title: *Transforming Frontline Voice into Pediatric Precision at the Doorstep.*
  3. **Hero Subtitle:** Clear clinical narrative explaining hands-free triage under village constraints.
  4. **Pill Action Cluster:** Primary pill button `Launch Clinical Terminal ->` and secondary ghost button `Panchayat Rollout Kit`.
  5. **3-Column Micro-Metadata Grid:**
     * Column 1: `HANDS-FREE INTAKE` / `< 300ms Wispr Flow ASR`
     * Column 2: `OPTICAL BIOMARKERS` / `Erythema Pallor & MUAC CV`
     * Column 3: `NATIONAL HEALTH STACK` / `ABDM FHIR R4 Document Native`
  6. **Interactive 3D Medical Terminal Device (`.device-model-card`):**
     * Card header with macOS style dots (`#EF4444`, `#F59E0B`, `#10B981`) and hint `ROTATE PROBE WITH MOUSE`.
     * Canvas container `#threeHeroCanvas` driven by `web/three_visualizer.js`.

---

### Component 3: 3D Hardware Terminal Visualizer (`web/three_visualizer.js`)
* **Engine:** Three.js WebGL (r128).
* **Architecture:**
  * **Chassis:** 3.2 x 2.2 x 0.22 slate tablet box (`#0F172A`, metalness: `0.85`, roughness: `0.2`).
  * **Display Glass:** High-gloss screen plane (`#020617`, emissive: `#06B6D4`, intensity: `0.08`).
  * **Optical Scanner Sensor:** Precision cylinder lens with cyan inner glass.
  * **Laser Reticle Cone:** Transparent inverted cone projector with opacity oscillation (`0.15` to `0.25`).
  * **Animated Waveform Ribbon:** 3D green vector ribbon reflecting cardiac/acoustic telemetry.
  * **Particle Telemetry System:** 120 orbiting particles representing real-time rural patient data stream.
  * **Mouse Interaction:** Normalized mouse coordinate mapping with smoothing damping (`0.05` lerp).

---

### Component 4: "The Reality" Section (Pure White `#FFFFFF`)
* **DOM Container:** `section#reality.section-light`
* **Category Label:** Monospace uppercase `THE REALITY`.
* **Headline:** *Preventable child mortality begins with delayed triage.*
* **Editorial Columns:**
  * `01 / THE FRONTLINE BOTTLENECK`: Physical impossibility of entering data on mobile phones while stabilizing distressed infants.
  * `02 / VISUAL MISINTERPRETATION`: Dim hut lighting causing missed pallor and severe acute malnutrition (SAM).
  * `03 / THE REFERRAL CLIFF`: Lost paper slips and delayed emergency hospital transport.

---

### Component 5: Clinical Diagnostic Terminal & 60fps Motion Canvas (Dark `#000000`)
* **DOM Container:** `section#playground.section-dark` > `.terminal-bento-card`
* **Interactive Features:**
  1. **Protected Operating System Overlay (`#terminalLockedOverlay`):**
     * Active when practitioner has not authenticated.
     * Displays dashed rotating security rings, DISHA / ABDM compliance tags, and dual CTA buttons (`Scan Healthcare ID Card`, `Institutional Evaluator Pass`).
  2. **Scenario Selector (`#scenarioSelector`):**
     * Pre-calibrated authentic Indian cases:
       * Case 1: Severe Acute Malnutrition (SAM) + Severe Anemia (Varanasi, UP).
       * Case 2: Severe Pneumonia + Moderate Acute Malnutrition (MAM) (Dahod, GJ).
       * Case 3: Falciparum Malaria with Rigors (Ranchi, JH).
  3. **60fps Real-Time Acoustic Spectral Motion Canvas (`#spectralMotionCanvas`):**
     * HTML5 2D Canvas rendering dual-layer acoustic sine waves, formant modulation, and telemetry grid.
     * Telemetry readout: `LIVE AUDIO STREAM // 16kHz MONO // WISPR-ACTIVE` or `WISPR FLOW SPECTRAL ASR // IDLE LATENCY < 280ms`.
     * Amplitude dynamically amplifies by 3x when microphone recording is engaged.
  4. **Dictation Controller (`#micBtn`):**
     * Integrates browser SpeechRecognition (`hi-IN`) and Wispr Flow server endpoint simulation.
     * Hesitation filler word removal (`Um,` `matlab,` `jaise ki`).
  5. **Clinical Entity Badges (`#entityPills`):**
     * Extracts age, fever duration, chest indrawing, lethargy, pedal edema, and pallor into color-coded clinical badges.
  6. **Spoken Directives & TTS (`#directiveText`, `#playDirectiveBtn`):**
     * Multi-dialect clinical guidance in Hindi using `window.speechSynthesis`.
  7. **Optical Biomarker HUD (`.hud-viewscreen`):**
     * Displays synthetic SVG scan targets (conjunctiva pallor vascular bed, MUAC tri-color tape, RDT malaria cassette).
     * Animated CSS optical reticle box with pulse effect.
     * Real-time spectral telemetry strip (`NORM-R: 0.354 | PALLOR: SEVERE (91.2%)`).
  8. **IMNCI Emergency Severity Index Triage Card (`#triageAlertCard`):**
     * Urgency category banner (`RED_URGENT` / `YELLOW_PRIORITY`).
     * Algorithmic risk score (`RISK: 94 / 100`).
     * Step-by-step clinical action checklist (glucose administration, hypothermia prevention, zero-delay transport).
  9. **Emergency 108 Ambulance Dispatch (`#dispatchAmbulanceBtn`):**
     * Triggers ambulance routing confirmation with patient demographics, location, and NRC destination.
  10. **ABDM FHIR R4 JSON Modal (`#viewFhirModalBtn`, `#fhirModal`):**
      * Formats and displays an official HL7 FHIR Document Bundle with Patient, Practitioner, and Composition resources.
      * Includes one-click copy to clipboard functionality.

---

### Component 6: System Architecture & Protocols (Pure White `#FFFFFF`)
* **DOM Container:** `section#pillars.section-light`
* **3 Architectural Pillars:**
  1. **Wispr Flow Dialect Engine:** Ambient noise filtering, multi-dialect support (Hindi, Tamil, Marathi, Bengali, Hinglish), latency $<300	ext{ms}$.
  2. **Multimodal Optical Reticle:** Erythema index conjunctival pallor, MUAC strip segmentation, and rapid diagnostic test reader.
  3. **National Health Stack (ABDM):** Offline SQLite queue, ABHA ID linking, and FHIR R4 document bundle dispatch to District Hospital Nutrition Rehabilitation Centres.

---

### Component 7: Deployment & Impact Model (Pure White `#FFFFFF`)
* **DOM Container:** `section#calculator.section-light`
* **Economic Model:**
  * Replaces 1.4 million individual smartphones with Gram Panchayat shared hardware hub kits.
  * Interactive slider `#panchayatSlider` range: 100 to 50,000 Panchayats.
  * Dynamic mathematical formulas:
    $$	ext{Taxpayer Capex Saved (INR Cr)} = rac{	ext{Count} 	imes 45,000}{10,000,000}$$
    $$	ext{Infants Protected / Year} = 	ext{Count} 	imes 4.2$$
  * Stacked 64px display numbers: `INR 4.50 Cr`, `4,200`, `< 300ms`.

---

### Component 8: Bottom Call to Action & Minimalist Footer (Dark `#000000`)
* **DOM Container:** `section.section-dark` > `.cta-block` & `footer.editorial-footer`
* **Footer Columns:**
  * Column 1: Brand & Executive Mission.
  * Column 2: Clinical Capabilities (IMNCI Triage, Acoustic Spectral Analysis, Pallor CV, MUAC Segmentation).
  * Column 3: Compliance (ABDM FHIR R4, NDHM HPR Gateway, DISHA / DPDP, WHO / ICMR).
  * Column 4: **Team Attribution:** Sidharth Unni, Karthikeya Chowdary Mannam, Kashinadh Nair (Equal Co-Founders, Zero Hierarchy).

---

### Component 9: Practitioner Credential Verification Gateway (`web/practitioner_scanner.js`)
* **Modal:** `#verifyModal`
* **Authentic Pre-Loaded Credentials:**
  1. `asha_varanasi`: Smt. Sunita Devi (ASHA-UP-VNS-042, NHM Uttar Pradesh).
  2. `anm_dahod`: Smt. Rekha Ben Patel (ANM-GJ-DHD-088, Gujarat Nursing Council).
  3. `doctor_pediatric`: Dr. Rajeshwar Rao, MD (NMC-2017-84920, National Medical Commission).
* **ID Card Scanner Viewport:**
  * Animated scan laser beam (`.id-scanner-laser`) running a 2.2s vertical cycle.
  * Vector-rendered credential preview (`createIdCardSvg`) with practitioner photo, registration ID, cadre badge, and official seal.
* **Evaluator Pass:** One-click bypass for hackathon judges and evaluators.

---

## 4. File Directory Map & Key Functions

```
swasthyavaani/
├── web/                             # Primary development frontend
│   ├── index.html                   # High-contrast editorial semantic markup
│   ├── styles.css                   # Complete luxury B&W design system
│   ├── app.js                       # 60fps canvas, scenario logic, ROI calculator
│   ├── three_visualizer.js          # Three.js 3D medical hardware tablet terminal
│   ├── practitioner_scanner.js      # ABDM HPR gate, credential preview, laser scanner
│   └── icons.js                     # SVG vector icon library (Zero emojis)
├── docs/                            # Mirror for GitHub Pages live deployment
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   ├── three_visualizer.js
│   ├── practitioner_scanner.js
│   └── icons.js
├── backend/                         # Core Python services
│   ├── main.py                      # FastAPI REST & WebSocket endpoints
│   ├── voice_agent.py               # Wispr Flow dialect parser
│   ├── vision_engine.py             # Erythema & MUAC computer vision
│   ├── triage_engine.py             # WHO/ICMR IMNCI logic
│   └── abdm_fhir.py                 # FHIR R4 document bundle generator
├── test_app.py                      # Verification test suite
└── README.md                        # Project documentation & live links
```

---

## 5. Testing & Verification Checklist

To verify the frontend locally, execute the following commands in the terminal:

```bash
# 1. Validate JavaScript syntax (0 errors required)
node --check web/app.js
node --check web/three_visualizer.js
node --check web/practitioner_scanner.js
node --check web/icons.js

# 2. Run backend and multimodal clinical test suite
python3 test_app.py

# 3. Check for any non-compliant emojis across frontend files
python3 -c "
import re, glob
emoji_pattern = re.compile('[\U00010000-\U0010ffff]', flags=re.UNICODE)
files = glob.glob('web/*.*') + glob.glob('docs/*.*')
found = any(emoji_pattern.findall(open(f, errors='ignore').read()) for f in files)
print('COMPLIANCE CHECK:', 'FAIL' if found else 'PASS (ZERO EMOJIS)')
"
```

---

## 6. Deployment & Live URLs

* **GitHub Repository:** `https://github.com/sidharthunni/swasthyavaani`
* **Live GitHub Pages Terminal:** `https://sidharthunni.github.io/swasthyavaani/`
* **Docker Container Execution:** `docker compose up --build`
* **Local Fast-Reload:** `python3 -m uvicorn backend.main:app --host 0.0.0.0 --port 8000`
