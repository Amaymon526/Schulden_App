import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DebtService } from './debt.service';
import { Debt, DebtInput, SchuldTyp } from './models';

function leeresFormular(): DebtInput {
  return { name: '', typ: 'fix', gesamtBetrag: 0, vorherGezahlt: 0, monatsRate: 0 };
}

@Component({
  selector: 'app-schulden',
  imports: [CurrencyPipe, FormsModule],
  template: `
    <div class="section-head">
      <h2>{{ editId() ? 'Schuld bearbeiten' : 'Neue Schuld anlegen' }}</h2>
    </div>

    <form class="card form" (ngSubmit)="speichern()">
      <div class="field">
        <label>Name</label>
        <input name="name" [(ngModel)]="form.name" placeholder="z.B. Auto-Kredit" required />
      </div>

      <div class="field">
        <label>Art</label>
        <div class="segmented">
          <button type="button" [class.active]="form.typ === 'fix'" (click)="setTyp('fix')">
            fix (feste Rate)
          </button>
          <button type="button" [class.active]="form.typ === 'flexibel'" (click)="setTyp('flexibel')">
            flexibel (Aussetzen ok)
          </button>
        </div>
      </div>

      <div class="field-row">
        <div class="field">
          <label>Gesamtbetrag (€)</label>
          <input name="gesamt" type="number" min="0" step="0.01" [(ngModel)]="form.gesamtBetrag" />
        </div>
        <div class="field">
          <label>Bereits gezahlt (€)</label>
          <input name="vorher" type="number" min="0" step="0.01" [(ngModel)]="form.vorherGezahlt" />
        </div>
        <div class="field">
          <label>Monatsrate (€)</label>
          <input name="rate" type="number" min="0" step="0.01" [(ngModel)]="form.monatsRate" />
        </div>
      </div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary" [disabled]="!form.name.trim()">
          {{ editId() ? 'Änderungen speichern' : 'Schuld anlegen' }}
        </button>
        @if (editId()) {
          <button type="button" class="btn" (click)="abbrechen()">Abbrechen</button>
        }
      </div>
    </form>

    <div class="section-head">
      <h2>Bestehende Schulden</h2>
    </div>

    @if (svc.debts().length === 0) {
      <div class="empty"><p>Noch keine Schulden angelegt.</p></div>
    } @else {
      <div class="cards">
        @for (d of svc.debts(); track d.id) {
          <article class="card row-card">
            <div class="row-main">
              <h3>{{ d.name }}</h3>
              <span class="badge" [class.badge-fix]="d.typ === 'fix'" [class.badge-flex]="d.typ === 'flexibel'">
                {{ d.typ }}
              </span>
            </div>
            <div class="row-meta">
              <span>Rest: <strong>{{ d.restBetrag | currency: 'EUR' }}</strong></span>
              <span>Gesamt: {{ d.gesamtBetrag | currency: 'EUR' }}</span>
              <span>Rate: {{ d.monatsRate | currency: 'EUR' }}</span>
            </div>
            <div class="row-actions">
              <button class="btn btn-small" (click)="bearbeiten(d)">Bearbeiten</button>
              <button class="btn btn-small btn-danger" (click)="loeschen(d)">Löschen</button>
            </div>
          </article>
        }
      </div>
    }
  `,
})
export class Schulden {
  protected svc = inject(DebtService);
  protected form: DebtInput = leeresFormular();
  protected editId = signal<string | null>(null);

  setTyp(typ: SchuldTyp) {
    this.form.typ = typ;
  }

  async speichern() {
    if (!this.form.name.trim()) return;
    const daten: DebtInput = {
      name: this.form.name,
      typ: this.form.typ,
      gesamtBetrag: Number(this.form.gesamtBetrag) || 0,
      vorherGezahlt: Number(this.form.vorherGezahlt) || 0,
      monatsRate: Number(this.form.monatsRate) || 0,
    };
    const id = this.editId();
    if (id) {
      await this.svc.updateDebt(id, daten);
    } else {
      await this.svc.addDebt(daten);
    }
    this.abbrechen();
  }

  bearbeiten(d: Debt) {
    this.editId.set(d.id);
    this.form = {
      name: d.name,
      typ: d.typ,
      gesamtBetrag: d.gesamtBetrag,
      vorherGezahlt: d.vorherGezahlt,
      monatsRate: d.monatsRate,
    };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  abbrechen() {
    this.editId.set(null);
    this.form = leeresFormular();
  }

  async loeschen(d: Debt) {
    if (confirm(`"${d.name}" wirklich löschen? Alle zugehörigen Zahlungen werden entfernt.`)) {
      await this.svc.deleteDebt(d.id);
      if (this.editId() === d.id) this.abbrechen();
    }
  }
}
