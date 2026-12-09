import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { DEPARTMENTS, DEPT_COLOR } from '../../../core/departments';
import { LightsService } from '../../../core/lights.service';
import { Person } from '../../../core/models';
import { REPARTI } from '../../dipartimenti/reparti';
import { Profilo } from '../../dipartimenti/reparto/reparto.model';
import { AvatarComponent } from '../../shared/avatar/avatar.component';

/** carta da regalo e nastro per reparto */
const WRAP: Record<string, { box: string; lid: string; ribbon: string }> = {
  it: { box: DEPT_COLOR['it'], lid: '#a11f33', ribbon: '#f0d283' },
  'mkt-qa': { box: DEPT_COLOR['mkt-qa'], lid: '#17704a', ribbon: '#f0d283' },
  'area-tecnica': { box: DEPT_COLOR['area-tecnica'], lid: '#1d4f8f', ribbon: '#f6e4ad' },
  gare: { box: DEPT_COLOR['gare'], lid: '#c48d1a', ribbon: '#a8283d' },
  amministrazione: { box: DEPT_COLOR['amministrazione'], lid: '#763890', ribbon: '#f6e4ad' },
  owner: { box: DEPT_COLOR['owner'], lid: '#ddd6c4', ribbon: '#c0273d' },
};

/** scia di polvere di stelle dietro la slitta */
const TRAIL = Array.from({ length: 16 }, (_, i) => ({
  x: 20 + ((i * 37) % 90), y: 150 + ((i * 53) % 70), r: 1.2 + (i % 3), delay: `${-(i * 0.23).toFixed(2)}s`,
}));

/** mattoni e neve che volano via nello schianto */
const DEBRIS = Array.from({ length: 12 }, (_, k) => ({
  tx: `${-30 - ((k * 37) % 120)}px`, ty: `${-60 + ((k * 53) % 220)}px`, r: `${(k * 83) % 720 - 360}deg`,
  delay: `${(k % 4) * 0.03}s`, color: ['#7c5a4a', '#fbf3d9', '#5a3d31', '#f0d283'][k % 4],
}));

/** tempi dell'animazione (ms) */
const FLY_MS = 2600;
const CRASH_MS = 1500;

/** coriandoli quando si scarta un regalo */
const BURST = Array.from({ length: 14 }, (_, k) => {
  const a = (k / 14) * Math.PI * 2;
  const d = 38 + (k % 3) * 14;
  return {
    tx: `${Math.round(Math.cos(a) * d)}px`, ty: `${Math.round(Math.sin(a) * d - 14)}px`, r: `${(k * 67) % 360}deg`,
    color: ['#f0d283', '#c0273d', '#1f8a5b', '#5ee0ff', '#fbf3d9', '#e0a526'][k % 6],
  };
});

export interface Regalo {
  person: Person;
  dept: string;
  deptName: string;
  pass: string;
  profile: Profilo;
  wrap: { box: string; lid: string; ribbon: string };
}

/**
 * La slitta di Babbo Natale: arriva da sinistra e si schianta contro il palazzo di IPM; dall'urto escono i regali, uno per ogni persona di IPM (luci di scorta escluse).
 * Ogni regalo apre la scheda della persona con i testi della pagina del suo reparto. Solo da guardare: niente comandi luci.
 */
@Component({
  selector: 'app-slitta',
  imports: [AvatarComponent],
  host: { '(document:keydown)': 'onKey($event)' },
  templateUrl: './slitta.component.html',
  styleUrl: './slitta.component.scss',
})
export class SlittaComponent {
  private readonly svc = inject(LightsService);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly impact = viewChild<ElementRef<SVGCircleElement>>('impact');
  private timers: ReturnType<typeof setTimeout>[] = [];

  /** wait (fuori scena) → fly (arriva) → crash (botta, escono i regali) → done */
  readonly phase = signal<'wait' | 'fly' | 'crash' | 'done'>('wait');
  /** i regali partono dal punto dello schianto */
  readonly launched = signal(false);
  /** distanza (px) da ogni regalo al punto dello schianto, per farli partire da lì */
  readonly from = signal<{ x: string; y: string }[]>([]);
  readonly floors = [90, 170, 250];
  readonly debris = DEBRIS;
  readonly caption = computed(() =>
    ({
      wait: 'Babbo Natale sta arrivando…',
      fly: 'Attenzione… quest\'anno Babbo Natale ha un po\' di fretta!',
      crash: 'CRASH! 💥',
      done: 'Ops! Ogni regalo è una persona di IPM: aprilo per conoscerla.',
    })[this.phase()],
  );

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => this.clear());
    // parte da sola quando la scena entra nello schermo (una volta)
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return this.play();
      const io = new IntersectionObserver(
        (e) => {
          if (e.some((x) => x.isIntersecting)) {
            io.disconnect();
            this.play();
          }
        },
        { threshold: 0.35 },
      );
      io.observe(this.host.nativeElement);
      destroy.onDestroy(() => io.disconnect());
    });
  }

  private clear() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }

  private later(ms: number, fn: () => void) {
    this.timers.push(setTimeout(fn, ms));
  }

  play() {
    this.clear();
    this.launched.set(false);
    this.selected.set(null);
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      this.phase.set('done');
      this.launched.set(true);
      return;
    }
    this.phase.set('wait');
    this.later(60, () => this.phase.set('fly'));
    // misuro prima (mentre la slitta vola) dove sono i regali rispetto al punto dello schianto
    this.later(60 + FLY_MS - 500, () => this.measure());
    this.later(60 + FLY_MS, () => {
      this.phase.set('crash');
      this.launched.set(true);
    });
    this.later(60 + FLY_MS + CRASH_MS, () => this.phase.set('done'));
  }

  replay() {
    this.play();
  }

  private measure() {
    const c = this.impact()?.nativeElement.getBoundingClientRect();
    const items = [...this.host.nativeElement.querySelectorAll<HTMLElement>('li.gift-in')];
    if (!c) return;
    const cx = c.left + c.width / 2, cy = c.top + c.height / 2;
    this.from.set(
      items.map((li) => {
        const r = li.getBoundingClientRect();
        return { x: `${Math.round(cx - (r.left + r.width / 2))}px`, y: `${Math.round(cy - (r.top + r.height / 2))}px` };
      }),
    );
  }

  /** i regali, in ordine ascendente di LED (scorta escluse) */
  readonly regali = computed<Regalo[]>(() => {
    return this.svc
      .byLed() // già ordinate per LED crescente
      .filter((p) => p.dept !== 'scorta')
      .map((person) => {
        const d = DEPARTMENTS.find((x) => x.slug === person.dept);
        const r = REPARTI.find((x) => x.slug === person.dept);
        const deptName = d?.name ?? person.dept;
        return {
          person,
          dept: person.dept,
          deptName,
          pass: r?.pass ?? deptName,
          profile: r?.profili[person.name] ?? r?.profiloBase ?? { classe: deptName, power: '', weakness: '' },
          wrap: WRAP[person.dept] ?? WRAP['it'],
        };
      });
  });
  readonly legenda = DEPARTMENTS.map((d) => ({ ...d, wrap: WRAP[d.slug] }));
  readonly trail = TRAIL;
  readonly burst = BURST;
  /** due renne: la seconda, in testa, è Rudolph */
  readonly reindeer = [
    { x: 520, y: 150, delay: '-0.25s', rudolph: false },
    { x: 668, y: 136, delay: '0s', rudolph: true },
  ];

  /** ogni regalo gira in modo diverso mentre vola */
  flyRot(i: number) {
    return `${((i * 97) % 540) - 270}deg`;
  }

  /** regalo aperto (indice in regali), null se nessuno */
  readonly selected = signal<number | null>(null);
  readonly current = computed(() => {
    const i = this.selected();
    return i === null ? null : this.regali()[i] ?? null;
  });
  /** regali già scartati */
  readonly unwrapped = signal(new Set<number>());

  /** regalo che si sta scartando (animazione prima della scheda) */
  readonly opening = signal<number | null>(null);

  /** clic su un regalo: il coperchio vola via, coriandoli, poi la scheda */
  pick(i: number) {
    if (this.opening() !== null) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return this.show(i);
    this.opening.set(i);
    setTimeout(() => {
      this.opening.set(null);
      this.show(i);
    }, 520);
  }

  show(i: number) {
    this.selected.set(i);
    const id = this.regali()[i]?.person.id;
    if (id !== undefined) this.unwrapped.update((s) => new Set(s).add(id));
  }

  step(delta: number) {
    const n = this.regali().length;
    const i = this.selected();
    if (i === null || !n) return;
    this.show((i + delta + n) % n);
  }

  close() {
    this.selected.set(null);
  }

  onKey(e: KeyboardEvent) {
    if (this.selected() === null) return;
    if (e.key === 'Escape') this.close();
    else if (e.key === 'ArrowRight') this.step(1);
    else if (e.key === 'ArrowLeft') this.step(-1);
  }
}
