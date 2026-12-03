import { Routes } from '@angular/router';
import { DEPARTMENTS } from './departments';
import { DepartmentComponent } from './department.component';
import { HomeComponent } from './home.component';
import { HomeNordicComponent } from './home-nordic.component';
import { HomeArcadeComponent } from './home-arcade.component';
import { HomeIpmComponent } from './home-ipm.component';
import { ItDepartmentComponent } from './it-department.component';
import { ItIpmComponent } from './it-ipm.component';

export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'Albero di Natale' },
  // template alternativi della home, da provare e confrontare
  { path: 'template/1', component: HomeComponent, title: 'Albero di Natale – Template 1 · Circuito' },
  { path: 'template/2', component: HomeNordicComponent, title: 'Albero di Natale – Template 2 · Nordico' },
  { path: 'template/3', component: HomeArcadeComponent, title: 'Albero di Natale – Template 3 · Arcade' },
  { path: 'template/4', component: HomeIpmComponent, title: 'Albero di Natale – Template 4 · IPM' },
  { path: 'template/4/it', component: ItIpmComponent, title: 'IPM – Reparto IT' },
  // l'IT ha una pagina tutta sua
  { path: 'it', component: ItDepartmentComponent, title: 'Albero di Natale – IT' },
  ...DEPARTMENTS.filter((d) => d.slug !== 'it').map((department) => ({
    path: department.slug,
    component: DepartmentComponent,
    data: { department },
    title: `Albero di Natale – ${department.name}`,
  })),
  { path: '**', redirectTo: '' },
];
