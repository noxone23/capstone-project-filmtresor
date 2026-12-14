# Filmtresor

Filmtresor ist eine Web-App für Filmsammler:innen. Man meldet sich mit GitHub an und verwaltet die eigene Sammlung physischer und digitaler Filme, protokolliert Sichtungen und führt eine Wunschliste. Filmdaten (Titel, Poster, Crew, Besetzung) kommen über einen Backend-Proxy von TMDB. Jede Person sieht nur die eigenen Daten.

> Dieses Projekt ist mein Capstone-Projekt. Der Stand der Arbeit steht im Project Board dieses Repositorys.

## Funktionen

- Anmeldung und Abmeldung mit GitHub
- Filme über die TMDB-Suche finden und mit eigenen Angaben speichern (Medium, Verpackung bzw. Edition, Bewertung, Review)
- Sammlung als Poster-Raster mit Suche, Filtern und Sortierung
- Detailansicht, Bearbeiten, Rewatch protokollieren, Löschen
- Wunschliste und Tagebuch aller Sichtungen
- Responsives Layout für Desktop und Smartphone

## Stack

| Bereich | Technik |
|---|---|
| Backend | Node.js, Express 5, TypeScript, mongoose, Better Auth (GitHub) |
| Datenbank | MongoDB Atlas |
| Frontend | React, Vite, TypeScript, SWR |
| Tests | Vitest, Supertest (Backend), Vitest und Testing Library (Frontend) |

## Struktur

```
filmtresor/
├── README.md
├── backend/                  # Port 3001, eigene package.json
├── frontend/                 # Port 5173, eigene package.json
├── .github/workflows/        # CI (ci.yml) und SonarQube Cloud (sonar.yml)
└── sonar-project.properties
```

Backend und Frontend sind zwei getrennte Projekte. Es gibt kein `package.json` im Root und keinen gemeinsamen Code. Der Ordner `.github/` und die Sonar-Konfiguration liegen im Root, weil GitHub und SonarQube Cloud sie dort erwarten. Der Typ `Movie` steht bewusst einmal im Backend und einmal im Frontend.

Das Frontend ruft `/api` auf der eigenen Adresse auf. Vite leitet `/api` an das Backend auf Port 3001 weiter. Für den Browser sind Seite und API dieselbe Adresse, deshalb braucht das Backend keine CORS-Einstellungen, und das Login-Cookie wird automatisch mitgeschickt.

## Voraussetzungen

- Node.js
- Ein GitHub-Konto und eine GitHub OAuth App mit der Callback-URL `http://localhost:5173/api/auth/callback/github` (die Adresse der Seite mit Port 5173, nicht des Backends)
- Ein MongoDB-Atlas-Cluster mit Datenbank-User und Netzwerkfreigabe, Datenbank `filmtresor`
- Ein TMDB-API-Key

## Einrichtung

1. Repository klonen.
2. `backend/.env.example` nach `backend/.env` kopieren und ausfüllen:

   | Variable | Bedeutung |
   |---|---|
   | `PORT` | Port des Backends (`3001`) |
   | `MONGODB_URI` | Verbindungs-URI zu MongoDB Atlas |
   | `BETTER_AUTH_SECRET` | langer, zufälliger geheimer Wert |
   | `BETTER_AUTH_URL` | Adresse der Seite: `http://localhost:5173` (nicht des Backends) |
   | `GITHUB_CLIENT_ID` | Client-ID der GitHub OAuth App |
   | `GITHUB_CLIENT_SECRET` | Client-Secret der GitHub OAuth App |
   | `TMDB_API_KEY` | API-Key von TMDB |

   Die `.env` gehört nie ins Repository.

3. Abhängigkeiten installieren:

   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```

## Starten

Zwei Terminals:

```bash
# Terminal 1: Backend (Port 3001)
cd backend
npm run dev

# Terminal 2: Frontend (Port 5173)
cd frontend
npm run dev
```

Danach die Seite auf `http://localhost:5173` öffnen. Port 5173 ist fest eingestellt (`strictPort`), weil die GitHub-Callback-URL ihn verwendet.

## Tests

```bash
cd backend && npm test
cd frontend && npm test
```

Die Tests laufen einmal durch (kein Watch-Modus). Sie brauchen weder eine echte Datenbank noch eine `.env`.

## Datenmodell `Movie`

| Feld | Typ | Pflicht | Hinweis |
|---|---|---|---|
| `id` | String | – | von der API vergeben |
| `status` | `collection` \| `wishlist` | ja | |
| `title` | String, max. 200 | ja | nach `trim` nicht leer |
| `tmdbId` | Number | nein | |
| `releaseYear` | Number | nein | |
| `posterPath` | String | nein | TMDB-Pfad |
| `genres` | [String] | nein | |
| `crew` | `{ director, cinematography, writer, editor, productionDesign }` | nein | je String |
| `cast` | [String] | nein | |
| `format` | `dvd` \| `bluray` \| `uhd` \| `vhs` \| `digital` \| `other` | bei `collection` | |
| `packaging` | `standard` \| `steelbook` \| `mediabook` \| `slipcase` \| `collectors` \| `other` | nein | die „Verpackung (Edition)“ |
| `wishlistNote` | String, max. 500 | nein | nur bei `wishlist` |
| `watchLogs` | `[{ date }]` | nein | Datum als `YYYY-MM-DD` |
| `ratings` | `{ overall, story, acting, visuals, sound }` | nein | je 0 bis 10 in 0,5-Schritten |
| `review` | String, max. 2000 | nein | |

Der Besitzer (`owner`) wird intern gespeichert und nie ausgegeben. Die Erstsichtung ist der früheste Eintrag in `watchLogs`, alle weiteren sind Wiederholungen. Derselbe Film darf mehrfach vorkommen, zum Beispiel als zwei Editionen.

## API-Contract

Alle Fehler haben die Form `{ "error": "message" }`. Filme enthalten `id`, aber nie `_id`, `__v` oder `owner`.

| Route | Body / Query | Erfolg | Fehler |
|---|---|---|---|
| `GET /api/health` | | `200 { "status": "ok" }` | |
| `GET /api/me` | | `200` User (Name, Avatar) | `401` |
| `GET /api/tmdb/search` | `?q=` (1 bis 100 Zeichen) | `200` Trefferliste | `400`, `401`, `502` |
| `GET /api/tmdb/movie/:id` | | `200` Filmdetails mit Crew und Besetzung | `401`, `404`, `502` |
| `GET /api/movies` | optional `?status=collection\|wishlist` | `200` Array der eigenen Filme | `400`, `401` |
| `POST /api/movies` | Film ohne `id` | `201` der neue Film | `400`, `401` |
| `PUT /api/movies/:id` | alle bearbeitbaren Felder | `200` der aktualisierte Film | `400`, `401`, `404` |
| `DELETE /api/movies/:id` | | `204` ohne Body | `401`, `404` |

Regeln:

- Der Besitzer kommt immer aus der Session, nie aus dem Request-Body.
- Eine nicht vorhandene, ungültige oder fremde ID antwortet immer `404`, nie `403`.
- Das Backend übernimmt nur erlaubte Felder. Unbekannte Felder im Body werden ignoriert.
- `PUT` ersetzt alle bearbeitbaren Felder. Fehlt ein Pflichtfeld oder hat ein Feld den falschen Typ, kommt `400` und nichts wird geändert.
- Alle Routen außer `/api/health` verlangen eine Anmeldung. Die Login-Routen stammen von Better Auth.

## Quellenangabe

Dieses Produkt verwendet die TMDB-API, wird aber von TMDB weder unterstützt noch zertifiziert.
