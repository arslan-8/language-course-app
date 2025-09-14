import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('lc', {
  ping: () => 'pong'
});