*This project has been created as part of the 42 curriculum by hkonte, cduquair, kjean-ph, adammour, amados-s.*

# Gotham Check

## Description

Gotham Check is an online chess website. Two players on different machines play a rated game in real time, with clocks kept by the server. A player without an account can play against GothamChess, the site's AI opponent, who comments on the moves as the game goes.

![home page](docs/image.png)

Key features:

- Rated online games in three time controls (bullet, blitz, rapid), with reconnection, draw offers, resignation and in-game chat.
- An AI opponent that searches the position (alpha-beta) and does not always play the best move.
- Move classification after each move (brilliant, best, mistake, blunder…), an evaluation bar, and an end-of-game summary.
- Accounts, profile with avatar, friends with online status, public profiles, achievements and levels.
- Private messages with typing indicator, read receipts, blocking, and invitations to play.
- Single-elimination tournaments for 4 or 8 players.
- Spectator mode for games in progress.
- An analytics dashboard with charts, live updates, export and import.
- Privacy Policy and Terms of Service pages, account deletion and personal data export with confirmation emails.

<table>
  <tr>
    <td align="center" width="25%">
      <img src="docs/image-4.png" alt="Account creation" width="100%"><br>
      <sub>Account creation</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/image-3.png" alt="Data & statistics" width="100%"><br>
      <sub>Data & statistics</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/image-1.png" alt="end-of-game summary" width="100%"><br>
      <sub>end-of-game summary</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/image-2.png" alt="Profile" width="100%"><br>
      <sub>Profile</sub>
    </td>
  </tr>
</table>

## Instructions

### With Docker (the evaluated way)

Prerequisites: Docker with the Compose plugin, and `make`.

```sh
make
```

That is the only command: dependencies are installed and the frontend is built inside the images, so neither Node nor npm is needed on the machine. `make` copies `.env.example` to `.env` if there is none, and returns once the site answers, at **https://localhost:8443**. The certificate is self-signed, so the browser asks for confirmation once.

| Service | Role |
|---|---|
| `web` | Caddy: serves the built frontend and is the HTTPS reverse proxy to the API and the WebSocket |
| `backend` | Fastify API and game server |
| `db` | PostgreSQL 17 |
| `mail` | Mailpit: catches the mails the site sends, readable at http://localhost:8025 |

`.env` holds the HTTPS port, the PostgreSQL credentials and the mail settings. It is ignored by git; `.env.example` documents every variable. Change `POSTGRES_PASSWORD` before any real deployment.

| Command | Effect |
|---|---|
| `make` | Build and start everything |
| `make seed` | Create the test accounts `alice` and `bob`, password `echecs123` |
| `make logs`, `make ps` | Follow the logs, list the containers |
| `make stop`, `make start`, `make down` | Pause, resume, remove the containers |
| `make clean` | Remove the containers and built images, keep the database |
| `make fclean` | `clean`, plus every image and all the data |
| `make re` | `fclean`, then `make` |

### Without Docker (development)

Prerequisites: Node.js 24 or later.

```sh
cd backend && npm install && npm run dev     # API on http://localhost:3000
cd frontend && npm install && npm run dev    # site on http://localhost:5173
```

Without `DATABASE_URL`, the backend uses an embedded PostgreSQL (PGlite) stored in `backend/pgdata`, so nothing else has to be installed. `npm run dev` creates two test accounts, `alice` and `bob`, with the password `echecs123`. The frontend port can be changed with `DEV_PORT` in `frontend/.env.local`.

### Tests

```sh
cd backend && npm test      # API and game server, end to end, on an in-memory database
cd frontend && npm test     # move classification and the AI's search
```

## How to Play

The interface is in French; button labels are given below with their English meaning.

### Play against GothamChess AI (no account needed)

1. Open **https://localhost:8443** and accept the self-signed certificate warning.
2. Click **Jouer contre GothamChess** ("Play against GothamChess"). A rapid 10-minute game starts, and you are listed as *Invité* (Guest).
3. Move a piece by clicking it and then its destination, or by dragging it. Legal moves are highlighted, and you can queue a premove while the AI is thinking.
4. During the game:
   - Each of your moves receives a rating (Brilliant, Best, Mistake, Blunder...), and the bar next to the board shows the evaluation.
   - GothamChess comments on the moves in the panel on the right.
   - The arrows under the move list let you go back to earlier positions.
   - **Abandonner** ("Resign") ends the game.

Games against the AI do not change your ELO.

### Play online (account required)

1. Click **Créer un compte** ("Create an account"), or **Se connecter** ("Log in") with your pseudo or email. To try the site quickly, run `make seed` and log in as `alice` or `bob` (password `echecs123`).
2. Click **Jouer en ligne** ("Play online"), choose a time control (bullet, blitz or rapid) and wait for an opponent. The first two players waiting in the same time control are paired.
3. Play as above. Clocks are kept by the server. You can offer a draw, resign, and chat with your opponent during the game. If you lose your connection, reconnect and the game resumes.
4. Online, move ratings and the evaluation bar only appear **after** the game, to prevent outside help.
5. When the game ends, you see a summary and your ELO changes.

To play against a real person from **two different machines**, both must reach the host running Docker at `https://<host-ip>:8443` and accept the certificate warning. Alternatively, open two browsers (or one normal and one private window) on the same machine and log in with `alice` and `bob`.

### Other things to do

- **Friends and messages**: add players as friends, see who is online, send private messages, and invite a friend to a game directly from the chat. You can also block a player.
- **Tournaments**: create or join a single-elimination tournament for 4 or 8 players. Each match is a rated game started by the two players concerned.
- **Watch a game**: open the list of games in progress and spectate one live.
- **Profile**: change your pseudo, email, password and avatar, and view your statistics, achievements and level. Click any pseudo to see that player's public profile.
- **Leaderboard**: see the top twenty players by ELO.
- **Analytics**: open the dashboard to see charts of your games, filter them, and export or import your data.
- **Your data**: from your profile you can export your personal data or delete your account. Both actions are confirmed by email, which you can read in Mailpit at http://localhost:8025.

## Team Information

| Member | 42 login | Role(s) | Responsibilities |
|---|---|---|---|
| Hamza (Nyrok) | hkonte | PM | Coordinated the team and the pull request flow. Designed the overall architecture (code split by domain, Fastify, PostgreSQL with Drizzle), the Docker/HTTPS setup, the AI opponent, move review, tournaments, spectator mode, advanced chat, achievements and the design system |
| Adam Ammour | adammour | Developer | Friends and online status, profile edition and avatar upload, private messages, public profiles, account deletion with anonymisation, and their tests |
| Kevin JP | kjean-ph | Developer | Analytics API and dashboard with live updates, data export and import, bulk operations, storage of games against the AI, and their tests |
| Kaito | cduquair | PO | Defined the product and its priorities. Built the first version of the React frontend from the Figma mock-up, and the first backend: accounts, online games over WebSocket, ELO and statistics |
| Amaury | amados-s | Developer | Profile edition (pseudo, email, password, avatar), the chat and private messages between players, the data and statistics dashboard |

## Project Management


We had no fixed meeting schedule. When a decision or a problem needed discussion (for example splitting features, agreeing on the database schema, or solving a blocking bug), we organised a voice call on Discord. Everything else was handled by text.

Each member worked on a branch, and branches are merged into `master` through pull requests on GitHub.

## Technical Stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | React 19, TypeScript, Vite, React Router | Component model that fits a board made of many small interactive parts; fast dev server |
| Styling | Tailwind CSS 4, Lucide icons, Montserrat | Design tokens in one place (`frontend/src/index.css`), no hand-written CSS files |
| Backend | Node.js 24, Fastify 5, TypeScript | Routes as plugins per domain, request validation by schema, an official WebSocket plugin. Node 24 runs TypeScript directly, so there is no build step |
| Real time | WebSocket (`@fastify/websocket`) for games, Server-Sent Events for chat and analytics | Games need both directions; chat events only go from server to browser, and SSE lets several tabs listen at once |
| Database | PostgreSQL 17 | Relational data with foreign keys, transactions and row locks (two players taking the last seat of a tournament) |
| ORM | Drizzle | Schema written in TypeScript, typed queries, SQL migrations generated from the schema |
| Chess rules | chess.js | Move generation and game-end rules, on both the server (authoritative) and the browser (highlighting legal moves) |
| Deployment | Docker Compose, Caddy | One command; Caddy issues a self-signed certificate for any host name, which the two-machine game needs |
| Mail | Nodemailer, Mailpit in Docker | Confirmation emails without depending on an outside provider during evaluation |

Passwords are hashed with scrypt and a per-user salt. Sessions are random tokens stored in the database and sent as an `HttpOnly`, `Secure`, `SameSite=Lax` cookie.

The code is organised by domain, with one responsibility per file: `backend/src/{auth,users,friends,chat,games,tournaments,data,mail,db,http}` and `frontend/src/{auth,game,board,review,ai,coach,chat,friends,profile,players,tournaments,leaderboard,data,design,layout,ui,api}`.

## Database Schema

Defined in [`backend/src/db/schema.ts`](backend/src/db/schema.ts); migrations are in `backend/drizzle`.

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ games : "plays as white or black"
  users ||--o{ friendships : "requests or receives"
  users ||--o{ messages : "sends or receives"
  users ||--o{ blocks : "blocks or is blocked"
  users ||--o{ ai_games : plays
  users ||--o{ imported_games : imports
  users ||--o{ tournament_players : joins
  tournaments ||--o{ tournament_players : has
  tournaments ||--o{ tournament_matches : has
  tournament_matches }o--o| games : "decided by"
```

| Table | Key fields | Notes |
|---|---|---|
| `users` | `id` serial PK, `pseudo` text, `email` text, `password` text, `elo` int, `best_elo` int, `avatar` text, `deleted_at` timestamp | Pseudo and email are unique whatever the case. A deleted account is anonymised, not removed, so opponents keep their games |
| `sessions` | `token` text PK, `user_id` FK, `expires_at` bigint | Deleted with the user |
| `games` | `id` serial PK, `white_id` FK, `black_id` FK, `cadence`, `result` (`w`, `b`, `d`), `reason`, `moves` text (SAN), `white_delta`, `black_delta`, `ended_at` | One row per finished rated game |
| `friendships` | PK (`requester_id`, `addressee_id`), `status` (`pending`, `accepted`) | One row per pair: the request, then the friendship |
| `messages` | `id` serial PK, `sender_id` FK, `recipient_id` FK, `text`, `kind` (`text`, `invite`, `notice`), `data`, `read` bool, `sent_at` | `data` is the cadence of an invitation or the link of a notice |
| `blocks` | PK (`blocker_id`, `blocked_id`) | |
| `tournaments` | `id` serial PK, `name`, `cadence`, `size` (4 or 8), `status` (`open`, `running`, `done`), `creator_id` FK, `winner_id` FK | |
| `tournament_players` | PK (`tournament_id`, `user_id`) | |
| `tournament_matches` | `id` serial PK, `tournament_id` FK, `round`, `slot`, `a_id`, `b_id`, `winner_id`, `game_id` FK | Every match of the bracket exists from the start; slot *n* of a round feeds slot *n/2* of the next |
| `ai_games` | `id` serial PK, `user_id` FK, `color`, `cadence`, `result`, `reason`, `moves`, `ended_at` | Games against the AI: statistics only, never the ELO |
| `imported_games` | `id` serial PK, `user_id` FK, game fields, `tags` | Games imported through the analytics page |

## Features List

| Feature | What it does | Who |
|---|---|---|
| Accounts | Sign up, log in with pseudo or email, sessions | Kaito, Hamza |
| Online game | Matchmaking by time control, server-side clocks and rules, reconnection, draw, resignation, in-game chat | Kaito, Hamza, Amaury |
| Board | Click or drag, legal moves shown, premoves, animated pieces, promotion, checkmate and timeout shown on the king | Kaito, Hamza |
| Move review | Classification of each move, evaluation bar, end-of-game summary | Hamza |
| AI opponent | Alpha-beta search in a Web Worker, opening book, commentary on the moves | Hamza |
| Profile | Edit pseudo and email, change password, avatar upload with default avatars | Adam, Hamza, Amaury |
| Friends | Requests, list, online status | Adam |
| Public profiles | Another player's page, reachable from every pseudo | Adam |
| Private messages | Conversations, unread count | Adam, Amaury |
| Advanced chat | Typing indicator, read receipts, blocking, invitations to play, game and tournament notices | Hamza, Amaury |
| Achievements and levels | Ten achievements and an XP level worked out from the games | Hamza |
| Leaderboard | Top twenty by ELO, podium | Hamza |
| Tournaments | Create, join, bracket, matches as rated games | Hamza |
| Spectator mode | List of games in progress, live view | Hamza |
| Analytics | Dashboard with charts, live updates, filters, PDF and CSV export | Kevin |
| Data export and import | JSON, CSV, XML, validated import, bulk operations | Kevin |
| Account deletion | With password confirmation; personal data removed, games anonymised | Adam |
| Confirmation emails | For personal data export and account deletion | Hamza |
| Legal pages | Privacy Policy and Terms of Service, linked from every page | Hamza, Kevin |
| Design system | Tokens and reusable components, shown at `/design` | Hamza |
| Docker and HTTPS | Compose file, Caddy, PostgreSQL, Mailpit | Hamza |

## Modules

Major modules are worth 2 points, minor modules 1 point.

| Module | Type | Points | How it is implemented | Who |
|---|---|---|---|---|
| Use a framework for both the frontend and backend | Major | 2 | React on the frontend, Fastify on the backend (`backend/src/app.ts`) | Kaito, Hamza |
| Real-time features using WebSockets | Major | 2 | One socket per player to the game server (`backend/src/games`): moves, clocks, presence, reconnection with the full state resent | Kaito, Hamza |
| Allow users to interact with other users | Major | 2 | Private messages (`backend/src/chat`), public profiles, friends | Adam, Amaury |
| Standard user management and authentication | Major | 2 | Profile edition, avatar upload with default avatars, friends with online status, profile page | Adam, Kaito, Amaury |
| AI Opponent | Major | 2 | Negamax with alpha-beta pruning, quiescence search and iterative deepening (`frontend/src/ai/search.ts`). It follows a small opening book, picks among moves of similar value and sometimes slips to a weaker one (`frontend/src/ai/choose.ts`), so it can be beaten. It runs in a Web Worker | Hamza |
| Complete web-based game | Major | 2 | Chess between two players, with every way a game ends | Kaito, Hamza |
| Remote players | Major | 2 | Server-side clocks, reconnection, connection indicator with ping, the opponent's clock keeps running while they are away | Kaito, Hamza |
| Advanced analytics dashboard | Major | 2 | Line, bar and donut charts, live updates over SSE, date ranges and filters, PDF and CSV export (`backend/src/data`, `frontend/src/data`) | Kevin |
| Use an ORM | Minor | 1 | Drizzle on PostgreSQL, schema and migrations in the repository | Hamza |
| Game statistics and match history | Minor | 1 | Wins, losses, ELO and best ELO, last games with date, opponent and result, achievements, levels, leaderboard | Kaito, Hamza, Amaury |
| Advanced chat features | Minor | 1 | Blocking, invitations to play from the chat, game and tournament notices in the conversation, profile from the chat, persistent history, typing indicator and read receipts | Hamza, Adam, Amaury |
| Tournament system | Minor | 1 | Registration, bracket, who plays whom, matches started by the two players concerned (`backend/src/tournaments`) | Hamza |
| Spectator mode | Minor | 1 | Watchers are added to a game's broadcast list and receive the same moves as the players | Hamza |
| Data export and import | Minor | 1 | Three formats, import with validation, bulk update and delete | Kevin |
| GDPR compliance features | Minor | 1 | Export of personal data in readable formats, account deletion with password confirmation, confirmation emails for both | Adam, Kevin, Hamza |
| Custom-made design system | Minor | 1 | Colour, typography and icon tokens, and twelve reusable components (eleven in `frontend/src/ui`, plus the move badge), documented at `/design` | Hamza |

**Total: 8 major × 2 + 8 minor × 1 = 24 points.** 14 are required; the subject counts at most 5 more as bonus.

## Individual Contributions

- **Kaito**: first version of the React frontend from the Figma mock-up; first backend with accounts, online one-against-one games over WebSocket, ELO and statistics.
- **Adam Ammour**: friends with requests and online status, profile edition and avatar upload, private messages with unread count, public profiles, account deletion with anonymisation, and their tests.
- **Kevin JP**: analytics API and dashboard with live updates, export and import in several formats, bulk operations, games against the AI stored for statistics, and their tests.
- **Hamza (Nyrok)**: redesign of the frontend, move review and evaluation bar, AI opponent, tournaments, spectator mode, advanced chat, achievements, Docker setup with HTTPS, move to Fastify, PostgreSQL and Drizzle, split of the code by domain.
- **Amaury**: profile edition (pseudo, email, password, avatar), the chat and private messages between players, the data and statistics dashboard.

Difficulties worth mentioning:

- **Moving from SQLite to PostgreSQL** made every query asynchronous. Code that relied on "no await between the check and the write" had to be rewritten with transactions, unique indexes, a row lock for tournament seats and an advisory lock for crossed friend requests.
- **Search speed in the browser**: the public move generator of chess.js builds two FEN strings per move, which made a two-ply search take seconds. The search uses the library's internal generator instead; a test fails if those internals change.
- **Fair play**: move ratings and the evaluation bar are a form of outside help, so online they only appear once the game is over.

## Resources

- [chess.js](https://github.com/jhlywa/chess.js) — rules of chess.
- [Chess Programming Wiki](https://www.chessprogramming.org) — negamax, alpha-beta, quiescence search, iterative deepening.
- [Fastify documentation](https://fastify.dev/docs/latest/) and [@fastify/websocket](https://github.com/fastify/fastify-websocket).
- [Drizzle ORM documentation](https://orm.drizzle.team/docs/overview).
- [PostgreSQL documentation](https://www.postgresql.org/docs/17/) — explicit locking, advisory locks.
- [Caddy documentation](https://caddyserver.com/docs/) — `tls internal`, on-demand certificates.
- [MDN: Server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events) and [WebSocket](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket).
- [Elo rating system](https://en.wikipedia.org/wiki/Elo_rating_system).

### Use of AI

An AI coding assistant (Claude Code) was used throughout the work committed: the frontend redesign, the move review, the AI opponent's search, tournaments, spectator mode, the advanced chat, the Docker setup, the move to Fastify, PostgreSQL and Drizzle, the tests and this README. The assistant wrote code and tests from instructions and ran them; the choices of features, design and scope were made by the team members, who reviewed the result.

## Credits and known limitations

- Chess pieces by Colin M.L. Burnett (Wikimedia Commons). Default avatars generated with DiceBear, style Avataaars by Pablo Stanley.
- The AI opponent "GothamChess" is a parody; its lines are written by the team.
- The move classification and the evaluation bar rest on a shallow search on material: they see hung pieces and simple tactics, nothing positional.
- A tournament has no forfeit: it waits for a match as long as its two players do not play it.
- The matchmaking pairs the first two players waiting in a time control, whatever their ELO.
