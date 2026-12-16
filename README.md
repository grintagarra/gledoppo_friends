# 🎄 Albero di Natale IPM – 50 luci, una per persona

Ogni luce dell'albero (striscia WLED su centralina Gledopto) rappresenta una persona della società,
raggruppata per reparto. La home mostra l'insegna «IPM» con una lampadina per persona; ogni reparto ha
la sua pagina, aperta da un **QR code** e protetta da un **PIN personale**.

```
 Browser (Angular) ──HTTP/WebSocket──► Backend Node ──HTTP──► Gledopto (WLED) 172.16.12.80
        :8080                              :3000      └─MQTT─► Mosquitto :1883 (alternativa)
```

| Servizio  | Tecnologia                 | Ruolo                                                       |
|-----------|----------------------------|-------------------------------------------------------------|
| frontend  | Angular 20 + nginx         | Home IPM, pagine dei reparti, finestra del PIN, pannello luci |
| backend   | Node 22, Express, ws       | API REST, PIN e permessi, stato persistente, comandi a WLED |
| mosquitto | Eclipse Mosquitto 2        | Broker MQTT, usato solo se `WLED_HTTP` è vuoto              |

## Avvio

```bash
docker compose up -d --build
```

Apri `http://<ip-del-server>:8080`. Il backend non è esposto: nginx inoltra `/api` e `/ws`.

## Pagine

| Indirizzo | Cosa c'è | Chi |
|-----------|----------|-----|
| `/` | Home: insegna IPM, trenino degli auguri, slitta dei regali, festone dei reparti; in basso a sinistra il Grinch con la lista «Chi offre cosa» | tutti (solo da guardare) |
| `/admin` | Amministrazione: tutte le luci, effetti, persone, PIN (`/regia` porta qui) | solo Jessica, Giuseppe B., Macwell, Victor (gli altri vanno al PIN o al proprio reparto) |
| `/accesso` | Finestra del PIN (tastierino): dal PIN si apre il reparto della persona | tutti |
| `/it` `/mkt-qa` `/area-tecnica` `/gare` `/amministrazione` `/owner` | Pagina del reparto, aperta dal QR code o dal menu dei reparti | **tutti la guardano**; cambiare le luci: la propria con il PIN, tutte gli amministratori |

I vecchi indirizzi `/template/...` portano alla home (`/template/4/it` → `/it`).

### Chi offre cosa? (home e pagine reparto)

Ogni reparto ha la sua ruota nella propria pagina:

| Reparto | Domanda |
|---------|---------|
| IT | Chi offre gli gnocchi? |
| MKT-QA | Chi offre il caffè? |
| Area Tecnica | Chi offre il panettone? |
| Gare | Chi offre l’aperitivo? |
| Amministrazione | Chi offre la colazione? |
| Owner | Chi offre la cena? |

La ruota la gira chi è del reparto (con il suo PIN) o un amministratore. **Il vincitore lo estrae il server**
(uguale per tutti, salvato in `/app/data/offerte.json`); la ruota scorre tra i nomi e si ferma su di lui, e la sua
scheda prende la corona. Rigirando si sostituisce il vincitore e il contatore dei giri sale («qualcuno ci ha
riprovato 👀»).

Nella home, di lato e non invadente, c'è **il Grinch con la lista**: sbuca dal bordo in basso a sinistra, con il
cappello di Babbo Natale e una pergamena in mano (il numero rosso dice quanti verdetti ci sono); quando arriva un
nuovo nome salta e dice «Eh eh… nuovo nome!». Al clic si srotola di lato **«La lista del Grinch»**: la classifica
«chi offre cosa · la classifica che nessuno vuole scalare», una riga per reparto con il disegno (gnocchi, caffè,
panettone, spritz, cornetto, cena): «*Nome* offre *cosa*», sotto reparto, ora e giri, e la battuta del reparto per
intero (niente testo tagliato: va a capo, e se la lista è lunga si scorre); in cima chi è stato estratto per primo,
in fondo i reparti ancora salvi («Il caffè: nessuno, per ora · MKT-QA si salva»). Si chiude con ✕, Esc o cliccando fuori. Componenti: `layout/grinch-lista/` e `layout/tabellone/`. Domanda, disegno e battute sono nel campo
`offerta` di `dipartimenti/<slug>/<slug>.reparto.ts`; i disegni in `shared/offerta-icon/`. Gli amministratori
azzerano i vincitori da `/admin`.

### Il trenino degli auguri (home)

Un **solo treno** con tutti gli auguri in fila, in ordine di arrivo: ogni vagone (incartato da regalo) mostra il suo
numero nella fila («n° 12»), l'autore e il testo; il più recente ha «NUOVO!». Passando il mouse sopra il treno si ferma.
Il treno parte alla velocità massima, **×4**; sotto c'è il pulsante **«🐢 Più lento»** che lo rallenta a ogni clic:
×4 → ×3 → ×2 → ×1,5 → ×1, poi «🚂💨 Torna veloce» riporta a ×4. Cambia velocità da dove si trova, senza salti
(`playbackRate` dell'animazione); la scelta resta salvata nel browser di chi la fa (non cambia per gli altri, chiave
`trenino-velocita-v2`: le scelte salvate prima, quando si partiva da ×1, non valgono più).
Sul lato sinistro del vagone sporge il **volto di chi ha scritto** (la foto da `public/volti/` se c'è, altrimenti
l'avatar disegnato, sul colore della sua luce), anche nel vagone che si schianta: l'autore si cerca per nome tra le persone,
quindi chi non c'è più (o «Anonimo») resta senza volto. Il vagone del Grinch invece non cambia: mostra sempre la faccia del Grinch.

Quando arriva un augurio nuovo (da chiunque, via WebSocket) il suo vagone **cade subito dall'alto e si schianta sul
treno, al centro della parte visibile**: «💥 CRASH!», schizzi di neve e scintille, il treno sobbalza; il vagone resta
parcheggiato lì, in evidenza con «NUOVO!», per circa 7 secondi, poi sparisce e resta il suo vagone nella fila.
Sotto il titolo c'è subito il treno: niente tappe, riga di stato o spiegazione «Come funziona?». I messaggi li salva
il backend (`messages.json`). Componente: `components/layout/trenino/`.

**La foto del messaggio (cartolina).** Scrivendo un augurio si può aggiungere **una foto**, facoltativa: nel modulo
sotto il campo del testo c'è il riquadro tratteggiato «Trascina qui una foto o clicca per sceglierla». Scelta la foto,
il riquadro la mostra con il nome del file, «Cambia» e «Togli». Sul treno la foto diventa la **cartolina in cima al
vagone** (cornice crema e francobollo «IPM»), con il testo sotto sul colore del vagone; c'è anche nel vagone che si
schianta. Il browser la rimpicciolisce prima di mandarla (lato lungo 960 px, JPEG, al massimo ~560 KB; si possono
scegliere foto fino a 15 MB, anche dal telefono, già raddrizzate): `core/photo.ts`. Il backend la accetta solo se è
davvero un JPEG, PNG o WebP (controlla i primi byte) e al massimo 600 KB, la salva in `/app/data/foto/<id>-<istante>.<ext>`
e la serve da `/api/foto/…` (cache lunga, `nosniff`). «Azzera messaggi» non cancella i file delle foto.

**Commenti e reazioni.** Ogni augurio si può commentare: il commento diventa un **vagoncino** più piccolo, color
crema, agganciato dietro al suo vagone con un gancio tratteggiato. Il vagoncino ha in cima una striscia del colore
del messaggio, il volto di chi ha scritto e la scritta «↳ n° 12 · Nome», così si capisce a chi risponde anche mentre
il treno scorre. Un commento con una parolaccia si copre di `#` come gli auguri: vagoncino verde chiaro con la faccia del Grinch.
Sotto il testo di ogni vagone ci sono **4 reazioni**: **❤️ Mi piace · 😂 Che ridere · 🎄 Auguri! · 👎 Non mi piace**, con il conteggio.
Ognuno ne mette **una sola** per messaggio: cliccandone un'altra la cambia, ricliccando la sua la toglie; la propria
è dorata. Passando il mouse su una reazione si vede chi l'ha messa. Reagire e commentare richiedono il PIN: senza,
le reazioni si vedono ma non si cliccano e «+ Commenta» non c'è. «+ Commenta» apre una finestra fuori dal treno
(che intanto continua a correre) con il messaggio citato, il campo (140 caratteri) e «Aggancia 🚃»; Esc o «Annulla» chiudono.
Al massimo 30 commenti per messaggio. Commenti e reazioni sono salvati dentro `messages.json` (`comments`, e
`reactions` come `{ idPersona: "cuore" | "ridere" | "auguri" | "giu" }`) e arrivano a tutti via WebSocket; «Azzera messaggi» toglie anche loro.

### La slitta di IPM (home)

Quando la scena entra nello schermo parte l'animazione: la slitta arriva da sinistra trainata da due renne al
galoppo (Rudolph in testa, naso rosso), con Babbo Natale che ride e agita un **Aircare 2R**, e si schianta contro
**il palazzo di IPM** (3 piani, insegna sul tetto). «CRASH!»: il palazzo trema e si crepa, volano mattoni e neve, la
slitta rimbalza e finisce nella neve con le stelline che girano sopra la testa di Babbo Natale. Dal punto dello
schianto escono **32 regali, uno per ogni persona** (luci di scorta escluse), con la carta del colore del reparto e
sotto «Nome - numero del LED» (es. «Victor - 10», sempre intero, va a capo se serve), **10 per riga** sotto la
scena (4 da telefono, 6 su tablet): volano in arco e cadono al loro posto, poi dondolano e luccicano;
al passaggio del mouse saltellano, al clic il coperchio vola via tra i coriandoli. «Rifai lo schianto 🔁» la fa
ripartire. Chi ha chiesto meno animazioni vede subito la scena finale.
Per non avere scatti la slitta è un livello a parte, mosso solo con `transform` (unità `cqw`, quindi si adatta
alla larghezza della scena), e i regali sono già nella pagina, nascosti: allo schianto partono e basta. Babbo Natale
tiene l'Aircare 2R in mano per tutta l'animazione, anche dopo la botta. Ogni regalo apre la scheda della persona con i testi della
pagina del suo reparto: classe, descrizione, superpotere e kryptonite (← → per scorrere, Esc per chiudere).
È per tutti, senza PIN, e non comanda le luci. Componente: `components/layout/slitta/`; la scheda è
`components/shared/scheda-persona/` (la stessa delle lampadine delle insegne, qui senza «Accendi/Spegni»).

### Lampadine delle insegne (home e reparti)

Ogni lampadina è una persona. **Passando il mouse sopra** (o con il focus da tastiera) il suo volto si vede
**ingrandito**, sopra a tutte le altre lampadine, con sotto il **numero del LED e il nome** («#17 Alessandro G.»): la foto (o l'avatar) sul colore della luce se è
accesa, il Grinch se è spenta (niente tooltip del browser: basta lo zoom). **Al clic** (o Invio/Spazio) si apre la **scheda della persona**, la stessa dei regali
della slitta: foto grande, nome e numero del LED, reparto, luce accesa/spenta, classe, descrizione, superpotere e
kryptonite; ‹ › o ← → per passare alle altre persone dell'insegna, Esc / ✕ / clic fuori per chiudere. Nella scheda c'è
**«Accendi la luce / Spegni la luce»** solo per chi può comandarla (la propria con il PIN, tutte gli amministratori):
il clic sulla lampadina non accende più direttamente. Sul telefono (niente mouse) il tocco apre subito la scheda.
Componente della scheda: `components/shared/scheda-persona/`.

### Pagina di un reparto

Insegna luminosa con il nome del reparto (una lampadina per persona: da accesa mostra il volto della persona sul
colore della sua luce, da spenta compare il Grinch),
la ruota «Chi offre…?» (vedi sopra) e le schede del cast, in righe **centrate** (i reparti con 2-3 persone stanno
al centro, e anche l'ultima riga dei reparti grandi). In alto il menu dei reparti. Ognuno comanda **solo la propria luce**: dalla scheda che si apre toccando la sua lampadina dell'insegna
(anello verde tratteggiato) e dalla sua scheda del cast (accendi/spegni, colore); le altre sono da guardare (🔒). Agli amministratori la pagina mostra
anche la **regia luci** (Tutti in scena, Colori IPM, Natale, Onda, Sipario, ↺ Colori originali) e il riavvio del
reparto, e tutte le luci sono comandabili.

Le pagine dei reparti sono **aperte a tutti** (anche senza PIN, e da qualunque reparto): si vedono insegna, cast,
luci e vincitore di «Chi offre…?», ma non si tocca nulla. Una riga sotto l'insegna dice chi sei:
- senza PIN: «👀 Stai guardando: per accendere la tua luce entra con il PIN 🔑»;
- con il PIN di un altro reparto: nessuna riga (si guarda e basta);
- nel proprio reparto: «Tocca la tua lampadina…».
Il pulsante «Gira 🎲» c'è solo per chi è del reparto (e per gli amministratori). Uscendo («esci») si resta sulla
pagina in sola lettura. I permessi li controlla anche il backend (cambiare una luce o girare la ruota senza PIN → 401).

### Admin (`/admin`)

Solo per gli amministratori (senza accesso chiede il PIN; un'altra persona viene portata al suo reparto):
- accendi/spegni tutte, luminosità, effetto attivo (con «Colori fissi» per tornare alle luci singole) e il pannello
  «Luci & effetti»; stato del Gledopto e link a WLED;
- caselle di tutti i reparti, aperti, e i vincitori di «Chi offre cosa?» con «Azzera vincitori»;
- **Trenino degli auguri**: quanti messaggi ci sono e «Azzera messaggi» (doppio clic di conferma): il treno si svuota
  subito per tutti; i messaggi tolti restano in `/app/data/messages.json.bak` (solo l'ultimo azzeramento);
- tabella di **tutte le persone/luci** (ricerca e filtro per reparto): nome, reparto, colore, accesa/spenta e
  **PIN** (chi ce l'ha; «nuovo PIN» / «crea PIN», con conferma: il nuovo PIN è mostrato una volta sola e quello
  vecchio smette di valere).

Nella home gli amministratori hanno la barra dei comandi con il pulsante **Admin**, tutta su una riga (insegna, Luci & effetti, Admin, luminosità, accese, Gledopto ↗); su schermi stretti scorre di lato invece di andare a capo. Componente: `components/admin/`.

Testi e schede di ogni reparto sono in `frontend/src/app/components/dipartimenti/<slug>/<slug>.reparto.ts`;
la grafica è comune (`dipartimenti/reparto/`). Le lettere dell'insegna disponibili sono in `reparto/insegna.ts`.

## Accesso con PIN

Ogni persona (escluse le luci di scorta) ha un **PIN personale di 4 cifre**, unico: dal PIN il backend sa
chi è e di che reparto.

- **Persona del reparto**: dopo il PIN si apre la pagina del **suo** reparto, qualunque QR abbia inquadrato.
  Può accendere, spegnere e colorare **solo la propria luce** (anche dalla home); regia luci e riavvio del
  reparto non ci sono; gli altri reparti si possono guardare ma non toccare.
- **Amministratori** (`ADMINS` in `backend/src/auth.js`: Jessica, Giuseppe B., Macwell, Victor): fanno tutto.
  Pagina `/admin`, tutte le luci, tutti i reparti (dal QR vanno al reparto del QR), regia luci, pannello
  «Luci & effetti», barra dei comandi in home, gestione dei PIN.
- **Uscire (logout)**: nella home, in alto a destra, c'è sempre il riquadro dell'utente: iniziale, nome, reparto,
  il link «Il mio reparto» (o «Admin» per chi gestisce le luci) ed **Esci**, che chiude la sessione su quel
  dispositivo. Senza accesso lo stesso riquadro mostra «🔑 Entra con il PIN». Si esce anche da «esci» nelle pagine
  dei reparti e nell'area admin. Componente: `components/shared/account-chip/`.
- **Senza PIN**: home, trenino e pagine di tutti i reparti si vedono, ma niente si può toccare; `/admin` resta chiusa.
- **Filtro parolacce → Grinch**: se un augurio contiene anche una sola parolaccia, chi l'ha scritto **è un Grinch**:
  tutto il messaggio viene coperto di `#` (restano solo gli spazi: «tubale pezzo di merda» → «###### ##### ## #####»)
  e il suo vagone diventa **molto Grinch**: verde peloso con il pelo arruffato sul tetto, la faccia del Grinch che
  sbuca dal lato e ghigna, «🚨 ALLARME GRINCH» lampeggiante, «*Nome* è un Grinch!» e una **sirena d'allarme** sul
  tetto (cupola rossa che lampeggia e fascio di luce che gira); il vagone lampeggia rosso/verde. Quando si schianta
  sul treno compare «🚨 ALLARME GRINCH! 🚨», tutto il treno lampeggia di rosso e la riga del viaggio dice «… è un Grinch!». Chi scrive vede «Sei stato un Grinch!».
  Riconosce volgarità, insulti/discriminazioni, bestemmie (anche staccate: «porco-dio») e qualche parola inglese,
  anche con lettere ripetute, maiuscole, accenti e numeri/simboli al posto delle lettere («m3rd@», «c4zz0»). Lo fa il
  backend (`backend/src/profanity.js`: `grinchify`, lista `WORDS` da ampliare), campo `grinch: true` nel messaggio:
  i nuovi si salvano già coperti, quelli scritti prima vengono coperti quando si mostrano (nel file restano com'erano).
  Test: `backend/test/profanity.test.js` (anche parole che NON vanno coperte: negroni, culla, figata…).
- **Trenino degli auguri**: per scrivere serve il PIN; il nome non si digita più, lo mette il backend
  dalla sessione, così nessuno può firmarsi con il nome di un altro. Senza accesso, al posto del modulo c'è
  «entra con il tuo PIN» (`/accesso?r=home`, che dopo il PIN riporta alla home).

L'accesso resta valido 30 giorni sul browser (o fino a «esci»). Dopo 5 PIN sbagliati dallo stesso indirizzo
il login si blocca per 5 minuti. I permessi sono controllati dal backend, non solo dall'interfaccia.

I PIN non sono salvati in chiaro: il backend tiene solo un'impronta in `/app/data/pin.json` (volume
`backend-data`). L'elenco leggibile è in **`qr/pin-persone.csv`** (versionato in git, insieme al progetto).

**Primo avvio / reset completo** (`docker compose down -v`, volume vuoto): il backend si prepara da solo
(`backend/src/seed.js`), senza import né PIN a mano:
- se manca `state.json` carica le persone da `backend/scripts/persone.json` (la persona *n* va sul LED *n*; una
  entry `null` lascia quel LED come «Stellina» di scorta — così si tengono i LED di stacco tra un reparto e
  l'altro; anche le luci oltre l'ultima entry diventano «Stelline»);
- se manca `pin.json` carica i PIN da `qr/pin-persone.csv` (`nome;reparto;pin`, abbinati per nome; la colonna
  reparto è solo per chi legge).

I due file arrivano nel container in sola lettura dal `docker-compose.yml`. Se il volume ha già i dati non
viene toccato nulla. Un PIN cambiato da `/admin` o con `pin.js` vale subito ma **non** aggiorna il CSV: per
ritrovarlo dopo un reset va scritto anche lì.

```bash
docker compose exec backend node src/pin.js --tutti              # PIN casuale a chi non ce l'ha (es. persone nuove)
docker compose exec backend node src/pin.js --rigenera           # PIN nuovo a TUTTI (i vecchi smettono di valere)
docker compose exec backend node src/pin.js "Antonio"            # nuovo PIN casuale
docker compose exec backend node src/pin.js "Antonio" 1234       # PIN scelto
```

Il comando stampa `nome;reparto;pin`. Vale subito; il PIN vecchio e le sessioni aperte con quello decadono.

## QR code dei reparti

```bash
cd backend && npm run qr -- http://172.16.12.112:8080
```

Ogni QR apre `http://<server>/<slug>`, che chiede il PIN. Il comando scrive in `qr/`:

| File | Cosa |
|------|------|
| **`qr-cartellini.pdf`** | 1 foglio A4 con i 6 cartellini (10,5 × 9,9 cm), da ritagliare lungo il tratteggio |
| **`qr-poster-a4.pdf`** | 6 fogli A4, un reparto per foglio con QR grande (13,5 cm), da appendere |
| **`qr-quadrati.pdf`** | 2 fogli A4 di quadrati 40 × 40 mm da ritagliare: una riga per reparto, 4 quadrati a riga; QR 24 mm con «Buon Natale da IPM» e il nome del reparto |
| **`qr-quadrati-singoli.pdf`** | 1 foglio A4 con un quadrato 40 × 40 mm per reparto, ognuno affiancato da un quadrato «IPM Game» (QR già fatto in `qr/ipm-game.png`, usato così com'è): 12 in tutto |
| **`qr-home-pin.pdf`** | 1 foglio A4 **riservato**: QR grande della home (`http://<server>/`) e sotto, per reparto, il PIN di ogni persona, **amministratori esclusi** e con Owner nel riquadro di Amministrazione; Area Tecnica a destra, gli altri reparti a sinistra, due per riga (letti da `qr/pin-persone.csv`: se i PIN cambiano, aggiornare il CSV e rilanciare). Da tenere per gli amministratori, non da appendere |
| `qr-cartellini.html`, `qr-poster-a4.html`, `qr-quadrati.html`, `qr-quadrati-singoli.html`, `qr-home-pin.html` | sorgenti dei PDF |
| `<slug>.png`, `<slug>.svg`, `home.png`, `home.svg` | i singoli QR (reparti e home), per usarli altrove |

I PDF sono creati con Chrome/Chromium (`CHROME=/percorso` per sceglierlo); senza, si stampano gli `.html` dal
browser. **Stampa al 100% (dimensione reale, non "adatta alla pagina")**, A4.

> I QR contengono l'indirizzo del server: se cambia l'IP del PC (oggi `172.16.12.112`) vanno rigenerati e
> ristampati. Meglio dare al server un IP fisso o un nome.

## Collegamento al Gledopto (WLED)

In `docker-compose.yml` `WLED_HTTP=http://172.16.12.80`: il backend comanda la centralina con
`POST /json/state` dell'API JSON di WLED (MQTT non serve) e ogni 5 s controlla che risponda. In sviluppo basta
`backend/.env` con la stessa variabile. L'interfaccia mostra lo stato (pallino verde/rosso) e, agli
amministratori, il link **Gledopto ↗** al pannello web di WLED; l'indirizzo arriva dal backend.

> Il pannello web di WLED è aperto a chiunque sia sulla rete dell'ufficio: per chiuderlo impostare un PIN su
> WLED (Config → Security & Updates).

### Come vengono comandate le luci

- **Colori fissi** (effetto 0): ogni persona è un LED.
  `{"on":true,"bri":128,"seg":{"id":0,"fx":0,"i":[0,"FF3B30",1,"000000",…]}}` – accesa = suo colore, spenta = nero.
- **Effetto attivo** (fx > 0): WLED anima **tutta la striscia** con i primi 3 colori delle persone accese,
  quindi accendere una sola luce accende tutto l'albero. Per tornare alle luci singole: pannello luci →
  Effetti → «colori fissi».

Gli aggiornamenti ravvicinati sono accorpati (80 ms).

### Alternativa MQTT

Con `WLED_HTTP` vuoto il backend pubblica lo stesso JSON su `wled/albero/api` tramite Mosquitto. Sul Gledopto:
Config → Sync Interfaces → MQTT, broker = IP del server Docker, porta `1883`, Device Topic `wled/albero`
(= `WLED_TOPIC`). Test: `docker exec albero-mosquitto mosquitto_pub -t wled/albero/api -m '{"on":true,"seg":{"i":[0,"FF0000"]}}'`.

## Persone e reparti

L'elenco è in `backend/scripts/persone.json` (nome, reparto, descrizione, avatar). La persona *n* va sul LED *n*;
una entry `null` lascia quel LED come **luce di scorta** (serve a mettere 3 LED spenti di stacco tra un reparto
e l'altro). Le luci rimanenti sono anch'esse **luci di scorta** (reparto `scorta`, senza pagina né PIN). Con il
backend acceso:

```bash
cd backend && npm run import
docker compose exec backend node src/pin.js --tutti   # PIN per le persone nuove
```

**Testi delle schede (il lavoro di ognuno)**: la scheda di una persona prende i testi da due posti.
- **Classe, superpotere e kryptonite**: `profili` nel file del reparto, es.
  `frontend/src/app/components/dipartimenti/it/it.reparto.ts` (chi non c'è usa `profiloBase`). Serve ricostruire il frontend.
- **Citazione (descrizione)**: campo `desc` della persona: nei dati veri (`/app/data/state.json`, oppure `PATCH
  /api/people/:id` da admin) e in `persone.json` per le reimportazioni.
Tono: il lavoro vero raccontato al Polo Nord. Il **superpotere non ripete la citazione**: aggiunge una trovata
nuova. Citazione di circa 85-90 caratteri = 3 righe sulla scheda (al computer), così le schede restano simili in altezza. Esempio, Claudia (gas fluorurati a effetto serra): «Sentinella degli
F-gas», superpotere «Fiuta una perdita di refrigerante prima che la renna starnutisca», kryptonite «I condizionatori
senza registro (e il GWP alle stelle)». Modificando `state.json` a mano, a backend fermo (vedi `avatar-genere.js`)
e con una copia prima (`state.json.bak-claudia`, poi `state.json.bak-schede`, rifatta a ogni modifica).
Schede già aggiornate con il lavoro vero: Claudia (F-gas), Daniele C. (PLC Schneider), Macwell (slitta in IFC con i
sensori), Jessica (Tailwind come il martello di Thor), Francesca S. (COO: non le scappa nulla).

**Cappellino del reparto**: ogni persona **senza foto** porta il cappellino del proprio reparto sull'avatar disegnato (chi ha la foto no; lo decide il reparto, non serve
impostarlo; occhiali e sciarpa restano accessori personali):

| Reparto | Cappellino |
|---------|------------|
| Area Tecnica | casco giallo da cantiere |
| Owner | cappello di Babbo Natale con il pompon |
| IT | berretto da nerd a spicchi con l'elica che gira |
| Gare | cappellino da corsa con visiera e bandiera a scacchi |
| Amministrazione | visiera verde da contabile |
| MKT-QA | basco verde da creativo |

Se una persona cambia reparto, cambia anche il cappellino. Mappa `DEPT_HAT` e disegni in
`components/shared/dept-hat/` (componente `g[appDeptHat]`, lo usano gli avatar e il menu dei reparti).

**Menu dei reparti a festone** (`components/dipartimenti/reparti-nav/`, in home sotto la slitta, in cima alle pagine
reparto e in admin): una ghirlanda verde con le lucine che brillano e, appese ai fili, le **palline dell'albero**,
una per reparto, ognuna con **il cappellino del suo reparto** e una faccina. La faccina è sveglia se nel reparto
c'è almeno una luce accesa, dorme (con la «z») se sono tutte spente. La prima pallina è **IPM** (con la stella in
cima, torna alla home). Sotto ogni pallina, un'etichetta con il nome e le luci accese. Passandoci sopra la pallina
oscilla; quella della pagina aperta dondola sempre, ha l'alone e l'etichetta rossa. Colori delle palline in
`BAUBLE`. Sul telefono le palline vanno su due file, ognuna con il suo pezzo di ghirlanda.

**Avatar**: le donne hanno l'avatar **donna** (capelli lunghi, frangia, rossetto, orecchini),
gli uomini l'avatar **uomo** (capelli corti, filo di barba); ognuno tiene il suo
accessorio (occhiali, casco, corona, sciarpa: le cuffie sono state tolte a tutti). Le luci di scorta restano stelle.
I due avatar hanno anche **tratti personali** facoltativi nel campo `avatar`: `skin` (`chiara` | `mulatta`), `hair`
(`castani` | `biondi` | `neri`), `eyes` (`scuri` | `verdi` | `azzurri`), `beard` (`true`: barba folta). Oggi: Victor,
Macwell e Harold carnagione mulatta; Irene occhi verdi; Silvia, Francesca S., Francesca B., Albert e Lorenzo biondi;
Antonio con la barba; Davide ed Emanuela con gli occhiali (liste `TRATTI` e `ACCESSORI` nello script qui sotto e in
`persone.json`). Gli altri personaggi (elfo,
renna, pupazzo, omino, pinguino, orso, babbo, stella) restano disponibili. Per riassegnarli in base al nome (lista
`DONNE` in `backend/scripts/avatar-genere.js`; Andrea è considerato maschile), a backend fermo:

```bash
docker compose stop backend
docker compose run --rm --no-deps -T -v "$PWD/backend/scripts:/app/scripts:ro" backend node scripts/avatar-genere.js
docker compose start backend      # copia di prima in /app/data/state.json.bak-avatar
```

**Foto (volti)**: chi ha una foto la mostra al posto dell'avatar disegnato, in tutti i punti dove compare l'avatar
(schede del reparto, regali della slitta, lista del Grinch, admin, pannello luci) e nelle **lampadine delle insegne**
(home «IPM» e pagine dei reparti): ogni lampadina accesa mostra il volto, foto o disegno, con il colore scelto per la
luce come sfondo (nelle lampadine la foto è più piccola, così attorno resta un anello largo del colore della luce;
input `fotoR` di `g[appAvatarFace]`) e un anello dorato; spenta mostra il Grinch, nella home come nei reparti. La foto è
ritagliata in un cerchio **centrato** (attorno resta un anello del colore della luce) con il viso al centro, **senza
cappellino** del reparto, così la faccia si vede tutta; anche gli accessori disegnati (occhiali, corona…) non ci sono.
Il cappellino resta solo a chi non ha la foto (avatar disegnato).
Le foto stanno in **`frontend/public/volti/`**, una per persona, con il nome della persona in minuscolo, senza
accenti, spazi e punti sostituiti da `-`, estensione `.png`:

| Persona | File |
|---------|------|
| Giuseppe B. | `giuseppe-b.png` |
| Francesca S. | `francesca-s.png` |
| Victor | `victor.png` |
| Claudia | `claudia.png` |
| Daniele C. | `daniele-c.png` |
| Davide | `davide.png` |
| Roberta | `roberta.png` |
| Paolo | `paolo.png` |
| Jessica | `jessica.png` |
| Alessandro G. | `alessandro-g.png` |
| Maria | `maria.png` |
| Martina A. | `martina-a.png` |
| Saverio | `saverio.png` |
| Silvia | `silvia.png` |
| Macwell | `macwell.png` |
| Albert | `albert.png` |
| Alessandro D. | `alessandro-d.png` |
| Alessandro R. | `alessandro-r.png` |
| Andrea | `andrea.png` |
| Antonio | `antonio.png` |
| Daniele B. | `daniele-b.png` |
| Emanuela | `emanuela.png` |
| Francesca B. | `francesca-b.png` |
| Giulia | `giulia.png` |
| Irene | `irene.png` |
| Lorenzo | `lorenzo.png` |
| Martina C. | `martina-c.png` |
| Maurizio | `maurizio.png` |
| Harold | `harold.png` |
| Loris | `loris.png` |

Senza foto (hanno ancora l'avatar disegnato e il cappellino): Giuseppe P., Daniele V.

Le foto così come sono arrivate (prima del ritaglio e del cambio di nome) restano in `volti-originali/`.

**Volti centrati nella luce**: le foto in `public/volti/` sono quadrati 320 × 320 con il **viso al centro**, fatti da
`scripts/centra-volti.py` partendo dalle foto come sono arrivate (già col nome giusto) in `volti-originali/da-centrare/`.
Nello script, la tabella `VISI` dice per ogni foto dove sta il centro del viso (frazioni della foto) e, se serve, quanto
stringere; una foto non in tabella viene centrata a metà. Il componente mostra comunque la foto centrata nel cerchio
(`preserveAspectRatio="xMidYMid slice"`), quindi anche una foto non quadrata resta col centro nel cerchio.

Per aggiungere o cambiare una foto: metterla in `volti-originali/da-centrare/<nome>.png`, se il viso non è al centro
aggiungerla a `VISI`, poi
```bash
python3 scripts/centra-volti.py <nome>        # serve Pillow; senza nome rifà tutte le foto
docker compose up -d --build frontend
```
Chi non ha la foto (o se il file manca: 404) vede l'avatar disegnato di prima. Per aggiungerne o cambiarne una
serve la build del frontend: `docker compose up -d --build frontend`. Le foto sono visibili a tutti (le pagine sono
aperte anche senza PIN). Codice: il volto è `g[appAvatarFace]` (`components/shared/avatar/avatar-face.component.ts`, con `fotoDi()`), un pezzo
SVG usato da `app-avatar` e dalle lampadine; in `nginx.conf`
`/volti/` risponde 404 vero ai file che mancano.

Reparti: `it`, `mkt-qa`, `area-tecnica`, `gare`, `amministrazione`, `owner` (+ `scorta`), definiti in
`backend/src/store.js` e `frontend/src/app/core/departments.ts`.

## Dove sono i dati (e come vedere i messaggi)

Tutto sta nel volume Docker `backend-data`, montato nel container in **`/app/data`**:

| File | Contenuto |
|------|-----------|
| `state.json` | persone e luci (nome, reparto, LED, colore, avatar…) |
| `messages.json` | messaggi del trenino degli auguri |
| `messages.json.bak` | copia fatta dall'ultimo «Azzera messaggi» (se c'è stato) |
| `foto/` | foto dei messaggi (cartoline dei vagoni), `<id messaggio>-<istante>.<jpg\|png\|webp>` |
| `offerte.json` | chi offre cosa |
| `pin.json` | impronte dei PIN (non i PIN in chiaro) |
| `state.json.bak-avatar` | copia fatta da `scripts/avatar-genere.js` |

Per vedere i messaggi (dalla cartella `albero-luci`):

```bash
# il file così com'è salvato
docker compose exec backend cat /app/data/messages.json

# una riga per messaggio: id, ora, autore, testo
docker compose exec backend node -e 'for (const m of JSON.parse(require("fs").readFileSync("/app/data/messages.json"))) console.log(m.id, m.at.slice(0,16), m.author + ":", m.text)'

# come li vede il sito (messaggi Grinch già coperti di #)
curl -s localhost:8080/api/messages

# la copia dell'ultimo azzeramento
docker compose exec backend cat /app/data/messages.json.bak

# una copia sul PC
docker compose cp backend:/app/data/messages.json ./messages.json
```

- Si tengono solo gli **ultimi 50** messaggi: al 51° il più vecchio sparisce anche dal file.
- I messaggi con parolacce scritti **dopo** l'arrivo del filtro sono salvati già tutti `#` con `"grinch": true`
  (il testo originale non resta da nessuna parte); quelli scritti **prima** del filtro nel file sono ancora in
  chiaro e il sito li copre solo quando li mostra.
- I dati restano anche ricostruendo o riavviando i container; si perdono solo con `docker compose down -v`
  (cancella i volumi).

## API backend

| Metodo | Percorso                  | Body                                   | Chi |
|--------|---------------------------|----------------------------------------|-----|
| GET    | `/api/state`              | –                                      | tutti |
| POST   | `/api/login`              | `{ pin }` → `{ token, id, name, dept, admin, exp }` | tutti |
| GET    | `/api/me`                 | –                                      | con PIN |
| PATCH  | `/api/people/:id`         | `{ on?, color? }`                      | con PIN, solo la propria luce (admin: tutte) |
| PATCH  | `/api/people/:id`         | `{ name?, led?, dept?, desc?, avatar?: { kind, acc, skin?, hair?, eyes?, beard? } }` | admin |
| POST   | `/api/people/:id/toggle`  | –                                      | con PIN, solo la propria luce (admin: tutte) |
| POST   | `/api/all`                | `{ on, color? }`                       | admin |
| PUT    | `/api/brightness`         | `{ value: 1-255 }`                     | admin |
| PUT    | `/api/effect`             | `{ fx?, sx?, ix?, pal? }` (fx 0 = colori per persona) | admin |
| GET    | `/api/admin/pins`         | – → id delle persone con PIN           | admin |
| POST   | `/api/admin/pins/:id`     | – → `{ id, name, pin }` nuovo PIN casuale | admin |
| GET    | `/api/effects`            | – (nomi di effetti e palette)          | tutti |
| GET    | `/api/messages`           | messaggi del trenino degli auguri (`grinch: true` = c’era una parolaccia, testo tutto `#`), ognuno con `comments` e `reactions` (`{ cuore: [id…], ridere: [id…], auguri: [id…], giu: [id…] }`) | tutti |
| POST   | `/api/messages`           | `{ text, photo? }`: l'autore è chi ha fatto l'accesso (un `author` nel body viene ignorato); `photo` = data URL `data:image/jpeg\|png\|webp;base64,…`, massimo 600 KB | con PIN |
| GET    | `/api/foto/:file`         | la foto di un messaggio (il campo `photo` dei messaggi è già questo indirizzo) | tutti |
| POST   | `/api/messages/:id/comments` | `{ text }` → il commento (vagoncino); autore = chi ha fatto l'accesso | con PIN |
| PUT    | `/api/messages/:id/reaction` | `{ kind: "cuore" \| "ridere" \| "auguri" \| "giu" \| null }`: mette, cambia o toglie (`null`) la propria reazione; risponde il messaggio | con PIN |
| DELETE | `/api/messages`           | azzera tutti i messaggi (copia in `messages.json.bak`); risponde `{ cleared }` | admin |
| GET    | `/api/offerte`            | – → `{ <reparto>: { personId, name, at, by, giri } }` | tutti |
| POST   | `/api/offerte/:dept`      | – → estrae il vincitore del reparto    | con PIN, proprio reparto (admin: tutti) |
| DELETE | `/api/offerte/:dept?`     | – azzera un reparto o tutti            | admin |
| WS     | `/ws`                     | riceve `state`, `device`, `messages`, `offerte` | tutti |

Il token va nell'header `Authorization: Bearer <token>`. Errori: 401 senza PIN valido, 403 senza permesso,
429 dopo troppi tentativi. Lo stato è in `/app/data/state.json` (volume `backend-data`); cambiando il `led` di
una persona, se quel LED era di qualcun altro i due vengono scambiati.

## Caratteri

A tema natalizio ma facili da leggere (Google Fonts, caricati in `frontend/src/index.html`, variabili in
`frontend/src/styles.css`):

| Uso | Carattere | Classe |
|-----|-----------|--------|
| titoli in corsivo («Il cast», «Il trenino degli auguri», «Admin») | **Lobster** | `font-script` |
| nomi, titoli dei reparti, citazioni | **Lora** (anche corsivo) | `font-serif` |
| testo, pulsanti, etichette | **Nunito** | `font-sans` (predefinito nelle pagine) |
| numeri e dettagli tecnici del trenino | JetBrains Mono | `font-mono` |

Prima erano Great Vibes e Cormorant Garamond, belli ma faticosi da leggere.

## Struttura del frontend

```
frontend/src/app/
  core/                 servizi (lights, auth), guardia (admin), modelli, reparti, geometria
  components/
    admin/              pagina /admin
    layout/             home-ipm (home), grinch-lista + tabellone (chi offre cosa), slitta (regali), trenino (auguri), accesso (PIN), home (vecchio template "Circuito", senza route), xmas-backdrop
    albero/             light-settings (pannello luci), xmas-tree, tree-control, grinch
    dipartimenti/       reparto/ (pagina comune), reparti-nav/ (menu), <slug>/<slug>.reparto.ts (testi)
    shared/             avatar (disegno o foto da public/volti/), scheda-persona (scheda in finestra), dept-hat (cappellini dei reparti), grinch-face, offerta-icon (gnocchi, caffè, panettone…)
```

Componenti con file `.ts` / `.html` / `.scss` separati; stili con Tailwind v4. Le pagine (home, reparti, admin) usano
tutta la larghezza dello schermo; solo i disegni (insegna, slitta) restano centrati con una larghezza massima.

## Backend: affidabilità e sicurezza

- **Salvataggi sicuri** (`backend/src/files.js`): ogni file in `/app/data` si scrive prima in un file temporaneo e poi
  si sostituisce con un `rename` atomico; i salvataggi dello stesso file vanno in fila (vince sempre il più recente).
  Un riavvio o un blackout a metà scrittura lascia il file vecchio intero, mai uno scritto a metà.
- **File rovinato = il backend non parte**: se `state.json`, `messages.json`, `offerte.json` o `pin.json` non si
  leggono, il backend si ferma con un messaggio chiaro invece di ripartire da «Persona 1, Persona 2…» e salvarci
  sopra. Si ripristina da una copia (`*.bak*` nel volume o il backup qui sotto). Solo un file **assente** è un primo avvio.
- **PIN sbagliati per telefono**: nginx passa al backend l'indirizzo vero di chi chiama (`X-Forwarded-For`, impostato
  e non accodato, quindi non falsificabile); 5 PIN sbagliati bloccano per 5 minuti solo quel telefono, non tutti.
- **Container**: `npm ci` (versioni esatte del lockfile), gira come utente `node` (non root), `HEALTHCHECK` su
  `/api/health` (`docker ps` mostra `healthy`). Volume esistente passato a `node` una volta sola con
  `docker compose run --rm --no-deps --user root backend chown -R node:node /app/data` (i volumi nuovi lo sono già).
- **Chiusura ordinata**: a `docker compose stop/restart` il backend chiude i WebSocket, salva subito lo stato in
  attesa ed esce (riavvio immediato invece di 10 secondi).
- **Express 5**: gli errori delle funzioni async arrivano da soli alla gestione errori; gli errori interni (500)
  rispondono «Errore interno del server» senza dettagli (che finiscono nei log), quelli previsti (400-429) con il motivo.
- **Test** (`npm test`, 26): oltre alla logica, `test/http.test.js` avvia il backend vero su porta e cartella
  temporanee e prova permessi (401/403/200), autore dei messaggi, azzeramento, blocco PIN per indirizzo, JSON sbagliato;
  `test/files.test.js` prova salvataggi in parallelo e file rovinato.
- **Backup completo del volume** (contiene anche `pin.json`: tenerlo riservato):
  ```bash
  docker compose exec -T backend tar czf - -C /app/data . > backend/data/backup-volume-$(date +%Y%m%d-%H%M).tgz
  ```
  Ripristino (backend fermo): `docker compose run --rm --no-deps -T backend tar xzf - -C /app/data < <file.tgz>`.

## Sviluppo in locale

```bash
cd backend  && npm install && npm run dev     # :3000 (legge backend/.env)
cd frontend && npm install && npm start       # :4200 (proxy verso :3000)
cd backend  && npm test                       # 26 test: logica + chiamate HTTP vere (su cartella temporanea)
```

## Prossimi passi possibili

- Effetti che rispettano le luci spente (un segmento WLED per gruppo di luci accese)
- Considerare la centralina offline solo dopo più controlli falliti (oggi il Wi-Fi la fa "sparire" per pochi secondi)
- Programmazione orari (accensione 8:30, spegnimento 19:00)
- Autenticazione su Mosquitto (`password_file`) se si usa MQTT
