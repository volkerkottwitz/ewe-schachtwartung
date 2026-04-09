// camera.js - Kamera-Integration fuer EWE Schachtwartung

/**
 * Oeffnet die Kamera (oder Dateiauswahl) und speichert das aufgenommene Foto.
 * Verwendet ein verstecktes <input type="file" capture="environment"> fuer die Rueckkamera.
 *
 * @param {string} fieldKey - Schluessel des Felds / Pruefpunkts (z.B. 'deckelZustand', 'innenleben.wasserzaehler').
 */
function takePhoto(fieldKey) {
  if (!window.currentWartung) {
    alert('Bitte zuerst eine Wartung starten.');
    return;
  }

  // Verstecktes File-Input fuer Kamera erstellen
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.capture = 'environment'; // Rueckkamera bevorzugen

  input.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      // Bild komprimieren (max 1200px Breite, 0.7 Qualitaet)
      const dataUrl = await compressImage(file, 1200, 0.7);

      // Foto-Objekt erstellen und in DB speichern
      const foto = {
        id: `${currentWartung.id}_${fieldKey}_${Date.now()}`,
        wartungId: currentWartung.id,
        stepKey: fieldKey,
        dataUrl: dataUrl,
        timestamp: new Date().toISOString()
      };

      await saveFoto(foto);

      // Vorschau-Grid des betroffenen Felds aktualisieren
      await refreshPhotoGrid(fieldKey);
    } catch (err) {
      console.error('Fehler beim Speichern des Fotos:', err);
      alert('Foto konnte nicht gespeichert werden.');
    }
  };

  // Kein Klick-Handling fuer iOS-Sicherheitsrestriktionen noetig –
  // direkter Aufruf reicht aus wenn innerhalb eines User-Events
  input.click();
}

/**
 * Komprimiert ein Bild auf maximal maxWidth Pixel Breite und eine JPEG-Qualitaet von quality.
 * Das Seitenverhaeltnis wird beibehalten. Portrait-Bilder werden korrekt behandelt.
 *
 * @param {File} file - Die Bilddatei vom File-Input.
 * @param {number} maxWidth - Maximale Breite in Pixeln (z.B. 1200).
 * @param {number} quality - JPEG-Komprimierungsqualitaet (0.0 bis 1.0, z.B. 0.7).
 * @returns {Promise<string>} Data-URL des komprimierten JPEG-Bilds.
 */
function compressImage(file, maxWidth, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();

      img.onload = () => {
        let w = img.width;
        let h = img.height;

        // Groesse reduzieren wenn Bild breiter als maxWidth
        if (w > maxWidth) {
          h = Math.round((maxWidth / w) * h);
          w = maxWidth;
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;

        const ctx = canvas.getContext('2d');

        // Weissen Hintergrund setzen (vermeidet transparente PNG-Artefakte)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);

        ctx.drawImage(img, 0, 0, w, h);

        resolve(canvas.toDataURL('image/jpeg', quality));
      };

      img.onerror = () => reject(new Error('Bild konnte nicht geladen werden.'));
      img.src = e.target.result;
    };

    reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Aktualisiert das Foto-Vorschau-Grid fuer einen bestimmten Pruefpunkt.
 * Zeigt alle vorhandenen Fotos als klickbare Thumbnails plus einen "Foto hinzufuegen"-Button.
 *
 * @param {string} fieldKey - Schluessel des Felds (muss mit einem <div id="photos-{fieldKey}"> im DOM uebereinstimmen).
 */
async function refreshPhotoGrid(fieldKey) {
  const grid = document.getElementById(`photos-${fieldKey}`);
  if (!grid || !window.currentWartung) return;

  try {
    const alleFotos = await getFotosForWartung(currentWartung.id);
    const filtered = alleFotos.filter(f => f.stepKey === fieldKey);

    // Thumbnails der vorhandenen Fotos + Hinzufuegen-Button rendern
    grid.innerHTML =
      filtered.map(f => `
        <img
          src="${f.dataUrl}"
          class="photo-thumb"
          onclick="viewPhoto('${f.id}')"
          title="Antippen zum Vergroessern"
          alt="Foto"
        >
      `).join('') +
      `<button
        class="photo-add-btn"
        onclick="takePhoto('${fieldKey}')"
        title="Neues Foto aufnehmen"
        aria-label="Foto aufnehmen"
      >
        <i class="bi bi-camera-fill"></i>
      </button>`;
  } catch (err) {
    console.error('Fehler beim Laden der Fotos:', err);
  }
}

/**
 * Zeigt ein Foto in einem Vollbild-Modal an.
 * Das Modal bietet die Moeglichkeit, das Foto zu loeschen.
 *
 * @param {string} fotoId - Die eindeutige Foto-ID.
 */
async function viewPhoto(fotoId) {
  // Bestehende Modals entfernen
  const existing = document.getElementById('photo-modal');
  if (existing) existing.remove();

  // Foto aus DB laden
  let foto = null;
  try {
    const db = await openDB();
    foto = await new Promise((resolve, reject) => {
      const tx = db.transaction('fotos', 'readonly');
      const req = tx.objectStore('fotos').get(fotoId);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('Foto konnte nicht geladen werden:', err);
    alert('Foto konnte nicht geladen werden.');
    return;
  }

  if (!foto) {
    alert('Foto nicht gefunden.');
    return;
  }

  // Zeitstempel formatieren
  const zeitstempel = foto.timestamp
    ? new Date(foto.timestamp).toLocaleString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : '';

  // Modal-HTML erzeugen
  const modal = document.createElement('div');
  modal.id = 'photo-modal';
  modal.className = 'modal-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Foto-Ansicht');

  modal.innerHTML = `
    <div class="modal-content" style="max-width:520px;">
      <div class="modal-header">
        <h2><i class="bi bi-image"></i> Foto-Ansicht</h2>
        <button
          class="header-icon-btn"
          onclick="document.getElementById('photo-modal').remove()"
          title="Schliessen"
          aria-label="Schliessen"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </div>
      <div class="modal-body" style="padding:12px; text-align:center;">
        <img
          src="${foto.dataUrl}"
          alt="Aufgenommenes Foto"
          style="
            max-width: 100%;
            max-height: 65vh;
            object-fit: contain;
            border-radius: 8px;
            display: block;
            margin: 0 auto;
          "
        >
        ${zeitstempel ? `
          <p style="margin-top:8px; font-size:13px; color:var(--color-text-muted);">
            <i class="bi bi-clock"></i> ${zeitstempel}
          </p>
        ` : ''}
      </div>
      <div class="modal-footer" style="justify-content:space-between;">
        <button
          class="btn btn-danger"
          onclick="_confirmDeletePhoto('${foto.id}', '${foto.stepKey}')"
        >
          <i class="bi bi-trash"></i> Foto loeschen
        </button>
        <button
          class="btn btn-secondary"
          onclick="document.getElementById('photo-modal').remove()"
        >
          <i class="bi bi-x"></i> Schliessen
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  // Modal schliessen wenn Hintergrund angeklickt wird
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });

  // Modal schliessen mit Escape-Taste
  const escHandler = (e) => {
    if (e.key === 'Escape') {
      modal.remove();
      document.removeEventListener('keydown', escHandler);
    }
  };
  document.addEventListener('keydown', escHandler);
}

/**
 * Interne Hilfsfunktion: Zeigt Bestaetigung und loescht das Foto.
 * Wird aus dem Foto-Modal heraus aufgerufen.
 *
 * @param {string} fotoId - Die eindeutige Foto-ID.
 * @param {string} fieldKey - Der Schluessel des zugehoerigen Felds (zum Aktualisieren des Grids).
 */
async function _confirmDeletePhoto(fotoId, fieldKey) {
  const bestaetigt = confirm('Soll dieses Foto wirklich geloescht werden?');
  if (!bestaetigt) return;

  try {
    await deleteFoto(fotoId);

    // Modal schliessen
    const modal = document.getElementById('photo-modal');
    if (modal) modal.remove();

    // Vorschau-Grid aktualisieren
    await refreshPhotoGrid(fieldKey);
  } catch (err) {
    console.error('Fehler beim Loeschen des Fotos:', err);
    alert('Foto konnte nicht geloescht werden.');
  }
}
