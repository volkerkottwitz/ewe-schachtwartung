// db.js - IndexedDB Wrapper fuer EWE Schachtwartung

const DB_NAME = 'ewe-wartung';
const DB_VERSION = 1;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (e) => {
      const db = e.target.result;

      // Wartungen Store
      if (!db.objectStoreNames.contains('wartungen')) {
        const ws = db.createObjectStore('wartungen', { keyPath: 'id' });
        ws.createIndex('status', 'status', { unique: false });
        ws.createIndex('datum', 'datum', { unique: false });
      }

      // Stammdaten Store
      // typ: 'mitarbeiter' | 'versorger' | 'kunden'
      // Wert: Array von Eintraegen
      if (!db.objectStoreNames.contains('stammdaten')) {
        db.createObjectStore('stammdaten', { keyPath: 'typ' });
      }

      // Fotos Store (getrennt wegen Groesse)
      if (!db.objectStoreNames.contains('fotos')) {
        const fs = db.createObjectStore('fotos', { keyPath: 'id' });
        fs.createIndex('wartungId', 'wartungId', { unique: false });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// =============================================================
// WARTUNGEN
// =============================================================

/**
 * Speichert eine Wartung (erstellt oder ueberschreibt anhand id).
 * @param {Object} wartung - Das Wartungs-Objekt gemaess Datenmodell Phase 4.
 */
async function saveWartung(wartung) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('wartungen', 'readwrite');
    tx.objectStore('wartungen').put(wartung);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Laedt eine einzelne Wartung anhand ihrer ID.
 * @param {string} id - Die Wartungs-ID (z.B. 'W-25-NA-01').
 * @returns {Object|undefined} Das Wartungs-Objekt oder undefined wenn nicht gefunden.
 */
async function getWartung(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('wartungen', 'readonly');
    const req = tx.objectStore('wartungen').get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Gibt alle gespeicherten Wartungen zurueck, sortiert nach geaendertAm (neueste zuerst).
 * @returns {Array} Array aller Wartungs-Objekte.
 */
async function getAllWartungen() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('wartungen', 'readonly');
    const req = tx.objectStore('wartungen').getAll();
    req.onsuccess = () => {
      const result = req.result || [];
      // Neueste zuerst
      result.sort((a, b) => {
        const da = a.geaendertAm || a.erstelltAm || '';
        const db2 = b.geaendertAm || b.erstelltAm || '';
        return db2.localeCompare(da);
      });
      resolve(result);
    };
    req.onerror = () => reject(req.error);
  });
}

/**
 * Loescht eine Wartung und alle dazugehoerigen Fotos.
 * @param {string} id - Die Wartungs-ID.
 */
async function deleteWartung(id) {
  // Zuerst Fotos laden, dann alles in einer Transaktion loeschen
  const fotos = await getFotosForWartung(id);
  const db = await openDB();
  const stores = fotos.length > 0 ? ['wartungen', 'fotos'] : ['wartungen'];
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, 'readwrite');
    tx.objectStore('wartungen').delete(id);
    if (fotos.length > 0) {
      const fotoStore = tx.objectStore('fotos');
      fotos.forEach(f => fotoStore.delete(f.id));
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// =============================================================
// FOTOS
// =============================================================

/**
 * Speichert ein Foto in der Datenbank.
 * @param {Object} foto - { id, wartungId, stepKey, dataUrl, timestamp }
 */
async function saveFoto(foto) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('fotos', 'readwrite');
    tx.objectStore('fotos').put(foto);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Gibt alle Fotos einer bestimmten Wartung zurueck.
 * @param {string} wartungId - Die Wartungs-ID.
 * @returns {Array} Array von Foto-Objekten.
 */
async function getFotosForWartung(wartungId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('fotos', 'readonly');
    const idx = tx.objectStore('fotos').index('wartungId');
    const req = idx.getAll(wartungId);
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Loescht ein einzelnes Foto anhand seiner ID.
 * @param {string} id - Die Foto-ID.
 */
async function deleteFoto(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('fotos', 'readwrite');
    tx.objectStore('fotos').delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// =============================================================
// STAMMDATEN
// =============================================================

/**
 * Speichert Stammdaten eines bestimmten Typs.
 * @param {string} typ - 'mitarbeiter' | 'versorger' | 'kunden'
 * @param {Array} daten - Array von Eintraegen (Strings oder Objekte).
 */
async function saveStammdaten(typ, daten) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('stammdaten', 'readwrite');
    tx.objectStore('stammdaten').put({ typ, eintraege: daten });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Laedt Stammdaten eines bestimmten Typs.
 * @param {string} typ - 'mitarbeiter' | 'versorger' | 'kunden'
 * @returns {Array} Array der Eintraege, oder leeres Array wenn nicht vorhanden.
 */
async function getStammdaten(typ) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('stammdaten', 'readonly');
    const req = tx.objectStore('stammdaten').get(typ);
    req.onsuccess = () => resolve(req.result ? req.result.eintraege : []);
    req.onerror = () => reject(req.error);
  });
}
