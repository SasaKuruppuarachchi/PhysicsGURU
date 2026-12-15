import { create } from 'zustand';
import { registerSW } from 'virtual:pwa-register';

interface PwaState {
  needRefresh: boolean;
  offlineReady: boolean;
  /** Android/desktop Chrome install prompt, captured from `beforeinstallprompt`. */
  installEvent: BeforeInstallPromptEvent | null;
  persisted: boolean | null;
  update: (() => Promise<void>) | null;
  dismissRefresh: () => void;
  dismissOfflineReady: () => void;
}

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const usePwa = create<PwaState>()((set) => ({
  needRefresh: false,
  offlineReady: false,
  installEvent: null,
  persisted: null,
  update: null,
  dismissRefresh: () => set({ needRefresh: false }),
  dismissOfflineReady: () => set({ offlineReady: false }),
}));

export function isIos(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
}

export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function initPwa(): void {
  if ('serviceWorker' in navigator) {
    const updateSW = registerSW({
      onNeedRefresh: () => usePwa.setState({ needRefresh: true }),
      onOfflineReady: () => usePwa.setState({ offlineReady: true }),
    });
    usePwa.setState({ update: () => updateSW(true) });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    usePwa.setState({ installEvent: e as BeforeInstallPromptEvent });
  });
  window.addEventListener('appinstalled', () => usePwa.setState({ installEvent: null }));

  // Ask the browser not to evict IndexedDB (results) under storage pressure.
  if (navigator.storage?.persist) {
    void navigator.storage
      .persisted()
      .then((p) => (p ? true : navigator.storage.persist()))
      .then((persisted) => usePwa.setState({ persisted }))
      .catch(() => usePwa.setState({ persisted: false }));
  }
}
