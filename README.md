# 🎄 Albero di Natale aziendale – 35 luci, 35 persone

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

## Configurare il Gledopto (firmware WLED)

1. Collega la centralina al Wi-Fi e apri la sua pagina web.
2. **Config → LED Preferences**: lunghezza striscia = **35** (o il numero reale di LED).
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

## API backend

| Metodo | Percorso                  | Body                                  |
|--------|---------------------------|---------------------------------------|
| GET    | `/api/state`              | –                                     |
| PATCH  | `/api/people/:id`         | `{ name?, color?, on?, led? }`        |
| POST   | `/api/people/:id/toggle`  | –                                     |
| POST   | `/api/all`                | `{ on: true \| false }`               |
| PUT    | `/api/brightness`         | `{ value: 1-255 }`                    |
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

- Import dei 35 nominativi da CSV / elenco aziendale
- Login (admin vs. ognuno accende solo la propria luce)
- Effetti: "onda", "arcobaleno", accensione a sorpresa all'ora dell'aperitivo
- Programmazione orari (accensione 8:30, spegnimento 19:00)
- Autenticazione su Mosquitto (`password_file`)
