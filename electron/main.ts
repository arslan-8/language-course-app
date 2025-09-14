// electron/main.ts
import { app, BrowserWindow, Menu } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// If you only want to disable in production, set: const isProd = app.isPackaged;

async function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 600,
    minHeight: 400,
    autoHideMenuBar: true, // hides menu by default (Win/Linux)
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      devTools: false, // 🔒 hard-disable DevTools in this window
    },
  });

  // Never open DevTools (extra guard)
  win.webContents.on('devtools-opened', () => {
    win.webContents.closeDevTools();
  });

  // Block common shortcuts (F12, Ctrl/Cmd+Shift+I, reload, zoom, etc.)
  win.webContents.on('before-input-event', (event, input) => {
    const key = input.key?.toLowerCase();
    const ctrlOrCmd = input.control || input.meta;

    // Toggle DevTools: F12 or Ctrl/Cmd+Shift+I
    if (key === 'f12' || (ctrlOrCmd && input.shift && key === 'i')) {
      event.preventDefault();
    }
    // Reload: Ctrl/Cmd+R, F5
    if ((ctrlOrCmd && key === 'r') || key === 'f5') {
      event.preventDefault();
    }
    // (Optional) Zoom: Ctrl/Cmd +/−/0
    if (ctrlOrCmd && (key === '=' || key === '-' || key === '0')) {
      event.preventDefault();
    }
  });

  // Load Vite dev server in dev, built index.html in prod
  if (!app.isPackaged) {
    const url = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
    await win.loadURL(url);
    // ⚠️ do NOT call openDevTools() here
  } else {
    await win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  // Remove the application menu entirely (macOS still shows a minimal app menu)
  try { Menu.setApplicationMenu(null); } catch {}

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// Global guard: close any devtools that somehow open
app.on('browser-window-created', (_e, win) => {
  try {
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); // optional: block window.open
    if (win.webContents.isDevToolsOpened()) win.webContents.closeDevTools();
  } catch {}
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});