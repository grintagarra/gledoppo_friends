export interface Person {
  id: number;
  name: string;
  led: number;
  color: string; // #rrggbb
  on: boolean;
}

export interface DeviceStatus {
  mqtt: boolean;
  device: boolean;
  topic: string;
}

export interface AppState {
  brightness: number;
  people: Person[];
  device: DeviceStatus;
}

export type WsMessage =
  | { type: 'state'; data: AppState }
  | { type: 'device'; data: DeviceStatus };
