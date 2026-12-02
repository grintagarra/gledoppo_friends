// Colori usati dagli effetti se nessuna persona accesa ne fornisce (oro, borgogna, verde alpino)
const EFFECT_COLORS = ['E6BD57', '8C1C2F', '2A7A56'];

/**
 * Costruisce il JSON per l'API WLED (POST /json/state, o topic `<deviceTopic>/api` via MQTT).
 *
 * Effetto 0 ("Solid") = modalità statica: ogni persona = un LED.
 *   "i" = [indice, "RRGGBB", indice, "RRGGBB", ...], le persone spente sono nero (000000).
 * Effetto > 0: WLED anima tutta la striscia con l'effetto scelto, usando come colori
 *   i primi 3 colori delle persone accese.
 * "frz: false" sblocca il segmento nel caso fosse stato congelato dall'interfaccia WLED.
 */
export function buildWledPayload(state) {
  const anyOn = state.people.some((p) => p.on);
  const effect = state.effect ?? { fx: 0 };

  if (effect.fx > 0) {
    const colors = [...new Set(state.people.filter((p) => p.on).map((p) => p.color.slice(1).toUpperCase()))];
    const col = [0, 1, 2].map((k) => colors[k] ?? EFFECT_COLORS[k]);
    return {
      on: anyOn,
      bri: state.brightness,
      seg: { id: 0, frz: false, fx: effect.fx, sx: effect.sx, ix: effect.ix, pal: effect.pal, col },
    };
  }

  const i = [];
  for (const p of state.people) {
    i.push(p.led, p.on ? p.color.slice(1).toUpperCase() : '000000');
  }
  return { on: anyOn, bri: state.brightness, seg: { id: 0, frz: false, fx: 0, i } };
}
