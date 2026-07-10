import { Component, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DebtService } from './debt.service';

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, RouterLink],
  template: `
    <section class="stats">
      <div class="stat">
        <span class="stat-label">Restschuld gesamt</span>
        <span class="stat-value danger">{{ svc.summary().gesamtRest | currency: 'EUR' }}</span>
      </div>
      <div class="stat">
        <span class="stat-label">Pro Monat</span>
        <span class="stat-value">{{ svc.summary().monatlicheBelastung | currency: 'EUR' }}</span>
      </div>
      <div class="stat">
        <span class="stat-label">Schuldenfrei in</span>
        <span class="stat-value">
          @if (svc.summary().schuldenfreiIn > 0) {
            {{ svc.summary().schuldenfreiIn }} Mon.
          } @else {
            —
          }
        </span>
      </div>
      <div class="stat">
        <span class="stat-label">Schulden</span>
        <span class="stat-value">
          {{ svc.summary().anzahlSchulden - svc.summary().anzahlAbbezahlt }} aktiv
          <small>/ {{ svc.summary().anzahlAbbezahlt }} fertig</small>
        </span>
      </div>
    </section>

    <div class="section-head">
      <h2>Meine Schulden</h2>
      <a class="btn btn-primary" routerLink="/schulden">+ Neue Schuld</a>
    </div>

    @if (svc.debts().length === 0) {
      <div class="empty">
        <p>Noch keine Schulden erfasst.</p>
        <a class="btn btn-primary" routerLink="/schulden">Erste Schuld anlegen</a>
      </div>
    } @else {
      <div class="cards">
        @for (d of svc.debts(); track d.id) {
          <article class="card debt-card" [class.done]="d.abbezahlt">
            <div class="debt-head">
              <div>
                <h3>{{ d.name }}</h3>
                <span class="badge" [class.badge-fix]="d.typ === 'fix'" [class.badge-flex]="d.typ === 'flexibel'">
                  {{ d.typ === 'fix' ? 'fix' : 'flexibel' }}
                </span>
                @if (d.abbezahlt) {
                  <span class="badge badge-done">✓ abbezahlt</span>
                }
              </div>
              <div class="debt-rest">
                <span class="rest-value">{{ d.restBetrag | currency: 'EUR' }}</span>
                <span class="rest-of">von {{ d.gesamtBetrag | currency: 'EUR' }}</span>
              </div>
            </div>

            <div class="progress">
              <div class="progress-bar" [style.width.%]="d.fortschritt * 100"></div>
            </div>

            <div class="debt-meta">
              <span>Rate: <strong>{{ d.monatsRate | currency: 'EUR' }}</strong>/Monat</span>
              @if (!d.abbezahlt && d.restMonate !== null) {
                <span>noch ~{{ d.restMonate }} Monate</span>
              } @else if (!d.abbezahlt && d.restMonate === null) {
                <span>keine Rate gesetzt</span>
              }
            </div>
          </article>
        }
      </div>
    }
  `,
})
export class Dashboard {
  protected svc = inject(DebtService);
}
