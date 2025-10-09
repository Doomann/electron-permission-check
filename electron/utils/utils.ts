import { app } from 'electron';
import { promises as fs } from 'fs';
import http from 'http';
import path from 'path';

let localServer: http.Server | null = null;
const LOCAL_SERVER_PORT = parseInt(process.env.LOCAL_SERVER_PORT || '8765');

export const allowedDomains = ['accounts.google.com'];

const CONTENT_TYPES: { [key: string]: string } = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.ttf': 'font/ttf',
};

const getBuildPath = () =>
  app.isPackaged ? path.join(process.resourcesPath, 'app.asar', 'build') : path.resolve(__dirname, '../../../build');

const serveFile = async (filePath: string, res: http.ServerResponse): Promise<void> => {
  try {
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath);
    const contentType = CONTENT_TYPES[ext] || 'application/octet-stream';

    console.log('Serving:', filePath, `(${contentType})`);
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  } catch (error) {
    throw error;
  }
};

const startLocalServer = () => {
  const buildPath = getBuildPath();

  localServer = http.createServer(async (req, res) => {
    try {
      const urlPath = req.url?.split('?')[0] || '/';
      const filePath = path.join(buildPath, urlPath === '/' ? 'index.html' : urlPath);

      if (!filePath.startsWith(buildPath)) {
        console.error('Directory traversal attempt:', filePath);
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      await serveFile(filePath, res);
    } catch (error) {
      console.log('Serving index.html for SPA routing');
      try {
        await serveFile(path.join(buildPath, 'index.html'), res);
      } catch (fallbackError) {
        console.error('Error loading index.html:', fallbackError);
        res.writeHead(500);
        res.end('Server error');
      }
    }
  });

  localServer.listen(LOCAL_SERVER_PORT, 'localhost', () => {
    console.log(`Local server running at http://localhost:${LOCAL_SERVER_PORT}`);
  });
};

export const resolveHtmlPath = (): string => {
  if (!localServer) startLocalServer();
  return `http://localhost:${LOCAL_SERVER_PORT}`;
};

export const stopLocalServer = (): void => {
  if (localServer) {
    localServer.close();
    localServer = null;
  }
};

export const isSafeUrl = (url: string) => {
  const safeThirdPartyDomain = process.env.THIRD_PARTY_DOMAIN;
  if (!safeThirdPartyDomain) return true;

  return url.includes(safeThirdPartyDomain) || allowedDomains.some((domain) => url.includes(domain));
};
