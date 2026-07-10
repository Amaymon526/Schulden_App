// Express-Backend fuer den Schulden-Tracker.
// Speichert alles in echten CSV-Dateien (server/data/*.csv), keine echte DB.
import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import {
  ensureFiles,
  readDebts,
  writeDebts,
  readPayments,
  writePayments,
} from './store.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

ensureFiles();

// ---- Berechnungen -----------------------------------------------------------

function enrichDebt(debt, payments) {
  const zahlungen = payments.filter((p) => p.schuldId === debt.id);
  const summeZahlungen = zahlungen.reduce((s, p) => s + p.betrag, 0);
  const bezahltGesamt = debt.vorherGezahlt + summeZahlungen;
  const restBetrag = Math.max(0, debt.gesamtBetrag - bezahltGesamt);
  const restMonate = debt.monatsRate > 0 ? Math.ceil(restBetrag / debt.monatsRate) : null;
  const fortschritt = debt.gesamtBetrag > 0
    ? Math.min(1, bezahltGesamt / debt.gesamtBetrag)
    : 1;
  return {
    ...debt,
    summeZahlungen,
    bezahltGesamt,
    restBetrag,
    restMonate,
    fortschritt,
    abbezahlt: restBetrag <= 0,
  };
}

function buildSummary(debtsEnriched) {
  const aktive = debtsEnriched.filter((d) => !d.abbezahlt);
  const gesamtRest = debtsEnriched.reduce((s, d) => s + d.restBetrag, 0);
  const gesamtSchulden = debtsEnriched.reduce((s, d) => s + d.gesamtBetrag, 0);
  const monatlicheBelastung = aktive.reduce((s, d) => s + d.monatsRate, 0);
  const schuldenfreiIn = aktive.reduce(
    (max, d) => (d.restMonate && d.restMonate > max ? d.restMonate : max),
    0
  );
  return {
    gesamtRest,
    gesamtSchulden,
    monatlicheBelastung,
    schuldenfreiIn,
    anzahlSchulden: debtsEnriched.length,
    anzahlAbbezahlt: debtsEnriched.filter((d) => d.abbezahlt).length,
  };
}

function getState() {
  const debts = readDebts();
  const payments = readPayments();
  const debtsEnriched = debts.map((d) => enrichDebt(d, payments));
  return {
    debts: debtsEnriched,
    payments,
    summary: buildSummary(debtsEnriched),
  };
}

// ---- Routen -----------------------------------------------------------------

// Kompletter Zustand in einem Aufruf (Dashboard + Listen brauchen alles).
app.get('/api/state', (req, res) => {
  res.json(getState());
});

// Neue Schuld anlegen
app.post('/api/debts', (req, res) => {
  const { name, typ, gesamtBetrag, vorherGezahlt, monatsRate } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Name fehlt' });
  }
  const debts = readDebts();
  const neu = {
    id: crypto.randomUUID(),
    name: String(name).trim(),
    typ: typ === 'flexibel' ? 'flexibel' : 'fix',
    gesamtBetrag: Number(gesamtBetrag) || 0,
    vorherGezahlt: Number(vorherGezahlt) || 0,
    monatsRate: Number(monatsRate) || 0,
    erstelltAm: new Date().toISOString().slice(0, 7), // YYYY-MM
  };
  debts.push(neu);
  writeDebts(debts);
  res.status(201).json(getState());
});

// Schuld bearbeiten (z.B. Rate aendern)
app.put('/api/debts/:id', (req, res) => {
  const debts = readDebts();
  const idx = debts.findIndex((d) => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Schuld nicht gefunden' });

  const d = debts[idx];
  const { name, typ, gesamtBetrag, vorherGezahlt, monatsRate } = req.body || {};
  if (name !== undefined) d.name = String(name).trim();
  if (typ !== undefined) d.typ = typ === 'flexibel' ? 'flexibel' : 'fix';
  if (gesamtBetrag !== undefined) d.gesamtBetrag = Number(gesamtBetrag) || 0;
  if (vorherGezahlt !== undefined) d.vorherGezahlt = Number(vorherGezahlt) || 0;
  if (monatsRate !== undefined) d.monatsRate = Number(monatsRate) || 0;

  writeDebts(debts);
  res.json(getState());
});

// Schuld loeschen (inkl. zugehoeriger Zahlungen)
app.delete('/api/debts/:id', (req, res) => {
  const debts = readDebts();
  const gefiltert = debts.filter((d) => d.id !== req.params.id);
  if (gefiltert.length === debts.length) {
    return res.status(404).json({ error: 'Schuld nicht gefunden' });
  }
  writeDebts(gefiltert);
  const payments = readPayments().filter((p) => p.schuldId !== req.params.id);
  writePayments(payments);
  res.json(getState());
});

// Monatliche Zahlung eintragen/aktualisieren (Upsert nach schuldId + monat)
app.post('/api/payments', (req, res) => {
  const { schuldId, monat, betrag, status } = req.body || {};
  if (!schuldId || !monat) {
    return res.status(400).json({ error: 'schuldId und monat noetig' });
  }
  const debts = readDebts();
  if (!debts.some((d) => d.id === schuldId)) {
    return res.status(404).json({ error: 'Schuld nicht gefunden' });
  }
  const payments = readPayments();
  const idx = payments.findIndex((p) => p.schuldId === schuldId && p.monat === monat);
  const eintrag = {
    id: idx === -1 ? crypto.randomUUID() : payments[idx].id,
    schuldId,
    monat,
    betrag: Number(betrag) || 0,
    status: ['bezahlt', 'ausgesetzt', 'angepasst'].includes(status) ? status : 'angepasst',
  };
  if (idx === -1) payments.push(eintrag);
  else payments[idx] = eintrag;
  writePayments(payments);
  res.status(201).json(getState());
});

// Zahlung wieder entfernen (z.B. Monat zuruecksetzen)
app.delete('/api/payments', (req, res) => {
  const { schuldId, monat } = req.query;
  if (!schuldId || !monat) {
    return res.status(400).json({ error: 'schuldId und monat noetig' });
  }
  const payments = readPayments().filter(
    (p) => !(p.schuldId === schuldId && p.monat === monat)
  );
  writePayments(payments);
  res.json(getState());
});

app.listen(PORT, () => {
  console.log(`Schulden-Tracker Backend laeuft auf http://localhost:${PORT}`);
});
