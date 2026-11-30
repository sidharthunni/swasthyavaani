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
  // 1. Localized Configuration & 15-Cycle Clinical Protocol Script (ML & HI)
  // =========================================================================
  const TOTAL_CYCLES = 15;

  const CLINICAL_CYCLES = [
    {
      cycle: 1,
      ml_doc: "കുട്ടിക്ക് 3 ദിവസമായി കടുത്ത പനിയുണ്ട്, വാരിയെല്ല് ഉള്ളിലേക്ക് വലിയുന്നുണ്ട്.",
      hi_doc: "बच्चे को 3 दिन से तेज बुखार है और पसलियां अंदर की ओर धंस रही हैं।",
      en_doc: "Child (11 months) has had high fever for 3 days with visible chest indrawing.",
      tags: ["Fever: +3 days", "Subcostal Retractions"],
      ml_agent: "രേഖപ്പെടുത്തി. അടുത്തതായി അമ്മയോട് ചോദിക്കുക: കുട്ടിക്ക് ചുമയോ ശ്വാസംമുട്ടലോ എത്ര ദിവസമായി ഉണ്ട്, ശ്വാസോച്ഛ്വാസത്തിൽ വിസിൽ ശബ്ദമോ കുറുകലോ കേൾക്കുന്നുണ്ടോ?",
      hi_agent: "दर्ज किया गया। अब मां से पूछें: बच्चे को खांसी या सांस फूलने की समस्या कितने दिनों से है, और क्या सांस लेते समय घरघराहट या सीटी की आवाज आ रही है?",
      en_agent: "Logged. Next question to ask the mother: How long has the cough or fast breathing lasted, and is there any audible wheezing or stridor?",
      task_tags: ["Ask: Cough Duration", "Assess: Stridor / Wheeze"],
      scanner_action: null,
    },
    {
      cycle: 2,
      ml_doc: "കഴിഞ്ഞ 4 ദിവസമായി കടുത്ത ചുമയുണ്ട്, ശ്വാസമെടുക്കുമ്പോൾ ചെറിയ കുറുകൽ ശബ്ദമുണ്ട്.",
      hi_doc: "पिछले 4 दिनों से तेज खांसी है और सांस लेते समय हल्की घरघराहट की आवाज आ रही है।",
      en_doc: "Persistent cough for 4 days with mild audible wheezing during respiration.",
      tags: ["Cough: 4 days", "Audible Wheeze"],
      ml_agent: "അടുത്ത ചോദ്യം: കുട്ടിക്ക് മുലപ്പാൽ അല്ലെങ്കിൽ വെള്ളം സാധാരണ പോലെ കുടിക്കാൻ കഴിയുന്നുണ്ടോ? കഴിഞ്ഞ 12 മണിക്കൂറിൽ എത്ര തവണ കുടിച്ചു?",
      hi_agent: "अगला प्रश्न: क्या बच्चा सामान्य रूप से मां का दूध या पानी पी पा रहा है? पिछले 12 घंटों में कितनी बार पिया है?",
      en_agent: "Next question: Is the child able to drink or breastfeed normally? How many feeds in the last 12 hours?",
      task_tags: ["Ask: Feeding Ability", "IMNCI Danger Sign Check"],
      scanner_action: null,
    },
    {
      cycle: 3,
      ml_doc: "ഇന്ന് രാവിലെ മുതൽ പാൽ കുടിക്കുന്നത് വളരെ കുറവാണ്, കുടിക്കുമ്പോൾ തന്നെ ക്ഷീണിതനാകുന്നു.",
      hi_doc: "आज सुबह से दूध बहुत कम पी रहा है, और पीते समय ही थक जाता है।",
      en_doc: "Poor oral intake since morning; child becomes fatigued immediately while feeding.",
      tags: ["Poor Feeding", "Exertional Fatigue"],
      ml_agent: "പ്രധാന സൂചനയാണ്. അടുത്തതായി ചോദിക്കുക: കുട്ടി കഴിക്കുന്നതെല്ലാം ഛർദ്ദിക്കുന്നുണ്ടോ, അതോ വയറിളക്കമോ ഉണ്ടോ?",
      hi_agent: "महत्वपूर्ण संकेत है। अब पूछें: क्या बच्चा जो कुछ भी खाता या पीता है वह सब उल्टी कर देता है, या दस्त की शिकायत है?",
      en_agent: "Critical sign noted. Next, ask: Is the child vomiting everything consumed, or experiencing acute watery diarrhea?",
      task_tags: ["Ask: Persistent Vomiting", "Screen: Dehydration"],
      scanner_action: null,
    },
    {
      cycle: 4,
      ml_doc: "രണ്ട് തവണ ഛർദ്ദിച്ചു, പക്ഷേ വയറിളക്കമില്ല. മൂത്രം ഒഴിക്കുന്നത് സാധാരണയേക്കാൾ കുറവാണ്.",
      hi_doc: "दो बार उल्टी हुई है, लेकिन दस्त नहीं हैं। पेशाब सामान्य से कम हो रहा है।",
      en_doc: "Two episodes of vomiting, no diarrhea, but urine output is noticeably reduced.",
      tags: ["Vomiting: 2x", "Reduced Urine Output"],
      ml_agent: "മൂത്രത്തിന്റെ അളവ് കുറഞ്ഞത് നിർജ്ജലീകരണ ലക്ഷണമാണ്. അടുത്ത ചോദ്യം: കുട്ടിക്ക് അപസ്മാരമോ ശരീരം വിറയ്ക്കലോ ബോധക്ഷയമോ ഉണ്ടായിട്ടുണ്ടോ?",
      hi_agent: "पेशाब कम होना डिहाइड्रेशन का संकेत है। अगला प्रश्न: क्या बच्चे को कोई झटके, कंपकंपी या बेहोशी का दौरा पड़ा है?",
      en_agent: "Reduced output indicates dehydration risk. Next question: Has the child had any convulsions, seizures, or episodes of unconsciousness?",
      task_tags: ["Ask: Convulsions", "Neurological Screen"],
      scanner_action: null,
    },
    {
      cycle: 5,
      ml_doc: "അപസ്മാരമില്ല, പക്ഷേ കുട്ടി വളരെ മയക്കത്തിലാണ്, വിളിച്ചാൽ പതുക്കെയാണ് പ്രതികരിക്കുന്നത്.",
      hi_doc: "झटके नहीं आए हैं, लेकिन बच्चा बहुत सुस्त और नींद में है, बुलाने पर धीरे प्रतिक्रिया देता है।",
      en_doc: "No convulsions reported, but child is markedly lethargic and slow to rouse.",
      tags: ["Severe Lethargy", "IMNCI General Danger Sign"],
      ml_agent: "അടിയന്തര ശ്രദ്ധ ആവശ്യമാണ്. ശാരീരിക പരിശോധന ആരംഭിക്കാം: കുട്ടിയുടെ താഴത്തെ കൺപോളയും കൈപ്പത്തിയും പരിശോധിച്ച് വിളർച്ചയുണ്ടോ എന്ന് പറയുക.",
      hi_agent: "तत्काल ध्यान आवश्यक है। शारीरिक जांच शुरू करें: बच्चे की निचली पलक और हथेली देखकर बताएं कि क्या पीलापन है।",
      en_agent: "General danger sign flagged. Begin physical check: Inspect the lower eyelid conjunctiva and palms for visible pallor.",
      task_tags: ["Physical: Conjunctival Pallor", "Physical: Palmar Pallor"],
      scanner_action: null,
    },
    {
      cycle: 6,
      ml_doc: "താഴത്തെ കൺപോളയിലും കൈപ്പത്തിയിലും കടുത്ത വിളർച്ചയുണ്ട്, നഖങ്ങളും വിളറിയതാണ്.",
      hi_doc: "निचली पलक और हथेली में गहरा पीलापन है, और नाखून भी सफेद पड़ गए हैं।",
      en_doc: "Marked pallor on lower conjunctiva, palms, and nail beds.",
      tags: ["Severe Pallor", "Suspected Anemia"],
      ml_agent: "രക്തക്കുറവ് സാധ്യത ഉയർന്നതാണ്. ഇനി കുട്ടിയുടെ ചുണ്ടുകൾക്കോ നാക്കിനോ നീലനിറം (സയനോസിസ്) ഉണ്ടോ എന്ന് പരിശോധിക്കുക.",
      hi_agent: "गंभीर एनीमिया की संभावना अधिक है। अब जांचें कि क्या बच्चे के होंठ या जीभ नीले (सायनोसिस) पड़ रहे हैं।",
      en_agent: "High suspicion of severe anemia. Now inspect the lips and tongue for central cyanosis.",
      task_tags: ["Inspect: Central Cyanosis", "Hypoxia Screening"],
      scanner_action: null,
    },
    {
      cycle: 7,
      ml_doc: "ചുണ്ടുകൾക്ക് ചെറിയ നീലനിറമുണ്ട്, മൂക്കിലെ ദ്വാരങ്ങൾ ശ്വസിക്കുമ്പോൾ വികസിക്കുന്നുണ്ട്.",
      hi_doc: "होंठों पर हल्का नीलापन है और सांस लेते समय नाक के नथुने फैल रहे हैं।",
      en_doc: "Mild perioral cyanosis with visible nasal flaring on inspiration.",
      tags: ["Mild Cyanosis", "Nasal Flaring"],
      ml_agent: "ഓക്സിജൻ കുറവ് സൂചിപ്പിക്കുന്നു. ഇനി കുട്ടിയുടെ രണ്ട് കാലുകളിലും തള്ളവിരൽ അമർത്തി നീര് (Bilateral Pedal Edema) ഉണ്ടോ എന്ന് പരിശോധിക്കുക.",
      hi_agent: "यह ऑक्सीजन की कमी का संकेत है। अब बच्चे के दोनों पैरों पर अंगूठे से हल्का दबाकर देखें कि क्या सूजन (पीडल एडिमा) है।",
      en_agent: "Indicates respiratory distress / hypoxemia. Next, press both feet gently to check for bilateral pitting pedal edema.",
      task_tags: ["Check: Pedal Edema", "SAM Screening"],
      scanner_action: null,
    },
    {
      cycle: 8,
      ml_doc: "കാലുകളിൽ നീരില്ല, പക്ഷേ കൈകാലുകൾ വളരെ മെലിഞ്ഞതാണ്, തൊലിക്ക് ഇലാസ്തികത കുറവാണ്.",
      hi_doc: "पैरों में सूजन नहीं है, लेकिन हाथ-पैर बहुत पतले हैं और त्वचा ढीली लग रही है।",
      en_doc: "No bilateral pedal edema, but severe visible wasting of limbs and poor skin turgor.",
      tags: ["Visible Severe Wasting", "Poor Skin Turgor"],
      ml_agent: "പോഷകാഹാരക്കുറവ് (SAM) സംശയിക്കുന്നു. അമ്മയോട് ചോദിക്കുക: കുട്ടിയുടെ എല്ലാ പ്രതിരോധ കുത്തിവയ്പ്പുകളും (PCV, പെന്റാവാലന്റ്) കൃത്യമായി എടുത്തിട്ടുണ്ടോ?",
      hi_agent: "गंभीर कुपोषण (SAM) का संदेह है। मां से पूछें: क्या बच्चे के सभी टीके (PCV, पेंटावैलेंट) समय पर लगे हैं?",
      en_agent: "Suspected Severe Acute Malnutrition (SAM). Ask the mother: Are the child's immunizations (PCV, Pentavalent) up to date?",
      task_tags: ["Ask: Vaccination Status", "Risk Stratification"],
      scanner_action: null,
    },
    {
      cycle: 9,
      ml_doc: "ആദ്യത്തെ രണ്ട് ഡോസ് മാത്രമാണ് എടുത്തത്, കഴിഞ്ഞ നാല് മാസമായി കുത്തിവയ്പ്പ് മുടങ്ങി.",
      hi_doc: "सिर्फ पहले दो डोज लगे हैं, पिछले चार महीने से टीकाकरण छूट गया है।",
      en_doc: "Partially immunized; missed scheduled booster doses over the last 4 months.",
      tags: ["Incomplete Immunization", "Elevated Pneumonia Risk"],
      ml_agent: "അടുത്ത ചോദ്യം: കഴിഞ്ഞ ഒരാഴ്ചയ്ക്കുള്ളിൽ വീട്ടിലോ അയൽപക്കത്തോ ആർക്കെങ്കിലും മലേറിയ, ഡെങ്കി, അല്ലെങ്കിൽ ശ്വാസകോശ അണുബാധ ഉണ്ടായിരുന്നോ?",
      hi_agent: "अगला प्रश्न: क्या पिछले एक सप्ताह में घर या पड़ोस में किसी को मलेरिया, डेंगू या गंभीर फेफड़ों का संक्रमण हुआ है?",
      en_agent: "Next question: Has anyone in the household or village had malaria, dengue, or severe respiratory infection in the past week?",
      task_tags: ["Ask: Epidemiological Exposure", "Vector-Borne Screen"],
      scanner_action: null,
    },
    {
      cycle: 10,
      ml_doc: "അയൽപക്കത്ത് രണ്ട് കുട്ടികൾക്ക് പനിയും ചുമയും ഉണ്ടായിരുന്നു, കൊതുകുശല്യവും കൂടുതലാണ്.",
      hi_doc: "पड़ोस में दो बच्चों को तेज बुखार और खांसी थी, और क्षेत्र में मच्छरों का प्रकोप अधिक है।",
      en_doc: "Recent fever and cough cluster in neighborhood; high mosquito exposure area.",
      tags: ["Community Cluster", "Endemic Malaria Zone"],
      ml_agent: "അടുത്തതായി പരിശോധിക്കുക: കുട്ടിക്ക് കഴിഞ്ഞ 24 മണിക്കൂറിൽ ഏതെങ്കിലും മരുന്നോ ആന്റിബയോട്ടിക്കോ നാട്ടുമരുന്നോ നൽകിയിട്ടുണ്ടോ?",
      hi_agent: "अगला प्रश्न: क्या बच्चे को पिछले 24 घंटों में कोई दवा, एंटीबायोटिक या घरेलू उपचार दिया गया है?",
      en_agent: "Next question: Has the child been given any antipyretics, antibiotics, or home remedies in the last 24 hours?",
      task_tags: ["Ask: Prior Medication", "Antibiotic History"],
      scanner_action: null,
    },
    {
      cycle: 11,
      ml_doc: "ഇന്നലെ രാത്രി പാരസെറ്റമോൾ തുള്ളിമരുന്ന് മാത്രം കൊടുത്തു, ആന്റിബയോട്ടിക് ഒന്നും നൽകിയിട്ടില്ല.",
      hi_doc: "कल रात सिर्फ पैरासिटामोल की बूंदें दी थीं, कोई एंटीबायोटिक नहीं दिया गया है।",
      en_doc: "Only paracetamol drops administered last night; no prior antibiotics given.",
      tags: ["Paracetamol Only", "Antibiotic-Naive"],
      ml_agent: "കഴുത്ത് വലിഞ്ഞുമുറുകുന്ന ലക്ഷണമോ (Neck Stiffness) ഉച്ചിഭാഗം വീർത്തിരിക്കുന്നതോ (Bulging Fontanelle) ഉണ്ടോ എന്ന് മൃദുവായി പരിശോധിക്കുക.",
      hi_agent: "हल्के हाथ से जांचें कि क्या बच्चे की गर्दन में अकड़न (Neck Stiffness) या सिर का ऊपरी हिस्सा (Fontanelle) फूला हुआ है।",
      en_agent: "Gently examine for neck stiffness or a bulging anterior fontanelle to rule out meningitis.",
      task_tags: ["Check: Meningeal Signs", "Fontanelle Exam"],
      scanner_action: null,
    },
    {
      cycle: 12,
      ml_doc: "കഴുത്തിന് മുറുക്കമില്ല, ഉച്ചിഭാഗം വീർത്തിട്ടില്ല, പക്ഷേ വയറുപരിശോധനയിൽ ചെറിയ വീക്കമുണ്ട്.",
      hi_doc: "गर्दन में अकड़न नहीं है और फोंटानेल सामान्य है, लेकिन पेट थोड़ा फूला हुआ महसूस हो रहा है।",
      en_doc: "No neck stiffness or bulging fontanelle; mild abdominal distension noted.",
      tags: ["Meningitis Unlikely", "Mild Abdominal Distension"],
      ml_agent: "മെനിഞ്ചൈറ്റിസ് സാധ്യത കുറവാണ്. ശരീരത്തിൽ ചുവന്ന പാടുകളോ (Rash) ചെവിയിൽ നിന്ന് പഴുപ്പ് വരുന്നതോ ഉണ്ടോ എന്ന് പരിശോധിക്കുക.",
      hi_agent: "मेनिन्जाइटिस की संभावना कम है। अब जांचें कि क्या शरीर पर कोई लाल दाने (Rash) हैं या कान से मवाद आ रहा है।",
      en_agent: "Meningeal signs negative. Inspect the skin for petechial rash and check for ear discharge.",
      task_tags: ["Inspect: Skin Rash", "Inspect: Ear Discharge"],
      scanner_action: null,
    },
    {
      cycle: 13,
      ml_doc: "ശരീരത്തിൽ ചുവന്ന പാടുകളോ ചെവിയിൽ പഴുപ്പോ ഇല്ല, പക്ഷേ ഹൃദയമിടിപ്പും ശ്വാസവും വളരെ വേഗത്തിലാണ്.",
      hi_doc: "शरीर पर कोई दाने या कान में संक्रमण नहीं है, लेकिन दिल की धड़कन और सांस बहुत तेज चल रही है।",
      en_doc: "No rash or ear discharge; rapid heart rate and fast breathing clearly noticeable.",
      tags: ["No Rash", "Marked Tachypnea & Tachycardia"],
      ml_agent: "സ്റ്റെതസ്കോപ്പ് ഉപയോഗിച്ച് നെഞ്ചിന്റെ ഇരുവശവും കേൾക്കുക: താഴത്തെ ശ്വാസകോശ ഭാഗത്ത് ക്രാക്കിൾസ് (Crackles) അല്ലെങ്കിൽ വായുപ്രവാഹം കുറഞ്ഞതായി കേൾക്കുന്നുണ്ടോ?",
      hi_agent: "स्टेथोस्कोप से छाती के दोनों तरफ सुनें: क्या फेफड़ों के निचले हिस्से में क्रेकल्स (Crackles) या हवा का प्रवाह कम सुनाई दे रहा है?",
      en_agent: "Auscultate both lung fields: Do you hear basal crackles or diminished breath sounds on the lower right lobe?",
      task_tags: ["Auscultation: Lung Fields", "Assess: Consolidation"],
      scanner_action: null,
    },
    {
      cycle: 14,
      ml_doc: "വലതുഭാഗത്തെ താഴത്തെ ശ്വാസകോശത്തിൽ വ്യക്തമായ ക്രാക്കിൾസ് ശബ്ദമുണ്ട്, ശ്വാസനിരക്ക് മിനിറ്റിൽ 58 ആണ്.",
      hi_doc: "दाएं फेफड़े के निचले हिस्से में स्पष्ट क्रेकल्स सुनाई दे रहे हैं और सांस की गति 58 प्रति मिनट है।",
      en_doc: "Distinct basal crackles on lower right lung field; respiratory rate counted at 58 breaths/min.",
      tags: ["Right Basal Crackles", "RR: 58/min (Critical)"],
      ml_agent: "ലക്ഷണശേഖരണം ഏകദേശം പൂർത്തിയായി. അവസാന പരിശോധന: കുട്ടിയുടെ കൈത്തണ്ടയിലെ MUAC ടേപ്പ് അളവും പ്രാഥമിക താപനിലയും സ്ഥിരീകരിക്കുക.",
      hi_agent: "लक्षणों का मूल्यांकन लगभग पूरा हो गया है। अंतिम जांच: बच्चे का MUAC टेप माप और वर्तमान तापमान दर्ज करें।",
      en_agent: "Symptom intake nearly complete. Final check: Confirm the child's Mid-Upper Arm Circumference (MUAC) zone and axillary temperature.",
      task_tags: ["Confirm: MUAC Zone", "Confirm: Fever Spike"],
      scanner_action: null,
    },
    {
      cycle: 15,
      ml_doc: "താപനില 39.1 ഡിഗ്രി സെൽഷ്യസ് ആണ്, MUAC 11.2 സെന്റീമീറ്റർ ചുവപ്പ് സോണിലാണ്.",
      hi_doc: "तापमान 39.1 डिग्री सेल्सियस है और MUAC 11.2 सेंटीमीटर लाल ज़ोन में है।",
      en_doc: "Temperature is 39.1°C and MUAC measures 11.2 cm in the SAM red zone.",
      tags: ["Temp: 39.1°C", "MUAC: 11.2 cm (SAM Red)", "15/15 Cycles Complete"],
      ml_agent: "15 ഘട്ട സംഭാഷണം പൂർത്തിയായി. ഇനി സെക്ഷൻ 02-ൽ: (1) Forus Health / ഒപ്റ്റിക്കൽ സ്കാനർ ഉപയോഗിച്ച് കൺപോളയും, Butterfly iQ+ / Trivitron പ്രോബ് ഉപയോഗിച്ച് ശ്വാസകോശവും സ്കാൻ ചെയ്യുക; (2) കൈത്തണ്ടയിലെ വൈറ്റൽ കഫ് (BP, SpO2, HR, RR) ബന്ധിപ്പിച്ച് 6 വൈറ്റലുകളും ഡിസീസ് റിസ്ക് ഗ്രാഫും പരിശോധിച്ച ശേഷം മുൻഗണനാ രക്തപരിശോധന (Molbio / Agappe PoC) അംഗീകരിക്കുക.",
      hi_agent: "15 चरणों का संवाद पूरा हुआ। अब सेक्शन 02 में: (1) Forus Health ऑप्टिकल स्कैनर से निचली पलक और Butterfly iQ+ / Trivitron प्रोब से फेफड़े स्कैन करें; (2) बांह के वाइटल्स कफ (BP, SpO2, HR, RR) को जोड़कर 6 वाइटल्स व डिजीज रिस्क ग्राफ देखें, और फिर प्राथमिकता वाले रक्त परीक्षण (Molbio / Agappe PoC) को स्वीकृति दें।",
      en_agent: "All 15 intake cycles complete. Proceed to Section 02: (1) Run optical conjunctiva scan (Forus Health) and lung probe scan (Butterfly iQ+ / Trivitron); (2) Connect bicep vitals cuff (BP, SpO2, HR, RR) to plot all 6 live vitals & Disease Risk Graph, then approve prioritized PoC Blood Test (Molbio / Agappe) in Section 03.",
      task_tags: ["Run Optical & Probe Scans", "Sync Bicep Vitals Cuff", "Review Risk Graph -> PoC Blood Test"],
      scanner_action: {
        scan_type: "vitals",
        label: "Proceed to Section 02: Collaborated Scanners, Vitals & Risk Graph",
        target_url: "#section-02-scanner",
      },
      triage: { triage_category: "RED_URGENT", risk_score: 94 },
      engine_status: "IMNCI CLASSIFICATION · RED_URGENT (15/15 CYCLES COMPLETE)",
    },
  ];

  const LANG_CONFIG = {
    ml: {
      code: "ml",
      bcp47: "ml-IN",
      label: "മലയാളം (MALAYALAM)",
      placeholder: "മൈക്കിൽ സംസാരിക്കുക അല്ലെങ്കിൽ Wispr Flow വഴി ഇവിടെ ഡിക്റ്റേറ്റ് ചെയ്യുക...",
      quickSamples: CLINICAL_CYCLES.map((c) => ({
        cycle: c.cycle,
        label: `Cycle ${String(c.cycle).padStart(2, "0")}/15 (ML)`,
        text: c.ml_doc,
        en: c.en_doc,
      })),
    },
    hi: {
      code: "hi",
      bcp47: "hi-IN",
      label: "हिन्दी (HINDI)",
      placeholder: "माइक पर बोलें या Wispr Flow ऐप से सीधे यहां डिक्टेट करें...",
      quickSamples: CLINICAL_CYCLES.map((c) => ({
        cycle: c.cycle,
        label: `Cycle ${String(c.cycle).padStart(2, "0")}/15 (HI)`,
        text: c.hi_doc,
        en: c.en_doc,
      })),
    },
    en: {
      code: "en",
      bcp47: "en-IN",
      label: "ENGLISH (CLINICAL)",
      placeholder: "Speak into mic or dictate clinical symptoms directly in English...",
      quickSamples: CLINICAL_CYCLES.map((c) => ({
        cycle: c.cycle,
        label: `Cycle ${String(c.cycle).padStart(2, "0")}/15 (EN)`,
        text: c.en_doc,
        en: c.en_doc,
      })),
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
    langBtnEn: document.getElementById("langBtnEn"),
    langDropdown: document.getElementById("cockpitLangDropdown"),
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

  const IS_STATIC_HOST =
    window.location.protocol === "file:" ||
    /github\.io$/i.test(window.location.hostname);

  let agentStreamTimer = null;

  function clearAgentStreamTimer() {
    if (agentStreamTimer) {
      clearInterval(agentStreamTimer);
      agentStreamTimer = null;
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
    }, 850);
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
    recognition.maxAlternatives = 1;

    let finalBuffer = state.draftTranscript || "";

    recognition.onstart = () => {
      state.isListening = true;
      state.isPaused = false;
      updateUI();
    };

    recognition.onspeechstart = () => {
      if (state.phase === "intake" && dom.asrTelemetryCaption) {
        dom.asrTelemetryCaption.innerHTML =
          `&lt;120MS LIVE WISPR FLOW STREAM &bull; DETECTING SPEECH...`;
      }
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
        state.draftFinalPart = finalBuffer;
        state.draftInterimPart = interim.trim();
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
    if (window.EkalavyaVoice) {
      window.EkalavyaVoice.stop();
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

    if (window.EkalavyaVoice) {
      window.EkalavyaVoice.speak(textNative, langCode, {
        rate: window.EkalavyaVoice.getPaceRate(),
        onStart: () => {
          state.isAgentSpeaking = true;
          updateUI();
        },
        onEnd: () => {
          state.isAgentSpeaking = false;
          updateUI();
        },
      });
      return;
    }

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
    const cycle = Math.min(state.cycleNumber, TOTAL_CYCLES);
    const cyclePad = String(cycle).padStart(2, "0");
    const isMl = lang === "ml";
    const protocol = CLINICAL_CYCLES[cycle - 1] || CLINICAL_CYCLES[CLINICAL_CYCLES.length - 1];

    const lower = transcript.toLowerCase();
    const detectedTags = [...(protocol.tags || [])];
    if (/(പനി|fever|bukhar|बुखार)/i.test(lower) && !detectedTags.some((t) => /fever/i.test(t))) {
      detectedTags.push("Fever Reported");
    }
    if (/(വാരിയെല്ല്|chest indrawing|पसलियां|pasli)/i.test(lower) && !detectedTags.some((t) => /retraction/i.test(t))) {
      detectedTags.push("Subcostal Retractions");
    }
    if (/(വിളർച്ച|pallor|पीलापन|पीला|pale)/i.test(lower) && !detectedTags.some((t) => /pallor/i.test(t))) {
      detectedTags.push("Conjunctival Pallor");
    }
    if (!detectedTags.length) detectedTags.push("Pediatric symptom intake logged");

    const englishTranslation = translateVernacularToEnglish(transcript).replace(/^English Translation:\s*/i, "");

    const intakeEntry = {
      cycle_number: cycle,
      role: "practitioner",
      stage_label: `CYCLE ${cyclePad}: PHYSICIAN STATEMENT`,
      status_text: "Detected · Logged",
      speaker_prefix: "Physician / Nurse",
      text_native: transcript,
      text_en: englishTranslation,
      clinical_tags: detectedTags,
      language: lang,
    };

    const directiveNative = lang === "ml" ? protocol.ml_agent : lang === "hi" ? protocol.hi_agent : protocol.en_agent;
    const directiveEn = protocol.en_agent;
    const taskTags = protocol.task_tags || [];
    const scannerAction = protocol.scanner_action || null;
    const triageObj = protocol.triage || null;
    const engineStatus =
      protocol.engine_status || `IMNCI DECISION ENGINE · CYCLE ${cyclePad} / ${TOTAL_CYCLES} ACTIVE`;

    const agentEntry = {
      cycle_number: cycle,
      role: "agent",
      stage_label: `CYCLE ${cyclePad}: AGENT RESPONSE`,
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
    if (!IS_STATIC_HOST) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 350);
        const resp = await fetch("/api/dialogue/turn", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ctrl.signal,
          body: JSON.stringify({
            transcript: textToCommit,
            language: state.lang,
            session_id: state.sessionId,
            worker_id: state.lang === "ml" ? "ASHA-KL-042" : "ASHA-UP-042",
          }),
        });
        clearTimeout(tid);
        if (resp.ok) {
          payload = await resp.json();
        }
      } catch (_err) {}
    }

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
    state.draftFinalPart = "";
    state.draftInterimPart = "";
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

    // Stream Agent text rapidly word-by-word while voice plays
    streamAgentTextWordByWord(state.currentAgentNative);

    // 3. Agent speaks back in Malayalam, Hindi, or English
    speakAgentDirective(state.currentAgentNative, state.lang);
  }

  function streamAgentTextWordByWord(fullText) {
    clearAgentStreamTimer();
    if (!fullText || !dom.primaryVernacularText) return;
    const words = fullText.trim().split(/\s+/);
    if (words.length <= 2) {
      dom.primaryVernacularText.textContent = fullText;
      return;
    }
    let idx = 1;
    dom.primaryVernacularText.textContent = words[0];
    agentStreamTimer = setInterval(() => {
      idx += 1;
      if (idx >= words.length) {
        dom.primaryVernacularText.textContent = fullText;
        clearAgentStreamTimer();
        return;
      }
      dom.primaryVernacularText.textContent = words.slice(0, idx).join(" ");
    }, 24);
  }

  /**
   * STEP B: Practitioner starts Cycle N+1 (or clicks Acknowledge / begins speaking in Cycle N+1).
   *  1. Move Agent's response from Cycle N (+ English translation) into Sidebar under "CYCLE 0N: AGENT RESPONSE".
   *  2. Clear Main Center Space for Practitioner's Cycle N+1 statement.
   */
  function transitionFromAgentToNextIntakeCycle() {
    clearAgentStreamTimer();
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
    state.draftFinalPart = "";
    state.draftInterimPart = "";
    state.draftTranslation = "";
    dom.wisprDictationInput.value = "";

    updateUI();
  }

  async function resetDialogueSession() {
    clearAgentStreamTimer();
    stopSpeechRecognition();
    stopAgentAudio();

    if (!IS_STATIC_HOST) {
      try {
        await fetch("/api/dialogue/reset", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: state.sessionId, language: state.lang }),
        });
      } catch (_e) {}
    }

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
    state.draftFinalPart = "";
    state.draftInterimPart = "";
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

    const activeIdx = Math.min(state.cycleNumber, TOTAL_CYCLES) - 1;
    const currentSample = cfg.quickSamples[activeIdx] || cfg.quickSamples[cfg.quickSamples.length - 1];
    const padNum = String(currentSample.cycle).padStart(2, "0");

    // Chip 1: Load current cycle statement into input / main stage
    const btnLoad = document.createElement("button");
    btnLoad.type = "button";
    btnLoad.className = "quick-sample-chip";
    btnLoad.textContent = `Load Cycle ${padNum}/${TOTAL_CYCLES} Statement (${state.lang.toUpperCase()})`;
    btnLoad.addEventListener("click", () => {
      if (state.phase === "agent") {
        transitionFromAgentToNextIntakeCycle();
      }
      const nextIdx = Math.min(state.cycleNumber, TOTAL_CYCLES) - 1;
      const sampleToUse = cfg.quickSamples[nextIdx] || currentSample;
      state.draftTranscript = sampleToUse.text;
      state.draftTranslation = `English Translation: ${sampleToUse.en}`;
      dom.wisprDictationInput.value = sampleToUse.text;
      renderMainStageText();
    });
    dom.quickSampleChips.appendChild(btnLoad);

    // Chip 2: One-click Next Cycle (Load + Commit immediately)
    const btnAuto = document.createElement("button");
    btnAuto.type = "button";
    btnAuto.className = "quick-sample-chip";
    btnAuto.style.borderColor = "rgba(45,212,191,0.4)";
    btnAuto.style.color = "#2DD4BF";
    btnAuto.textContent =
      state.phase === "agent"
        ? `Next -> Cycle ${String(Math.min(state.cycleNumber + 1, TOTAL_CYCLES)).padStart(2, "0")}/${TOTAL_CYCLES}`
        : `Submit Cycle ${padNum}/${TOTAL_CYCLES}`;
    btnAuto.addEventListener("click", () => {
      if (state.phase === "agent") {
        transitionFromAgentToNextIntakeCycle();
      }
      const nextIdx = Math.min(state.cycleNumber, TOTAL_CYCLES) - 1;
      const sampleToUse = cfg.quickSamples[nextIdx] || currentSample;
      state.draftTranscript = sampleToUse.text;
      state.draftTranslation = `English Translation: ${sampleToUse.en}`;
      dom.wisprDictationInput.value = sampleToUse.text;
      commitCurrentTranscript();
    });
    dom.quickSampleChips.appendChild(btnAuto);

    // Chip 3: Complete all remaining cycles & jump straight to Cycle 15 Scanner Directive
    if (state.cycleNumber < TOTAL_CYCLES) {
      const btnFast15 = document.createElement("button");
      btnFast15.type = "button";
      btnFast15.className = "quick-sample-chip";
      btnFast15.textContent = "Complete 15-Cycle Intake -> Scan Directive";
      btnFast15.addEventListener("click", () => {
        stopSpeechRecognition();
        stopAgentAudio();
        if (state.pendingAgentEntry) {
          state.sidebarEntries.push(state.pendingAgentEntry);
          state.pendingAgentEntry = null;
        }
        const isMl = state.lang === "ml";
        const isHi = state.lang === "hi";
        for (let c = state.cycleNumber; c < TOTAL_CYCLES; c++) {
          const p = CLINICAL_CYCLES[c - 1];
          const cp = String(c).padStart(2, "0");
          state.sidebarEntries.push({
            cycle_number: c,
            role: "practitioner",
            stage_label: `CYCLE ${cp}: PHYSICIAN STATEMENT`,
            status_text: "Detected · Logged",
            speaker_prefix: "Physician / Nurse",
            text_native: isMl ? p.ml_doc : isHi ? p.hi_doc : p.en_doc,
            text_en: p.en_doc,
            clinical_tags: p.tags,
            language: state.lang,
          });
          state.sidebarEntries.push({
            cycle_number: c,
            role: "agent",
            stage_label: `CYCLE ${cp}: AGENT RESPONSE`,
            status_text: "Completed · Guided",
            speaker_prefix: "Ekalavya Agent",
            text_native: isMl ? p.ml_agent : isHi ? p.hi_agent : p.en_agent,
            text_en: p.en_agent,
            task_tags: p.task_tags,
            scanner_action: p.scanner_action,
            language: state.lang,
          });
        }
        state.cycleNumber = TOTAL_CYCLES;
        state.phase = "intake";
        const lastSample = cfg.quickSamples[TOTAL_CYCLES - 1];
        state.draftTranscript = lastSample.text;
        state.draftTranslation = `English Translation: ${lastSample.en}`;
        dom.wisprDictationInput.value = lastSample.text;
        commitCurrentTranscript();
      });
      dom.quickSampleChips.appendChild(btnFast15);
    }
  }

  function renderMainStageText() {
    const padCycle = String(Math.min(state.cycleNumber, TOTAL_CYCLES)).padStart(2, "0");
    if (state.phase === "intake") {
      const hasSpeech = Boolean(state.draftTranscript.trim());
      if (hasSpeech) {
        dom.primaryVernacularText.classList.remove("is-placeholder");
        if (state.isListening && state.draftInterimPart) {
          const finalTxt = state.draftFinalPart ? escapeHtml(state.draftFinalPart) + " " : "";
          const interimTxt = `<span class="live-interim-word">${escapeHtml(state.draftInterimPart)}</span><span class="live-asr-cursor"></span>`;
          dom.primaryVernacularText.innerHTML = finalTxt + interimTxt;
        } else if (state.isListening) {
          dom.primaryVernacularText.innerHTML = `${escapeHtml(state.draftTranscript)}<span class="live-asr-cursor"></span>`;
        } else {
          dom.primaryVernacularText.textContent = state.draftTranscript;
        }
        dom.englishClinicalSubtext.textContent =
          state.draftTranslation || translateVernacularToEnglish(state.draftTranscript);
      } else {
        // Clean empty state before practitioner speaks (no hardcoded statement!)
        dom.primaryVernacularText.classList.add("is-placeholder");
        dom.primaryVernacularText.textContent =
          state.lang === "ml"
            ? "മൈക്കിൽ സംസാരിച്ചു തുടങ്ങുക (Waiting for Practitioner Voice Intake...)"
            : state.lang === "hi"
            ? "माइक में बोलना शुरू करें (Waiting for Practitioner Voice Intake...)"
            : "Speak into microphone (Waiting for Practitioner Voice Intake...)";
        dom.englishClinicalSubtext.textContent =
          `Cycle ${padCycle} of ${TOTAL_CYCLES}: Speak patient symptoms in ${state.lang === "ml" ? "Malayalam" : state.lang === "hi" ? "Hindi" : "English"} or select a clinical prompt below.`;
      }
      const wordCount = hasSpeech ? state.draftTranscript.trim().split(/\s+/).length : 0;
      dom.asrTelemetryCaption.innerHTML =
        `&lt;120MS WISPR FLOW STREAMING ASR &bull; ${wordCount > 0 ? `${wordCount} WORDS LIVE &bull; ` : ""}CONFIDENCE: ${state.confidence.toFixed(1)}%`;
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
          <div class="cycle-item-title">CYCLE 01 / 15: PHYSICIAN STATEMENT</div>
          <div class="cycle-item-status">Awaiting practitioner voice intake...</div>
        </div>
        <div class="history-cycle-item is-queued">
          <div class="cycle-item-title">CYCLE 01 / 15: AGENT RESPONSE</div>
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
        const nextPad = String(Math.min(state.cycleNumber + 1, TOTAL_CYCLES)).padStart(2, "0");
        const activeDiv = document.createElement("div");
        activeDiv.className = "history-cycle-item is-queued";
        activeDiv.innerHTML = `
          <div class="cycle-item-title">${escapeHtml(state.pendingAgentEntry.stage_label)}</div>
          <div class="cycle-item-status active-speaking">Active in Main Stage &middot; ${state.cycleNumber >= TOTAL_CYCLES ? "Final Cycle Ready" : `Moves here on Cycle ${nextPad} intake`}</div>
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
    const stepDisplay = String(Math.min(state.cycleNumber, TOTAL_CYCLES)).padStart(2, "0");

    // Language active pills
    dom.langBtnMl.classList.toggle("active", state.lang === "ml");
    dom.langBtnHi.classList.toggle("active", state.lang === "hi");
    if (dom.langBtnEn) dom.langBtnEn.classList.toggle("active", state.lang === "en");
    dom.langBtnMl.setAttribute("aria-selected", state.lang === "ml" ? "true" : "false");
    dom.langBtnHi.setAttribute("aria-selected", state.lang === "hi" ? "true" : "false");
    if (dom.langBtnEn) dom.langBtnEn.setAttribute("aria-selected", state.lang === "en" ? "true" : "false");
    if (dom.langDropdown && ["ml", "hi", "en"].includes(dom.langDropdown.value)) {
      dom.langDropdown.value = state.lang;
    }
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
      `CYCLE ${stepDisplay} / ${TOTAL_CYCLES} &bull; ${povText} &bull; OFFLINE EDGE MODE &bull; 100% SYNCED`;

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
      dom.scannerDirectiveLabel.textContent = "CDSCO-CERTIFIED SCANNER & VITALS DIRECTIVE";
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
      const nextPad = String(Math.min(state.cycleNumber + 1, TOTAL_CYCLES)).padStart(2, "0");
      dom.btnLeftControlLabel.textContent = state.isPaused ? "Resume Response" : "Pause Response";
      dom.btnCenterPrimaryLabel.textContent =
        state.cycleNumber >= TOTAL_CYCLES ? "Archive Cycle 15 & Scroll to Scanners" : `Start Cycle ${nextPad} Intake`;
      dom.btnRightControlLabel.textContent = "Re-read";
    }

    renderQuickSampleChips();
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
  if (dom.langBtnEn) dom.langBtnEn.addEventListener("click", () => switchLanguage("en"));

  // Populate 22 Official Indian Languages + English dropdown
  if (dom.langDropdown && window.EkalavyaVoice) {
    window.EkalavyaVoice.populateLanguageSelect(dom.langDropdown, state.lang);
    dom.langDropdown.addEventListener("change", (e) => {
      const normalized = window.EkalavyaVoice.normalizeSupportedLang(e.target.value);
      switchLanguage(normalized);
      dom.langDropdown.value = e.target.value;
    });
  }

  // Voice Pace Selector (Slow / Medium / Fast)
  document.querySelectorAll(".voice-pace-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pace = btn.dataset.pace;
      if (window.EkalavyaVoice) window.EkalavyaVoice.setPace(pace);
      document.querySelectorAll(".voice-pace-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.pace === pace);
      });
    });
  });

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
    } else if (state.cycleNumber >= TOTAL_CYCLES) {
      stopAgentAudio();
      if (state.pendingAgentEntry) {
        state.sidebarEntries.push(state.pendingAgentEntry);
        state.pendingAgentEntry = null;
      }
      updateUI();
      const sec02 = document.getElementById("section-02-scanner");
      if (sec02) sec02.scrollIntoView({ behavior: "smooth" });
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

  // Fullscreen toggle (zero-drop when inside shell.html)
  if (dom.toggleFullscreenBtn) {
    dom.toggleFullscreenBtn.addEventListener("click", () => {
      if (window.EkalavyaVoice) {
        window.EkalavyaVoice.togglePersistentFullscreen();
      } else if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });
    window.addEventListener("message", (ev) => {
      if (ev.data && ev.data.type === "EKALAVYA_FULLSCREEN_STATE" && dom.fullscreenText) {
        dom.fullscreenText.textContent = ev.data.isFullscreen ? "Exit" : "Restore";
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
