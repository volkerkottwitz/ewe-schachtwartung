// app.js - Hauptlogik EWE Schachtwartung

// ============ GLOBALE VARIABLEN ============
var currentWartung = null;
var currentStep = 0;
var TOTAL_STEPS = 10;
var signaturePadMitarbeiter = null;
var signaturePadKunde = null;

// ============ WARTUNG TEMPLATE ============
const wartungTemplate = {
  id: '',
  status: 'offen',
  erstelltAm: '',
  geaendertAm: '',
  einsatzort: {
    name: '', anschrift: '', datum: '', wartungsBeginn: '', wartungsEnde: '',
    schachtmodell: '', eweAuftragsnummer: '', rohrdeckung: '',
    eingangsBaugruppe: '', ausgangsBaugruppe: '', groesseWasserzaehler: ''
  },
  ansprechpartner: {
    name: '', anschrift: '', mobil: '', email: '', funktion: '',
    istAuftraggeber: true,
    auftraggeber: { name: '', anschrift: '', mobil: '', email: '' }
  },
  gebaeude: {
    typ: '', gewerbeArt: '', sensibleArt: '', bewohnerInformiert: '', informiertDurch: ''
  },
  wasserversorger: {
    name: '', ansprechpartner: '', mobil: '', genehmigungNoetig: '',
    kontaktdaten: '', stoerungsKontakt: '', anbohrGenehmigung: '',
    anbohrGenehmigtDurch: '', anbohrMassnahme: '', uebergabegrenze: ''
  },
  lage: {
    position: '', positionSonstiges: '', zugaenglich: '', zugaenglichDurch: '',
    gruenflaechenSichern: '', gruenflaechenDurch: '', parkmoeglichkeit: '',
    parkDurch: '', verkehrssicherung: ''
  },
  rechnung: {
    vorUebergabe: { kontakt: '', name: '', anschrift: '', mobil: '', freigabeBis: '' },
    nachUebergabe: { kontakt: '', name: '', anschrift: '', mobil: '', freigabeBis: '' }
  },
  inspektion: {
    deckelTyp: '',
    einbauhoeheDeckel: { zustand: '', aktion: [], aktionSonstiges: '' },
    gussumrandung: { zustand: '', aktion: [], aktionSonstiges: '' },
    rahmenFlexo: { zustand: '', aktion: [], aktionSonstiges: '' },
    deckelZustand: { zustand: '', aktion: [], aktionSonstiges: '' },
    dichtungSchaumband: { zustand: '', aktion: [], aktionSonstiges: '' },
    dichtungAlt: { zustand: '', aktion: [], aktionSonstiges: '' },
    rundschnurFlexo: { zustand: '', aktion: [], aktionSonstiges: '' },
    profildichtungFlexo: { zustand: '', aktion: [], aktionSonstiges: '' },
    rahmendichtungFlexo: { zustand: '', aktion: [], aktionSonstiges: '' },
    verriegelung: { zustand: '', aktion: [], aktionSonstiges: '' },
    protectorring: { aktion: '', entwOption: '', entwAktion: '' },
    isolierkissen: { zustand: '', aktion: [], aktionSonstiges: '' },
    isolierdeckelFlexo: { zustand: '', aktion: [], aktionSonstiges: '' },
    hebeleinenFlexo: { zustand: '', aktion: [], aktionSonstiges: '' },
    schraubenFlexo: { zustand: '', aktion: [], aktionSonstiges: '' },
    stehbolzenFlexo: { zustand: '', aktion: [], aktionSonstiges: '' },
    zwischendeckel: { zustand: '', aktion: [], aktionSonstiges: '' },
    deckelNachWartung: '',
    schachtkoerper: { zustand: '', aktion: [], aktionSonstiges: '' },
    schachtdurchfuehrung: { zustand: '', aktion: [], aktionSonstiges: '' }
  },
  innenleben: {
    schwitzwasser: { vorhanden: '', aktion: [], aktionSonstiges: '' },
    wasserImSchacht: { vorhanden: '', aktion: [], aktionSonstiges: '' },
    fremdkoerper: { vorhanden: '', aktion: [], aktionSonstiges: '', art: '' },
    auspumpen: { noetig: '' },
    baugruppen: { eingang: '', ausgang: '', groesse: '' },
    boegen: { zustand: '', aktion: [], aktionSonstiges: '' },
    eingangsventil: { zustand: '', aktion: [], aktionSonstiges: '' },
    ausgangsventil: { zustand: '', aktion: [], aktionSonstiges: '' },
    druckminderer: { zustand: '', aktion: [], aktionSonstiges: '' },
    kmrEinsteckRV: { zustand: '', aktion: [], aktionSonstiges: '' },
    sockelAnlage: { zustand: '', aktion: [], aktionSonstiges: '' },
    wzHalterung: { zustand: '', aktion: [], aktionSonstiges: '' },
    wasserzaehler: {
      hersteller: '', zustand: '', aktion: [], aktionSonstiges: '', zaehlernummer: '', zaehlerstand: '',
      produktionsjahr: '', geeichtBis: '', neueNummer: '', neuerStand: '',
      neuesGeeichtBis: '', funk: false
    },
    schlauchleitungen: { hersteller: '', zustand: '', aktion: [], aktionSonstiges: '' }
  },
  begleitarbeiten: {
    schachtumrandung: [], protectorring: [], verlaengerungAlt: [],
    verlaengerungTeleripp: [], verlaengerungFixripp: [],
    fixierbandKleben: false, deckelSetzen: false, erdoberflaeche: []
  },
  ersatzteile: {},
  abnahme: {
    bemerkungen: '', datum: '', eweMitarbeiter: '',
    unterschriftMitarbeiter: '', abnahmeVorOrt: '', unterschriftKunde: ''
  }
};

// ============ APP INITIALISIERUNG ============
document.addEventListener('DOMContentLoaded', async () => {
  registerServiceWorker();
  initTheme();
  showHomeScreen();
  updateSavedCount();
});

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

// ============ THEME ============
function initTheme() {
  const theme = localStorage.getItem('ewe-theme') || 'light';
  document.documentElement.setAttribute('data-theme', theme);
  updateThemeIcon(theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('ewe-theme', next);
  updateThemeIcon(next);
}

function updateThemeIcon(theme) {
  const icon = document.getElementById('theme-icon');
  if (icon) icon.className = theme === 'dark' ? 'bi bi-sun' : 'bi bi-moon-stars';
}

// ============ SCREEN MANAGEMENT ============
function showHomeScreen() {
  const home = document.getElementById('home-screen');
  const content = document.getElementById('app-content');
  const progressBar = document.getElementById('progress-bar-container');
  const bottomNav = document.getElementById('bottom-nav');
  const subtitle = document.getElementById('header-subtitle');
  if (home) home.classList.add('active');
  if (content) content.innerHTML = '';
  if (progressBar) progressBar.style.display = 'none';
  if (bottomNav) bottomNav.style.display = 'none';
  if (subtitle) subtitle.textContent = '';
  updateSavedCount();
}

function showWartungScreen() {
  const home = document.getElementById('home-screen');
  const progressBar = document.getElementById('progress-bar-container');
  const bottomNav = document.getElementById('bottom-nav');
  if (home) home.classList.remove('active');
  if (progressBar) progressBar.style.display = 'flex';
  if (bottomNav) bottomNav.style.display = 'flex';
  renderCurrentStep();
}

async function updateSavedCount() {
  try {
    const all = await getAllWartungen();
    const el = document.getElementById('saved-count');
    if (!el) return;
    if (!all || all.length === 0) {
      el.textContent = 'Keine gespeicherten Wartungen';
    } else {
      const offen = all.filter(w => w.status === 'offen').length;
      const abg = all.filter(w => w.status === 'abgeschlossen').length;
      el.textContent = `${all.length} Wartung(en): ${offen} offen, ${abg} abgeschlossen`;
    }
  } catch (e) {
    const el = document.getElementById('saved-count');
    if (el) el.textContent = 'Keine gespeicherten Wartungen';
  }
}

async function showGespeicherteWartungen() {
  const home = document.getElementById('home-screen');
  const progressBar = document.getElementById('progress-bar-container');
  const bottomNav = document.getElementById('bottom-nav');
  const subtitle = document.getElementById('header-subtitle');
  if (home) home.classList.remove('active');
  if (progressBar) progressBar.style.display = 'none';
  if (bottomNav) bottomNav.style.display = 'none';
  if (subtitle) subtitle.textContent = 'Gespeicherte Wartungen';

  const content = document.getElementById('app-content');
  content.innerHTML = '<p style="text-align:center;padding:20px;">Lade...</p>';

  let all = [];
  try { all = await getAllWartungen(); } catch (e) { all = []; }

  if (!all || all.length === 0) {
    content.innerHTML = `
      <div style="padding:20px;text-align:center;">
        <p style="color:var(--color-text-muted);margin-bottom:16px;">Keine gespeicherten Wartungen vorhanden.</p>
        <button class="btn btn-primary" onclick="showHomeScreen()">Zur Startseite</button>
      </div>`;
    return;
  }

  all.sort((a, b) => (b.geaendertAm || '').localeCompare(a.geaendertAm || ''));

  let html = `<div style="padding:4px 0;">
    <button class="btn btn-secondary" style="margin-bottom:12px;width:100%;" onclick="showHomeScreen()">
      <i class="bi bi-arrow-left"></i> Zur Startseite
    </button>`;

  for (const w of all) {
    const statusCls = w.status === 'abgeschlossen' ? 'status-abgeschlossen' : 'status-offen';
    const statusLabel = w.status === 'abgeschlossen' ? 'Abgeschlossen' : 'Offen';
    const name = (w.einsatzort && w.einsatzort.name) ? w.einsatzort.name : '(kein Name)';
    const datum = (w.einsatzort && w.einsatzort.datum) ? w.einsatzort.datum : w.erstelltAm || '';
    html += `
      <div class="wartung-list-item">
        <div class="wartung-info" onclick="openWartung('${w.id}')">
          <div class="wartung-nr">${w.id}</div>
          <div class="wartung-date">${name} &mdash; ${datum}</div>
        </div>
        <span class="wartung-status ${statusCls}">${statusLabel}</span>
        <button class="btn btn-danger" style="margin-left:8px;padding:6px 10px;min-height:36px;font-size:13px;"
          onclick="confirmDeleteWartung('${w.id}')">
          <i class="bi bi-trash"></i>
        </button>
      </div>`;
  }
  html += '</div>';
  content.innerHTML = html;
}

async function openWartung(id) {
  try {
    const w = await getWartung(id);
    if (!w) { alert('Wartung nicht gefunden.'); return; }
    currentWartung = w;
    currentStep = 0;
    showWartungScreen();
  } catch (e) {
    alert('Fehler beim Laden der Wartung.');
  }
}

async function confirmDeleteWartung(id) {
  if (!confirm('Wartung wirklich loeschen? Dies kann nicht rueckgaengig gemacht werden.')) return;
  try {
    await deleteWartung(id);
    showGespeicherteWartungen();
  } catch (e) {
    alert('Fehler beim Loeschen.');
  }
}

async function showStammdaten() {
  const home = document.getElementById('home-screen');
  const progressBar = document.getElementById('progress-bar-container');
  const bottomNav = document.getElementById('bottom-nav');
  const subtitle = document.getElementById('header-subtitle');
  if (home) home.classList.remove('active');
  if (progressBar) progressBar.style.display = 'none';
  if (bottomNav) bottomNav.style.display = 'none';
  if (subtitle) subtitle.textContent = 'Stammdaten';

  let mitarbeiter = [];
  try { mitarbeiter = await getStammdaten('mitarbeiter'); } catch(e) { mitarbeiter = []; }

  const content = document.getElementById('app-content');
  content.innerHTML = `
    <div style="padding:4px 0;">
      <button class="btn btn-secondary" style="margin-bottom:12px;width:100%;" onclick="showHomeScreen()">
        <i class="bi bi-arrow-left"></i> Zur Startseite
      </button>
      <div class="inspection-card">
        <div class="inspection-card-title"><span>EWE-Mitarbeiter</span></div>
        <div class="field-group">
          <label>Name des Mitarbeiters</label>
          <input class="field-input" id="sd-mitarbeiter" placeholder="Vor- und Nachname"
            value="${mitarbeiter.length > 0 ? mitarbeiter[0] : ''}">
        </div>
        <button class="btn btn-primary btn-lg" onclick="saveStammdatenLocal()">Speichern</button>
      </div>
    </div>`;
}

async function saveStammdatenLocal() {
  const val = document.getElementById('sd-mitarbeiter');
  if (!val) return;
  try {
    await saveStammdaten('mitarbeiter', [val.value.trim()]);
    alert('Stammdaten gespeichert.');
  } catch(e) {
    alert('Fehler beim Speichern.');
  }
}

// ============ NAVIGATION ============
function nextStep() {
  saveCurrentStepData();
  if (currentStep < TOTAL_STEPS - 1) {
    currentStep++;
    renderCurrentStep();
    autoSave();
  } else {
    abschliessenWartung();
  }
}

function prevStep() {
  saveCurrentStepData();
  if (currentStep > 0) {
    currentStep--;
    renderCurrentStep();
  }
}

function goToStep(step) {
  saveCurrentStepData();
  currentStep = step;
  renderCurrentStep();
}

function updateProgress() {
  const pct = ((currentStep + 1) / TOTAL_STEPS) * 100;
  const bar = document.getElementById('progress-bar');
  const text = document.getElementById('progress-text');
  const btnBack = document.getElementById('btn-back');
  const btnNext = document.getElementById('btn-next');
  if (bar) bar.style.setProperty('--progress', pct + '%');
  if (text) text.textContent = `Schritt ${currentStep + 1} von ${TOTAL_STEPS}`;
  if (btnBack) btnBack.style.display = currentStep > 0 ? 'flex' : 'none';
  if (btnNext) {
    if (currentStep === TOTAL_STEPS - 1) {
      btnNext.innerHTML = '<i class="bi bi-check-circle"></i> Abschliessen';
      btnNext.onclick = abschliessenWartung;
    } else {
      btnNext.innerHTML = 'Weiter <i class="bi bi-arrow-right"></i>';
      btnNext.onclick = nextStep;
    }
  }
}

// ============ STEP RENDERING ============
function renderCurrentStep() {
  const container = document.getElementById('app-content');
  if (!container) return;
  updateProgress();
  window.scrollTo(0, 0);
  const subtitle = document.getElementById('header-subtitle');
  const titles = [
    'Einsatzort','Ansprechpartner','Gebaeude','Wasserversorger',
    'Lage & Zugang','Rechnungslegung','Schachtinspektion',
    'Innenleben','Begleitarbeiten','Abnahme'
  ];
  if (subtitle) subtitle.textContent = titles[currentStep] || '';
  const renderers = [
    renderStep1_Einsatzort, renderStep2_Ansprechpartner, renderStep3_Gebaeude,
    renderStep4_Wasserversorger, renderStep5_LageZugang, renderStep6_Rechnung,
    renderStep7_Inspektion, renderStep8_Innenleben, renderStep9_Begleitarbeiten,
    renderStep10_Abnahme
  ];
  container.innerHTML = renderers[currentStep]();
  restoreStepData();
  if (currentStep === 9) {
    setTimeout(() => {
      signaturePadMitarbeiter = initSignaturePad('sig-mitarbeiter');
      signaturePadKunde = initSignaturePad('sig-kunde');
      if (currentWartung.abnahme.unterschriftMitarbeiter) {
        const c1 = document.getElementById('sig-mitarbeiter');
        if (c1) {
          const img = new Image();
          img.onload = () => { const ctx = c1.getContext('2d'); ctx.drawImage(img, 0, 0); };
          img.src = currentWartung.abnahme.unterschriftMitarbeiter;
        }
      }
      if (currentWartung.abnahme.unterschriftKunde) {
        const c2 = document.getElementById('sig-kunde');
        if (c2) {
          const img = new Image();
          img.onload = () => { const ctx = c2.getContext('2d'); ctx.drawImage(img, 0, 0); };
          img.src = currentWartung.abnahme.unterschriftKunde;
        }
      }
    }, 100);
  }
  loadAllPhotoGrids();
}

async function loadAllPhotoGrids() {
  const grids = document.querySelectorAll('.photo-grid[id^="photos-"]');
  for (const grid of grids) {
    const key = grid.id.replace('photos-', '');
    await refreshPhotoGrid(key);
  }
}

// ============ NEUE WARTUNG ============
async function startNeueWartung() {
  const id = generateWartungsNr();
  currentWartung = JSON.parse(JSON.stringify(wartungTemplate));
  currentWartung.id = id;
  currentWartung.erstelltAm = new Date().toISOString().split('T')[0];
  currentWartung.geaendertAm = currentWartung.erstelltAm;
  currentWartung.einsatzort.datum = currentWartung.erstelltAm;
  currentStep = 0;
  try { await saveWartung(currentWartung); } catch(e) {}
  showWartungScreen();
}

function generateWartungsNr() {
  const d = new Date();
  const y = String(d.getFullYear()).slice(2);
  const nr = String(Math.floor(Math.random() * 99) + 1).padStart(2, '0');
  return `W-${y}-${nr}`;
}

// ============ AUTO-SAVE ============
async function autoSave() {
  if (!currentWartung) return;
  currentWartung.geaendertAm = new Date().toISOString().split('T')[0];
  try { await saveWartung(currentWartung); } catch(e) {}
}

// ============ HELPER FUNCTIONS ============
function isFlexo() {
  return ['flexo-alt', 'flexo-neu'].includes(currentWartung && currentWartung.einsatzort ? currentWartung.einsatzort.schachtmodell : '');
}
function isMegaripp() {
  return (currentWartung && currentWartung.einsatzort ? currentWartung.einsatzort.schachtmodell : '') === 'megaripp';
}
function isAltModell() {
  return ['az', 'pe80', 'blau', 'alt-blau', 'alt-schwarz', 'dreh', 'teleskop'].includes(currentWartung && currentWartung.einsatzort ? currentWartung.einsatzort.schachtmodell : '');
}

function renderOptions(fieldPath, options, extraClass) {
  const cls = extraClass || '';
  return `<div class="option-grid ${cls}" data-field-group="${fieldPath}">
    ${options.map(o => `<button type="button" class="option-btn" data-field="${fieldPath}" data-value="${o.value}" onclick="selectOption(this)">${o.label}</button>`).join('')}
  </div>`;
}

function selectOption(btn) {
  btn.parentElement.querySelectorAll('.option-btn').forEach(b => {
    b.classList.remove('selected', 'selected-danger', 'selected-warning', 'selected-success');
  });
  btn.classList.add('selected');
}

function renderTextField(id, label, value, placeholder, required) {
  const req = required ? 'class="required"' : '';
  return `<div class="field-group">
    <label ${req}>${label}</label>
    <input class="field-input" id="${id}" placeholder="${placeholder || ''}" value="${escHtml(value || '')}">
  </div>`;
}

function renderDateField(id, label, value, required) {
  const req = required ? 'class="required"' : '';
  return `<div class="field-group">
    <label ${req}>${label}</label>
    <input class="field-input" type="date" id="${id}" value="${escHtml(value || '')}">
  </div>`;
}

function renderTimeField(id, label, value) {
  return `<div class="field-group">
    <label>${label}</label>
    <input class="field-input" type="time" id="${id}" value="${escHtml(value || '')}">
  </div>`;
}

function renderNumberField(id, label, value, placeholder) {
  return `<div class="field-group">
    <label>${label}</label>
    <input class="field-input" type="number" id="${id}" placeholder="${placeholder || '0'}" value="${escHtml(String(value || ''))}">
  </div>`;
}

function renderMultiOptions(fieldPath, options) {
  return `<div class="option-grid multi-select-grid" data-field-group="${fieldPath}" data-multi="true">
    ${options.map(o => `<button type="button" class="option-btn" data-field="${fieldPath}" data-value="${o.value}" onclick="toggleMultiOption(this)">${o.label}</button>`).join('')}
    <button type="button" class="option-btn option-btn-sonstiges" data-field="${fieldPath}" data-value="sonstiges" onclick="toggleMultiOption(this)">Sonstiges</button>
  </div>
  <div class="sonstiges-input-wrap" id="sonstiges-${fieldPath.replace(/\./g,'-')}" style="display:none;margin-top:6px;">
    <input class="field-input sonstiges-input" id="f-sonstiges-${fieldPath.replace(/\./g,'-')}" placeholder="Sonstiges beschreiben..." data-field-sonstiges="${fieldPath}">
  </div>`;
}

function toggleMultiOption(btn) {
  btn.classList.toggle('selected');
  // Show/hide sonstiges input
  const fieldPath = btn.getAttribute('data-field');
  if (btn.getAttribute('data-value') === 'sonstiges') {
    const wrap = document.getElementById('sonstiges-' + fieldPath.replace(/\./g,'-'));
    if (wrap) wrap.style.display = btn.classList.contains('selected') ? 'block' : 'none';
  }
}

function renderInspectionCard(title, fieldPrefix, zustandOptions, aktionOptions) {
  return `<div class="inspection-card">
    <div class="inspection-card-title">
      <span>${title}</span>
      <button class="photo-btn" type="button" onclick="takePhoto('${fieldPrefix}')">
        <i class="bi bi-camera"></i> Foto
      </button>
    </div>
    <div class="photo-grid" id="photos-${fieldPrefix}"></div>
    <div class="zustand-label">Zustand:</div>
    ${renderOptions(fieldPrefix + '.zustand', zustandOptions)}
    <div class="aktion-label">Aktion: <span style="font-weight:400;font-size:12px;color:var(--color-text-muted);">(Mehrfachauswahl moeglich)</span></div>
    ${renderMultiOptions(fieldPrefix + '.aktion', aktionOptions)}
  </div>`;
}

function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function getNestedValue(obj, path) {
  return path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : ''), obj);
}

function setNestedValue(obj, path, value) {
  const keys = path.split('.');
  let o = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (!o[keys[i]]) o[keys[i]] = {};
    o = o[keys[i]];
  }
  o[keys[keys.length - 1]] = value;
}

// ============ SAVE / RESTORE STEP DATA ============
function saveCurrentStepData() {
  if (!currentWartung) return;
  const content = document.getElementById('app-content');
  if (!content) return;

  // Save all text/date/time/number inputs by id mapping
  const inputMappings = getStepInputMappings(currentStep);
  for (const [id, path] of Object.entries(inputMappings)) {
    const el = document.getElementById(id);
    if (el) {
      if (el.type === 'checkbox') {
        setNestedValue(currentWartung, path, el.checked);
      } else {
        setNestedValue(currentWartung, path, el.value);
      }
    }
  }

  // Save all option-grid selections (single + multi)
  content.querySelectorAll('.option-grid[data-field-group]').forEach(grid => {
    const fieldPath = grid.getAttribute('data-field-group');
    const isMulti = grid.getAttribute('data-multi') === 'true';

    if (isMulti) {
      const selected = [];
      grid.querySelectorAll('.option-btn.selected').forEach(btn => {
        selected.push(btn.getAttribute('data-value'));
      });
      setNestedValue(currentWartung, fieldPath, selected);
      // Save sonstiges text
      const sonstigesInput = document.getElementById('f-sonstiges-' + fieldPath.replace(/\./g,'-'));
      if (sonstigesInput) {
        const sonstigesPath = fieldPath.replace(/\.aktion$/, '.aktionSonstiges');
        setNestedValue(currentWartung, sonstigesPath, sonstigesInput.value);
      }
    } else {
      const selected = grid.querySelector('.option-btn.selected');
      if (selected) {
        const val = selected.getAttribute('data-value');
        setNestedValue(currentWartung, fieldPath, val);
      }
    }
  });

  // Save checkboxes for begleitarbeiten (step 9)
  if (currentStep === 8) {
    saveStep9CheckboxGroups();
  }

  // Save ersatzteile quantities (step 9)
  if (currentStep === 8) {
    content.querySelectorAll('.part-qty-input').forEach(inp => {
      const nr = inp.getAttribute('data-artnr');
      const qty = parseInt(inp.value) || 0;
      if (qty > 0) {
        currentWartung.ersatzteile[nr] = qty;
      } else {
        delete currentWartung.ersatzteile[nr];
      }
    });
  }

  // Save signatures (step 10)
  if (currentStep === 9) {
    if (signaturePadMitarbeiter && !signaturePadMitarbeiter.isEmpty()) {
      currentWartung.abnahme.unterschriftMitarbeiter = signaturePadMitarbeiter.toDataURL();
    }
    if (signaturePadKunde && !signaturePadKunde.isEmpty()) {
      currentWartung.abnahme.unterschriftKunde = signaturePadKunde.toDataURL();
    }
  }
}

function saveStep9CheckboxGroups() {
  const groups = {
    'schachtumrandung': ['freilegen','demontieren','reinigen','wieder-installieren','neu-installieren'],
    'protectorring': ['freilegen','demontieren','reinigen','wieder-installieren','neu-installieren'],
    'verlaengerungAlt': ['freilegen','demontieren','wieder-installieren','neu-installieren','fetten','boden-anpassen'],
    'verlaengerungTeleripp': ['freilegen','demontieren','wieder-installieren','neu-installieren','fetten','teleripp-niveau'],
    'verlaengerungFixripp': ['freilegen','demontieren','wieder-installieren','kuerzen-anpassen','boden-anpassen'],
    'erdoberflaeche': ['anpassen','wiederherstellen']
  };
  for (const [key, vals] of Object.entries(groups)) {
    const selected = [];
    vals.forEach(v => {
      const cb = document.getElementById(`cb-${key}-${v}`);
      if (cb && cb.checked) selected.push(v);
    });
    currentWartung.begleitarbeiten[key] = selected;
  }
  const cbFix = document.getElementById('cb-fixierbandKleben');
  if (cbFix) currentWartung.begleitarbeiten.fixierbandKleben = cbFix.checked;
  const cbDeckel = document.getElementById('cb-deckelSetzen');
  if (cbDeckel) currentWartung.begleitarbeiten.deckelSetzen = cbDeckel.checked;
}

function getStepInputMappings(step) {
  switch(step) {
    case 0: return {
      'f-wartungsnr': 'id',
      'f-eo-name': 'einsatzort.name',
      'f-eo-anschrift': 'einsatzort.anschrift',
      'f-eo-datum': 'einsatzort.datum',
      'f-eo-beginn': 'einsatzort.wartungsBeginn',
      'f-eo-ende': 'einsatzort.wartungsEnde',
      'f-eo-auftragsnr': 'einsatzort.eweAuftragsnummer'
    };
    case 1: return {
      'f-ap-name': 'ansprechpartner.name',
      'f-ap-anschrift': 'ansprechpartner.anschrift',
      'f-ap-mobil': 'ansprechpartner.mobil',
      'f-ap-email': 'ansprechpartner.email',
      'f-ag-name': 'ansprechpartner.auftraggeber.name',
      'f-ag-anschrift': 'ansprechpartner.auftraggeber.anschrift',
      'f-ag-mobil': 'ansprechpartner.auftraggeber.mobil',
      'f-ag-email': 'ansprechpartner.auftraggeber.email'
    };
    case 2: return {
      'f-geb-gewerbe-art': 'gebaeude.gewerbeArt',
      'f-geb-sensibel-art': 'gebaeude.sensibleArt'
    };
    case 3: return {
      'f-wv-name': 'wasserversorger.name',
      'f-wv-ansp': 'wasserversorger.ansprechpartner',
      'f-wv-mobil': 'wasserversorger.mobil',
      'f-wv-kontaktdaten': 'wasserversorger.kontaktdaten',
      'f-wv-stoerung': 'wasserversorger.stoerungsKontakt',
      'f-wv-anbohrdurch': 'wasserversorger.anbohrGenehmigtDurch',
      'f-wv-anbohrakt': 'wasserversorger.anbohrMassnahme'
    };
    case 4: return {
      'f-lage-sonstiges': 'lage.positionSonstiges'
    };
    case 5: return {
      'f-rech-vor-kontakt': 'rechnung.vorUebergabe.kontakt',
      'f-rech-vor-name': 'rechnung.vorUebergabe.name',
      'f-rech-vor-anschrift': 'rechnung.vorUebergabe.anschrift',
      'f-rech-vor-mobil': 'rechnung.vorUebergabe.mobil',
      'f-rech-vor-freigabe': 'rechnung.vorUebergabe.freigabeBis',
      'f-rech-nach-kontakt': 'rechnung.nachUebergabe.kontakt',
      'f-rech-nach-name': 'rechnung.nachUebergabe.name',
      'f-rech-nach-anschrift': 'rechnung.nachUebergabe.anschrift',
      'f-rech-nach-mobil': 'rechnung.nachUebergabe.mobil',
      'f-rech-nach-freigabe': 'rechnung.nachUebergabe.freigabeBis'
    };
    case 6: return {};
    case 7: return {
      'f-in-fremdkoerper-art': 'innenleben.fremdkoerper.art',
      'f-wz-hersteller': 'innenleben.wasserzaehler.hersteller',
      'f-wz-nummer': 'innenleben.wasserzaehler.zaehlernummer',
      'f-wz-stand': 'innenleben.wasserzaehler.zaehlerstand',
      'f-wz-prodj': 'innenleben.wasserzaehler.produktionsjahr',
      'f-wz-geeicht': 'innenleben.wasserzaehler.geeichtBis',
      'f-wz-neue-nr': 'innenleben.wasserzaehler.neueNummer',
      'f-wz-neuer-stand': 'innenleben.wasserzaehler.neuerStand',
      'f-wz-neues-geeicht': 'innenleben.wasserzaehler.neuesGeeichtBis',
      'f-sch-hersteller': 'innenleben.schlauchleitungen.hersteller'
    };
    case 8: return {};
    case 9: return {
      'f-abn-bemerkungen': 'abnahme.bemerkungen',
      'f-abn-datum': 'abnahme.datum',
      'f-abn-mitarbeiter': 'abnahme.eweMitarbeiter',
      'f-abn-vorort': 'abnahme.abnahmeVorOrt'
    };
    default: return {};
  }
}

function restoreStepData() {
  if (!currentWartung) return;
  const content = document.getElementById('app-content');
  if (!content) return;

  const inputMappings = getStepInputMappings(currentStep);
  for (const [id, path] of Object.entries(inputMappings)) {
    const el = document.getElementById(id);
    if (el) {
      const val = getNestedValue(currentWartung, path);
      if (el.type === 'checkbox') {
        el.checked = !!val;
      } else {
        el.value = val || '';
      }
    }
  }

  // Restore option buttons (single + multi)
  content.querySelectorAll('.option-grid[data-field-group]').forEach(grid => {
    const fieldPath = grid.getAttribute('data-field-group');
    const isMulti = grid.getAttribute('data-multi') === 'true';
    const savedVal = getNestedValue(currentWartung, fieldPath);

    if (isMulti && Array.isArray(savedVal)) {
      grid.querySelectorAll('.option-btn').forEach(btn => {
        btn.classList.remove('selected');
        if (savedVal.includes(btn.getAttribute('data-value'))) {
          btn.classList.add('selected');
          // Show sonstiges input if needed
          if (btn.getAttribute('data-value') === 'sonstiges') {
            const wrap = document.getElementById('sonstiges-' + fieldPath.replace(/\./g,'-'));
            if (wrap) wrap.style.display = 'block';
          }
        }
      });
      // Restore sonstiges text
      const sonstigesPath = fieldPath.replace(/\.aktion$/, '.aktionSonstiges');
      const sonstigesVal = getNestedValue(currentWartung, sonstigesPath);
      const sonstigesInput = document.getElementById('f-sonstiges-' + fieldPath.replace(/\./g,'-'));
      if (sonstigesInput && sonstigesVal) sonstigesInput.value = sonstigesVal;
    } else if (savedVal && !Array.isArray(savedVal)) {
      grid.querySelectorAll('.option-btn').forEach(btn => {
        btn.classList.remove('selected','selected-danger','selected-warning','selected-success');
        if (btn.getAttribute('data-value') === savedVal) {
          btn.classList.add('selected');
        }
      });
    }
  });

  // Restore step-specific checkboxes
  if (currentStep === 8) {
    restoreStep9Checkboxes();
  }

  // Restore istAuftraggeber conditional display
  if (currentStep === 1) {
    updateAuftraggeberVisibility();
  }

  // Restore gebaeude conditional fields
  if (currentStep === 2) {
    updateGebaeudeConditionals();
  }
}

function restoreStep9Checkboxes() {
  const groups = {
    'schachtumrandung': ['freilegen','demontieren','reinigen','wieder-installieren','neu-installieren'],
    'protectorring': ['freilegen','demontieren','reinigen','wieder-installieren','neu-installieren'],
    'verlaengerungAlt': ['freilegen','demontieren','wieder-installieren','neu-installieren','fetten','boden-anpassen'],
    'verlaengerungTeleripp': ['freilegen','demontieren','wieder-installieren','neu-installieren','fetten','teleripp-niveau'],
    'verlaengerungFixripp': ['freilegen','demontieren','wieder-installieren','kuerzen-anpassen','boden-anpassen'],
    'erdoberflaeche': ['anpassen','wiederherstellen']
  };
  for (const [key, vals] of Object.entries(groups)) {
    const saved = currentWartung.begleitarbeiten[key] || [];
    vals.forEach(v => {
      const cb = document.getElementById(`cb-${key}-${v}`);
      if (cb) cb.checked = saved.includes(v);
    });
  }
  const cbFix = document.getElementById('cb-fixierbandKleben');
  if (cbFix) cbFix.checked = !!currentWartung.begleitarbeiten.fixierbandKleben;
  const cbDeckel = document.getElementById('cb-deckelSetzen');
  if (cbDeckel) cbDeckel.checked = !!currentWartung.begleitarbeiten.deckelSetzen;

  // Restore part quantities
  document.querySelectorAll('.part-qty-input').forEach(inp => {
    const nr = inp.getAttribute('data-artnr');
    inp.value = currentWartung.ersatzteile[nr] || 0;
  });
}

function updateAuftraggeberVisibility() {
  const val = currentWartung.ansprechpartner.istAuftraggeber;
  const div = document.getElementById('auftraggeber-block');
  if (div) div.style.display = (val === false || val === 'nein') ? 'block' : 'none';
}

function updateGebaeudeConditionals() {
  const typ = currentWartung.gebaeude.typ;
  const gew = document.getElementById('gewerbe-block');
  const sen = document.getElementById('sensibel-block');
  const inf = document.getElementById('informiert-block');
  if (gew) gew.style.display = (typ === 'gewerbe') ? 'block' : 'none';
  if (sen) sen.style.display = (typ === 'sensibel') ? 'block' : 'none';
  if (inf) inf.style.display = (currentWartung.gebaeude.bewohnerInformiert === 'ja') ? 'block' : 'none';
}

// ============ STEP 1: EINSATZORT ============
function renderStep1_Einsatzort() {
  return `<div class="step active">
    <h2 class="step-title"><i class="bi bi-geo-alt"></i> Einsatzort</h2>
    <div class="step-hint"><i class="bi bi-exclamation-triangle"></i> Fahrzeug und Laufwege sichern! Arbeitsstelle Schacht sichern!</div>

    ${renderTextField('f-wartungsnr','Wartungs-Nr.',currentWartung.id,'','true')}
    ${renderTextField('f-eo-name','Name',currentWartung.einsatzort.name,'Name des Kunden',true)}
    ${renderTextField('f-eo-anschrift','Anschrift',currentWartung.einsatzort.anschrift,'Strasse, PLZ Ort',true)}
    ${renderDateField('f-eo-datum','Datum',currentWartung.einsatzort.datum,true)}

    <div class="field-group" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
      <div>
        <label>Wartungsbeginn</label>
        <input class="field-input" type="time" id="f-eo-beginn" value="${escHtml(currentWartung.einsatzort.wartungsBeginn||'')}">
      </div>
      <div>
        <label>Wartungsende</label>
        <input class="field-input" type="time" id="f-eo-ende" value="${escHtml(currentWartung.einsatzort.wartungsEnde||'')}">
      </div>
    </div>

    <div class="section-header">Schachtmodell</div>
    <div class="field-group">
      <div class="option-grid cols-3" data-field-group="einsatzort.schachtmodell">
        <button class="option-btn option-btn-img" data-field="einsatzort.schachtmodell" data-value="az" onclick="selectOption(this)">
          <img src="images/schacht-az.jpeg" alt="az">AZ-Schacht<br>1977-1990
        </button>
        <button class="option-btn option-btn-img" data-field="einsatzort.schachtmodell" data-value="pe80" onclick="selectOption(this)">
          <img src="images/schacht-pe80.jpeg" alt="pe80">PE 80 d400<br>1990-1993
        </button>
        <button class="option-btn option-btn-img" data-field="einsatzort.schachtmodell" data-value="blau" onclick="selectOption(this)">
          <img src="images/schacht-blau.jpeg" alt="blau">Blauer Schacht<br>1993-1998
        </button>
        <button class="option-btn option-btn-img" data-field="einsatzort.schachtmodell" data-value="alt-schwarz" onclick="selectOption(this)">
          <img src="images/schacht-alt-schwarz.jpeg" alt="alt-schwarz">Bj. 1998-2010<br>Kugelgelenke
        </button>
        <button class="option-btn option-btn-img" data-field="einsatzort.schachtmodell" data-value="dreh" onclick="selectOption(this)">
          <img src="images/schacht-dreh.jpeg" alt="dreh">ab 2010<br>Drehgelenk
        </button>
        <button class="option-btn option-btn-img" data-field="einsatzort.schachtmodell" data-value="teleskop" onclick="selectOption(this)">
          <img src="images/schacht-teleskop.jpeg" alt="teleskop">Teleskop<br>ab 2010
        </button>
        <button class="option-btn option-btn-img" data-field="einsatzort.schachtmodell" data-value="flexo-alt" onclick="selectOption(this)">
          <img src="images/flexoripp-alt.png" alt="flexo-alt">Flexoripp<br>2017-10/2020
        </button>
        <button class="option-btn option-btn-img" data-field="einsatzort.schachtmodell" data-value="flexo-neu" onclick="selectOption(this)">
          <img src="images/flexoripp-neu.jpg" alt="flexo-neu">Flexoripp<br>ab 10/2020
        </button>
        <button class="option-btn option-btn-img" data-field="einsatzort.schachtmodell" data-value="alt-blau" onclick="selectOption(this)">
          <img src="images/schacht-alt-blau.png" alt="alt-blau">Bj. 2021 weiss<br>DIBt / Kugelgelenk
        </button>
        <button class="option-btn option-btn-img" data-field="einsatzort.schachtmodell" data-value="megaripp" onclick="selectOption(this)">
          <img src="images/megaripp.png" alt="megaripp">Megaripp
        </button>
      </div>
    </div>

    ${renderTextField('f-eo-auftragsnr','EWE-Auftragsnummer (falls vorhanden)',currentWartung.einsatzort.eweAuftragsnummer,'',false)}

    <div class="section-header">Rohrdeckung</div>
    ${renderOptions('einsatzort.rohrdeckung',[
      {value:'0.75',label:'0,75 m'},{value:'1.00',label:'1,00 m'},{value:'1.25',label:'1,25 m'},
      {value:'1.50',label:'1,50 m'},{value:'1.75',label:'1,75 m'},{value:'2.00',label:'2,00 m'},
      {value:'teleskop',label:'Teleskop 1,20-1,70 m'}
    ])}
    <p class="field-hint" style="margin-top:4px;">Die Rohrdeckung ist etwa 12,5 cm geringer als das Innenmass vom Schachtrand bis zum Schachtboden.</p>

    <div class="section-header">Baugruppen</div>
    <div class="field-group">
      <label>Eingangsbaugruppe</label>
      ${renderOptions('einsatzort.eingangsBaugruppe',[
        {value:'kugelhahn',label:'Kugelhahn'},{value:'schraeg',label:'Schraeg\u00ADsitzventil'}
      ],'cols-2')}
    </div>
    <div class="field-group">
      <label>Ausgangsbaugruppe</label>
      ${renderOptions('einsatzort.ausgangsBaugruppe',[
        {value:'kugelhahn',label:'Kugelhahn'},{value:'ksr',label:'KSR-Ventil'},
        {value:'kugelhahn-kmr',label:'Kugelhahn/KMR'},{value:'schraeg-kmr',label:'Schraeg\u00ADsitz/KMR'},
        {value:'schraeg',label:'Schraeg\u00ADsitz'},{value:'dm-ksr',label:'Druck\u00ADminderer-KSR'},
        {value:'dm-kh',label:'Druck\u00ADminderer-KH'},{value:'dm-schraeg',label:'Druck\u00ADminderer-Schraeg\u00ADsitz'}
      ])}
    </div>

    <div class="section-header">Groesse Wasserzaehler</div>
    ${renderOptions('einsatzort.groesseWasserzaehler',[
      {value:'q3-4',label:'Q3 4 (Qn 2,5)'},{value:'q3-10',label:'Q3 10 (QN 6)'},
      {value:'q3-16',label:'Q3 16 (QN 10)'},{value:'doppel',label:'Doppelanlage'},
      {value:'megaripp',label:'Megaripp'},{value:'q3-10-ue',label:'Q3 10 mit UE 1 1/2"'}
    ])}
  </div>`;
}

// ============ STEP 2: ANSPRECHPARTNER ============
function renderStep2_Ansprechpartner() {
  const ap = currentWartung.ansprechpartner;
  const agHidden = (ap.istAuftraggeber === false || ap.istAuftraggeber === 'nein') ? '' : 'display:none;';
  return `<div class="step active">
    <h2 class="step-title"><i class="bi bi-person"></i> Ansprechpartner</h2>

    ${renderTextField('f-ap-name','Name',ap.name,'Vor- und Nachname',true)}
    ${renderTextField('f-ap-anschrift','Anschrift',ap.anschrift,'Strasse, PLZ Ort',true)}
    ${renderTextField('f-ap-mobil','Mobilfunknummer',ap.mobil,'',false)}
    ${renderTextField('f-ap-email','E-Mail',ap.email,'',false)}

    <div class="field-group">
      <label>Funktion</label>
      ${renderOptions('ansprechpartner.funktion',[
        {value:'eigentuemer',label:'Eigentuemer'},{value:'mieter',label:'Mieter'},
        {value:'hausmeister',label:'Hausmeister'},{value:'sonstiges',label:'Sonstiges'}
      ],'cols-2')}
    </div>

    <div class="field-group">
      <label>Ansprechpartner = Auftraggeber?</label>
      <div class="option-grid cols-2" data-field-group="ansprechpartner.istAuftraggeber">
        <button type="button" class="option-btn" data-field="ansprechpartner.istAuftraggeber" data-value="ja"
          onclick="selectOption(this);document.getElementById('auftraggeber-block').style.display='none';currentWartung.ansprechpartner.istAuftraggeber=true;">Ja</button>
        <button type="button" class="option-btn" data-field="ansprechpartner.istAuftraggeber" data-value="nein"
          onclick="selectOption(this);document.getElementById('auftraggeber-block').style.display='block';currentWartung.ansprechpartner.istAuftraggeber=false;">Nein</button>
      </div>
    </div>

    <div id="auftraggeber-block" style="${agHidden}">
      <div class="section-header">Auftraggeber</div>
      ${renderTextField('f-ag-name','Name Auftraggeber',ap.auftraggeber.name,'',false)}
      ${renderTextField('f-ag-anschrift','Anschrift Auftraggeber',ap.auftraggeber.anschrift,'',false)}
      ${renderTextField('f-ag-mobil','Mobilfunknummer Auftraggeber',ap.auftraggeber.mobil,'',false)}
      ${renderTextField('f-ag-email','E-Mail Auftraggeber',ap.auftraggeber.email,'',false)}
    </div>
  </div>`;
}

// ============ STEP 3: GEBAEUDE ============
function renderStep3_Gebaeude() {
  const geb = currentWartung.gebaeude;
  const gewHidden = geb.typ === 'gewerbe' ? '' : 'display:none;';
  const senHidden = geb.typ === 'sensibel' ? '' : 'display:none;';
  const infHidden = geb.bewohnerInformiert === 'ja' ? '' : 'display:none;';
  return `<div class="step active">
    <h2 class="step-title"><i class="bi bi-building"></i> Gebaeude</h2>

    <div class="field-group">
      <label>Gebaeudetyp</label>
      <div class="option-grid cols-2" data-field-group="gebaeude.typ">
        <button type="button" class="option-btn" data-field="gebaeude.typ" data-value="efh"
          onclick="selectOption(this);currentWartung.gebaeude.typ='efh';updateGebaeudeConditionals();">Einfamilienhaus</button>
        <button type="button" class="option-btn" data-field="gebaeude.typ" data-value="mfh"
          onclick="selectOption(this);currentWartung.gebaeude.typ='mfh';updateGebaeudeConditionals();">Mehrfamilienhaus</button>
        <button type="button" class="option-btn" data-field="gebaeude.typ" data-value="gewerbe"
          onclick="selectOption(this);currentWartung.gebaeude.typ='gewerbe';updateGebaeudeConditionals();">Gewerbe</button>
        <button type="button" class="option-btn" data-field="gebaeude.typ" data-value="sensibel"
          onclick="selectOption(this);currentWartung.gebaeude.typ='sensibel';updateGebaeudeConditionals();">Sensible Einrichtung</button>
      </div>
    </div>

    <div id="gewerbe-block" style="${gewHidden}">
      ${renderTextField('f-geb-gewerbe-art','Art des Gewerbes',geb.gewerbeArt,'',false)}
    </div>
    <div id="sensibel-block" style="${senHidden}">
      ${renderTextField('f-geb-sensibel-art','Art der Einrichtung',geb.sensibleArt,'',false)}
    </div>

    <div class="field-group">
      <label>Bewohner informiert?</label>
      <div class="option-grid cols-2" data-field-group="gebaeude.bewohnerInformiert">
        <button type="button" class="option-btn" data-field="gebaeude.bewohnerInformiert" data-value="ja"
          onclick="selectOption(this);currentWartung.gebaeude.bewohnerInformiert='ja';updateGebaeudeConditionals();">Ja</button>
        <button type="button" class="option-btn" data-field="gebaeude.bewohnerInformiert" data-value="nein"
          onclick="selectOption(this);currentWartung.gebaeude.bewohnerInformiert='nein';updateGebaeudeConditionals();">Nein</button>
      </div>
    </div>

    <div id="informiert-block" style="${infHidden}">
      <div class="field-group">
        <label>Durch wen informiert?</label>
        ${renderOptions('gebaeude.informiertDurch',[
          {value:'ewe',label:'EWE'},{value:'versorger',label:'Versorger'}
        ],'cols-2')}
      </div>
    </div>
  </div>`;
}

// ============ STEP 4: WASSERVERSORGER ============
function renderStep4_Wasserversorger() {
  const wv = currentWartung.wasserversorger;
  return `<div class="step active">
    <h2 class="step-title"><i class="bi bi-droplet"></i> Wasserversorger</h2>

    ${renderTextField('f-wv-name','Name Wasserversorger',wv.name,'',false)}
    ${renderTextField('f-wv-ansp','Ansprechpartner',wv.ansprechpartner,'',false)}
    ${renderTextField('f-wv-mobil','Mobilfunknummer',wv.mobil,'',false)}

    <div class="field-group">
      <label>Genehmigung noetig?</label>
      ${renderOptions('wasserversorger.genehmigungNoetig',[
        {value:'ja',label:'Ja'},{value:'nein',label:'Nein'}
      ],'cols-2')}
    </div>

    ${renderTextField('f-wv-kontaktdaten','Versand Kontaktdaten',wv.kontaktdaten,'',false)}
    ${renderTextField('f-wv-stoerung','Stoerungsfall / Notdienstkontakt',wv.stoerungsKontakt,'',false)}

    <div class="field-group">
      <label>Genehmigung Anbohrarmatur schliessen?</label>
      ${renderOptions('wasserversorger.anbohrGenehmigung',[
        {value:'ja',label:'Ja'},{value:'nein',label:'Nein'}
      ],'cols-2')}
    </div>
    ${renderTextField('f-wv-anbohrdurch','Genehmigt durch',wv.anbohrGenehmigtDurch,'',false)}
    ${renderTextField('f-wv-anbohrakt','Massnahme',wv.anbohrMassnahme,'',false)}

    <div class="field-group">
      <label>Uebergabegrenze</label>
      ${renderOptions('wasserversorger.uebergabegrenze',[
        {value:'eingang',label:'Schachteingang'},
        {value:'ventil1',label:'Hinter 1. Absperrventil'},
        {value:'ventil2',label:'Hinter 2. Absperrventil'},
        {value:'ausgang',label:'Schachtausgang'},
        {value:'sonstiges',label:'Sonstiges'}
      ])}
    </div>
  </div>`;
}

// ============ STEP 5: LAGE & ZUGANG ============
function renderStep5_LageZugang() {
  const lage = currentWartung.lage;
  return `<div class="step active">
    <h2 class="step-title"><i class="bi bi-map"></i> Lage & Zugang</h2>

    <div class="section-header">LAGEPLAN, EINBAUORT, SITUATION</div>
    <div class="field-group">
      <button class="btn btn-secondary" type="button" onclick="takePhoto('lageplan')">
        <i class="bi bi-camera"></i> Fotos Lageplan erstellen
      </button>
      <div class="photo-grid" id="photos-lageplan"></div>
    </div>

    <div class="field-group">
      <label>Position im Grundstueck</label>
      ${renderOptions('lage.position',[
        {value:'einfahrt',label:'Einfahrt'},{value:'vorgarten',label:'Vorgarten'},
        {value:'gehweg',label:'Gehweg'},{value:'fahrspur',label:'In der Fahrspur'},
        {value:'fahrbahn',label:'Fahrbahn'},{value:'sonstiges',label:'Sonstiges'}
      ])}
    </div>
    ${renderTextField('f-lage-sonstiges','Position (Sonstiges)',lage.positionSonstiges,'',false)}

    <div class="section-header">Fragen zur Zugaenglichkeit</div>

    <div class="field-group">
      <label>Zugaenglichkeit sichergestellt?</label>
      ${renderOptions('lage.zugaenglich',[{value:'ja',label:'Ja'},{value:'nein',label:'Nein'}],'cols-2')}
    </div>
    <div class="field-group">
      <label>Zugaenglichkeit sichergestellt durch:</label>
      ${renderOptions('lage.zugaenglichDurch',[{value:'ewe',label:'EWE'},{value:'versorger',label:'Versorger'}],'cols-2')}
    </div>

    <div class="field-group">
      <label>Gruenflaechen sichern?</label>
      ${renderOptions('lage.gruenflaechenSichern',[{value:'ja',label:'Ja'},{value:'nein',label:'Nein'}],'cols-2')}
    </div>
    <div class="field-group">
      <label>Gruenflaechen sichern durch:</label>
      ${renderOptions('lage.gruenflaechenDurch',[
        {value:'anwohner',label:'Anwohner'},{value:'betreiber',label:'Betreiber'},
        {value:'versorger',label:'Versorger'},{value:'ewe',label:'EWE'}
      ],'cols-2')}
    </div>

    <div class="field-group">
      <label>Parkmoeglichkeit vorhanden?</label>
      ${renderOptions('lage.parkmoeglichkeit',[{value:'ja',label:'Ja'},{value:'nein',label:'Nein'}],'cols-2')}
    </div>
    <div class="field-group">
      <label>Parkmoeglichkeit gewaehrleistet durch:</label>
      ${renderOptions('lage.parkDurch',[{value:'versorger',label:'Versorger'},{value:'ewe',label:'EWE'}],'cols-2')}
    </div>

    <div class="field-group">
      <label>Verkehrssicherung noetig?</label>
      ${renderOptions('lage.verkehrssicherung',[{value:'ja',label:'Ja'},{value:'nein',label:'Nein'}],'cols-2')}
    </div>
  </div>`;
}

// ============ STEP 6: RECHNUNGSLEGUNG ============
function renderStep6_Rechnung() {
  const r = currentWartung.rechnung;
  return `<div class="step active">
    <h2 class="step-title"><i class="bi bi-receipt"></i> Rechnungslegung</h2>

    <div class="section-header">RECHNUNGSLEGUNG VOR DER UEBERGABEGRENZE</div>
    <div class="field-group">
      <label>Kontakt</label>
      <div class="option-grid cols-2" data-field-group="rechnung.vorUebergabe.kontakt">
        <button type="button" class="option-btn" data-field="rechnung.vorUebergabe.kontakt" data-value="wasserversorger" onclick="selectOption(this)">Wasserversorger</button>
        <button type="button" class="option-btn" data-field="rechnung.vorUebergabe.kontakt" data-value="sonstiges" onclick="selectOption(this)">Sonstiges</button>
      </div>
    </div>
    ${renderTextField('f-rech-vor-name','Name',r.vorUebergabe.name,'',false)}
    ${renderTextField('f-rech-vor-anschrift','Anschrift',r.vorUebergabe.anschrift,'',false)}
    ${renderTextField('f-rech-vor-mobil','Mobilfunknummer',r.vorUebergabe.mobil,'',false)}
    ${renderTextField('f-rech-vor-freigabe','Freigabe bis EUR',r.vorUebergabe.freigabeBis,'',false)}

    <div class="section-header">RECHNUNGSLEGUNG NACH DER UEBERGABEGRENZE</div>
    <div class="field-group">
      <label>Kontakt</label>
      <div class="option-grid cols-2" data-field-group="rechnung.nachUebergabe.kontakt">
        <button type="button" class="option-btn" data-field="rechnung.nachUebergabe.kontakt" data-value="eigentuemer" onclick="selectOption(this)">Eigentuemer/Verwaltung</button>
        <button type="button" class="option-btn" data-field="rechnung.nachUebergabe.kontakt" data-value="sonstiges" onclick="selectOption(this)">Sonstiges</button>
      </div>
    </div>
    ${renderTextField('f-rech-nach-name','Name',r.nachUebergabe.name,'',false)}
    ${renderTextField('f-rech-nach-anschrift','Anschrift',r.nachUebergabe.anschrift,'',false)}
    ${renderTextField('f-rech-nach-mobil','Mobilfunknummer',r.nachUebergabe.mobil,'',false)}
    ${renderTextField('f-rech-nach-freigabe','Freigabe bis EUR',r.nachUebergabe.freigabeBis,'',false)}
  </div>`;
}

// ============ STEP 7: SCHACHTINSPEKTION ============
function renderStep7_Inspektion() {
  let html = `<div class="step active">
    <h2 class="step-title"><i class="bi bi-search"></i> Schachtinspektion</h2>
    <div class="step-hint"><i class="bi bi-camera"></i> Bitte Fotos erstellen!!!</div>

    <div class="section-header">Deckel-Typ</div>
    <div class="field-group">
      <div class="option-grid cols-3" data-field-group="inspektion.deckelTyp">
        <button class="option-btn option-btn-img" data-field="inspektion.deckelTyp" data-value="a15" onclick="selectOption(this)">
          <img src="images/deckel-a15.png" alt="A15">A15
        </button>
        <button class="option-btn option-btn-img" data-field="inspektion.deckelTyp" data-value="b125" onclick="selectOption(this)">
          <img src="images/deckel-b125.png" alt="B125">B125
        </button>
        <button class="option-btn option-btn-img" data-field="inspektion.deckelTyp" data-value="haube" onclick="selectOption(this)">
          <img src="images/deckel-haube.png" alt="Haube">Haube
        </button>
        <button class="option-btn option-btn-img" data-field="inspektion.deckelTyp" data-value="zweiRiegel" onclick="selectOption(this)">
          <img src="images/deckel-zweirigel.jpeg" alt="zwei Riegel">Zwei Riegel
        </button>
        <button class="option-btn option-btn-img" data-field="inspektion.deckelTyp" data-value="haken" onclick="selectOption(this)">
          <img src="images/deckel-haken.png" alt="Haken">Haken
        </button>
        <button class="option-btn option-btn-img" data-field="inspektion.deckelTyp" data-value="megaripp" onclick="selectOption(this)">
          <img src="images/deckel-megaripp.jpg" alt="Megaripp">Megaripp
        </button>
      </div>
    </div>

    <div class="section-header">Inspektion - Deckel & Abdeckung</div>`;

  // IMMER anzeigen
  html += renderInspectionCard('Einbauhoehe Deckel','inspektion.einbauhoeheDeckel',
    [{value:'in-ordnung',label:'In Ordnung'},{value:'nicht-ok',label:'Nicht in Ordnung'}],
    [{value:'erhoehen',label:'Erhoehen'},{value:'nicht-erhoehbar',label:'Kann nicht erhoeht werden'},{value:'kuerzen',label:'Kuerzen'}]);

  html += renderInspectionCard('Deckel Zustand allgemein','inspektion.deckelZustand',
    [{value:'verschmutzt',label:'Verschmutzt'},{value:'beschaedigt',label:'Beschaedigt'}],
    [{value:'reinigen',label:'Reinigen'},{value:'reinigen-nm',label:'Reinigen nicht moeglich'},
     {value:'austausch',label:'Austausch'},{value:'austausch-nm',label:'Austausch nicht moeglich'},{value:'loecher-reinigen',label:'Loecher reinigen'}]);

  html += renderInspectionCard('Verriegelung','inspektion.verriegelung',
    [{value:'in-ordnung',label:'In Ordnung'},{value:'verbogen',label:'Verbogen'},{value:'beschaedigt',label:'Beschaedigt'}],
    [{value:'austausch',label:'Austausch'},{value:'reinigen',label:'Reinigen'},{value:'austausch-nm',label:'Austausch nicht moeglich'}]);

  // Nur bei Alt-Modellen (nicht Flexo, nicht Megaripp)
  if (!isFlexo() && !isMegaripp()) {
    html += renderInspectionCard('Gussumrandung B125 (bis 2017)','inspektion.gussumrandung',
      [{value:'verschmutzt',label:'Verschmutzt'},{value:'beschaedigt',label:'Beschaedigt'}],
      [{value:'reinigen',label:'Reinigen'},{value:'reinigen-nm',label:'Reinigen nicht moeglich'},
       {value:'austausch',label:'Austausch'},{value:'austausch-nm',label:'Austausch nicht moeglich'}]);

    html += renderInspectionCard('Dichtung Schaumband','inspektion.dichtungSchaumband',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'beschaedigt',label:'Beschaedigt'}],
      [{value:'reinigen',label:'Reinigen'},{value:'austausch-nm',label:'Austausch nicht moeglich'}]);

    html += renderInspectionCard('Dichtung Alt (bis 2017)','inspektion.dichtungAlt',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'beschaedigt',label:'Beschaedigt'}],
      [{value:'reinigen',label:'Reinigen'},{value:'austausch',label:'Austausch'},{value:'austausch-nm',label:'Austausch nicht moeglich'}]);
  }

  // Nur bei Flexo
  if (isFlexo()) {
    html += renderInspectionCard('Rahmen Flexo-Abdeckung','inspektion.rahmenFlexo',
      [{value:'verschmutzt',label:'Verschmutzt'},{value:'beschaedigt',label:'Beschaedigt'}],
      [{value:'reinigen',label:'Reinigen'},{value:'reinigen-nm',label:'Reinigen n.m.'},
       {value:'austausch',label:'Austausch'},{value:'austausch-nm',label:'Austausch n.m.'}]);

    html += renderInspectionCard('Rundschnur Flexo (bis 10/2020)','inspektion.rundschnurFlexo',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'beschaedigt',label:'Beschaedigt'}],
      [{value:'reinigen',label:'Reinigen'},{value:'austausch',label:'Austausch'},
       {value:'nachkleben',label:'Nachkleben'},{value:'austausch-nm',label:'Austausch n.m.'}]);

    html += renderInspectionCard('Profildichtung Flexo (ab 10/2020)','inspektion.profildichtungFlexo',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'beschaedigt',label:'Beschaedigt'}],
      [{value:'reinigen',label:'Reinigen'},{value:'austausch',label:'Austausch'},
       {value:'nachkleben',label:'Nachkleben'},{value:'austausch-nm',label:'Austausch n.m.'}]);

    html += renderInspectionCard('Rahmendichtung Flexo','inspektion.rahmendichtungFlexo',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'beschaedigt',label:'Beschaedigt'}],
      [{value:'austausch',label:'Austausch'},{value:'austausch-nm',label:'Austausch nicht moeglich'}]);

    html += renderInspectionCard('Isolierdeckel Flexo','inspektion.isolierdeckelFlexo',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'beschaedigt',label:'Beschaedigt'}],
      [{value:'reinigen',label:'Reinigen'},{value:'neu-installiert',label:'Neu installiert'},{value:'austausch-nm',label:'Austausch n.m.'}]);

    html += renderInspectionCard('Hebeleinen FLEXO','inspektion.hebeleinenFlexo',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'beschaedigt',label:'Beschaedigt'}],
      [{value:'reinigen',label:'Reinigen'},{value:'neu-installiert',label:'Neu installiert'},{value:'austausch-nm',label:'Austausch n.m.'}]);

    html += renderInspectionCard('Schrauben Flexo','inspektion.schraubenFlexo',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'fehlen',label:'Fehlen'},{value:'beschaedigt',label:'Beschaedigt'}],
      [{value:'reinigen',label:'Reinigen'},{value:'austausch',label:'Austausch'},
       {value:'austausch-nm',label:'Austausch n.m.'},{value:'loecher-verstopft',label:'Loecher verstopft'}]);

    html += renderInspectionCard('Stehbolzen Flexo','inspektion.stehbolzenFlexo',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'fehlen',label:'Fehlen'},
       {value:'beschaedigt',label:'Beschaedigt'},{value:'mutter-weg',label:'Mutter weg'}],
      [{value:'austausch',label:'Austausch'},{value:'austausch-nm',label:'Austausch n.m.'},{value:'loecher-verstopft',label:'Loecher verstopft'}]);
  }

  // IMMER anzeigen (Fortsetzung)
  html += `<div class="inspection-card">
    <div class="inspection-card-title">
      <span>Protectorring</span>
      <button class="photo-btn" type="button" onclick="takePhoto('inspektion.protectorring')">
        <i class="bi bi-camera"></i> Foto
      </button>
    </div>
    <div class="photo-grid" id="photos-inspektion.protectorring"></div>
    <div class="zustand-label">Aktion Installation:</div>
    ${renderOptions('inspektion.protectorring.aktion',[
      {value:'installiert',label:'Installiert'},{value:'bereits-vorhanden',label:'Bereits vorhanden'},
      {value:'nicht-moeglich',label:'Nicht moeglich'}
    ])}
    <div class="zustand-label">Entwaesserungsoeffnungen:</div>
    ${renderOptions('inspektion.protectorring.entwOption',[
      {value:'offen',label:'Offen / vorhanden'},{value:'verstopft',label:'Verstopft'}
    ],'cols-2')}
    <div class="aktion-label">Aktion Entwaesserung:</div>
    ${renderOptions('inspektion.protectorring.entwAktion',[
      {value:'gereinigt',label:'Gereinigt'},{value:'reinigen-nm',label:'Reinigen nicht moeglich'}
    ],'cols-2')}
  </div>`;

  html += renderInspectionCard('Isolierkissen','inspektion.isolierkissen',
    [{value:'beschaedigt',label:'Beschaedigt'},{value:'nicht-vorhanden',label:'Nicht vorhanden'}],
    [{value:'reinigen',label:'Reinigen'},{value:'neu-installiert',label:'Neu installiert'},
     {value:'kein-ersatz',label:'Auf Wunsch kein Ersatz'},{value:'austausch-nm',label:'Austausch n.m.'}]);

  html += renderInspectionCard('Zwischendeckel','inspektion.zwischendeckel',
    [{value:'neu-installiert',label:'Neu installiert'},{value:'dicht',label:'Dicht'},{value:'undicht',label:'Undicht'}],
    [{value:'reinigen',label:'Reinigen'},{value:'austausch',label:'Austausch'},{value:'austausch-nm',label:'Austausch n.m.'}]);

  html += `<div class="inspection-card">
    <div class="inspection-card-title"><span>Deckelzustand nach Wartung</span></div>
    <div class="zustand-label">Status:</div>
    ${renderOptions('inspektion.deckelNachWartung',[
      {value:'schutzkappen',label:'Neue Schutzkappen'},{value:'verschlossen',label:'Verschlossen'},
      {value:'erneuert',label:'Wurde erneuert'},{value:'nicht-verschlossen',label:'Auf Kundenwunsch nicht verschlossen'}
    ])}
  </div>`;

  html += renderInspectionCard('Schachtkoerper allgemein','inspektion.schachtkoerper',
    [{value:'in-ordnung',label:'In Ordnung'},{value:'nicht-ok',label:'Nicht in Ordnung'},{value:'verformt',label:'Verformt'}],
    [{value:'kuerzen',label:'Kuerzen'},{value:'verlaengerung',label:'Verlaengerung installieren'},
     {value:'ersetzen',label:'Komplett ersetzen'},{value:'nutzbar',label:'Nutzbar'}]);

  if (isFlexo()) {
    html += renderInspectionCard('Schachtdurchfuehrung','inspektion.schachtdurchfuehrung',
      [{value:'undicht',label:'Undicht'}],
      [{value:'freilegen',label:'Schacht freilegen'},{value:'austausch',label:'Austausch der Durchfuehrung'},
       {value:'spaeter',label:'Weitere Aktionen spaeter noetig'}]);
  }

  html += '</div>';
  return html;
}

// ============ STEP 8: INNENLEBEN ============
function renderStep8_Innenleben() {
  const inn = currentWartung.innenleben;
  const eo = currentWartung.einsatzort;
  return `<div class="step active">
    <h2 class="step-title"><i class="bi bi-layers"></i> Innenleben</h2>
    <div class="step-hint"><i class="bi bi-camera"></i> Bitte Fotos erstellen!!!</div>

    <div class="section-header">Innenleben - allgemein</div>

    ${renderInspectionCard('Schwitzwasser','innenleben.schwitzwasser',
      [{value:'ja',label:'Ja'},{value:'nein',label:'Nein'}],
      [{value:'auspumpen',label:'Auspumpen'},{value:'entfernen-nm',label:'Entfernen n.m.'},
       {value:'ursache-oben',label:'Ursache von oben'},{value:'undichtigkeit',label:'Undichtigkeit innen'},
       {value:'schlauchplatzer',label:'Schlauchplatzer'}])}

    ${renderInspectionCard('Wasser im Schacht','innenleben.wasserImSchacht',
      [{value:'ja',label:'Ja'},{value:'nein',label:'Nein'}],
      [{value:'auspumpen',label:'Auspumpen'},{value:'entfernen-nm',label:'Entfernen n.m.'},
       {value:'dennoch-nutzbar',label:'Dennoch nutzbar'},{value:'nicht-nutzbar',label:'Nicht mehr nutzbar'}])}

    <div class="inspection-card">
      <div class="inspection-card-title">
        <span>Fremdkoerper</span>
        <button class="photo-btn" type="button" onclick="takePhoto('innenleben.fremdkoerper')">
          <i class="bi bi-camera"></i> Foto
        </button>
      </div>
      <div class="photo-grid" id="photos-innenleben.fremdkoerper"></div>
      <div class="zustand-label">Vorhanden:</div>
      ${renderOptions('innenleben.fremdkoerper.vorhanden',[{value:'ja',label:'Ja'},{value:'nein',label:'Nein'}],'cols-2')}
      <div class="aktion-label">Aktion: <span style="font-weight:400;font-size:12px;color:var(--color-text-muted);">(Mehrfachauswahl)</span></div>
      ${renderMultiOptions('innenleben.fremdkoerper.aktion',[{value:'entfernen',label:'Entfernen'},{value:'entfernen-nm',label:'Entfernen n.m.'}])}
      <div class="field-group" style="margin-top:10px;">
        <label>Art des Fremdkoerpers</label>
        <input class="field-input" id="f-in-fremdkoerper-art" placeholder="Beschreibung" value="${escHtml(inn.fremdkoerper.art||'')}">
      </div>
    </div>

    <div class="inspection-card">
      <div class="inspection-card-title"><span>Auspumpen / Saugen</span></div>
      <div class="zustand-label">Erforderlich:</div>
      ${renderOptions('innenleben.auspumpen.noetig',[
        {value:'ja',label:'Ja'},{value:'nein',label:'Nein'},
        {value:'nicht-moeglich',label:'Nicht moeglich'},{value:'dennoch-nutzbar',label:'Dennoch nutzbar'}
      ],'cols-2')}
    </div>

    <div class="section-header">Innenleben - Einbauten</div>
    <div class="inspection-card">
      <div class="inspection-card-title"><span>Baugruppen (aus Schritt 1)</span></div>
      <div class="zustand-label">Eingangsbaugruppe:</div>
      ${renderOptions('innenleben.baugruppen.eingang',[
        {value:'kugelhahn',label:'Kugelhahn'},{value:'schraeg',label:'Schraeg\u00ADsitzventil'}
      ],'cols-2')}
      <div class="zustand-label">Ausgangsbaugruppe:</div>
      ${renderOptions('innenleben.baugruppen.ausgang',[
        {value:'kugelhahn',label:'Kugelhahn'},{value:'ksr',label:'KSR-Ventil'},
        {value:'kugelhahn-kmr',label:'Kugelhahn/KMR'},{value:'schraeg-kmr',label:'Schraeg\u00ADsitz/KMR'},
        {value:'schraeg',label:'Schraeg\u00ADsitz'},{value:'dm-ksr',label:'Druck\u00ADminderer-KSR'},
        {value:'dm-kh',label:'Druck\u00ADminderer-KH'},{value:'dm-schraeg',label:'Druck\u00ADminderer-Schraeg\u00ADsitz'}
      ])}
      <div class="zustand-label">Groesse Wasserzaehler:</div>
      ${renderOptions('innenleben.baugruppen.groesse',[
        {value:'q3-4',label:'Q3 4 (Qn 2,5)'},{value:'q3-10',label:'Q3 10 (QN 6)'},
        {value:'q3-16',label:'Q3 16 (QN 10)'},{value:'doppel',label:'Doppelanlage'},
        {value:'megaripp',label:'Megaripp'},{value:'q3-10-ue',label:'Q3 10 mit UE 1 1/2"'}
      ])}
    </div>

    ${renderInspectionCard('Boegen','innenleben.boegen',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'nicht-ok',label:'Nicht in Ordnung'}],
      [{value:'reinigen',label:'Reinigen'},{value:'reinigen-nm',label:'Reinigen n.m.'},{value:'erneuern',label:'Komplett erneuern'}])}

    ${renderInspectionCard('Eingangsventil','innenleben.eingangsventil',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'nicht-ok',label:'Nicht in Ordnung'}],
      [{value:'reinigen',label:'Reinigen'},{value:'reinigen-nm',label:'Reinigen n.m.'},{value:'erneuern',label:'Komplett erneuern'}])}

    ${renderInspectionCard('Ausgangsventil','innenleben.ausgangsventil',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'nicht-ok',label:'Nicht in Ordnung'}],
      [{value:'reinigen',label:'Reinigen'},{value:'reinigen-nm',label:'Reinigen n.m.'},{value:'erneuern',label:'Komplett erneuern'}])}

    ${renderInspectionCard('Druckminderer','innenleben.druckminderer',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'nicht-ok',label:'Nicht in Ordnung'}],
      [{value:'reinigen',label:'Reinigen'},{value:'reinigen-nm',label:'Reinigen n.m.'},{value:'erneuern',label:'Komplett erneuern'}])}

    ${renderInspectionCard('KMR + Einsteck-RV','innenleben.kmrEinsteckRV',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'nicht-ok',label:'Nicht in Ordnung'}],
      [{value:'reinigen',label:'Reinigen'},{value:'reinigen-nm',label:'Reinigen n.m.'},{value:'erneuern',label:'Komplett erneuern'}])}

    ${renderInspectionCard('Sockel fuer Anlage','innenleben.sockelAnlage',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'nicht-ok',label:'Nicht in Ordnung'}],
      [{value:'reinigen',label:'Reinigen'},{value:'reinigen-nm',label:'Reinigen n.m.'},{value:'erneuern',label:'Komplett erneuern'}])}

    ${renderInspectionCard('WZ-Halterung / Buegel','innenleben.wzHalterung',
      [{value:'in-ordnung',label:'In Ordnung'},{value:'nicht-ok',label:'Nicht in Ordnung'}],
      [{value:'reinigen',label:'Reinigen'},{value:'reinigen-nm',label:'Reinigen n.m.'},{value:'erneuern',label:'Komplett erneuern'}])}

    <div class="section-header">Wasserzaehler</div>
    <div class="inspection-card">
      <div class="inspection-card-title">
        <span>Wasserzaehler Daten</span>
        <button class="photo-btn" type="button" onclick="takePhoto('wasserzaehler')">
          <i class="bi bi-camera"></i> Foto
        </button>
      </div>
      <div class="photo-grid" id="photos-wasserzaehler"></div>
      ${renderTextField('f-wz-hersteller','Hersteller / Fabrikat',inn.wasserzaehler.hersteller,'',false)}
      <div class="zustand-label">Zaehler Zustand:</div>
      ${renderOptions('innenleben.wasserzaehler.zustand',[
        {value:'in-ordnung',label:'In Ordnung'},{value:'nicht-ok',label:'Nicht in Ordnung'}
      ],'cols-2')}
      <div class="aktion-label">Aktion: <span style="font-weight:400;font-size:12px;color:var(--color-text-muted);">(Mehrfachauswahl)</span></div>
      ${renderMultiOptions('innenleben.wasserzaehler.aktion',[
        {value:'reinigen',label:'Reinigen'},{value:'reinigen-nm',label:'Reinigen n.m.'},
        {value:'erneuern',label:'Komplett erneuern'},
        {value:'funk',label:'Funk'}
      ])}
      ${renderTextField('f-wz-nummer','Zaehlernummer',inn.wasserzaehler.zaehlernummer,'',false)}
      ${renderNumberField('f-wz-stand','Zaehlerstand m\u00B3',inn.wasserzaehler.zaehlerstand,'')}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div>${renderTextField('f-wz-prodj','Produktionsjahr',inn.wasserzaehler.produktionsjahr,'',false)}</div>
        <div>${renderTextField('f-wz-geeicht','Geeicht bis',inn.wasserzaehler.geeichtBis,'',false)}</div>
      </div>
      <div class="zustand-label" style="margin-top:12px;">Bei Wechsel - neue Daten:</div>
      ${renderTextField('f-wz-neue-nr','Neue Zaehlernummer',inn.wasserzaehler.neueNummer,'',false)}
      ${renderTextField('f-wz-neues-geeicht','Neues Geeicht bis',inn.wasserzaehler.neuesGeeichtBis,'',false)}
      ${renderNumberField('f-wz-neuer-stand','Neuer Zaehlerstand m\u00B3',inn.wasserzaehler.neuerStand,'')}
    </div>

    <div class="section-header">Schlauchleitungen</div>
    <div class="inspection-card">
      <div class="inspection-card-title">
        <span>Schlauchleitungen</span>
        <button class="photo-btn" type="button" onclick="takePhoto('schlauchleitungen')">
          <i class="bi bi-camera"></i> Foto
        </button>
      </div>
      <div class="photo-grid" id="photos-schlauchleitungen"></div>
      ${renderTextField('f-sch-hersteller','Hersteller / Kennung / Gravur',inn.schlauchleitungen.hersteller,'',false)}
      <div class="zustand-label">Zustand:</div>
      ${renderOptions('innenleben.schlauchleitungen.zustand',[
        {value:'in-ordnung',label:'In Ordnung'},{value:'beschaedigt',label:'Beschaedigt'},{value:'korrodiert',label:'Korrodiert'}
      ])}
      <div class="aktion-label">Aktion: <span style="font-weight:400;font-size:12px;color:var(--color-text-muted);">(Mehrfachauswahl)</span></div>
      ${renderMultiOptions('innenleben.schlauchleitungen.aktion',[
        {value:'reinigen',label:'Reinigen'},{value:'reinigen-nm',label:'Reinigen n.m.'},
        {value:'presshuelse',label:'Presshuelse beschaedigt'},{value:'schachtdurchf',label:'Schachtdurchfuehrung undicht'},
        {value:'nylon',label:'Austausch gegen Nylon'},{value:'wellrohr',label:'Austausch gegen Wellrohrschlauch'},
        {value:'normal',label:'Austausch normal'}
      ])}
    </div>
  </div>`;
}

// ============ STEP 9: BEGLEITARBEITEN ============
function renderCheckboxRow(key, label, values) {
  return `<div class="inspection-card" style="margin-bottom:8px;">
    <div class="zustand-label" style="font-weight:700;color:var(--color-text);">${label}</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
      ${values.map(v => `<label style="display:flex;align-items:center;gap:4px;font-size:14px;cursor:pointer;">
        <input type="checkbox" id="cb-${key}-${v.id}" style="width:18px;height:18px;cursor:pointer;">
        ${v.label}
      </label>`).join('')}
    </div>
  </div>`;
}

function renderAltPartsTable() {
  const parts = [
    {nr:'0399301',name:'WZ-Schacht-Umrandung B125'},
    {nr:'0399829',name:'WZ-Schacht-Deckel'},
    {nr:'0399302',name:'Protektorring'},
    {nr:'0436013',name:'Protektorring-Schrauben (4x)'},
    {nr:'0399309',name:'Verlaengerung 70mm'},
    {nr:'0399310',name:'Verlaengerung 100mm'},
    {nr:'0399315',name:'Verlaengerung 150mm'},
    {nr:'0399975',name:'Aufsatz 250mm + Dichtung (0399974)'},
    {nr:'0399826',name:'Moosgummi Deckel-Dichtung EPDM'},
    {nr:'0399985',name:'Isolierverschluss'},
    {nr:'5046224',name:'Blindstopfen 24mm'},
    {nr:'0399809',name:'WZ-Schacht Schluessel SW13'},
    {nr:'3904191',name:'Ersatz-Verriegelungs-Set'},
    {nr:'395019',name:'WZ-Halterung 1" x 190mm'}
  ];
  return renderPartsTable(parts);
}

function renderFlexoPartsTable() {
  const parts = [
    {nr:'9002003',name:'Gleitmittel Tube 150g'},
    {nr:'0395026',name:'Schacht Schluessel Flexo SW15'},
    {nr:'0396009',name:'Kombischluessel SW15'},
    {nr:'0108942',name:'Kunststoff-Stopfen'},
    {nr:'0395005',name:'Isolierdeckel Flexoripp'},
    {nr:'0395062',name:'Rundschnur Deckel A15/B125 bis 10/2020'},
    {nr:'0395064',name:'Rechteck-Dichtung ab 10/2020'},
    {nr:'0395018',name:'Lippen-Rahmendichtung'},
    {nr:'0396003',name:'Zwischendeckel'},
    {nr:'0396008',name:'Teleripp'},
    {nr:'0396007',name:'Fixripp'},
    {nr:'0436451',name:'Schraube SW15'},
    {nr:'3903274',name:'Stehbolzen SW12/SW15'},
    {nr:'0395019',name:'WZ-Halterung 1" x 190mm'},
    {nr:'0395020',name:'WZ-Halterung 1 1/4" x 260mm'},
    {nr:'0395016',name:'Sockel Schachtanlage'},
    {nr:'3904180',name:'Reparatur-Hebegestaenge'},
    {nr:'0395021',name:'Hebeleine Laenge 1'},
    {nr:'0395022',name:'Hebeleine Laenge 2'},
    {nr:'0395023',name:'Hebeleine Laenge 3'},
    {nr:'0395024',name:'Hebeleine Laenge 4'},
    {nr:'0395025',name:'Hebeleine Laenge 5'}
  ];
  return renderPartsTable(parts);
}

function renderPartsTable(parts) {
  return `<div style="overflow-x:auto;">
    <table class="parts-table">
      <thead>
        <tr>
          <th>Artikel</th>
          <th>Art.-Nr.</th>
          <th class="part-qty">Stk.</th>
        </tr>
      </thead>
      <tbody>
        ${parts.map(p => `<tr>
          <td>${p.name}</td>
          <td style="white-space:nowrap;">${p.nr}</td>
          <td class="part-qty">
            <input type="number" min="0" value="0" class="part-qty-input" data-artnr="${p.nr}">
          </td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>`;
}

function renderStep9_Begleitarbeiten() {
  let html = `<div class="step active">
    <h2 class="step-title"><i class="bi bi-tools"></i> Begleitarbeiten & Ersatzteile</h2>

    <div class="section-header">Begleitende Arbeiten</div>

    ${renderCheckboxRow('schachtumrandung','Schachtumrandung',[
      {id:'freilegen',label:'Freilegen'},{id:'demontieren',label:'Demontieren'},
      {id:'reinigen',label:'Reinigen'},{id:'wieder-installieren',label:'Wieder installieren'},
      {id:'neu-installieren',label:'Neu installieren'}
    ])}
    ${renderCheckboxRow('protectorring','Protectorring',[
      {id:'freilegen',label:'Freilegen'},{id:'demontieren',label:'Demontieren'},
      {id:'reinigen',label:'Reinigen'},{id:'wieder-installieren',label:'Wieder installieren'},
      {id:'neu-installieren',label:'Neu installieren'}
    ])}
    ${renderCheckboxRow('verlaengerungAlt','Verlaengerung alt',[
      {id:'freilegen',label:'Freilegen'},{id:'demontieren',label:'Demontieren'},
      {id:'wieder-installieren',label:'Wieder installieren'},{id:'neu-installieren',label:'Neu installieren'},
      {id:'fetten',label:'Fetten'},{id:'boden-anpassen',label:'Boden anpassen'}
    ])}
    ${renderCheckboxRow('verlaengerungTeleripp','Verlaengerung Teleripp',[
      {id:'freilegen',label:'Freilegen'},{id:'demontieren',label:'Demontieren'},
      {id:'wieder-installieren',label:'Wieder installieren'},{id:'neu-installieren',label:'Neu installieren'},
      {id:'fetten',label:'Fetten'},{id:'teleripp-niveau',label:'Teleripp auf Niveau bringen'}
    ])}
    ${renderCheckboxRow('verlaengerungFixripp','Verlaengerung Fixripp',[
      {id:'freilegen',label:'Freilegen'},{id:'demontieren',label:'Demontieren'},
      {id:'wieder-installieren',label:'Wieder installieren'},
      {id:'kuerzen-anpassen',label:'Fixripp kuerzen/anpassen'},{id:'boden-anpassen',label:'Boden anpassen'}
    ])}

    <div class="inspection-card" style="margin-bottom:8px;">
      <div style="display:flex;flex-wrap:wrap;gap:16px;">
        <label style="display:flex;align-items:center;gap:6px;font-size:15px;font-weight:600;cursor:pointer;">
          <input type="checkbox" id="cb-fixierbandKleben" style="width:20px;height:20px;cursor:pointer;">
          Fixierband kleben
        </label>
        <label style="display:flex;align-items:center;gap:6px;font-size:15px;font-weight:600;cursor:pointer;">
          <input type="checkbox" id="cb-deckelSetzen" style="width:20px;height:20px;cursor:pointer;">
          Deckel setzen
        </label>
      </div>
    </div>

    ${renderCheckboxRow('erdoberflaeche','Erdoberflaeche',[
      {id:'anpassen',label:'Anpassen'},{id:'wiederherstellen',label:'Wiederherstellen'}
    ])}

    <div class="section-header">Verwendete Ersatzteile</div>`;

  if (isFlexo()) {
    html += renderFlexoPartsTable();
  } else {
    html += renderAltPartsTable();
  }

  html += '</div>';
  return html;
}

// ============ STEP 10: ABNAHME ============
async function loadMitarbeiterName() {
  try {
    const m = await getStammdaten('mitarbeiter');
    return (m && m.length > 0) ? m[0] : '';
  } catch(e) { return ''; }
}

function renderStep10_Abnahme() {
  const abn = currentWartung.abnahme;
  const eo = currentWartung.einsatzort;
  const ap = currentWartung.ansprechpartner;
  const inn = currentWartung.innenleben;

  // Build summary
  const summary = `
    <div class="section-header">Zusammenfassung</div>
    <div class="inspection-card">
      <table style="width:100%;font-size:13px;border-collapse:collapse;">
        <tr><td style="padding:4px 8px;font-weight:600;width:45%;">Wartungs-Nr.</td><td style="padding:4px 8px;">${escHtml(currentWartung.id)}</td></tr>
        <tr style="background:var(--color-secondary-bg);"><td style="padding:4px 8px;font-weight:600;">Name</td><td style="padding:4px 8px;">${escHtml(eo.name)}</td></tr>
        <tr><td style="padding:4px 8px;font-weight:600;">Anschrift</td><td style="padding:4px 8px;">${escHtml(eo.anschrift)}</td></tr>
        <tr style="background:var(--color-secondary-bg);"><td style="padding:4px 8px;font-weight:600;">Datum</td><td style="padding:4px 8px;">${escHtml(eo.datum)}</td></tr>
        <tr><td style="padding:4px 8px;font-weight:600;">Schachtmodell</td><td style="padding:4px 8px;">${escHtml(eo.schachtmodell)}</td></tr>
        <tr style="background:var(--color-secondary-bg);"><td style="padding:4px 8px;font-weight:600;">Ansprechpartner</td><td style="padding:4px 8px;">${escHtml(ap.name)}</td></tr>
        <tr><td style="padding:4px 8px;font-weight:600;">Zaehlerstand</td><td style="padding:4px 8px;">${escHtml(String(inn.wasserzaehler.zaehlerstand||''))} m&sup3;</td></tr>
        <tr style="background:var(--color-secondary-bg);"><td style="padding:4px 8px;font-weight:600;">Zaehlernummer</td><td style="padding:4px 8px;">${escHtml(inn.wasserzaehler.zaehlernummer)}</td></tr>
        <tr><td style="padding:4px 8px;font-weight:600;">Wartungsbeginn</td><td style="padding:4px 8px;">${escHtml(eo.wartungsBeginn)}</td></tr>
        <tr style="background:var(--color-secondary-bg);"><td style="padding:4px 8px;font-weight:600;">Wartungsende</td><td style="padding:4px 8px;">${escHtml(eo.wartungsEnde)}</td></tr>
      </table>
    </div>`;

  return `<div class="step active">
    <h2 class="step-title"><i class="bi bi-clipboard-check"></i> Abnahme</h2>

    <div class="field-group">
      <label>Bemerkungen / Sonstiges</label>
      <textarea class="field-input" id="f-abn-bemerkungen" rows="4" placeholder="Bemerkungen...">${escHtml(abn.bemerkungen||'')}</textarea>
    </div>

    ${renderDateField('f-abn-datum','Datum',abn.datum,false)}
    ${renderTextField('f-abn-mitarbeiter','EWE-Mitarbeiter',abn.eweMitarbeiter,'Name des Mitarbeiters',false)}

    <div class="field-group">
      <label>Unterschrift EWE-Mitarbeiter</label>
      <div class="signature-pad-container">
        <canvas id="sig-mitarbeiter"></canvas>
      </div>
      <div class="signature-actions">
        <button class="btn btn-secondary" type="button" onclick="clearSignature('mitarbeiter')">
          <i class="bi bi-eraser"></i> Loeschen
        </button>
      </div>
    </div>

    ${renderTextField('f-abn-vorort','Abnahme vor Ort durch',abn.abnahmeVorOrt,'Name',false)}

    <div class="field-group">
      <label>Unterschrift Kunde / Abnahme</label>
      <div class="signature-pad-container">
        <canvas id="sig-kunde"></canvas>
      </div>
      <div class="signature-actions">
        <button class="btn btn-secondary" type="button" onclick="clearSignature('kunde')">
          <i class="bi bi-eraser"></i> Loeschen
        </button>
      </div>
    </div>

    ${summary}

    <div style="margin-top:20px;display:flex;flex-direction:column;gap:10px;">
      <button class="btn btn-secondary btn-lg" type="button" onclick="exportAndEmailWartung()">
        <i class="bi bi-file-earmark-pdf"></i> Als PDF exportieren &amp; per E-Mail senden
      </button>
      <button class="btn btn-success btn-lg" type="button" onclick="abschliessenWartung()">
        <i class="bi bi-check-circle"></i> Wartung abschliessen
      </button>
    </div>
  </div>`;
}

function clearSignature(who) {
  if (who === 'mitarbeiter' && signaturePadMitarbeiter) {
    signaturePadMitarbeiter.clear();
    currentWartung.abnahme.unterschriftMitarbeiter = '';
  } else if (who === 'kunde' && signaturePadKunde) {
    signaturePadKunde.clear();
    currentWartung.abnahme.unterschriftKunde = '';
  }
}

// ============ ABSCHLIESSEN / EXPORT ============
async function abschliessenWartung() {
  saveCurrentStepData();
  if (!currentWartung) return;
  currentWartung.status = 'abgeschlossen';
  currentWartung.geaendertAm = new Date().toISOString().split('T')[0];
  try {
    await saveWartung(currentWartung);
    showModal('Wartung abgeschlossen',
      `<p>Die Wartung <strong>${currentWartung.id}</strong> wurde erfolgreich abgeschlossen und gespeichert.</p>`,
      [{label:'Zur Startseite',cls:'btn-primary',action:'closeModalAndHome()'}]);
  } catch(e) {
    alert('Fehler beim Speichern: ' + e.message);
  }
}

function closeModalAndHome() {
  closeModal();
  currentWartung = null;
  currentStep = 0;
  showHomeScreen();
}

async function exportAndEmailWartung() {
  saveCurrentStepData();
  if (!currentWartung) return;
  try {
    if (typeof exportAndEmail === 'function') {
      await exportAndEmail(currentWartung);
    } else {
      alert('PDF-Export nicht verfuegbar. Bitte pdf-export.js laden.');
    }
  } catch(e) {
    alert('Fehler beim PDF-Export: ' + e.message);
  }
}

// ============ TOGGLE MENU ============
function toggleMenu() {
  const existing = document.getElementById('menu-modal');
  if (existing) { existing.remove(); return; }

  const overlay = document.createElement('div');
  overlay.id = 'menu-modal';
  overlay.className = 'modal-overlay';
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

  const inWartung = currentWartung !== null;
  overlay.innerHTML = `<div class="modal-content">
    <div class="modal-header">
      <h2>Menu</h2>
      <button class="header-icon-btn" onclick="document.getElementById('menu-modal').remove()">
        <i class="bi bi-x"></i>
      </button>
    </div>
    <div class="modal-body" style="display:flex;flex-direction:column;gap:10px;">
      <button class="btn btn-secondary btn-lg" onclick="document.getElementById('menu-modal').remove();showHomeScreen();">
        <i class="bi bi-house"></i> Zur Startseite
      </button>
      ${inWartung ? `
      <button class="btn btn-secondary btn-lg" onclick="document.getElementById('menu-modal').remove();saveCurrentStepData();autoSave();alert('Gespeichert!');">
        <i class="bi bi-save"></i> Wartung speichern
      </button>
      <button class="btn btn-secondary btn-lg" onclick="document.getElementById('menu-modal').remove();exportAndEmailWartung();">
        <i class="bi bi-file-earmark-pdf"></i> Als PDF exportieren
      </button>` : ''}
      <button class="btn btn-secondary btn-lg" onclick="document.getElementById('menu-modal').remove();showGespeicherteWartungen();">
        <i class="bi bi-folder2-open"></i> Gespeicherte Wartungen
      </button>
      <button class="btn btn-secondary btn-lg" onclick="document.getElementById('menu-modal').remove();showStammdaten();">
        <i class="bi bi-person-gear"></i> Stammdaten
      </button>
    </div>
  </div>`;
  document.body.appendChild(overlay);
}

// ============ MODAL HELPER ============
function showModal(title, bodyHtml, buttons) {
  const existing = document.getElementById('app-modal');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'app-modal';
  overlay.className = 'modal-overlay';

  const btns = (buttons || []).map(b =>
    `<button class="btn ${b.cls||'btn-secondary'}" onclick="${b.action}">${b.label}</button>`
  ).join('');

  overlay.innerHTML = `<div class="modal-content">
    <div class="modal-header">
      <h2>${title}</h2>
    </div>
    <div class="modal-body">${bodyHtml}</div>
    <div class="modal-footer">${btns}</div>
  </div>`;
  document.body.appendChild(overlay);
}

function closeModal() {
  const m = document.getElementById('app-modal');
  if (m) m.remove();
}
