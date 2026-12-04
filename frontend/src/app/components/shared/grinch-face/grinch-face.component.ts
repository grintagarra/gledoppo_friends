import { Component } from '@angular/core';

// Solo la testa del Grinch informatico (stesso disegno di grinch.component.ts), da mettere dove una luce è spenta.
// Si usa su un <g> dentro un SVG: la faccia è centrata in 0,0 e larga circa 50 unità (alta 38).
//   <svg viewBox="-25 -20 50 38"><g appGrinchFace /></svg>    oppure, in un SVG esistente,
//   <g [attr.transform]="'translate(x y) scale(.35)'"><g appGrinchFace /></g>
@Component({
  selector: 'g[appGrinchFace]',
  host: { 'aria-hidden': 'true' },
  templateUrl: './grinch-face.component.html',
  styleUrl: './grinch-face.component.scss',
})
export class GrinchFaceComponent {}
