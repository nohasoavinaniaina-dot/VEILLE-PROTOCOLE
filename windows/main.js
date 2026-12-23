'use strict';
const { app, BrowserWindow, ipcMain, shell, Menu, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const cp = require('child_process');
const lic = require('./licence');

const ICON = path.join(__dirname, 'build', 'icon.png');
let mainWin = null;
let licWin = null;
let device = null;      // code appareil (10 caracteres)
let deviceErr = null;

if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', () => {
  const w = mainWin || licWin;
  if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
});

function machineId() {
  if (!app.isPackaged && process.env.MM_TEST_MACHINE_ID) return process.env.MM_TEST_MACHINE_ID;
  const out = cp.execFileSync('reg', ['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid'],
    { encoding: 'utf8', windowsHide: true });
  const m = out.match(/MachineGuid\s+REG_SZ\s+([0-9a-fA-F-]{36})/);
  if (!m) throw new Error("identifiant de l'ordinateur introuvable");
  return m[1].toLowerCase();
}

const licFile = () => path.join(app.getPath('userData'), 'licence.txt');
function readSaved() { try { return fs.readFileSync(licFile(), 'utf8').trim(); } catch (e) { return null; } }
function writeSaved(code) {
  fs.mkdirSync(path.dirname(licFile()), { recursive: true });
  fs.writeFileSync(licFile(), code, 'utf8');
}

function isHttpOrMail(url) { return /^(https?:|mailto:)/i.test(url); }

function openMain() {
  mainWin = new BrowserWindow({
    width: 1280, height: 860, minWidth: 420, minHeight: 600,
    backgroundColor: '#000000', icon: ICON, autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false }
  });
  mainWin.once('ready-to-show', () => mainWin.show());
  mainWin.loadFile(path.join(__dirname, 'app', 'index.html'));
  mainWin.webContents.setWindowOpenHandler(({ url }) => {
    /* Consultation d'un PDF (blob) : nouvelle fenetre avec la visionneuse PDF integree */
    if (/^blob:/i.test(url)) return { action: 'allow', overrideBrowserWindowOptions: { width: 1000, height: 820, autoHideMenuBar: true, icon: ICON, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } } };
    if (isHttpOrMail(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWin.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) { e.preventDefault(); if (isHttpOrMail(url)) shell.openExternal(url); }
  });
  mainWin.on('closed', () => { mainWin = null; });
}

function openLicence() {
  licWin = new BrowserWindow({
    width: 520, height: 700, resizable: false, maximizable: false, icon: ICON, autoHideMenuBar: true,
    backgroundColor: '#000000',
    webPreferences: { preload: path.join(__dirname, 'licence-preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  licWin.setMenu(null);
  licWin.loadFile(path.join(__dirname, 'licence.html'));
  licWin.on('closed', () => { licWin = null; if (!mainWin) app.quit(); });
}

ipcMain.handle('lic:info', () => ({ device: device ? lic.fmt(device) : null, error: deviceErr }));
ipcMain.handle('lic:copy', (e, text) => { clipboard.writeText(String(text)); return true; });
ipcMain.handle('lic:activate', async (e, code) => {
  if (!device) return { ok: false, error: "Identifiant de l'ordinateur indisponible." };
  if (await lic.verify(device, code)) {
    writeSaved(lic.norm(code));
    openMain();
    if (licWin) { const w = licWin; licWin = null; w.destroy(); }
    return { ok: true };
  }
  return { ok: false, error: 'Code invalide pour cet ordinateur.' };
});

// Exports (sauvegarde .json, CSV, Excel) : boite « Enregistrer sous » native (comportement par defaut d'Electron).
// En test automatise (application non empaquetee), le fichier est enregistre sans boite de dialogue.
app.on('session-created', (ses) => {
  ses.on('will-download', (e, item) => {
    if (!app.isPackaged && process.env.MM_TEST_SAVE_DIR) {
      item.setSavePath(path.join(process.env.MM_TEST_SAVE_DIR, item.getFilename()));
    }
  });
});

app.whenReady().then(async () => {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Édition', submenu: [{ role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'Affichage', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] }
  ]));
  try { device = await lic.deviceCode(machineId()); } catch (e) { deviceErr = e.message || String(e); }
  const saved = readSaved();
  if (device && saved && await lic.verify(device, saved)) openMain();
  else openLicence();
});

app.on('window-all-closed', () => app.quit());
