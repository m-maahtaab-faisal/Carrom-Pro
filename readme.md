# ♛ CARROM PRO — World Tour Arena

A cross-device, browser-based multiplayer Carrom game featuring a 60 FPS 2D rigid-body physics engine, real-time 1v1 private rooms, a multi-tier Carrom AI bot, cloud accounts, and an in-game striker & puck shop.

---

## 🎮 Game Modes & Features

* **Single-Mode Carousel Lobby**: Swipe or use arrow controls to switch between **Private Room**, **AI & Local**, **Friends**, and **Shop** with pill-based sub-mode navigation.
* **Online 1v1 Private Rooms**: Create or join matches with a 6-character room code, live aim synchronization, Server-Sent Events (SSE) real-time state sync, and a 25-second shot clock.
* **Smart Carrom AI Bot**: Three difficulty tiers (**Casual**, **Pro**, and **Master**) featuring ghost-ball pocket trajectory calculation, obstacle avoidance, and wall bank-shot geometry.
* **Pass & Play (2 Players)**: Local 1v1 on a single shared screen with fixed board orientation.
* **Classic & 60s Blitz Rulesets**: Play full ICF Queen-cover rules or fast-paced 60-second timed matches.
* **Friends & Global Leaderboard**: Add players via unique `CP-XXXXXX` Player IDs, send direct live match challenges, and climb the XP-based global rankings.
* **In-Game Shop**: Unlock and equip custom Strikers (**Classic Ivory**, **Cyber Pulse**, **Inferno Core**, **Royal Maharaja** with extended sights and wall-bank previews) and Puck Sets (**Tournament Classic**, **Emerald Jade**, **Cyber Neon**, **Imperial Gold**).
* **Accounts & Offline Persistence**: PBKDF2-SHA256 salted password authentication backed by Firebase Realtime Database, Guest Mode with Gmail account linking, and automatic `localStorage` session restoration across refreshes.
* **Procedural Web Audio & PWA Support**: Synthesized clack, pocket, foul, and invite audio (`audio.js`) plus Service Worker offline caching (`sw.js`).

---

## 🛠️ Tech Stack

* **Frontend**: HTML5 Canvas, CSS3 (Responsive Mobile-First Arcade UI), Vanilla JavaScript (ES6+)
* **Physics Engine**: Custom 6-substep 2D rigid-body impulse & restitution solver
* **Backend & Realtime Sync**: Firebase Realtime Database (REST API + Server-Sent Events)
* **Audio & Offline**: Web Audio API, Service Worker (`sw.js`), Web App Manifest (`manifest.json`)
* **Deployment**: GitHub & Vercel

---

## 📁 Project Structure

```text
Carrom-Pro/
├── index.html      # App screens, single-mode carousel lobby, HUD & modals
├── style.css       # Arcade dark theme, rounded pill controls & responsive layout
├── game.js         # 2D physics engine, AI bot, Firebase sync, auth & shop logic
├── audio.js        # Procedural Web Audio sound effects synthesizer
├── manifest.json   # Progressive Web App (PWA) metadata
├── sw.js           # Service Worker cache management
└── README.md       # Project documentation