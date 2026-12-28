const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
const IP_LOCK_FILE = path.join(os.tmpdir(), 'solvane-ip-locks.json');
let mainWindow = null;
let surfWindow = null;
let currentSurfSiteId = '';
let surfVisible = false;
let heldIpKey = '';
let heldSessionId = '';
let activeSurfToken = 0;
let initialLoadDoneForToken = false;
let surfActionTimers = [];

function isPidAlive(pid) {
  if (typeof pid !== 'number' || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function readOsIpLocks() {
  try {
    if (!fs.existsSync(IP_LOCK_FILE)) return {};
    const parsed = JSON.parse(fs.readFileSync(IP_LOCK_FILE, 'utf-8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeOsIpLocks(locks) {
  try {
    fs.writeFileSync(IP_LOCK_FILE, JSON.stringify(locks), 'utf-8');
  } catch {
    // ignore
  }
}

function releaseHeldOsIpLock() {
  if (!heldIpKey || !heldSessionId) return;
  const locks = readOsIpLocks();
  const existing = locks[heldIpKey];
  if (existing && existing.sessionId === heldSessionId) {
    delete locks[heldIpKey];
    writeOsIpLocks(locks);
  }
  heldIpKey = '';
  heldSessionId = '';
}

function isSafeHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function emitSurfStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('surf:status', payload);
  }
}

function clearSurfActions() {
  for (const timer of surfActionTimers) {
    clearTimeout(timer);
  }
  surfActionTimers = [];
}

function scheduleHiddenSurfActions(win, siteId, token) {
  clearSurfActions();

  const isStillValid = () =>
    Boolean(
      win &&
        !win.isDestroyed() &&
        token === activeSurfToken &&
        currentSurfSiteId === siteId
    );

  const runScrollStep = async (fraction, label) => {
    if (!isStillValid()) return;
    emitSurfStatus({
      siteId,
      state: 'action',
      message: label,
      visible: surfVisible,
    });
    try {
      await win.webContents.executeJavaScript(
        `(() => {
          try {
            const doc = document.documentElement || document.body;
            const maxScroll = Math.max(0, (doc ? doc.scrollHeight : 0) - window.innerHeight);
            const target = Math.floor(maxScroll * ${fraction});
            window.scrollTo({ top: target, behavior: 'smooth' });
            return { ok: true, target };
          } catch {
            return { ok: false };
          }
        })()`,
        true
      );
    } catch {
      // ignore navigation or destroyed frame errors
    }
  };

  const runSafeClickStep = async () => {
    if (!isStillValid()) return;
    try {
      const result = await win.webContents.executeJavaScript(
        `(() => {
          try {
            const forbidden = /logout|sign.?out|delete|remove|unsubscribe|close.?account|purchase|checkout|pay|buy|download|install/i;
            const candidates = Array.from(
              document.querySelectorAll('[role="tab"], button[aria-expanded], nav a[href], a[href]')
            );
            for (const el of candidates) {
              if (!(el instanceof HTMLElement)) continue;
              const style = window.getComputedStyle(el);
              if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
              const rect = el.getBoundingClientRect();
              if (rect.width < 8 || rect.height < 8) continue;

              const text = (el.innerText || el.getAttribute('aria-label') || el.getAttribute('title') || '').trim();
              if (forbidden.test(text)) continue;

              if (el.tagName === 'A') {
                const rawHref = (el.getAttribute('href') || '').trim();
                if (!rawHref || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) continue;
                if (el.hasAttribute('download') || el.getAttribute('target') === '_blank') continue;
                try {
                  const resolved = new URL(rawHref, window.location.href);
                  if (resolved.origin !== window.location.origin) continue;
                  if (resolved.href === window.location.href) continue;
                } catch {
                  continue;
                }
              }

              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
              el.click();
              const shortLabel = text.replace(/\\s+/g, ' ').slice(0, 36) || el.tagName.toLowerCase();
              return { clicked: true, label: shortLabel };
            }

            const target = document.querySelector('main, article, h1, h2, body');
            if (target instanceof HTMLElement) {
              target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
            }
            return { clicked: false, label: 'page content' };
          } catch {
            return { clicked: false, label: 'page content' };
          }
        })()`,
        true
      );
      if (!isStillValid()) return;
      emitSurfStatus({
        siteId,
        state: 'action',
        message: result?.clicked
          ? `Clicking · ${result.label}`
          : 'Clicking · Inspecting page',
        visible: surfVisible,
      });
    } catch {
      // ignore navigation or destroyed frame errors
    }
  };

  surfActionTimers.push(
    setTimeout(() => void runScrollStep(0.35, 'Scrolling down page...'), 2200),
    setTimeout(() => void runScrollStep(0.7, 'Scrolling · Reading content...'), 5800),
    setTimeout(() => void runSafeClickStep(), 9600),
    setTimeout(() => void runScrollStep(0.1, 'Scrolling up page...'), 14200)
  );
}

function resolveAppIconPath() {
  const rel = path.join(
    'assets',
    'aistudio',
    'file_00000000f7049210b66650c4ae1bd0b4_ef1a3a95.png'
  );
  const distPath = path.join(__dirname, '..', 'dist', rel);
  if (fs.existsSync(distPath)) return distPath;
  const publicPath = path.join(__dirname, '..', 'public', rel);
  return fs.existsSync(publicPath) ? publicPath : undefined;
}

function ensureSurfWindow() {
  if (surfWindow && !surfWindow.isDestroyed()) {
    return surfWindow;
  }

  surfWindow = new BrowserWindow({
    width: 1120,
    height: 760,
    show: surfVisible,
    skipTaskbar: !surfVisible,
    autoHideMenuBar: true,
    icon: resolveAppIconPath(),
    title: 'solvane — Surf View',
    backgroundColor: '#FFFFFF',
    webPreferences: {
      partition: 'persist:solvane-surf',
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });

  surfWindow.webContents.setAudioMuted(true);
  surfWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  surfWindow.webContents.session.setPermissionRequestHandler((_wc, _permission, callback) => {
    callback(false);
  });

  surfWindow.on('close', (event) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      event.preventDefault();
      surfVisible = false;
      surfWindow.setSkipTaskbar(true);
      surfWindow.hide();
      emitSurfStatus({
        siteId: currentSurfSiteId,
        state: 'visibility',
        visible: false,
      });
    }
  });

  surfWindow.webContents.on('did-start-loading', () => {
    const url = surfWindow.webContents.getURL();
    if (!url || url === 'about:blank') return;
    emitSurfStatus({
      siteId: currentSurfSiteId,
      state: initialLoadDoneForToken ? 'action' : 'loading',
      message: initialLoadDoneForToken ? 'Loading subpage...' : 'Page loading...',
      url,
      visible: surfVisible,
    });
  });

  surfWindow.webContents.on('did-finish-load', () => {
    const url = surfWindow.webContents.getURL();
    if (!url || url === 'about:blank' || !currentSurfSiteId) return;
    const title = surfWindow.webContents.getTitle();

    if (!initialLoadDoneForToken) {
      initialLoadDoneForToken = true;
      emitSurfStatus({
        siteId: currentSurfSiteId,
        state: 'loaded',
        message: title ? `Page loaded · ${title}` : 'Page loaded',
        url,
        title,
        visible: surfVisible,
      });
      scheduleHiddenSurfActions(surfWindow, currentSurfSiteId, activeSurfToken);
    } else {
      emitSurfStatus({
        siteId: currentSurfSiteId,
        state: 'action',
        message: title ? `Page loaded · ${title}` : 'Subpage loaded',
        url,
        title,
        visible: surfVisible,
      });
    }
  });

  surfWindow.webContents.on(
    'did-fail-load',
    (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
      if (!isMainFrame || errorCode === -3) return;
      if (!initialLoadDoneForToken) {
        clearSurfActions();
        emitSurfStatus({
          siteId: currentSurfSiteId,
          state: 'error',
          url: validatedURL,
          error: errorDescription || `Error ${errorCode}`,
          visible: surfVisible,
        });
      }
    }
  );

  return surfWindow;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    frame: true,
    autoHideMenuBar: true,
    icon: resolveAppIconPath(),
    backgroundColor: '#FAF7F4',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  if (isDev && process.env.ELECTRON_DEV_URL) {
    mainWindow.loadURL(process.env.ELECTRON_DEV_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximized-change', true);
  });

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximized-change', false);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    clearSurfActions();
    releaseHeldOsIpLock();
    if (surfWindow && !surfWindow.isDestroyed()) {
      surfWindow.destroy();
      surfWindow = null;
    }
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.on('window:minimize', () => {
  mainWindow?.minimize();
});

ipcMain.on('window:maximize-toggle', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});

ipcMain.on('window:close', () => {
  mainWindow?.close();
});

ipcMain.handle('window:is-maximized', () => {
  return mainWindow ? mainWindow.isMaximized() : false;
});

ipcMain.handle('surf:load', async (_event, payload) => {
  const safeUrl = isSafeHttpUrl(payload?.url);
  if (!safeUrl) {
    return { ok: false, error: 'Invalid URL protocol' };
  }

  clearSurfActions();
  activeSurfToken += 1;
  initialLoadDoneForToken = false;
  currentSurfSiteId = typeof payload?.siteId === 'string' ? payload.siteId : '';
  const win = ensureSurfWindow();
  win.webContents.setAudioMuted(true);

  emitSurfStatus({
    siteId: currentSurfSiteId,
    state: 'loading',
    message: 'Page loading...',
    url: safeUrl,
    visible: surfVisible,
  });

  try {
    await win.loadURL(safeUrl);
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load page';
    if (!String(message).includes('ERR_ABORTED') && !initialLoadDoneForToken) {
      emitSurfStatus({
        siteId: currentSurfSiteId,
        state: 'error',
        url: safeUrl,
        error: message,
        visible: surfVisible,
      });
    }
    return { ok: false, error: message };
  }
});

ipcMain.handle('surf:stop', async () => {
  clearSurfActions();
  activeSurfToken += 1;
  initialLoadDoneForToken = false;
  currentSurfSiteId = '';
  surfVisible = false;
  if (surfWindow && !surfWindow.isDestroyed()) {
    surfWindow.webContents.stop();
    surfWindow.setSkipTaskbar(true);
    surfWindow.hide();
    await surfWindow.loadURL('about:blank').catch(() => {});
  }
  emitSurfStatus({
    siteId: '',
    state: 'idle',
    visible: false,
  });
});

ipcMain.handle('surf:set-visible', (_event, visible) => {
  surfVisible = Boolean(visible);
  const win = ensureSurfWindow();
  if (surfVisible) {
    win.setSkipTaskbar(false);
    win.show();
    win.focus();
  } else {
    win.setSkipTaskbar(true);
    win.hide();
  }
  return surfVisible;
});

ipcMain.handle('ip-lock:acquire', (_event, payload) => {
  const ip = typeof payload?.ip === 'string' ? payload.ip : '';
  const sessionId = typeof payload?.sessionId === 'string' ? payload.sessionId : '';
  const startedAt = typeof payload?.startedAt === 'number' ? payload.startedAt : Date.now();
  const ttlMs = typeof payload?.ttlMs === 'number' ? payload.ttlMs : 10000;
  if (!ip || !sessionId) {
    return { acquired: true };
  }

  const now = Date.now();
  const locks = readOsIpLocks();
  const existing = locks[ip];
  const alive = existing && existing.expiresAt > now && isPidAlive(existing.pid);

  if (alive && existing.sessionId !== sessionId && existing.pid !== process.pid) {
    const otherSenior =
      existing.startedAt < startedAt ||
      (existing.startedAt === startedAt && existing.sessionId < sessionId);
    if (otherSenior) {
      return { acquired: false, holder: existing };
    }
  }

  const nextRecord = {
    ip,
    sessionId,
    startedAt,
    expiresAt: now + ttlMs,
    pid: process.pid,
  };
  locks[ip] = nextRecord;
  writeOsIpLocks(locks);
  heldIpKey = ip;
  heldSessionId = sessionId;
  return { acquired: true, holder: nextRecord };
});

ipcMain.handle('ip-lock:release', (_event, payload) => {
  const ip = typeof payload?.ip === 'string' ? payload.ip : '';
  const sessionId = typeof payload?.sessionId === 'string' ? payload.sessionId : '';
  if (!ip || !sessionId) return;

  const locks = readOsIpLocks();
  const existing = locks[ip];
  if (existing && existing.sessionId === sessionId) {
    delete locks[ip];
    writeOsIpLocks(locks);
  }
  if (heldIpKey === ip && heldSessionId === sessionId) {
    heldIpKey = '';
    heldSessionId = '';
  }
});

ipcMain.handle('dialog:save-file', async (_event, { defaultName, content }) => {
  if (!mainWindow) return { canceled: true };
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultName,
    filters: [
      { name: 'Markdown & Text', extensions: ['md', 'txt', 'json'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  if (result.canceled || !result.filePath) {
    return { canceled: true };
  }
  fs.writeFileSync(result.filePath, content, 'utf-8');
  return { canceled: false, filePath: result.filePath };
});
