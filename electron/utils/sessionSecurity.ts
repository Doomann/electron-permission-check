const allowedPermissions = [
  'notifications',
  'clipboard-read',
  'clipboard-sanitized-write',
  'display-capture',
  'fullscreen',
  'media',
  'openExternal',
  'speaker-selection',
  'window-management',
  'fileSystem',
  'storage-access',
  'top-level-storage-access',
];

console.log('# allowedPermissions: ', allowedPermissions);

export default (sessionInstance: Electron.Session, appUrl: string) => {
  sessionInstance.setPermissionRequestHandler((webContents, permission, callback) => {
    const { host } = new URL(webContents.getURL());
    console.log(`Permission request: ${permission} from ${host}`);
    
    if (!appUrl.includes(host) || !allowedPermissions.includes(permission)) {
      console.log(`Permission denied: ${permission} not in allowed list or host mismatch`);
      return callback(false);
    }

    console.log(`Permission granted: ${permission}`);
    return callback(true);
  });

  sessionInstance.setPermissionCheckHandler((_, permission, requestingOrigin) => {
    console.log(`Permission check: ${permission} from ${requestingOrigin}`);
    
    if (!requestingOrigin.includes(appUrl)) {
      console.log(`Permission check failed: origin mismatch`);
      return false;
    }

    const isAllowed = allowedPermissions.includes(permission);
    console.log(`Permission check result: ${permission} = ${isAllowed}`);
    return isAllowed;
  });

  sessionInstance.webRequest.onHeadersReceived((details, callback) =>
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; " +
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
            "worker-src 'self' blob:; " +
            "style-src 'self' 'unsafe-inline'; " +
            "img-src 'self' data: blob: https:; " +
            "font-src 'self' data:; " +
            "connect-src 'self' ws: wss: http: https:; " +
            "media-src 'self' blob:; " +
            "object-src 'none'; " +
            "base-uri 'self';",
        ],
      },
    })
  );
};