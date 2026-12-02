import { Routes } from '@angular/router';
import { DEPARTMENTS } from './departments';
import { DepartmentComponent } from './department.component';
import { HomeComponent } from './home.component';

export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'Albero di Natale' },
  ...DEPARTMENTS.map((department) => ({
    path: department.slug,
    component: DepartmentComponent,
    data: { department },
    title: `Albero di Natale – ${department.name}`,
  })),
  { path: '**', redirectTo: '' },
];
