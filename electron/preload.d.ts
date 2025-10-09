import { ElectronHandler } from './preload';
// DO NOT DELETE THIS FILE!!!
// With contextIsolation: true, preload exposes APIs via contextBridge, e.g. window.electron. ts doesn't know that property exists unless we declare it.
// without it, we can hit errors like: "TS2339: Property 'electron' does not exist on type 'Window'. and app wont even open"
declare global {
  interface Window {
    electron: ElectronHandler;
  }
}

export {};
