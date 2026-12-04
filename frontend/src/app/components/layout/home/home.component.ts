import { Component, ElementRef, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEPARTMENTS, DEPARTMENT_ICONS } from '../../../core/departments';
import { GrinchComponent, GrinchRole } from '../../albero/grinch/grinch.component';
import { TreeControlComponent } from '../../albero/tree-control/tree-control.component';
import { LightSettingsComponent } from '../../albero/light-settings/light-settings.component';
import { XmasBackdropComponent } from '../xmas-backdrop/xmas-backdrop.component';
import { XmasTreeComponent } from '../../albero/xmas-tree/xmas-tree.component';

// Grinch intorno all'albero: su desktop posizionati ai lati, su mobile in fila sotto
const GRINCHES: { role: GrinchRole; pos: string; delay: string }[] = [
  { role: 'qa', pos: 'lg:left-[6%] lg:top-0', delay: '0s' },
  { role: 'dev', pos: 'lg:left-[21%] lg:bottom-0', delay: '0.8s' },
  { role: 'ops', pos: 'lg:right-[21%] lg:bottom-0', delay: '0.4s' },
  { role: 'sec', pos: 'lg:right-[6%] lg:top-0', delay: '1.2s' },
];

@Component({
  selector: 'app-home',
  imports: [RouterLink, XmasBackdropComponent, XmasTreeComponent, GrinchComponent, TreeControlComponent, LightSettingsComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  readonly departments = DEPARTMENTS;
  readonly icons = DEPARTMENT_ICONS;
  readonly grinches = GRINCHES;
  readonly settingsOpen = signal(false);
  private readonly tree = viewChild.required('tree', { read: ElementRef });

  openSettings() {
    this.settingsOpen.set(true);
    // su mobile/tablet il pannello copre la metà bassa: porto l'albero in vista per vedere le palline cambiare
    if (matchMedia('(max-width: 1023px)').matches) {
      (this.tree().nativeElement as HTMLElement).scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  readonly year = new Date().getFullYear();
}
