import { useEffect } from 'react';

interface CapacitorAppPlugin {
  addListener?: (
    eventName: 'backButton',
    listenerFunc: (data: { canGoBack: boolean }) => void
  ) => Promise<{ remove: () => Promise<void> }> | { remove: () => void };
  exitApp?: () => Promise<void> | void;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  Plugins?: {
    App?: CapacitorAppPlugin;
  };
}

/**
 * Hooks into Capacitor's Android hardware/gesture Back button when running
 * inside a native Android build. Safely no-ops on web browsers.
 */
export function useAndroidBackButton(onBack: () => boolean): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cap = (window as Window & { Capacitor?: CapacitorGlobal }).Capacitor;
    const appPlugin = cap?.Plugins?.App;
    if (!cap?.isNativePlatform?.() || !appPlugin?.addListener) return;

    let disposed = false;
    let removeFn: (() => void) | null = null;

    const handleOrPromise = appPlugin.addListener('backButton', () => {
      const handled = onBack();
      if (!handled) {
        void appPlugin.exitApp?.();
      }
    });

    Promise.resolve(handleOrPromise)
      .then((handle) => {
        if (disposed) {
          void handle?.remove?.();
        } else {
          removeFn = () => {
            void handle?.remove?.();
          };
        }
      })
      .catch(() => {
        // Ignore if plugin listener unavailable
      });

    return () => {
      disposed = true;
      removeFn?.();
    };
  }, [onBack]);
}
