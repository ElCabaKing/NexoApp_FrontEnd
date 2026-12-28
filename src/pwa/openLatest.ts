/**
 * Loads `address` with the published version of the app. The service worker
 * answers from its cache until an update is accepted, so it is removed first;
 * the loaded page installs the current one again.
 */
export async function openLatest(address: string): Promise<void> {
  try {
    const workers = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(workers.map((worker) => worker.unregister()));
  } finally {
    window.history.replaceState(window.history.state, '', address);
    window.location.reload();
  }
}
