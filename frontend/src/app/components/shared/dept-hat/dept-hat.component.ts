import { Component, input } from '@angular/core';

export type DeptHat = 'casco' | 'natale' | 'elica' | 'corsa' | 'visiera' | 'basco';

/** cappellino di ogni reparto */
export const DEPT_HAT: Record<string, DeptHat> = {
  'area-tecnica': 'casco',
  owner: 'natale',
  it: 'elica',
  gare: 'corsa',
  amministrazione: 'visiera',
  'mkt-qa': 'basco',
};

// Cappellino di un reparto, da mettere su un <g> dentro un SVG con le coordinate dell'avatar (64x64, testa in 32,39 r13):
//   <g appDeptHat hat="elica" />
// Lo usano gli avatar delle persone e le palline del menu dei reparti.
@Component({
  selector: 'g[appDeptHat]',
  host: { 'aria-hidden': 'true' },
  templateUrl: './dept-hat.component.html',
  styleUrl: './dept-hat.component.scss',
})
export class DeptHatComponent {
  readonly hat = input.required<DeptHat>();
}
