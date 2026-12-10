export const config = {
  port: Number(process.env.PORT ?? 3000),
  // Se impostato (es. http://172.16.12.80) il backend parla con WLED via HTTP e MQTT non serve
  wledHttp: process.env.WLED_HTTP || '',
  mqttUrl: process.env.MQTT_URL ?? 'mqtt://localhost:1883',
  mqttUser: process.env.MQTT_USER || undefined,
  mqttPass: process.env.MQTT_PASS || undefined,
  // Deve coincidere con "Device Topic" impostato in WLED (Config > Sync Interfaces > MQTT)
  wledTopic: process.env.WLED_TOPIC ?? 'wled/albero',
  ledCount: Number(process.env.LED_COUNT ?? 50),
  dataFile: process.env.DATA_FILE ?? './data/state.json',
  // Al primo avvio (volume vuoto): persone e PIN di partenza (vedi seed.js). Percorsi relativi a backend/.
  seedPeople: process.env.SEED_PEOPLE ?? './scripts/persone.json',
  seedPins: process.env.SEED_PINS ?? '../qr/pin-persone.csv',
};
