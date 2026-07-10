import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DebtService } from './debt.service';
import { Debt } from './models';

const MONATE = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
];

function monatKey(d: Date): string {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

@Component({
  selector: 'app-monat',
  imports: [CurrencyPipe, FormsModule],
  template: `
    <div class="month-nav">
      <button class="btn btn-round" (click)="wechsle(-1)" aria-label="Voriger Monat">‹</button>
      <div class="month-label">
        <span>{{ monatsLabel() }}</span>
        @if (istAktuellerMonat()) { <small class="tag-now">aktueller Monat</small> }
      </div>
      <button class="btn btn-round" (click)="wechsle(1)" aria-label="Nächster Monat">›</button>
    </div>

    @if (svc.debts().length === 0) {
      <div class="empty"><p>Keine Schulden vorhanden — lege zuerst eine an.</p></div>
    } @else {
      <div class="cards">
        @for (d of svc.debts(); track d.id) {
          @let p = svc.paymentFor(d.id, monat());
          <article class="card checkin" [class.done]="d.abbezahlt">
            <div class="checkin-head">
              <div>
                <h3>{{ d.name }}</h3>
                <span class="badge" [class.badge-fix]="d.typ === 'fix'" [class.badge-flex]="d.typ === 'flexibel'">
                  {{ d.typ }}
                </span>
                @if (d.abbezahlt) { <span class="badge badge-done">✓ abbezahlt</span> }
              </div>
              <div class="checkin-rate">
                Rate: <strong>{{ d.monatsRate | currency: 'EUR' }}</strong>
              </div>
            </div>

            <div class="checkin-status">
              @if (p) {
                @switch (p.status) {
                  @case ('bezahlt') { <span class="pill pill-ok">✓ Bezahlt · {{ p.betrag | currency: 'EUR' }}</span> }
                  @case ('ausgesetzt') {
                    <span class="pill" [class.pill-warn]="d.typ === 'fix'" [class.pill-muted]="d.typ === 'flexibel'">
                      ✗ Ausgesetzt{{ d.typ === 'fix' ? ' (fix!)' : '' }}
                    </span>
                  }
                  @default { <span class="pill pill-edit">✎ {{ p.betrag | currency: 'EUR' }} gezahlt</span> }
                }
              } @else {
                <span class="pill pill-empty">noch nichts eingetragen</span>
              }
            </div>

            @if (editId() === d.id) {
              <div class="custom-edit">
                <input type="number" min="0" step="0.01" [(ngModel)]="customBetrag" name="cb" />
                <button class="btn btn-small btn-primary" (click)="customSpeichern(d)">Speichern</button>
                <button class="btn btn-small" (click)="editId.set(null)">Abbrechen</button>
              </div>
            } @else {
              <div class="checkin-actions">
                <button class="btn btn-small btn-ok" (click)="bezahlt(d)">✓ Bezahlt</button>
                <button class="btn btn-small btn-warn" (click)="ausgesetzt(d)">✗ Ausgesetzt</button>
                <button class="btn btn-small" (click)="customStart(d)">✎ Betrag</button>
                @if (p) {
                  <button class="btn btn-small btn-ghost" (click)="zuruecksetzen(d)">↺</button>
                }
              </div>
            }
          </article>
        }
      </div>
    }
  `,
})
export class Monat {
  protected svc = inject(DebtService);

  private heute = new Date();
  protected monat = signal(monatKey(this.heute));
  protected editId = signal<string | null>(null);
  protected customBetrag = 0;

  protected monatsLabel = computed(() => {
    const [y, m] = this.monat().split('-').map(Number);
    return `${MONATE[m - 1]} ${y}`;
  });

  protected istAktuellerMonat = computed(() => this.monat() === monatKey(this.heute));

  wechsle(delta: number) {
    const [y, m] = this.monat().split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    this.monat.set(monatKey(d));
    this.editId.set(null);
  }

  async bezahlt(d: Debt) {
    await this.svc.savePayment({ schuldId: d.id, monat: this.monat(), betrag: d.monatsRate, status: 'bezahlt' });
  }

  async ausgesetzt(d: Debt) {
    await this.svc.savePayment({ schuldId: d.id, monat: this.monat(), betrag: 0, status: 'ausgesetzt' });
  }

  customStart(d: Debt) {
    const p = this.svc.paymentFor(d.id, this.monat());
    this.customBetrag = p ? p.betrag : d.monatsRate;
    this.editId.set(d.id);
  }

  async customSpeichern(d: Debt) {
    await this.svc.savePayment({
      schuldId: d.id,
      monat: this.monat(),
      betrag: Number(this.customBetrag) || 0,
      status: 'angepasst',
    });
    this.editId.set(null);
  }

  async zuruecksetzen(d: Debt) {
    await this.svc.deletePayment(d.id, this.monat());
  }
}
