// Zentraler Zustand + API-Zugriff. Haelt den kompletten App-Zustand als Signals.
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppState, Debt, DebtInput, Payment, Summary, ZahlStatus } from './models';

const EMPTY_SUMMARY: Summary = {
  gesamtRest: 0,
  gesamtSchulden: 0,
  monatlicheBelastung: 0,
  schuldenfreiIn: 0,
  anzahlSchulden: 0,
  anzahlAbbezahlt: 0,
};

@Injectable({ providedIn: 'root' })
export class DebtService {
  private http = inject(HttpClient);
  private base = '/api';

  readonly debts = signal<Debt[]>([]);
  readonly payments = signal<Payment[]>([]);
  readonly summary = signal<Summary>(EMPTY_SUMMARY);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private apply(state: AppState) {
    this.debts.set(state.debts);
    this.payments.set(state.payments);
    this.summary.set(state.summary);
  }

  // Fuehrt eine API-Anfrage aus und uebernimmt den zurueckgegebenen Zustand.
  private async run(req: Promise<AppState>) {
    try {
      this.error.set(null);
      this.apply(await req);
    } catch {
      this.error.set('Aktion fehlgeschlagen — laeuft das Backend (Port 3000)?');
    }
  }

  async load() {
    this.loading.set(true);
    await this.run(firstValueFrom(this.http.get<AppState>(`${this.base}/state`)));
    this.loading.set(false);
  }

  addDebt(data: DebtInput) {
    return this.run(firstValueFrom(this.http.post<AppState>(`${this.base}/debts`, data)));
  }

  updateDebt(id: string, data: DebtInput) {
    return this.run(firstValueFrom(this.http.put<AppState>(`${this.base}/debts/${id}`, data)));
  }

  deleteDebt(id: string) {
    return this.run(firstValueFrom(this.http.delete<AppState>(`${this.base}/debts/${id}`)));
  }

  savePayment(p: { schuldId: string; monat: string; betrag: number; status: ZahlStatus }) {
    return this.run(firstValueFrom(this.http.post<AppState>(`${this.base}/payments`, p)));
  }

  deletePayment(schuldId: string, monat: string) {
    return this.run(
      firstValueFrom(
        this.http.delete<AppState>(`${this.base}/payments`, { params: { schuldId, monat } })
      )
    );
  }

  paymentFor(schuldId: string, monat: string): Payment | undefined {
    return this.payments().find((p) => p.schuldId === schuldId && p.monat === monat);
  }
}
