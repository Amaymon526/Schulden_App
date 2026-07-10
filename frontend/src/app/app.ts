import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { DebtService } from './debt.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected svc = inject(DebtService);

  constructor() {
    // Beim Start den kompletten Zustand vom Backend laden.
    this.svc.load();
  }
}
