// Cliente HTTP base (fetch). Agrega el token JWT, renueva la sesión automáticamente y convierte los errores del backend en ApiError.
export const API_URL = import.meta.env?.VITE_API_URL ?? 'http://localhost:8080/api/v1';
export const TOKEN_KEY = 'lu_token';
export const REFRESH_KEY = 'lu_refresh';
export const UNAUTHORIZED_EVENT = 'lu:unauthorized';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const getRefreshToken = () => localStorage.getItem(REFRESH_KEY);
export const setRefreshToken = (token) => localStorage.setItem(REFRESH_KEY, token);
export const clearToken = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
};

export class ApiError extends Error {
  constructor(status, message, fieldErrors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors; // { campo: mensaje } cuando el backend valida el body
  }

  // Mensaje listo para mostrar al usuario
  get userMessage() {
    if (this.fieldErrors) return Object.values(this.fieldErrors).join('\n');
    return this.message;
  }
}

// Renovación del token de acceso. Si varias peticiones fallan a la vez, todas esperan la misma renovación.
let refreshing = null;
export function refreshSession() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return Promise.resolve(false);
  if (!refreshing) {
    refreshing = fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) return false;
        const data = await res.json();
        setToken(data.token);
        setRefreshToken(data.refreshToken);
        return true;
      })
      .catch(() => false)
      .finally(() => { refreshing = null; });
  }
  return refreshing;
}

export async function request(path, { method = 'GET', body } = {}, alreadyRetried = false) {
  const headers = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.');
  }

  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* respuesta sin cuerpo JSON */
  }

  if (!res.ok) {
    if (res.status === 401 && token) {
      // El token de acceso venció: se intenta renovar una vez y se repite la petición
      if (!alreadyRetried && (await refreshSession())) return request(path, { method, body }, true);
      // No se pudo renovar: la sesión terminó
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw new ApiError(res.status, data?.mensaje || `Error ${res.status}`, data?.errores || null);
  }
  return data;
}
