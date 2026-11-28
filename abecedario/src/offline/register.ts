export type ServiceWorkerContainerLike = {
  register(scriptURL: string, options?: RegistrationOptions): Promise<unknown>
}

/**
 * Registers the hand-written Service Worker silently (PW-2, D26, D30).
 * Unsupported browsers or blocked storage degrade cleanly online with zero errors or UI badges.
 */
export const registerOfflineServiceWorker = async (
  container: ServiceWorkerContainerLike | undefined = typeof navigator !== 'undefined'
    ? navigator.serviceWorker
    : undefined,
): Promise<{ readonly registered: boolean }> => {
  if (!container || typeof container.register !== 'function') {
    return { registered: false }
  }
  try {
    await container.register('./sw.js', { updateViaCache: 'none' })
    return { registered: true }
  } catch {
    return { registered: false }
  }
}
