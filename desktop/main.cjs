'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const {
  app,
  BrowserWindow,
  dialog,
  session,
  shell,
} = require('electron');
const {
  backendEnvironment,
  ensureConfigFile,
  isVoiceBotHealthResponse,
} = require('./runtime.cjs');

const BACKEND_PORT = 8765;
const BACKEND_URL = `http://127.0.0.1:${BACKEND_PORT}`;
const STARTUP_TIMEOUT_MS = 30_000;
let backendProcess;
let mainWindow;
let isQuitting = false;
let firstRunConfigPath;

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.whenReady().then(startApplication).catch(() => showBackendFailure());
}

app.on('second-instance', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.on('window-all-closed', () => app.quit());
app.on('before-quit', (event) => {
  if (isQuitting) return;
  event.preventDefault();
  isQuitting = true;
  stopBackend().finally(() => app.exit(0));
});

async function startApplication() {
  const configDirectory = path.join(app.getPath('appData'), 'VoiceBot');
  const config = ensureConfigFile(configDirectory);
  if (config.firstRun) firstRunConfigPath = config.configPath;

  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const appWindow = BrowserWindow.fromWebContents(webContents);
    const requestsAudio = Array.isArray(details?.mediaTypes) && details.mediaTypes.includes('audio');
    callback(Boolean(appWindow && permission === 'media' && requestsAudio));
  });
  session.defaultSession.setPermissionCheckHandler((webContents, permission, _origin, details) => {
    const appWindow = webContents && BrowserWindow.fromWebContents(webContents);
    const requestsAudio = Array.isArray(details?.mediaTypes) && details.mediaTypes.includes('audio');
    return Boolean(appWindow && permission === 'media' && requestsAudio);
  });

  const backendPath = app.isPackaged
    ? path.join(process.resourcesPath, 'backend', 'backend.exe')
    : path.join(__dirname, 'bin', 'backend', 'backend.exe');
  if (!fs.existsSync(backendPath)) {
    await showBackendFailure('The packaged backend executable is missing. Rebuild or reinstall the app.');
    return;
  }

  try {
    await startBackend(backendPath, configDirectory);
    await createMainWindow();
    if (firstRunConfigPath) await showFirstRunMessage(firstRunConfigPath);
  } catch {
    await showBackendFailure();
  }
}

function startBackend(backendPath, configDirectory) {
  return new Promise((resolve, reject) => {
    try {
      backendProcess = spawn(backendPath, [], {
        cwd: configDirectory,
        env: backendEnvironment(process.env, BACKEND_PORT, configDirectory),
        windowsHide: true,
        stdio: 'ignore',
      });
    } catch {
      reject(new Error('backend-start-failed'));
      return;
    }

    let settled = false;
    const fail = () => {
      if (settled) return;
      settled = true;
      clearInterval(pollTimer);
      clearTimeout(deadlineTimer);
      reject(new Error('backend-start-failed'));
    };
    backendProcess.once('error', fail);
    backendProcess.once('exit', fail);

    const pollTimer = setInterval(async () => {
      if (settled) return;
      try {
        const response = await fetch(`${BACKEND_URL}/health`, {
          signal: AbortSignal.timeout(1_500),
        });
        if (!response.ok) return;
        const payload = await response.json();
        if (!isVoiceBotHealthResponse(payload) || backendProcess.exitCode !== null) return;
        settled = true;
        clearInterval(pollTimer);
        clearTimeout(deadlineTimer);
        backendProcess.removeListener('error', fail);
        backendProcess.removeListener('exit', fail);
        resolve();
      } catch {
        // Keep polling until the child exits or the bounded startup deadline expires.
      }
    }, 350);

    const deadlineTimer = setTimeout(fail, STARTUP_TIMEOUT_MS);
  });
}

async function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 360,
    minHeight: 640,
    title: 'Academia AI Voice Co-Pilot',
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.once('ready-to-show', () => mainWindow.show());
  const frontendPath = path.join(app.getAppPath(), 'dist', 'index.html');
  await mainWindow.loadFile(frontendPath);
}

async function showFirstRunMessage(configPath) {
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: 'Welcome to Voice Co-Pilot',
    message: 'The app is ready in demo mode.',
    detail: `To enable live providers, add your own keys to:\n${configPath}\n\nThe installer contains no API keys. Keep this file private. You can continue in demo mode without keys.`,
    buttons: ['Open configuration', 'Continue in demo'],
    defaultId: 1,
    cancelId: 1,
    noLink: true,
  });
  if (result.response === 0) await shell.openPath(configPath);
}

async function showBackendFailure(message = 'The local backend could not start or did not become healthy.') {
  const errorWindow = new BrowserWindow({
    width: 520,
    height: 300,
    resizable: false,
    title: 'Voice Co-Pilot startup error',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  const safeMessage = escapeHtml(message);
  const html = `<!doctype html><meta charset="utf-8"><title>Startup error</title><style>body{font:16px Segoe UI,sans-serif;background:#f5f7fb;color:#17233c;padding:32px}h1{font-size:22px}p{line-height:1.55}</style><h1>Voice Co-Pilot could not start</h1><p>${safeMessage}</p><p>Close the app, check that the local port is available, and try again. No credentials were included in this error.</p>`;
  await errorWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function stopBackend() {
  if (!backendProcess || backendProcess.exitCode !== null || backendProcess.killed) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const child = backendProcess;
    const fallback = setTimeout(() => {
      if (child.exitCode === null) child.kill();
      resolve();
    }, 4_000);
    child.once('exit', () => {
      clearTimeout(fallback);
      resolve();
    });
    child.kill();
  });
}
