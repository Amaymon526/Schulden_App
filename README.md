# 💶 Schulden-Tracker

Eine simple Web-App, um Schulden zu tracken. **Angular-Frontend** + kleines **Node/Express-Backend**, das die Daten in echten **CSV-Dateien** speichert (keine echte Datenbank nötig).

## Funktionen

- **Zwei Schuldenarten:** `fix` (feste Monatsrate, verbindlich) und `flexibel` (Aussetzen ok)
- **Anlegen:** Name, Gesamtbetrag, bereits gezahlter Betrag, Monatsrate → Restbetrag wird berechnet
- **Dashboard:** Gesamt-Restschuld, monatliche Belastung, „schuldenfrei in X Monaten", Fortschrittsbalken pro Schuld
- **Monats-Check:** pro Schuld und Monat ein Klick: **✓ Bezahlt** / **✗ Ausgesetzt** / **✎ eigener Betrag**
- Bearbeiten & Löschen von Schulden, Monat vor-/zurückblättern

## Struktur

```
sculdentacker/
├── server/          Node/Express-Backend (API + CSV)
│   ├── index.js     API-Endpunkte
│   ├── csv.js       quote-sicheres CSV lesen/schreiben
│   ├── store.js     Datenzugriff auf die CSV-Dateien
│   └── data/
│       ├── schulden.csv    (wird automatisch angelegt)
│       └── zahlungen.csv    (wird automatisch angelegt)
└── frontend/        Angular-App (Dashboard, Schulden, Monats-Check)
```

## Installation & Start

Einmalig alle Abhängigkeiten installieren:

```bash
npm run install:all
```

Danach beides mit **einem Befehl** starten:

```bash
npm start
```

- Frontend: <http://localhost:4200>
- Backend-API: <http://localhost:3000>

Das Frontend leitet `/api`-Anfragen automatisch ans Backend weiter (Proxy).

## Datenspeicherung

Alle Daten liegen als CSV in `server/data/`. Die Dateien lassen sich direkt in Excel/LibreOffice öffnen oder sichern.

| `schulden.csv` | id, name, typ, gesamtBetrag, vorherGezahlt, monatsRate, erstelltAm |
| -------------- | ------------------------------------------------------------------ |
| `zahlungen.csv` | id, schuldId, monat (YYYY-MM), betrag, status |
