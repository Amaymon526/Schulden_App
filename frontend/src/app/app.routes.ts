import { Routes } from '@angular/router';
import { Dashboard } from './dashboard';
import { Schulden } from './schulden';
import { Monat } from './monat';

export const routes: Routes = [
  { path: '', component: Dashboard, title: 'Dashboard' },
  { path: 'schulden', component: Schulden, title: 'Schulden verwalten' },
  { path: 'monat', component: Monat, title: 'Monats-Check' },
  { path: '**', redirectTo: '' },
];
