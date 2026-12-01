export const config = {
  port: Number(process.env.PORT ?? 3000),
  mqttUrl: process.env.MQTT_URL ?? 'mqtt://localhost:1883',
  mqttUser: process.env.MQTT_USER || undefined,
  mqttPass: process.env.MQTT_PASS || undefined,
  // Deve coincidere con "Device Topic" impostato in WLED (Config > Sync Interfaces > MQTT)
  wledTopic: process.env.WLED_TOPIC ?? 'wled/albero',
  ledCount: Number(process.env.LED_COUNT ?? 35),
  dataFile: process.env.DATA_FILE ?? './data/state.json',
};
