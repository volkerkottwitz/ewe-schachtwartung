// pdf-export.js - PDF erstellen und per E-Mail versenden
// Basiert auf Phase 8 der BAUANLEITUNG
// Abdeckt ALLE 10 Steps des Datenmodells (Phase 4)

async function generatePDF(wartung) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('p', 'mm', 'a4');

  const pageW = 210;
  const pageH = 297;
  const margin = 15;
  const colBreak = margin + 55; // Label endet, Wert beginnt
  let y = margin;

  // ============================================================
  // HILFSFUNKTIONEN
  // ============================================================

  // Seitenumbruch pruefen und ggf. neue Seite
  function checkPageBreak(needed) {
    needed = needed || 12;
    if (y > pageH - needed) {
      doc.addPage();
      y = margin;
    }
  }

  // Orangefarbener Abschnitts-Header
  function addHeader(text) {
    checkPageBreak(14);
    doc.setFillColor(240, 165, 0);
    doc.rect(margin, y, pageW - 2 * margin, 8, 'F');
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(51, 51, 51);
    doc.text(text, margin + 3, y + 5.5);
    y += 12;
  }

  // Einfaches Label-Wert-Paar
  function addField(label, value) {
    checkPageBreak(7);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(90, 90, 90);
    doc.text(label + ':', margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(33, 33, 33);
    const raw = Array.isArray(value) ? value.join(', ') : value;
    const val = (raw !== undefined && raw !== null && raw !== '') ? String(raw) : '-';
    // Mehrzeiligen Text umbrechen falls noetig
    const maxWidth = pageW - colBreak - margin;
    const lines = doc.splitTextToSize(val, maxWidth);
    doc.text(lines, colBreak, y);
    y += 5 * lines.length;
  }

  // Checkbox-Stil: mehrere Optionen nebeneinander, gewaehlte Option markiert
  function addCheckField(label, value, options) {
    checkPageBreak(7);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(90, 90, 90);
    doc.text(label + ':', margin, y);
    let x = colBreak;
    options.forEach(opt => {
      // Rechteck als Checkbox
      doc.setDrawColor(120, 120, 120);
      doc.rect(x, y - 3.2, 3.5, 3.5);
      if (value === opt.value) {
        doc.setFillColor(0, 161, 225);
        doc.rect(x, y - 3.2, 3.5, 3.5, 'F');
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(255, 255, 255);
        doc.text('x', x + 0.7, y - 0.4);
      }
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(33, 33, 33);
      doc.text(opt.label, x + 5, y);
      x += doc.getTextWidth(opt.label) + 11;
      // Zeilenumbruch wenn kein Platz mehr
      if (x > pageW - margin - 15) {
        y += 5;
        x = colBreak;
        checkPageBreak(7);
      }
    });
    y += 5;
  }

  // Boolean-Checkbox (Ja/Nein)
  function addBoolField(label, value) {
    addCheckField(label, value === true ? 'ja' : (value === false ? 'nein' : value), [
      { value: 'ja', label: 'Ja' },
      { value: 'nein', label: 'Nein' }
    ]);
  }

  // Inspektions-Zeile: Zustand + Aktion nebeneinander in einer kompakten Zeile
  function addInspectionRow(title, obj) {
    if (!obj) return;
    checkPageBreak(10);
    // Titelzeile mit grauem Hintergrund
    doc.setFillColor(230, 230, 230);
    doc.rect(margin, y, pageW - 2 * margin, 6, 'F');
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(33, 33, 33);
    doc.text(title, margin + 2, y + 4.2);
    y += 7;

    if (obj.zustand !== undefined) {
      checkPageBreak(5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(90, 90, 90);
      doc.setFontSize(8);
      doc.text('Zustand:', margin + 2, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(33, 33, 33);
      doc.text(obj.zustand || '-', margin + 24, y);
      y += 4.5;
    }
    if (obj.aktion !== undefined) {
      checkPageBreak(5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(90, 90, 90);
      doc.setFontSize(8);
      doc.text('Aktion:', margin + 2, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(33, 33, 33);
      const aktionText = Array.isArray(obj.aktion) ? (obj.aktion.join(', ') || '-') : (obj.aktion || '-');
      doc.text(aktionText, margin + 24, y);
      y += 4.5;
      if (obj.aktionSonstiges) {
        checkPageBreak(5);
        doc.setFont('helvetica', 'italic');
        doc.text('  Sonstiges: ' + obj.aktionSonstiges, margin + 2, y);
        doc.setFont('helvetica', 'normal');
        y += 4.5;
      }
    }
    // Sonderfelder (z.B. entwOption, ursache, art, nutzbar)
    const extra = Object.keys(obj).filter(k => k !== 'zustand' && k !== 'aktion' && k !== 'aktionSonstiges');
    extra.forEach(k => {
      checkPageBreak(5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(90, 90, 90);
      doc.setFontSize(8);
      const lbl = k.charAt(0).toUpperCase() + k.slice(1);
      doc.text(lbl + ':', margin + 2, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(33, 33, 33);
      const extraVal = Array.isArray(obj[k]) ? obj[k].join(', ') : String(obj[k] || '-');
      doc.text(extraVal, margin + 30, y);
      y += 4.5;
    });
    y += 1;
  }

  // Kleiner Abstand zwischen Abschnitten
  function addSpacing(mm) {
    y += (mm || 3);
    checkPageBreak(5);
  }

  // Horizontale Trennlinie
  function addDivider() {
    checkPageBreak(5);
    doc.setDrawColor(200, 200, 200);
    doc.line(margin, y, pageW - margin, y);
    y += 4;
  }

  // ============================================================
  // TITELBLOCK (Blauer Header-Balken)
  // ============================================================
  doc.setFillColor(0, 90, 140);
  doc.rect(0, 0, pageW, 22, 'F');
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('Wasserzaehlerschacht Wartung', margin, 10);
  doc.setFontSize(9.5);
  doc.text('Wartungs-Nr: ' + (wartung.id || '-'), margin, 17);
  doc.setFontSize(8.5);
  const statusText = wartung.status === 'abgeschlossen' ? 'Status: Abgeschlossen' : 'Status: Offen';
  doc.text(statusText, pageW - margin - doc.getTextWidth(statusText), 17);
  y = 28;

  // ============================================================
  // STEP 1: ANGABEN ZUM EINSATZORT
  // ============================================================
  addHeader('ANGABEN ZUM EINSATZORT');

  const eo = wartung.einsatzort || {};
  addField('Name', eo.name);
  addField('Anschrift', eo.anschrift);
  addField('Datum', eo.datum);
  addField('Wartungsbeginn', eo.wartungsBeginn);
  addField('Wartungsende', eo.wartungsEnde);
  addField('EWE-Auftragsnummer', eo.eweAuftragsnummer);

  // Schachtmodell - Lesbare Beschriftungen
  const schachtmodellLabels = {
    'alt-blau':   'Bj. 1995 blau (Kugelgelenk)',
    'alt-schwarz':'Bj. 1998-2010 (Kugelgelenke)',
    'dreh':       'ab 2010 (Drehgelenk)',
    'flexo-alt':  'Flexoripp 2017-10/2020',
    'flexo-neu':  'Flexoripp ab 10/2020',
    'megaripp':   'Megaripp'
  };
  addField('Schachtmodell', schachtmodellLabels[eo.schachtmodell] || eo.schachtmodell);

  // Rohrdeckung
  const rohrdeckungLabels = {
    '0.75':    '0,75 m',
    '1.00':    '1,00 m',
    '1.25':    '1,25 m',
    '1.50':    '1,50 m',
    '1.75':    '1,75 m',
    '2.00':    '2,00 m',
    'teleskop':'Teleskop 1,20-1,70 m'
  };
  addField('Rohrdeckung', rohrdeckungLabels[eo.rohrdeckung] || eo.rohrdeckung);

  // Eingangsbaugruppe
  const eingangsLabels = {
    'kugelhahn': 'Kugelhahn',
    'schraeg':   'Schraeg\u00ADsitzventil'
  };
  addField('Eingangsbaugruppe', eingangsLabels[eo.eingangsBaugruppe] || eo.eingangsBaugruppe);

  // Ausgangsbaugruppe
  const ausgangsLabels = {
    'kugelhahn':    'Kugelhahn',
    'ksr':          'KSR-Ventil',
    'kugelhahn-kmr':'Kugelhahn/KMR',
    'schraeg-kmr':  'Schraeg\u00ADsitz/KMR',
    'schraeg':      'Schraeg\u00ADsitz',
    'dm-ksr':       'Druckminderer-KSR',
    'dm-kh':        'Druckminderer-KH',
    'dm-schraeg':   'Druckminderer-Schraeg\u00ADsitz'
  };
  addField('Ausgangsbaugruppe', ausgangsLabels[eo.ausgangsBaugruppe] || eo.ausgangsBaugruppe);

  // Groesse Wasserzaehler
  const groesseLabels = {
    'q3-4':      'Q3 4 (Qn 2,5)',
    'q3-10':     'Q3 10 (QN 6)',
    'q3-16':     'Q3 16 (QN 10)',
    'doppel':    'Doppelanlage',
    'megaripp':  'Megaripp',
    'q3-10-ue':  'Q3 10 mit UE 1 1/2"'
  };
  addField('Groesse Wasserzaehler', groesseLabels[eo.groesseWasserzaehler] || eo.groesseWasserzaehler);

  addSpacing(2);

  // ============================================================
  // STEP 2: ANSPRECHPARTNER VOR ORT
  // ============================================================
  addHeader('ANSPRECHPARTNER VOR ORT');

  const ap = wartung.ansprechpartner || {};
  addField('Name', ap.name);
  addField('Anschrift', ap.anschrift);
  addField('Mobil', ap.mobil);
  addField('E-Mail', ap.email);

  const funktionLabels = {
    'eigentuemer': 'Eigentuemer',
    'mieter':      'Mieter',
    'hausmeister': 'Hausmeister',
    'sonstiges':   'Sonstiges'
  };
  addField('Funktion', funktionLabels[ap.funktion] || ap.funktion);
  addBoolField('Ist Auftraggeber', ap.istAuftraggeber);

  if (ap.istAuftraggeber === false || ap.istAuftraggeber === 'nein') {
    addSpacing(1);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(90, 90, 90);
    doc.text('Auftraggeber (abweichend):', margin, y);
    y += 5;
    const ag = ap.auftraggeber || {};
    addField('  Name', ag.name);
    addField('  Anschrift', ag.anschrift);
    addField('  Mobil', ag.mobil);
    addField('  E-Mail', ag.email);
  }

  addSpacing(2);

  // ============================================================
  // STEP 3: ART DES ANGESCHLOSSENEN GEBAEUDES
  // ============================================================
  addHeader('ART DES ANGESCHLOSSENEN GEBAEUDES');

  const gb = wartung.gebaeude || {};
  const gebaeudeLabels = {
    'efh':      'Einfamilienhaus (EFH)',
    'mfh':      'Mehrfamilienhaus (MFH)',
    'gewerbe':  'Gewerbe',
    'sensibel': 'Sensibles Gebaeude'
  };
  addField('Gebaeudetyp', gebaeudeLabels[gb.typ] || gb.typ);

  if (gb.typ === 'gewerbe') {
    addField('Art des Gewerbes', gb.gewerbeArt);
  }
  if (gb.typ === 'sensibel') {
    addField('Art des sens. Geb.', gb.sensibleArt);
  }

  addCheckField('Bewohner informiert', gb.bewohnerInformiert, [
    { value: 'ja', label: 'Ja' },
    { value: 'nein', label: 'Nein' }
  ]);
  if (gb.bewohnerInformiert === 'ja') {
    addCheckField('Informiert durch', gb.informiertDurch, [
      { value: 'ewe',      label: 'EWE' },
      { value: 'versorger', label: 'Versorger' }
    ]);
  }

  addSpacing(2);

  // ============================================================
  // STEP 4: WASSERVERSORGER
  // ============================================================
  addHeader('WASSERVERSORGER');

  const wv = wartung.wasserversorger || {};
  addField('Name Versorger', wv.name);
  addField('Ansprechpartner', wv.ansprechpartner);
  addField('Mobil', wv.mobil);

  addCheckField('Genehmigung noetig', wv.genehmigungNoetig, [
    { value: 'ja',   label: 'Ja' },
    { value: 'nein', label: 'Nein' }
  ]);
  if (wv.genehmigungNoetig === 'ja') {
    addField('Kontaktdaten', wv.kontaktdaten);
  }

  addField('Stoerungskontakt', wv.stoerungsKontakt);

  addCheckField('Anbohr-Genehmigung', wv.anbohrGenehmigung, [
    { value: 'ja',   label: 'Ja' },
    { value: 'nein', label: 'Nein' }
  ]);
  if (wv.anbohrGenehmigung === 'ja') {
    addField('Genehmigt durch', wv.anbohrGenehmigtDurch);
    addField('Anbohr-Massnahme', wv.anbohrMassnahme);
  }

  const uebergabeLabels = {
    'eingang':   'Eingang',
    'ventil1':   'Ventil 1',
    'ventil2':   'Ventil 2',
    'ausgang':   'Ausgang',
    'sonstiges': 'Sonstiges'
  };
  addField('Uebergabegrenze', uebergabeLabels[wv.uebergabegrenze] || wv.uebergabegrenze);

  addSpacing(2);

  // ============================================================
  // STEP 5: LAGEPLAN / EINBAUORT
  // ============================================================
  addHeader('LAGEPLAN / EINBAUORT');

  const lg = wartung.lage || {};
  const positionLabels = {
    'einfahrt':  'Einfahrt',
    'vorgarten': 'Vorgarten',
    'gehweg':    'Gehweg',
    'fahrspur':  'Fahrspur',
    'fahrbahn':  'Fahrbahn',
    'sonstiges': 'Sonstiges'
  };
  addField('Position', positionLabels[lg.position] || lg.position);
  if (lg.position === 'sonstiges') {
    addField('Position (Sonstiges)', lg.positionSonstiges);
  }

  addCheckField('Zugaenglich', lg.zugaenglich, [
    { value: 'ja',   label: 'Ja' },
    { value: 'nein', label: 'Nein' }
  ]);
  if (lg.zugaenglich === 'nein') {
    addCheckField('Zugaenglich durch', lg.zugaenglichDurch, [
      { value: 'ewe',      label: 'EWE' },
      { value: 'versorger', label: 'Versorger' }
    ]);
  }

  addCheckField('Gruenflaechen sichern', lg.gruenflaechenSichern, [
    { value: 'ja',   label: 'Ja' },
    { value: 'nein', label: 'Nein' }
  ]);
  if (lg.gruenflaechenSichern === 'ja') {
    const gruenDurchLabels = {
      'anwohner': 'Anwohner',
      'betreiber': 'Betreiber',
      'versorger': 'Versorger',
      'ewe':       'EWE'
    };
    addField('Gruenflaechen durch', gruenDurchLabels[lg.gruenflaechenDurch] || lg.gruenflaechenDurch);
  }

  addCheckField('Parkmoeglichkeit', lg.parkmoeglichkeit, [
    { value: 'ja',   label: 'Ja' },
    { value: 'nein', label: 'Nein' }
  ]);
  if (lg.parkmoeglichkeit === 'nein') {
    addField('Parken durch', lg.parkDurch);
  }

  addCheckField('Verkehrssicherung', lg.verkehrssicherung, [
    { value: 'ja',   label: 'Ja' },
    { value: 'nein', label: 'Nein' }
  ]);

  addSpacing(2);

  // ============================================================
  // STEP 6: RECHNUNGSLEGUNG
  // ============================================================
  addHeader('RECHNUNGSLEGUNG');

  const re = wartung.rechnung || {};

  // Vor Uebergabe
  checkPageBreak(10);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(60, 60, 60);
  doc.text('Vor Uebergabegrenze:', margin, y);
  y += 5;

  const vU = re.vorUebergabe || {};
  addField('Kontakt', vU.kontakt);
  addField('Name', vU.name);
  addField('Anschrift', vU.anschrift);
  addField('Mobil', vU.mobil);
  addField('Freigabe bis', vU.freigabeBis);

  addSpacing(2);

  // Nach Uebergabe
  checkPageBreak(10);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(60, 60, 60);
  doc.text('Nach Uebergabegrenze:', margin, y);
  y += 5;

  const nU = re.nachUebergabe || {};
  addField('Kontakt', nU.kontakt);
  addField('Name', nU.name);
  addField('Anschrift', nU.anschrift);
  addField('Mobil', nU.mobil);
  addField('Freigabe bis', nU.freigabeBis);

  addSpacing(2);

  // ============================================================
  // STEP 7: SCHACHTINSPEKTION
  // ============================================================
  addHeader('SCHACHTINSPEKTION');

  const insp = wartung.inspektion || {};

  // Deckeltyp
  const deckelLabels = {
    'a15':        'A15',
    'b125':       'B125',
    'haube':      'Haube',
    'zweiRiegel': 'Zwei Riegel',
    'haken':      'Haken',
    'megaripp':   'Megaripp'
  };
  addField('Deckeltyp', deckelLabels[insp.deckelTyp] || insp.deckelTyp);

  // Einbauhoehe Deckel
  const einbauhoeheLabels = {
    'ok':              'OK',
    'nicht-ok':        'Nicht OK',
    'erhoehen':        'Erhoehen',
    'nicht-erhoehbar': 'Nicht erhoehbar',
    'kuerzen':         'Kuerzen'
  };
  addInspectionRow('Einbauhoehe Deckel', insp.einbauhoeheDeckel);

  addSpacing(1);

  // Alle Inspektions-Unterpunkte
  addInspectionRow('Gussumrandung B125 (bis 2017)', insp.gussumrandung);
  addInspectionRow('Rahmen Flexo-Abdeckung', insp.rahmenFlexo);
  addInspectionRow('Deckel Zustand', insp.deckelZustand);
  addInspectionRow('Dichtung / Schaumband', insp.dichtungSchaumband);
  addInspectionRow('Dichtung Alt', insp.dichtungAlt);
  addInspectionRow('Rundschnur Flexo', insp.rundschnurFlexo);
  addInspectionRow('Profildichtung Flexo', insp.profildichtungFlexo);
  addInspectionRow('Rahmendichtung Flexo', insp.rahmendichtungFlexo);
  addInspectionRow('Verriegelung', insp.verriegelung);

  // Protector-Ring (Sonderstruktur)
  if (insp.protectorring) {
    checkPageBreak(10);
    doc.setFillColor(230, 230, 230);
    doc.rect(margin, y, pageW - 2 * margin, 6, 'F');
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(33, 33, 33);
    doc.text('Protector-Ring', margin + 2, y + 4.2);
    y += 7;
    addField('  Aktion', insp.protectorring.aktion);
    addField('  Entwaesserung Option', insp.protectorring.entwOption);
    addField('  Entwaesserung Aktion', insp.protectorring.entwAktion);
  }

  addInspectionRow('Isolierkissen', insp.isolierkissen);
  addInspectionRow('Isolierdeckel Flexo', insp.isolierdeckelFlexo);
  addInspectionRow('Hebeleinen Flexo', insp.hebeleinenFlexo);
  addInspectionRow('Schrauben Flexo', insp.schraubenFlexo);
  addInspectionRow('Stehbolzen Flexo', insp.stehbolzenFlexo);
  addInspectionRow('Zwischendeckel', insp.zwischendeckel);
  addInspectionRow('Schachtkoerper', insp.schachtkoerper);
  addInspectionRow('Schachtdurchfuehrung', insp.schachtdurchfuehrung);

  // Deckel nach Wartung
  const deckelNachLabels = {
    'schutzkappen':     'Schutzkappen',
    'verschlossen':     'Verschlossen',
    'erneuert':         'Erneuert',
    'nicht-verschlossen':'Nicht verschlossen'
  };
  addSpacing(1);
  addField('Deckel nach Wartung', deckelNachLabels[insp.deckelNachWartung] || insp.deckelNachWartung);

  addSpacing(2);

  // ============================================================
  // STEP 8: INNENLEBEN
  // ============================================================
  addHeader('INNENLEBEN');

  const inn = wartung.innenleben || {};

  // Schwitzwasser
  if (inn.schwitzwasser) {
    checkPageBreak(10);
    doc.setFillColor(230, 230, 230);
    doc.rect(margin, y, pageW - 2 * margin, 6, 'F');
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(33, 33, 33);
    doc.text('Schwitzwasser', margin + 2, y + 4.2);
    y += 7;
    addField('  Vorhanden', inn.schwitzwasser.vorhanden);
    addField('  Aktion', inn.schwitzwasser.aktion);
    if (inn.schwitzwasser.aktionSonstiges) addField('  Sonstiges', inn.schwitzwasser.aktionSonstiges);
    if (inn.schwitzwasser.ursache) addField('  Ursache', inn.schwitzwasser.ursache);
  }

  // Wasser im Schacht
  if (inn.wasserImSchacht) {
    checkPageBreak(10);
    doc.setFillColor(230, 230, 230);
    doc.rect(margin, y, pageW - 2 * margin, 6, 'F');
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(33, 33, 33);
    doc.text('Wasser im Schacht', margin + 2, y + 4.2);
    y += 7;
    addField('  Vorhanden', inn.wasserImSchacht.vorhanden);
    addField('  Aktion', inn.wasserImSchacht.aktion);
    if (inn.wasserImSchacht.aktionSonstiges) addField('  Sonstiges', inn.wasserImSchacht.aktionSonstiges);
    if (inn.wasserImSchacht.nutzbar) addField('  Nutzbar', inn.wasserImSchacht.nutzbar);
  }

  // Fremdkoerper
  if (inn.fremdkoerper) {
    checkPageBreak(10);
    doc.setFillColor(230, 230, 230);
    doc.rect(margin, y, pageW - 2 * margin, 6, 'F');
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(33, 33, 33);
    doc.text('Fremdkoerper', margin + 2, y + 4.2);
    y += 7;
    addField('  Vorhanden', inn.fremdkoerper.vorhanden);
    addField('  Aktion', inn.fremdkoerper.aktion);
    if (inn.fremdkoerper.aktionSonstiges) addField('  Sonstiges', inn.fremdkoerper.aktionSonstiges);
    addField('  Art', inn.fremdkoerper.art);
  }

  // Auspumpen
  if (inn.auspumpen) {
    checkPageBreak(10);
    doc.setFillColor(230, 230, 230);
    doc.rect(margin, y, pageW - 2 * margin, 6, 'F');
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(33, 33, 33);
    doc.text('Auspumpen', margin + 2, y + 4.2);
    y += 7;
    addField('  Noetig', inn.auspumpen.noetig);
    if (inn.auspumpen.moeglich) addField('  Moeglich', inn.auspumpen.moeglich);
    if (inn.auspumpen.nutzbar) addField('  Nutzbar', inn.auspumpen.nutzbar);
  }

  // Baugruppen (Innenleben)
  if (inn.baugruppen) {
    checkPageBreak(10);
    doc.setFillColor(230, 230, 230);
    doc.rect(margin, y, pageW - 2 * margin, 6, 'F');
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(33, 33, 33);
    doc.text('Baugruppen', margin + 2, y + 4.2);
    y += 7;
    addField('  Eingang', inn.baugruppen.eingang);
    addField('  Ausgang', inn.baugruppen.ausgang);
    addField('  Groesse', inn.baugruppen.groesse);
  }

  addInspectionRow('Boegen', inn.boegen);
  addInspectionRow('Eingangsventil', inn.eingangsventil);
  addInspectionRow('Ausgangsventil', inn.ausgangsventil);
  addInspectionRow('Druckminderer', inn.druckminderer);
  addInspectionRow('KMR-Einsteck-RV', inn.kmrEinsteckRV);
  addInspectionRow('Sockel-Anlage', inn.sockelAnlage);
  addInspectionRow('WZ-Halterung', inn.wzHalterung);

  // Wasserzaehler (umfangreicher Unterblock)
  const wz = inn.wasserzaehler || {};
  checkPageBreak(14);
  doc.setFillColor(220, 235, 245);
  doc.rect(margin, y, pageW - 2 * margin, 7, 'F');
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 90, 140);
  doc.text('Wasserzaehler', margin + 2, y + 5);
  y += 9;

  addField('Hersteller', wz.hersteller);
  addField('Zustand', wz.zustand);
  addField('Aktion', wz.aktion);
  if (wz.aktionSonstiges) addField('Sonstiges', wz.aktionSonstiges);
  addField('Zaehler-Nr. (alt)', wz.zaehlernummer);
  addField('Zaehlerstand (alt)', wz.zaehlerstand);
  addField('Produktionsjahr', wz.produktionsjahr);
  addField('Geeicht bis', wz.geeichtBis);
  addField('Neue Zaehler-Nr.', wz.neueNummer);
  addField('Neuer Zaehlerstand', wz.neuerStand);
  addField('Neues Geeicht bis', wz.neuesGeeichtBis);
  addBoolField('Funk-Zaehler', wz.funk);

  // Schlauchleitungen
  addInspectionRow('Schlauchleitungen', inn.schlauchleitungen);

  addSpacing(2);

  // ============================================================
  // STEP 9: BEGLEITENDE ARBEITEN
  // ============================================================
  addHeader('BEGLEITENDE ARBEITEN');

  const ba = wartung.begleitarbeiten || {};

  // Hilfsfunktion: Array von Checkboxen ausgeben
  function addCheckboxArray(sectionLabel, arr) {
    checkPageBreak(7);
    if (!arr || arr.length === 0) return;
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(90, 90, 90);
    doc.text(sectionLabel + ':', margin, y);
    y += 5;
    (arr || []).forEach(val => {
      checkPageBreak(5);
      doc.setFillColor(0, 161, 225);
      doc.rect(margin + 2, y - 3.2, 3.5, 3.5, 'F');
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text('x', margin + 2.7, y - 0.4);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(33, 33, 33);
      doc.text(String(val), margin + 8, y);
      y += 5;
    });
  }

  addCheckboxArray('Schachtumrandung', ba.schachtumrandung);
  addCheckboxArray('Protector-Ring', ba.protectorring);
  addCheckboxArray('Verlaengerung Alt', ba.verlaengerungAlt);
  addCheckboxArray('Verlaengerung Teleripp', ba.verlaengerungTeleripp);
  addCheckboxArray('Verlaengerung Fixripp', ba.verlaengerungFixripp);

  // Einzelne Booleans
  addBoolField('Fixierband kleben', ba.fixierbandKleben);
  addBoolField('Deckel setzen', ba.deckelSetzen);
  addCheckboxArray('Erdoflaeche', ba.erdoberflaeche);

  addSpacing(2);

  // ============================================================
  // STEP 9b: VERWENDETE ERSATZTEILE
  // ============================================================
  const ersatzteile = wartung.ersatzteile || {};
  const ersatzteilKeys = Object.keys(ersatzteile).filter(k => ersatzteile[k] > 0);

  addHeader('VERWENDETE ERSATZTEILE');

  if (ersatzteilKeys.length === 0) {
    checkPageBreak(7);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(120, 120, 120);
    doc.text('Keine Ersatzteile erfasst.', margin, y);
    y += 6;
  } else {
    // Tabellen-Header
    checkPageBreak(10);
    doc.setFillColor(200, 200, 200);
    doc.rect(margin, y, pageW - 2 * margin, 6, 'F');
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(33, 33, 33);
    doc.text('Artikel-Nr.', margin + 2, y + 4.2);
    doc.text('Bezeichnung', margin + 42, y + 4.2);
    doc.text('Menge', pageW - margin - 18, y + 4.2);
    y += 7;

    // Bekannte Artikel-Bezeichnungen (soweit aus der BAUANLEITUNG bekannt)
    const artikelNamen = {
      '0399301': 'WZ-Schacht-Umrandung B125',
      '0399829': 'Wasserzaehlerschacht-Deckel'
    };

    ersatzteilKeys.forEach((nr, idx) => {
      checkPageBreak(6);
      if (idx % 2 === 0) {
        doc.setFillColor(248, 248, 248);
        doc.rect(margin, y - 3.5, pageW - 2 * margin, 5.5, 'F');
      }
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(33, 33, 33);
      doc.text(nr, margin + 2, y);
      doc.text(artikelNamen[nr] || '-', margin + 42, y);
      doc.text(String(ersatzteile[nr]), pageW - margin - 15, y);
      y += 5.5;
    });
    y += 2;
  }

  addSpacing(2);

  // ============================================================
  // STEP 10: BEMERKUNGEN
  // ============================================================
  addHeader('BEMERKUNGEN');

  const abnahme = wartung.abnahme || {};
  const bemerkungen = abnahme.bemerkungen || '';
  if (bemerkungen.trim()) {
    const lines = doc.splitTextToSize(bemerkungen, pageW - 2 * margin);
    const needed = lines.length * 5 + 4;
    checkPageBreak(needed + 4);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(33, 33, 33);
    doc.text(lines, margin, y);
    y += needed;
  } else {
    checkPageBreak(7);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(120, 120, 120);
    doc.text('Keine Bemerkungen.', margin, y);
    y += 6;
  }

  addSpacing(2);

  // ============================================================
  // FOTOS (aus IndexedDB)
  // ============================================================
  let fotos = [];
  try {
    fotos = await getFotosForWartung(wartung.id);
  } catch (e) {
    fotos = [];
  }

  if (fotos && fotos.length > 0) {
    addHeader('FOTOS');

    const fotoBreite = 55;   // mm pro Foto
    const fotoHoehe = 42;    // mm pro Foto
    const fotosProZeile = 3;
    const fotoAbstand = 3;

    let fotoX = margin;
    let fotoZeile = 0;

    for (let i = 0; i < fotos.length; i++) {
      const foto = fotos[i];
      const col = i % fotosProZeile;

      if (col === 0) {
        // Neue Zeile - pruefen ob Platz
        if (y + fotoHoehe + 10 > pageH - margin) {
          doc.addPage();
          y = margin;
        }
        fotoX = margin;
        if (i > 0) fotoZeile++;
      } else {
        fotoX = margin + col * (fotoBreite + fotoAbstand);
      }

      try {
        // Bildformat ermitteln
        let fmt = 'JPEG';
        if (foto.dataUrl && foto.dataUrl.startsWith('data:image/png')) fmt = 'PNG';

        doc.addImage(foto.dataUrl, fmt, fotoX, y, fotoBreite, fotoHoehe);

        // Beschriftung unter dem Foto
        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        const fotoLabel = foto.stepKey ? foto.stepKey.replace(/_/g, ' ') : '';
        if (fotoLabel) {
          doc.text(fotoLabel, fotoX, y + fotoHoehe + 3, { maxWidth: fotoBreite });
        }
      } catch (e) {
        // Bild konnte nicht eingebettet werden - Platzhalter zeichnen
        doc.setDrawColor(180, 180, 180);
        doc.rect(fotoX, y, fotoBreite, fotoHoehe);
        doc.setFontSize(7);
        doc.setTextColor(150, 150, 150);
        doc.text('Foto n.v.', fotoX + fotoBreite / 2, y + fotoHoehe / 2, { align: 'center' });
      }

      // Naechste Zeile nach je fotosProZeile Fotos
      if ((i + 1) % fotosProZeile === 0) {
        y += fotoHoehe + 8;
      }
    }
    // Letzte unvollstaendige Zeile abschliessen
    if (fotos.length % fotosProZeile !== 0) {
      y += fotoHoehe + 8;
    }

    addSpacing(2);
  }

  // ============================================================
  // UNTERSCHRIFTEN
  // ============================================================
  const hatUnterschriftMA = abnahme.unterschriftMitarbeiter && abnahme.unterschriftMitarbeiter.length > 50;
  const hatUnterschriftKunde = abnahme.unterschriftKunde && abnahme.unterschriftKunde.length > 50;

  if (hatUnterschriftMA || hatUnterschriftKunde) {
    addHeader('UNTERSCHRIFTEN');

    const sigBreite = 75;
    const sigHoehe = 28;
    const sigAbstand = 15;

    checkPageBreak(sigHoehe + 20);

    if (hatUnterschriftMA) {
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('EWE-Mitarbeiter:', margin, y);
      try {
        doc.addImage(abnahme.unterschriftMitarbeiter, 'PNG', margin, y + 2, sigBreite, sigHoehe);
      } catch (e) { /* Unterschrift nicht verfuegbar */ }
    }

    if (hatUnterschriftKunde) {
      const xKunde = margin + sigBreite + sigAbstand;
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('Abnahme vor Ort:', xKunde, y);
      try {
        doc.addImage(abnahme.unterschriftKunde, 'PNG', xKunde, y + 2, sigBreite, sigHoehe);
      } catch (e) { /* Unterschrift nicht verfuegbar */ }
    }

    y += sigHoehe + 10;

    // Unterschrift-Linien
    doc.setDrawColor(100, 100, 100);
    doc.line(margin, y, margin + sigBreite, y);
    if (hatUnterschriftKunde) {
      doc.line(margin + sigBreite + sigAbstand, y, margin + 2 * sigBreite + sigAbstand, y);
    }
    y += 4;

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    if (hatUnterschriftMA) {
      doc.text(abnahme.eweMitarbeiter || 'EWE-Mitarbeiter', margin, y);
    }
    if (hatUnterschriftKunde) {
      doc.text(abnahme.abnahmeVorOrt || 'Abnehmer vor Ort', margin + sigBreite + sigAbstand, y);
    }
    y += 5;
  }

  // ============================================================
  // FOOTER: Datum + Mitarbeiter + Abnahme
  // ============================================================
  addSpacing(4);
  addDivider();

  checkPageBreak(12);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(60, 60, 60);
  doc.text('ABNAHME', margin, y);
  y += 5;

  addField('Datum', abnahme.datum);
  addField('EWE-Mitarbeiter', abnahme.eweMitarbeiter);
  addField('Abnahme vor Ort', abnahme.abnahmeVorOrt);

  // Seitenzahlen auf allen Seiten
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(150, 150, 150);
    doc.text(
      'Seite ' + p + ' von ' + totalPages,
      pageW - margin,
      pageH - 8,
      { align: 'right' }
    );
    doc.text(
      'EWE Schachtwartung | ' + (wartung.id || '') + ' | ' + (wartung.einsatzort?.datum || ''),
      margin,
      pageH - 8
    );
  }

  return doc;
}

// ============================================================
// exportAndEmail: PDF generieren, herunterladen, Mailto oeffnen
// ============================================================
async function exportAndEmail(wartung) {
  // Sicherstellen, dass jsPDF verfuegbar ist
  if (!window.jspdf || !window.jspdf.jsPDF) {
    alert('PDF-Bibliothek (jsPDF) ist nicht geladen. Bitte Seite neu laden.');
    return;
  }

  let doc;
  try {
    doc = await generatePDF(wartung);
  } catch (e) {
    console.error('PDF-Generierung fehlgeschlagen:', e);
    alert('Fehler beim Erstellen des PDFs: ' + e.message);
    return;
  }

  // Dateiname
  const datum = (wartung.einsatzort && wartung.einsatzort.datum) ? wartung.einsatzort.datum : 'kein-datum';
  const dateiname = 'Wartung_' + (wartung.id || 'unbekannt') + '_' + datum + '.pdf';

  // PDF als Blob herunterladen
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = dateiname;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);

  // E-Mail-Entwurf mit Informationen oeffnen
  // Hinweis: mailto: kann keine Dateiattachments uebertragen.
  // Die heruntergeladene PDF muss manuell angehaengt werden.
  const name = (wartung.einsatzort && wartung.einsatzort.name) ? wartung.einsatzort.name : '';
  const anschrift = (wartung.einsatzort && wartung.einsatzort.anschrift) ? wartung.einsatzort.anschrift : '';
  const mitarbeiter = (wartung.abnahme && wartung.abnahme.eweMitarbeiter) ? wartung.abnahme.eweMitarbeiter : '';
  const status = wartung.status === 'abgeschlossen' ? 'Abgeschlossen' : 'Offen';

  const subject = encodeURIComponent('Wartungsbericht ' + (wartung.id || ''));
  const body = encodeURIComponent(
    'Wartungsbericht ' + (wartung.id || '') + '\n' +
    'Datum: ' + datum + '\n' +
    'Einsatzort: ' + name + (anschrift ? ', ' + anschrift : '') + '\n' +
    'Mitarbeiter: ' + mitarbeiter + '\n' +
    'Status: ' + status + '\n\n' +
    'Bitte PDF aus dem Download-Ordner anhaengen: ' + dateiname + '\n\n' +
    'Mit freundlichen Gruessen\n' +
    'EWE Schachtwartung'
  );

  setTimeout(() => {
    window.open('mailto:?subject=' + subject + '&body=' + body, '_blank');
  }, 800); // Kurze Verzoegerung damit der Download starten kann
}
