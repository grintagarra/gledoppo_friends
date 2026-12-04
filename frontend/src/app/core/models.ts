export interface Person {
  id: number;
  name: string;
  led: number;
  color: string; // #rrggbb
  on: boolean;
  dept: string;    // slug del reparto (vedi departments.ts), 'scorta' se la luce non è di nessuno
  desc: string;    // descrizione giocosa
  avatar: Avatar;
}

export type AvatarKind = 'donna' | 'uomo' | 'elfo' | 'renna' | 'pupazzo' | 'omino' | 'pinguino' | 'orso' | 'babbo' | 'stella';
export type AvatarAccessory = '' | 'occhiali' | 'casco' | 'corona' | 'sciarpa';

export type AvatarSkin = 'chiara' | 'mulatta';
export type AvatarHair = 'castani' | 'biondi' | 'neri';
export type AvatarEyes = 'scuri' | 'verdi' | 'azzurri';

/** Avatar natalizio: personaggio + accessorio; per «donna» e «uomo» anche carnagione, capelli e occhi (facoltativi) */
export interface Avatar {
  kind: AvatarKind;
  acc: AvatarAccessory;
  skin?: AvatarSkin;
  hair?: AvatarHair;
  eyes?: AvatarEyes;
  /** barba folta (avatar «uomo») */
  beard?: boolean;
}

export interface DeviceStatus {
  mode: 'http' | 'mqtt';
  link: boolean;   // HTTP: centralina raggiungibile · MQTT: broker connesso
  device: boolean; // centralina online
  target: string;  // URL della centralina o topic MQTT
}

/** Effetto WLED: fx 0 = colori per persona, sx/ix = velocità/intensità, pal = palette */
export interface Effect {
  fx: number;
  sx: number;
  ix: number;
  pal: number;
}

export interface AppState {
  brightness: number;
  effect: Effect;
  people: Person[];
  device: DeviceStatus;
}

export interface NamedItem {
  id: number;
  name: string;
}

/** Messaggio lasciato sulla bacheca della home IPM */
export interface Message {
  id: number;
  author: string;
  text: string;
  at: string; // ISO
  /** c'era una parolaccia: testo tutto coperto di #, l'autore è un Grinch */
  grinch?: boolean;
}

/** «Chi offre…?»: ultimo vincitore estratto per un reparto */
export interface Offerta {
  personId: number;
  name: string;
  at: string;
  /** chi ha girato la ruota */
  by: string;
  /** quante volte il reparto ha girato la ruota */
  giri: number;
}

export type WsMessage =
  | { type: 'state'; data: AppState }
  | { type: 'device'; data: DeviceStatus }
  | { type: 'messages'; data: Message[] }
  | { type: 'offerte'; data: Record<string, Offerta> };
