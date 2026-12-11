/// <reference types="vite/client" />

interface DesktopBridge {
  isElectron: boolean;
  platform: string;
  versions: {
    electron: string;
    chrome: string;
    node: string;
  };
}

interface Window {
  desktop?: DesktopBridge;
}
