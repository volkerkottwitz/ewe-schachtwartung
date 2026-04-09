// signature.js - Canvas-basierte digitale Unterschrift fuer EWE Schachtwartung

/**
 * Initialisiert einen Unterschriften-Pad auf einem Canvas-Element.
 * Unterstuetzt vollstaendig Touch- und Maus-Eingabe.
 * Verhindert Scrollen waehrend des Unterschreibens via touch-action: none.
 *
 * @param {string} canvasId - Die ID des <canvas>-Elements im DOM.
 * @returns {Object|null} Objekt mit den Methoden clear(), toDataURL() und isEmpty(),
 *                        oder null wenn das Canvas-Element nicht gefunden wurde.
 *
 * @example
 * const pad = initSignaturePad('canvas-mitarbeiter');
 * if (pad) {
 *   // Pad loeschen:
 *   pad.clear();
 *   // Als Base64-PNG exportieren:
 *   const dataUrl = pad.toDataURL();
 *   // Pruefen ob noch nichts unterschrieben wurde:
 *   if (pad.isEmpty()) { alert('Bitte unterschreiben!'); }
 * }
 */
function initSignaturePad(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) {
    console.warn(`initSignaturePad: Canvas-Element mit ID "${canvasId}" nicht gefunden.`);
    return null;
  }

  // touch-action: none verhindert Scrollen und Zoomen waehrend des Unterschreibens
  canvas.style.touchAction = 'none';

  // Elternelement ebenfalls absichern
  if (canvas.parentElement) {
    canvas.parentElement.style.touchAction = 'none';
  }

  const ctx = canvas.getContext('2d');

  // -------------------------------------------------------------------------
  // Canvas-Groesse korrekt auf tatsaechliche Pixel setzen
  // (verhindert verschwommene Linien durch CSS-Skalierung)
  // -------------------------------------------------------------------------
  function resize() {
    // Aktuell gezeichneten Inhalt sichern
    const snapshot = canvas.toDataURL();

    const rect = canvas.parentElement
      ? canvas.parentElement.getBoundingClientRect()
      : canvas.getBoundingClientRect();

    // devicePixelRatio fuer Retina/HiDPI-Displays beruecksichtigen
    const dpr = window.devicePixelRatio || 1;

    const cssWidth  = Math.floor(rect.width) || 300;
    const cssHeight = 200; // Feste Hoehe gemaess Bauanleitung

    canvas.width  = cssWidth  * dpr;
    canvas.height = cssHeight * dpr;
    canvas.style.width  = cssWidth  + 'px';
    canvas.style.height = cssHeight + 'px';

    // Kontext nach dem Aendern der Canvas-Groesse neu konfigurieren
    ctx.scale(dpr, dpr);
    _applyStyles();

    // Inhalt wiederherstellen (nach resize ist Canvas geleert)
    if (snapshot && snapshot !== _emptyDataURL()) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, cssWidth, cssHeight);
      img.src = snapshot;
    }
  }

  function _applyStyles() {
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth   = 2;
    ctx.lineCap     = 'round';
    ctx.lineJoin    = 'round';
  }

  // Initial-Groesse setzen (nach einem kurzen Delay damit das Layout bereits berechnet ist)
  // Direkte DOM-Nutzung: resize() sofort aufrufen
  resize();

  // Bei Fensteroeffnung / Orientierungswechsel neu skalieren
  window.addEventListener('resize', _debounce(resize, 150));

  // -------------------------------------------------------------------------
  // Zeichenstatus
  // -------------------------------------------------------------------------
  let drawing  = false;
  let lastX    = 0;
  let lastY    = 0;
  let hasMark  = false; // Wird true sobald der Nutzer erstmals zeichnet

  // -------------------------------------------------------------------------
  // Position ermitteln (vereinheitlicht fuer Touch und Maus)
  // -------------------------------------------------------------------------
  function _getPos(e) {
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if (e.touches && e.touches.length > 0) {
      // Touch-Event: ersten Beruehrungspunkt verwenden
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if (e.changedTouches && e.changedTouches.length > 0) {
      // TouchEnd-Event: changedTouches verwenden
      clientX = e.changedTouches[0].clientX;
      clientY = e.changedTouches[0].clientY;
    } else {
      // Maus-Event
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  // -------------------------------------------------------------------------
  // Zeichenfunktionen
  // -------------------------------------------------------------------------
  function _startDraw(e) {
    e.preventDefault(); // Scrollen / Standardaktion des Browsers verhindern
    drawing = true;
    const pos = _getPos(e);
    lastX = pos.x;
    lastY = pos.y;

    // Einzelnen Punkt zeichnen (fuer kurze Tipp-Gesten)
    ctx.beginPath();
    ctx.arc(lastX, lastY, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();

    hasMark = true;
  }

  function _draw(e) {
    e.preventDefault();
    if (!drawing) return;

    const pos = _getPos(e);

    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();

    lastX = pos.x;
    lastY = pos.y;
  }

  function _stopDraw(e) {
    e.preventDefault();
    drawing = false;
  }

  // -------------------------------------------------------------------------
  // Touch-Events (passive: false damit preventDefault funktioniert)
  // -------------------------------------------------------------------------
  canvas.addEventListener('touchstart',  _startDraw, { passive: false });
  canvas.addEventListener('touchmove',   _draw,      { passive: false });
  canvas.addEventListener('touchend',    _stopDraw,  { passive: false });
  canvas.addEventListener('touchcancel', _stopDraw,  { passive: false });

  // -------------------------------------------------------------------------
  // Maus-Events
  // -------------------------------------------------------------------------
  canvas.addEventListener('mousedown', _startDraw);
  canvas.addEventListener('mousemove', _draw);
  canvas.addEventListener('mouseup',   _stopDraw);

  // Auch ausserhalb des Canvas Zeichnen stoppen (verhindert "haengengebliebene" Linien)
  canvas.addEventListener('mouseleave', _stopDraw);

  // -------------------------------------------------------------------------
  // Hilfsfunktion: leeres Canvas als Data-URL
  // -------------------------------------------------------------------------
  function _emptyDataURL() {
    const tmpCanvas = document.createElement('canvas');
    tmpCanvas.width  = canvas.width;
    tmpCanvas.height = canvas.height;
    return tmpCanvas.toDataURL();
  }

  // -------------------------------------------------------------------------
  // Oeffentliche API
  // -------------------------------------------------------------------------

  /**
   * Loescht den gesamten Inhalt des Unterschriften-Pads.
   */
  function clear() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    _applyStyles(); // Stile nach clearRect neu setzen
    hasMark = false;
  }

  /**
   * Exportiert die Unterschrift als PNG Data-URL.
   * @returns {string} Base64-kodierte PNG Data-URL.
   */
  function toDataURL() {
    return canvas.toDataURL('image/png');
  }

  /**
   * Prueft ob das Pad leer ist (noch keine Unterschrift vorhanden).
   * Vergleicht Pixel-Daten statt Data-URL-Strings fuer Zuverlaessigkeit auch nach resize().
   * @returns {boolean} true wenn noch nichts gezeichnet wurde.
   */
  function isEmpty() {
    // Schnelle Pruefung ueber das hasMark-Flag
    if (!hasMark) return true;

    // Gruendliche Pruefung der tatsaechlichen Pixel-Daten
    try {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;
      // Suche nach einem nicht-transparenten Pixel
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 0) return false; // Alpha > 0: Pixel vorhanden
      }
      return true;
    } catch (err) {
      // Fallback fuer Sicherheitsfehler (Cross-Origin etc.)
      return !hasMark;
    }
  }

  return { clear, toDataURL, isEmpty };
}

// =============================================================================
// HILFSFUNKTIONEN (intern)
// =============================================================================

/**
 * Einfaches Debounce fuer den resize-Handler.
 * @param {Function} fn - Die zu entprellende Funktion.
 * @param {number} delay - Wartezeit in Millisekunden.
 * @returns {Function}
 */
function _debounce(fn, delay) {
  let timer = null;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}
