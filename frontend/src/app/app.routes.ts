import { Routes } from '@angular/router';
import { REPARTI } from './components/dipartimenti/reparti';
import { HomeIpmComponent } from './components/layout/home-ipm/home-ipm.component';
import { adminGuard } from './core/admin.guard';

// Home: l'insegna IPM. Il vecchio template "Circuito" (components/layout/home) resta nel codice ma non ha una route.
export const routes: Routes = [
  { path: '', component: HomeIpmComponent, title: 'Albero di Natale – IPM' },
  // amministrazione: Jessica, Giuseppe B., Macwell, Victor (tutte le luci, effetti, persone e PIN)
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./components/admin/admin.component').then((m) => m.AdminComponent),
    title: 'IPM – Admin',
  },
  { path: 'regia', redirectTo: 'admin' },
  // vecchi indirizzi dei template
  { path: 'template/4/it', redirectTo: 'it' },
  { path: 'template/:n', redirectTo: '' },

  // finestra del PIN: dal PIN si apre il reparto della persona
  {
    path: 'accesso',
    loadComponent: () => import('./components/layout/accesso/accesso.component').then((m) => m.AccessoComponent),
    title: 'IPM – Accesso',
  },

  // un QR code per reparto: http://<server>/<slug>, es. /it, /gare, /area-tecnica.
  // Si guardano senza PIN; per accendere la propria luce o girare la ruota serve il PIN (lo controlla anche il backend).
  ...REPARTI.map((reparto) => ({
    path: reparto.slug,
    loadComponent: () => import('./components/dipartimenti/reparto/reparto-page.component').then((m) => m.RepartoPageComponent),
    data: { reparto },
    title: `IPM – Reparto ${reparto.name}`,
  })),

  { path: '**', redirectTo: '' },
];
