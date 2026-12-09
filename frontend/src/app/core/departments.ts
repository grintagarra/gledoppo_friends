export interface Department {
  slug: string; // parte finale dell'URL usata nel QR code
  name: string;
}

// Un QR code per reparto: http://<ip-aziendale>/<slug>
export const DEPARTMENTS: Department[] = [
  { slug: 'it', name: 'IT' },
  { slug: 'mkt-qa', name: 'MKT-QA' },
  { slug: 'area-tecnica', name: 'Area Tecnica' },
  { slug: 'gare', name: 'Gare' },
  { slug: 'amministrazione', name: 'Amministrazione' },
  { slug: 'owner', name: 'Owner' },
];

// Luci non assegnate a nessuna persona (le "Stelline"): non è un reparto, quindi niente pagina né QR code
export const SCORTA: Department = { slug: 'scorta', name: 'Luci di scorta' };

// Colore principale di ogni reparto: usato sia per il pacco regalo della slitta (box) sia per la
// pallina del reparto nel menu, così regalo e pallina hanno sempre lo stesso colore.
export const DEPT_COLOR: Record<string, string> = {
  it: '#c0273d',
  'mkt-qa': '#1f8a5b',
  'area-tecnica': '#2563b0',
  gare: '#e0a526',
  amministrazione: '#8e44ad',
  owner: '#f3efe4',
};

// Icone (tracciati SVG 24x24, stile linea) per ogni reparto
export const DEPARTMENT_ICONS: Record<string, string[]> = {
  it: ['M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M8 21h8', 'M12 17v4'],
  'mkt-qa': ['M3 11l18-5v12L3 14z', 'M11.6 16.8a3 3 0 1 1-5.8-1.6'],
  'area-tecnica': [
    'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z',
  ],
  gare: ['M8 21h8', 'M12 17v4', 'M7 4h10v5a5 5 0 0 1-10 0z', 'M17 5h3v2a3 3 0 0 1-3 3', 'M7 5H4v2a3 3 0 0 0 3 3'],
  amministrazione: [
    'M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z',
    'M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16',
  ],
  owner: ['M2 21h20', 'M3 8l4.5 5L12 5l4.5 8L21 8l-2 9H5z'],
};
