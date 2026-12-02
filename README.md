# 🎄 Albero di Natale aziendale – 50 luci, 50 persone

Ogni luce dell'albero rappresenta una persona della società. Da una pagina web si
accende/spegne la luce di ciascuno, si sceglie il colore e si rinomina.

```
 Browser (Angular) ──HTTP/WebSocket──► Backend Node ──MQTT──► Mosquitto ◄──MQTT── Gledopto (WLED)
        :8080                              :3000                  :1883
```

| Servizio  | Tecnologia                 | Ruolo                                                    |
|-----------|----------------------------|----------------------------------------------------------|
| frontend  | Angular 20 + nginx         | UI con albero cliccabile e lista persone                 |
| backend   | Node 22, Express, ws, mqtt | API REST, stato persistente, invio comandi all'albero    |
| mosquitto | Eclipse Mosquitto 2        | Broker MQTT a cui si collega la centralina               |

## Avvio

```bash
docker compose up -d --build
```

Apri `http://<ip-del-server>:8080`.

## Collegamento diretto via HTTP (senza Mosquitto)

Se `WLED_HTTP` è impostato (es. `http://172.16.12.80`) il backend comanda il Gledopto con
`POST /json/state` dell'API JSON di WLED e MQTT non serve. In sviluppo basta il file `backend/.env`:

```
WLED_HTTP=http://172.16.12.80
```

In questa modalità la UI legge dalla centralina anche l'elenco di effetti e palette (`GET /api/effects`).

## Configurare il Gledopto (firmware WLED)

1. Collega la centralina al Wi-Fi e apri la sua pagina web.
2. **Config → LED Preferences**: lunghezza striscia = **50** (o il numero reale di LED).
3. **Config → Sync Interfaces → MQTT**:
   - Enable MQTT: ✅
   - Broker: **IP del PC/server dove gira Docker** (non `localhost`)
   - Port: `1883`
   - Device Topic: **`wled/albero`** (deve coincidere con `WLED_TOPIC` in `docker-compose.yml`)
4. Salva e riavvia. Nella UI il badge **Albero** diventa verde quando arriva `online`.

### Come vengono comandate le luci

Il backend pubblica su `wled/albero/api` un JSON dell'API WLED, per esempio:

```json
{ "on": true, "bri": 128, "seg": { "id": 0, "i": [0, "FF3B30", 1, "000000", 2, "34C759"] } }
```

`i` è la lista `[indice LED, colore, ...]`: persona accesa = suo colore, spenta = nero.
Gli aggiornamenti ravvicinati vengono accorpati (80 ms) per non intasare la centralina.

Test manuale senza UI:

```bash
docker exec albero-mosquitto mosquitto_pub -t wled/albero/api -m '{"on":true,"bri":200,"seg":{"i":[0,"FF0000"]}}'
```

## Persone, reparti e avatar

L'elenco è in `backend/scripts/persone.json`: nome, reparto, descrizione e avatar natalizio
(personaggio `elfo · renna · pupazzo · omino · pinguino · orso · babbo · stella` + accessorio
`occhiali · cuffie · casco · corona · sciarpa`). La persona *n* dell'elenco va sul LED *n*; le luci
rimanenti diventano "Stelline" degli owner. Con il backend acceso:

```bash
cd backend && npm run import
```

## API backend

| Metodo | Percorso                  | Body                                  |
|--------|---------------------------|---------------------------------------|
| GET    | `/api/state`              | –                                     |
| PATCH  | `/api/people/:id`         | `{ name?, color?, on?, led?, dept? }` |
| POST   | `/api/people/:id/toggle`  | –                                     |
| POST   | `/api/all`                | `{ on: true \| false, color? }`       |
| PUT    | `/api/brightness`         | `{ value: 1-255 }`                    |
| PUT    | `/api/effect`             | `{ fx?, sx?, ix?, pal? }` (0-255, fx 0 = colori per persona) |
| GET    | `/api/effects`            | – (nomi di effetti e palette)         |
| WS     | `/ws`                     | riceve `{type:'state'}` / `{type:'device'}` |

Lo stato (nomi, colori, LED) è salvato in `/app/data/state.json` (volume `backend-data`).
Cambiando il campo `led` di una persona, se quel LED era già di qualcun altro i due vengono scambiati.

## Sviluppo in locale

```bash
docker compose up -d mosquitto
cd backend  && npm install && npm run dev     # :3000
cd frontend && npm install && npm start       # :4200 (proxy verso :3000)
cd backend  && npm test                       # test del payload WLED
```

## Prossimi passi possibili

- Import dei 50 nominativi da CSV / elenco aziendale
- Login (admin vs. ognuno accende solo la propria luce)
- Effetti: "onda", "arcobaleno", accensione a sorpresa all'ora dell'aperitivo
- Programmazione orari (accensione 8:30, spegnimento 19:00)
- Autenticazione su Mosquitto (`password_file`)
