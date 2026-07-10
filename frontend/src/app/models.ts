// Gemeinsame Typdefinitionen fuer Frontend <-> Backend.

export type SchuldTyp = 'fix' | 'flexibel';
export type ZahlStatus = 'bezahlt' | 'ausgesetzt' | 'angepasst';

// Eine Schuld inkl. der vom Backend berechneten Felder.
export interface Debt {
  id: string;
  name: string;
  typ: SchuldTyp;
  gesamtBetrag: number;
  vorherGezahlt: number;
  monatsRate: number;
  erstelltAm: string;
  // berechnet vom Server:
  summeZahlungen: number;
  bezahltGesamt: number;
  restBetrag: number;
  restMonate: number | null;
  fortschritt: number; // 0..1
  abbezahlt: boolean;
}

export interface Payment {
  id: string;
  schuldId: string;
  monat: string; // YYYY-MM
  betrag: number;
  status: ZahlStatus;
}

export interface Summary {
  gesamtRest: number;
  gesamtSchulden: number;
  monatlicheBelastung: number;
  schuldenfreiIn: number; // Monate
  anzahlSchulden: number;
  anzahlAbbezahlt: number;
}

export interface AppState {
  debts: Debt[];
  payments: Payment[];
  summary: Summary;
}

// Eingabe beim Anlegen/Bearbeiten einer Schuld.
export interface DebtInput {
  name: string;
  typ: SchuldTyp;
  gesamtBetrag: number;
  vorherGezahlt: number;
  monatsRate: number;
}
