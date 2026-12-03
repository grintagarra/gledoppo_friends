export interface Person {
  id: number;
  name: string;
  led: number;
  color: string; // #rrggbb
  on: boolean;
  dept: string;    // slug del reparto (vedi departments.ts), 'owner' se non assegnata
  desc: string;    // descrizione giocosa
  avatar: Avatar;
}

export type AvatarKind = 'elfo' | 'renna' | 'pupazzo' | 'omino' | 'pinguino' | 'orso' | 'babbo' | 'stella';
export type AvatarAccessory = '' | 'occhiali' | 'cuffie' | 'casco' | 'corona' | 'sciarpa';

/** Avatar natalizio: personaggio + accessorio */
export interface Avatar {
  kind: AvatarKind;
  acc: AvatarAccessory;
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
}

export type WsMessage =
  | { type: 'state'; data: AppState }
  | { type: 'device'; data: DeviceStatus }
  | { type: 'messages'; data: Message[] };
