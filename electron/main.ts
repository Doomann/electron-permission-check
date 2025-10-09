import { shell } from 'electron/common';
import { app, BrowserWindow } from 'electron/main';
import path from 'path';

import config from './utils/config';
import { checkCameraPermission, checkMicrophonePermission } from './utils/permissions';
import setupSecurity from './utils/sessionSecurity';
import { resolveHtmlPath, stopLocalServer, isSafeUrl } from './utils/utils';

const { WIDTH, HEIGHT, ALLOW_OPEN_BROWSER, ENABLE_DEVTOOLS } = config;
const appUrl = resolveHtmlPath();
let mainWindow: BrowserWindow | null = null;

const createWindow = async () => {
  const RESOURCES_PATH = app.isPackaged
    ? path.join(process.resourcesPath, 'assets')
    : path.join(__dirname, '../../../public');

  const getAssetPath = (...paths: string[]): string => path.join(RESOURCES_PATH, ...paths);

  mainWindow = new BrowserWindow({
    show: false,
    width: WIDTH,
    height: HEIGHT,
    minWidth: WIDTH,
    minHeight: HEIGHT,
    icon: getAssetPath('images/favicon.ico'),
    webPreferences: {
      nodeIntegration: false,
      sandbox: true,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  mainWindow.loadURL(appUrl);

  mainWindow.on('ready-to-show', () => {
    if (!mainWindow) throw new Error('"mainWindow" is not defined');
    mainWindow.show();

    // Open DevTools for debugging
    if (ENABLE_DEVTOOLS) mainWindow.webContents.openDevTools();
  });

  mainWindow.webContents.on('did-finish-load', () => {
    if (!mainWindow) throw new Error('App failed to initialize');

    // Check system permissions after the page loads
    console.log('Page loaded, checking system permissions...');
    checkMicrophonePermission();
    checkCameraPermission();

    const webContentsSession = mainWindow.webContents.session;
    setupSecurity(webContentsSession, appUrl);
  });

  mainWindow.on('closed', () => (mainWindow = null));
};

// Prevent multiple instances, like our single tab guard but better
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  console.log('Another instance is already running. Quitting...');
  app.quit();
} else {
  app.on('second-instance', () => {
    console.log('Second instance detected, focusing existing window');
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.on('window-all-closed', () => {
    // Respect the OSX convention of having the application in memory even after all windows have been closed
    if (process.platform !== 'darwin') {
      stopLocalServer();
      app.quit();
    }
  });

  app.on('before-quit', () => stopLocalServer());

  app.setName('Permission Checker V2');

  app
    .whenReady()
    .then(() => {
      createWindow();
      app.on('activate', () => {
        // On macOS it's common to re-create a window in the app when the
        // dock icon is clicked and there are no other windows open.
        if (mainWindow === null) createWindow();
      });
    })
    .catch(console.log);

  app.on('web-contents-created', (_, contents) => {
    // NOTE: navigation is completely disabled because of
    // https://www.electronjs.org/docs/latest/tutorial/security#13-disable-or-limit-navigation
    contents.on('will-navigate', (event, navigationUrl) => {
      const safeToNavigate = isSafeUrl(navigationUrl);
      if (!safeToNavigate) event.preventDefault();
    });

    // NOTE: only allow to open external MAS settings or things with our domain
    // block opening browser to other urls
    contents.setWindowOpenHandler(({ url }) => {
      try {
        const isSafe = isSafeUrl(url);
        console.log('URL:', url, 'isSafe:', isSafe, 'THIRD_PARTY_DOMAIN:', config.THIRD_PARTY_DOMAIN);

        if (isSafe) {
          console.log('Opening safe URL in Electron window:', url);
          return {
            action: 'allow',
            overrideBrowserWindowOptions: {
              parent: mainWindow || undefined,
              modal: false,
              width: 512,
              height: 768,
              webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                webSecurity: true,
              },
            },
          };
        }

        if (ALLOW_OPEN_BROWSER) {
          console.log('Opening unsafe URL in external browser:', url);
          setImmediate(() => shell.openExternal(url));
          return { action: 'deny' };
        }

        console.log('Denying URL:', url);
      } catch (error) {
        console.error('Error handling URL:', url, error);
      }
      return { action: 'deny' };
    });
  });
}
