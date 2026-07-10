// Datenschicht: liest & schreibt die beiden CSV-Dateien.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rowsToObjects, objectsToCsv } from './csv.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const DEBTS_FILE = path.join(DATA_DIR, 'schulden.csv');
const PAYMENTS_FILE = path.join(DATA_DIR, 'zahlungen.csv');

const DEBT_HEADERS = ['id', 'name', 'typ', 'gesamtBetrag', 'vorherGezahlt', 'monatsRate', 'erstelltAm'];
const PAYMENT_HEADERS = ['id', 'schuldId', 'monat', 'betrag', 'status'];

// Stellt sicher, dass Ordner und Dateien mit Kopfzeile existieren.
export function ensureFiles() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DEBTS_FILE)) {
    fs.writeFileSync(DEBTS_FILE, objectsToCsv(DEBT_HEADERS, []), 'utf8');
  }
  if (!fs.existsSync(PAYMENTS_FILE)) {
    fs.writeFileSync(PAYMENTS_FILE, objectsToCsv(PAYMENT_HEADERS, []), 'utf8');
  }
}

function num(value) {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

export function readDebts() {
  ensureFiles();
  const text = fs.readFileSync(DEBTS_FILE, 'utf8');
  const { objects } = rowsToObjects(text);
  return objects
    .filter((o) => o.id) // leere Zeilen ignorieren
    .map((o) => ({
      id: o.id,
      name: o.name,
      typ: o.typ === 'flexibel' ? 'flexibel' : 'fix',
      gesamtBetrag: num(o.gesamtBetrag),
      vorherGezahlt: num(o.vorherGezahlt),
      monatsRate: num(o.monatsRate),
      erstelltAm: o.erstelltAm,
    }));
}

export function writeDebts(debts) {
  ensureFiles();
  fs.writeFileSync(DEBTS_FILE, objectsToCsv(DEBT_HEADERS, debts), 'utf8');
}

export function readPayments() {
  ensureFiles();
  const text = fs.readFileSync(PAYMENTS_FILE, 'utf8');
  const { objects } = rowsToObjects(text);
  return objects
    .filter((o) => o.id)
    .map((o) => ({
      id: o.id,
      schuldId: o.schuldId,
      monat: o.monat,
      betrag: num(o.betrag),
      status: o.status || 'angepasst',
    }));
}

export function writePayments(payments) {
  ensureFiles();
  fs.writeFileSync(PAYMENTS_FILE, objectsToCsv(PAYMENT_HEADERS, payments), 'utf8');
}
