"use strict";

const { app, BrowserWindow, net, protocol, session } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const gameURL = "last-signal://game/index.html";
const gameFiles = path.join(__dirname, "dist");
const policy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
protocol.registerSchemesAsPrivileged([
  { scheme: "last-signal", privileges: { standard: true, secure: true, supportFetchAPI: true } }
]);
if (!app.commandLine.hasSwitch("user-data-dir")) {
  app.setPath("userData", path.join(app.getPath("appData"), "Last Signal"));
}
app.setName("CAL:BAZ");

function isGameURL(value) {
  try {
    const url = new URL(value);
    return url.protocol === "last-signal:" && url.hostname === "game" &&
      !url.port && !url.username && !url.password;
  } catch {
    return false;
  }
}

async function serveGame(request) {
  if (request.method !== "GET" || !isGameURL(request.url)) return new Response(null, { status: 404 });
  let file;
  try {
    const pathname = decodeURIComponent(new URL(request.url).pathname);
    file = path.resolve(gameFiles, "." + (pathname === "/" ? "/index.html" : pathname));
    const relative = path.relative(gameFiles, file);
    if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
      return new Response(null, { status: 404 });
    }
  } catch {
    return new Response(null, { status: 404 });
  }
  try {
    const response = await net.fetch(pathToFileURL(file).href);
    const headers = new Headers(response.headers);
    headers.set("Content-Security-Policy", policy);
    return new Response(response.body, { status: response.status, headers });
  } catch {
    return new Response(null, { status: 404 });
  }
}

function createWindow() {
  const window = new BrowserWindow({
    title: "CAL:BAZ",
    width: 1280,
    height: 800,
    minWidth: 520,
    minHeight: 360,
    autoHideMenuBar: true,
    backgroundColor: "#151612",
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false }
  });
  const contents = window.webContents;
  contents.setWindowOpenHandler(() => ({ action: "deny" }));
  contents.on("will-navigate", (event, url) => {
    if (url !== gameURL) event.preventDefault();
  });
  contents.on("before-input-event", (event, input) => {
    if (input.type === "keyDown" && input.key === "F11") {
      event.preventDefault();
      if (!input.isAutoRepeat) window.setFullScreen(!window.isFullScreen());
    }
  });
  contents.on("render-process-gone", (_event, details) => {
    console.error("CAL:BAZ renderer exited:", details.reason);
    if (details.reason !== "clean-exit" && !window.isDestroyed()) window.close();
  });
  window.loadURL(gameURL).catch(error => {
    console.error("Could not load CAL:BAZ:", error);
    app.quit();
  });
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    const window = BrowserWindow.getAllWindows()[0];
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.whenReady().then(() => {
    protocol.handle("last-signal", serveGame);
    const allowed = new Set(["pointerLock", "fullscreen"]);
    session.defaultSession.setPermissionRequestHandler((_contents, permission, callback, details) => {
      callback(allowed.has(permission) && isGameURL(details.requestingUrl));
    });
    session.defaultSession.setPermissionCheckHandler((_contents, permission, origin) => {
      return allowed.has(permission) && isGameURL(origin);
    });
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
