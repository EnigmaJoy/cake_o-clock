# Birthday Countdown — Design Spec

**Data:** 2026-12-10  
**Stack:** Vue 3 + TypeScript + Vite + Vue Router + Pinia + vue-i18n

---

## Obiettivo

Replicare (in versione semplificata e personalizzata) il sito mybirthdaycountdown.com, usando lo stack Vue 3 esistente. L'app permette di creare un link condivisibile con un countdown al compleanno di una persona, fatti sul compleanno, e un "gratta e vinci" sbloccabile agitando il telefono.

---

## Funzionalità in scope

- Countdown live (giorni / ore / minuti / secondi)
- Fatti sul compleanno (zodiaco occidentale, zodiaco cinese, pietra portafortuna, stagione, giorni vissuti, giorno della settimana della nascita)
- URL condivisibile con dati codificati (non leggibili in chiaro)
- Salvataggio compleanni in localStorage
- Supporto multilingua: EN, IT, ES, FR, DE, PT, AR, ZH, JA, KO, RU, CA
- Gratta e vinci sbloccabile via shake del telefono (DeviceMotion API)

## Funzionalità fuori scope

- Integrazione calendario (.ics / Google Calendar)
- Temi visuali multipli / postcard mode
- Backend / account utente

---

## Stack

| Già presente | Da aggiungere |
|---|---|
| Vue 3 + Composition API | vue-router |
| TypeScript | pinia |
| Vite | vue-i18n |

---

## Routing

| Route | Componente | Descrizione |
|---|---|---|
| `/` | `HomeView.vue` | Form di inserimento + lista compleanni salvati |
| `/b/:token` | `BirthdayView.vue` | Pagina sola lettura — decodifica token e mostra tutto |

---

## Stile visivo

**Warm & Personal** — toni caldi (arancio/pesca), card arrotondate con ombra leggera, messaggio personalizzato in primo piano, sfondo soft gradient. Font leggero con numeri in evidenza.

---

## Struttura file

```
src/
├── views/
│   ├── HomeView.vue          # Form + lista salvati
│   └── BirthdayView.vue      # Countdown page (read-only)
├── components/
│   ├── CountdownTimer.vue    # Giorni/ore/min/sec live
│   ├── BirthdayFacts.vue     # Fatti dal compleanno
│   ├── BirthdayAnimation.vue # Placeholder WIP animazione
│   ├── ScratchCard.vue       # Gratta e vinci
│   ├── SavedBirthdays.vue    # Lista localStorage
│   └── LanguageSwitcher.vue  # Dropdown 12 lingue
├── composables/
│   ├── useCountdown.ts       # Logica timer
│   ├── useBirthdayFacts.ts   # Calcoli (zodiaco, pietra, ecc.)
│   ├── useDeviceShake.ts     # DeviceMotion API
│   └── useTokenCodec.ts      # Encode/decode payload Base64
├── stores/
│   └── birthdayStore.ts      # Pinia — lista salvati (localStorage)
├── i18n/
│   ├── index.ts              # Setup vue-i18n
│   └── locales/
│       ├── en.json
│       ├── it.json
│       ├── es.json
│       ├── fr.json
│       ├── de.json
│       ├── pt.json
│       ├── ar.json
│       ├── zh.json
│       ├── ja.json
│       ├── ko.json
│       ├── ru.json
│       └── ca.json
└── router/
    └── index.ts
```

---

## Data Flow

### Creazione link

1. L'utente compila il form: `name`, `birthdate` (YYYY-MM-DD), `message`, `photo` (File opzionale)
2. La foto viene compressa: resize a max 400px, convertita in WebP qualità 60% via Canvas API
3. Il payload viene serializzato: `JSON.stringify({ name, birthdate, message, photo: base64 })`
4. Codifica: `btoa(payload)` → token URL-safe (caratteri `+/=` sostituiti con `-_.`)
5. Link generato: `/b/<token>` — copiabile con un click
6. Opzionale: il link viene salvato in localStorage con un label (nome + data)

**Nota foto:** con compressione aggressiva, una foto tipica occupa ~30–80KB → token ~40–110KB di caratteri. URL lungo ma valido su tutti i browser moderni. Se la foto supera 2MB prima della compressione, l'app avvisa l'utente.

### Apertura link

1. `BirthdayView` legge `route.params.token`
2. Decodifica: `atob(token)` → JSON → `{ name, birthdate, message, photo }`
3. Passa i dati ai componenti figli via props
4. Gestisce lo stato `scratchUnlocked: boolean` (default `false`): diventa `true` quando `CountdownTimer` emette `@countdown-over`; passato a `ScratchCard` come `:unlocked="scratchUnlocked"`
5. Se il token è malformato → redirect a `/` con messaggio di errore

---

## Componenti — dettaglio

### `CountdownTimer.vue`
- Input prop: `birthdate: string` (YYYY-MM-DD)
- Usa `useCountdown(birthdate)` → `{ days, hours, minutes, seconds, isOver }`
- Si aggiorna ogni secondo via `setInterval`, pulito in `onUnmounted`
- Quando `isOver === true` emette `@countdown-over` per sbloccare la ScratchCard

### `BirthdayFacts.vue`
- Input prop: `birthdate: string`
- Usa `useBirthdayFacts(birthdate)` che calcola:
  - Zodiaco occidentale (12 segni da data mese/giorno)
  - Zodiaco cinese (12 animali da anno di nascita)
  - Pietra portafortuna (per mese)
  - Stagione (per emisfero nord)
  - Giorni vissuti fino ad oggi
  - Giorno della settimana della nascita
- Tutte le label sono tradotte via `vue-i18n`

### `ScratchCard.vue`
- Props: `message: string`, `photo: string | null`, `unlocked: boolean`
- **Stato bloccato** (`unlocked === false`): mostra overlay con lucchetto + testo localizzato "Disponibile quando il countdown termina"
- **Stato sbloccato** (`unlocked === true`): mostra hint animato "Agita il telefono per scoprire il tuo regalo!"
- Usa `useDeviceShake()` → evento `shake` → avvia animazione CSS rivelazione
- **Fallback desktop**: se `DeviceMotionEvent` non disponibile, mostra bottone "Rivela"
- Rivelazione: dissolvenza del layer di copertura, mostra messaggio + foto

### `BirthdayAnimation.vue`
- Placeholder — slot vuoto con commento `<!-- WIP: animazione da definire -->`
- Props: `name: string` per personalizzazione futura

### `useDeviceShake.ts`
- Registra listener su `DeviceMotionEvent`
- Soglia: accelerazione totale > 15 m/s²  per almeno 3 rilevamenti consecutivi in 300ms
- Espone: `onShake(callback)`, `cleanup()`
- Su iOS 13+: richiede permesso utente (`DeviceMotionEvent.requestPermission()`)

### `useTokenCodec.ts`
- `encode(payload: BirthdayPayload): string` — JSON → btoa → URL-safe
- `decode(token: string): BirthdayPayload | null` — atob → JSON.parse, ritorna null se malformato
- Tipo `BirthdayPayload`: `{ name: string, birthdate: string, message: string, photo?: string }`

### `birthdayStore.ts` (Pinia)
- State: `saved: SavedBirthday[]` (array di `{ label, token, createdAt }`)
- Sincronizzato con `localStorage` via `watch`
- Actions: `add(label, token)`, `remove(token)`

---

## i18n

Setup con `vue-i18n` in modalità legacy: false (Composition API).  
Lingua di default: `navigator.language` → fallback a `en`.  
Scelta utente persistita in localStorage (`mbc-locale`).  
Tutti i file locale JSON seguono la stessa struttura flat di chiavi.

---

## Gestione errori

| Scenario | Comportamento |
|---|---|
| Token malformato nell'URL | Redirect a `/` + toast "Link non valido" |
| Foto troppo grande (>2MB) | Alert inline nel form prima dell'encode |
| DeviceMotion non disponibile | Fallback bottone "Rivela" visibile |
| iOS permesso DeviceMotion negato | Toast "Permesso negato — usa il bottone Rivela" |

---

## Considerazioni di sicurezza

- Nessun dato inviato a server — tutto client-side
- Base64 non è cifratura: il token è decodificabile. Offre oscuramento, non segretezza
- Nessun uso di `innerHTML` o `v-html` per contenuto inserito dall'utente — testo sempre via text binding Vue (`{{ }}`) o prop testuale

---

## Fuori scope (esplicitamente escluso)

- Backend / API / database
- Upload foto su server
- Cifratura crittografica del token
- Animazione birthday (WIP — `BirthdayAnimation.vue` è placeholder)
- Temi multipli
