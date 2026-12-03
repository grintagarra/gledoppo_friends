import { Component } from '@angular/core';

// Solo la testa del Grinch informatico (stesso disegno di grinch.component.ts), da mettere dove una luce è spenta.
// Si usa su un <g> dentro un SVG: la faccia è centrata in 0,0 e larga circa 50 unità (alta 38).
//   <svg viewBox="-25 -20 50 38"><g appGrinchFace /></svg>    oppure, in un SVG esistente,
//   <g [attr.transform]="'translate(x y) scale(.35)'"><g appGrinchFace /></g>
@Component({
  selector: 'g[appGrinchFace]',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg:g transform="translate(-60 -66)">
      <polygon points="45,61 38,58 43,64 37,68 44,70" fill="#5a9e35" />
      <polygon points="75,61 82,58 77,64 83,68 76,70" fill="#5a9e35" />
      <circle cx="60" cy="66" r="16" fill="#5a9e35" />
      <path d="M48 52q4-4 6 1q3-5 6 0q3-5 6 0q2-5 6-1" fill="#5a9e35" />
      <ellipse cx="54" cy="64" rx="3.6" ry="2.6" fill="#f4e04d" />
      <ellipse cx="66" cy="64" rx="3.6" ry="2.6" fill="#f4e04d" />
      <circle cx="54.6" cy="64" r="1.5" fill="#c0161d" />
      <circle cx="65.4" cy="64" r="1.5" fill="#c0161d" />
      <circle cx="54.6" cy="64" r=".6" fill="#1a0306" />
      <circle cx="65.4" cy="64" r=".6" fill="#1a0306" />
      <path d="M49 59q4-4 9-1" fill="none" stroke="#2c5418" stroke-width="2.2" stroke-linecap="round" />
      <path d="M71 60q-4-2-9 1" fill="none" stroke="#2c5418" stroke-width="2.2" stroke-linecap="round" />
      <ellipse cx="60" cy="69" rx="2" ry="1.3" fill="#2c5418" />
      <path d="M50 72q10 8 20-1q-10 4-20 1z" fill="#2a050d" />
      <path d="M50 72q-2-1-2-4M70 71q2-1 2-4" fill="none" stroke="#2a050d" stroke-width="1.3" stroke-linecap="round" />
    </svg:g>
  `,
})
export class GrinchFaceComponent {}
