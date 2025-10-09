# Testing App - Permission Check

A simple Electron app for testing browser camera and microphone permissions.

## Features

- Simple React interface with two buttons: "Request Camera" and "Request Microphone"
- Real-time permission status indicators
- Camera preview when permission is granted
- Clean, minimal UI

## Setup

1. Install dependencies:
```bash
npm install
```

2. Run in development mode:
```bash
npm run electron:dev
```

This will start the Vite dev server and launch the Electron app.

## Building

To build the app for production:

```bash
npm run electron:build
```

## Usage

1. Launch the app
2. Click "Request Camera" to test camera permissions
3. Click "Request Microphone" to test microphone permissions
4. View the permission status indicators
5. If camera permission is granted, you'll see a live video preview

## Environment Variables

The app uses the following environment variables (set in `electron.env`):

- `WIDTH`: Window width (default: 800)
- `HEIGHT`: Window height (default: 600)
- `ENABLE_DEVTOOLS`: Enable DevTools (default: true)
- `ALLOW_OPEN_BROWSER`: Allow opening external URLs (default: true)
- `LOCAL_SERVER_PORT`: Local server port (default: 8765)

## Project Structure

```
electron-permission-check/
├── electron/           # Electron main process files
│   ├── main.ts        # Main Electron process
│   ├── preload.ts     # Preload script
│   └── utils/         # Utility functions
├── src/               # React app source
│   ├── App.tsx        # Main React component
│   ├── main.tsx       # React entry point
│   └── index.css      # Styles
├── public/            # Static assets
└── package.json       # Dependencies and scripts
```

## Notes

- This is a simplified version of the Meedio Connect electron setup
- All "meedio" references have been replaced with "testing-app"
- The app focuses solely on permission testing without LiveKit or other complex features
