/**
 * Costruisce il JSON per l'API WLED (topic `<deviceTopic>/api`).
 * Ogni persona = un LED. "i" = [indice, "RRGGBB", indice, "RRGGBB", ...]
 * Le persone spente vengono inviate come nero (000000).
 */
export function buildWledPayload(state) {
  const anyOn = state.people.some((p) => p.on);
  const i = [];
  for (const p of state.people) {
    i.push(p.led, p.on ? p.color.slice(1).toUpperCase() : '000000');
  }
  return { on: anyOn, bri: state.brightness, seg: { id: 0, i } };
}
