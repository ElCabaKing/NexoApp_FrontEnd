import { ApiError } from './client';

/** Spanish text for a failed request. Server messages are never shown as they are. */
export function describeError(error: unknown, byStatus: Record<number, string> = {}): string {
  const status = error instanceof ApiError ? error.status : -1;
  if (byStatus[status]) return byStatus[status];
  if (error instanceof ApiError && error.code === 'REFRESH_CONFLICT') {
    return 'La sesión se está actualizando en otra pestaña. Reintenta en unos segundos.';
  }
  if (status === 0)
    return 'No hay conexión con el servidor. Revisa tu internet e inténtalo otra vez.';
  if (status === 429) return 'Demasiados intentos. Espera un minuto y vuelve a probar.';
  if (status === 403) return 'No tienes permiso para hacer esto.';
  if (status === 404) return 'No encontramos lo que buscas.';
  if (status >= 500) return 'El servidor no respondió bien. Inténtalo otra vez en un momento.';
  return 'No se pudo completar la acción. Revisa los datos e inténtalo otra vez.';
}
