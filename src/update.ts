import { useEffect, useState } from 'preact/hooks';

// Keeps a copy of the application on the device (src/service-worker), and looks
// for a new version when the application opens or comes back to the screen.
export function keepUpToDate(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const ignore = () => {
    // Without a connection, the current version still works.
  };
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(ignore);
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return;
    const registration = await navigator.serviceWorker.getRegistration();
    registration?.update().catch(ignore);
  });
}

// Shows the new version as soon as it is ready and nobody is answering.
export function useNewVersion(busy: boolean): void {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const worker = navigator.serviceWorker;
    const onChange = () => setReady(true);
    worker?.addEventListener('controllerchange', onChange);
    return () => worker?.removeEventListener('controllerchange', onChange);
  }, []);

  useEffect(() => {
    if (ready && !busy) location.reload();
  }, [ready, busy]);
}
