const { contextBridge } = require('electron');

// Bridge mínimo e somente leitura. O renderer não tem acesso a Node.
contextBridge.exposeInMainWorld(
  'desktop',
  Object.freeze({
    isElectron: true,
    platform: process.platform,
    versions: Object.freeze({
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
    }),
  }),
);
