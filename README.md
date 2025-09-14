# Language Course – Frontend (React + Vite + Tailwind + Electron)

A beautiful, responsive UI for managing **language course registrations**.
Runs in the browser (Vite) **and** as a desktop app (Electron).
On startup the app **checks the backend health** and blocks navigation until it’s reachable (with a **Retry** button).

---

## ✨ Features

* **Dynamic Form**: renders fields from backend `FormField` definitions (no hardcoding)
* **Public**

  * **Neue Anmeldung** (student registration)
  * **Alle Einträge** (list with search, dynamic filters, and “**Aktualisiert am**” date range; inline edit)
* **Adminbereich** (JWT login)

  * **Formularfelder verwalten**: edit fields, drag & drop order, inline options for `select`
  * **Optionen**: approve/delete pending items
  * **Studenten** table with read-only **Aktualisiert am**, edit & delete (icon-only actions)
* **Health Gate**: waits for `/api/health` before enabling routes
* **LAN-ready**: point the frontend to `http://<server-ip>:4000`

---

## 🧰 Tech Stack

* React 18 + TypeScript + Vite
* Tailwind CSS
* React Router
* Electron (desktop shell)

---

## 📦 Setup

**Requirements:** Node.js 18+ and npm

```bash
# 1) Install dependencies
npm install

# 2) Configure environment
cp .env.example .env
```

Edit `.env`:

```env
# Point to your backend (LAN IP or localhost)
VITE_API_BASE=http://127.0.0.1:4000

# Optional request timeout in ms
VITE_API_TIMEOUT=15000
```

> The backend must expose `/api/health`. If you run on another PC in the LAN, set `VITE_API_BASE` to that machine’s IP (e.g., `http://192.168.x.y:4000`).

---

## 🚀 Run

### Web (Vite dev server)

```bash
npm run dev
```

Open: [http://localhost:5173](http://localhost:5173)

### Desktop (Electron + Web together)

```bash
npm start
```

This launches Vite, waits for it, compiles Electron, and opens the desktop app. *(DevTools are disabled.)*

---

## 🔐 Admin Login

Credentials are seeded by the **backend** (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
If you used the defaults:

```
Email: admin@example.com
Passwort: admin123
```

---

## 🗂️ Scripts

* `dev` – run Vite (web)
* `start` – run **Vite + Electron** concurrently
* `build` – production web build
* `preview` – preview the built site
* `electron:build` – compile Electron TS → `electron-dist/`
* `electron:start` – run Electron using `electron-dist/main.js`
* `wait:web` – utility to wait for Vite before launching Electron

*(Use the scripts already present in your `package.json`—these names match the recommended setup.)*

---

## 📁 Structure

```
src/
  pages/
    StudentFormPage.tsx
    AdminPage.tsx
    LoginPage.tsx
  components/
    StudentForm.tsx
    StudentListPublic.tsx
    StudentTable.tsx
    EditStudentModal.tsx
    AdminFieldManager.tsx
    Toast.tsx
    Loader.tsx
  lib/
    api.ts
    env.ts
  styles/
    index.css
electron/
  main.ts (compiled to electron-dist/main.js)
  preload.ts
public/
  favicon.svg
```

---

## 🖼️ Icons & Branding

* **Web favicon** → `public/favicon.svg`
* **Electron icon** → `electron/icon.ico`
* Optional: `logo-mark.svg` (square) & `logo-horizontal.svg` (wordmark) for headers/README.

---

## 🧭 App Behavior

* On load, the app calls `VITE_API_BASE/api/health`.

  * **OK** → routes enabled.
  * **Fail** → full-screen message: “Bitte stellen Sie sicher, dass der Backend-Server läuft.” + **Retry** button.
* “Adminbereich” shows **Login** if not authenticated; otherwise opens the **Dashboard**.
* **Aktualisiert am** (read-only) shows last update time from the backend (`@updatedAt`).

---

## 🛠️ Troubleshooting

**“Failed to fetch” or health gate won’t pass**

* Check `.env → VITE_API_BASE`
* Open `http://<server-ip>:4000/api/health` in your browser
* If cross-LAN, allow inbound TCP **4000** on server firewall (Windows example):

  ```powershell
  New-NetFirewallRule -DisplayName "LanguageCourse API 4000" -Direction Inbound -Protocol TCP -LocalPort 4000 -Action Allow -Profile Private
  ```
* Ensure backend CORS allows the frontend origin (e.g., `http://localhost:5173`)

**Electron blank window**

* Ensure Vite is running. Use `npm start` so it waits and launches automatically.