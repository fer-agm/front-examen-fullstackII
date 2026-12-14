import { request, setToken, setRefreshToken, clearToken } from './http.js';
import { toProduct, fromProduct, toUser, toOrder } from './mappers.js';

const V1 = ''; // la versión (/api/v1) ya viene en API_URL

export const authApi = {
  async login(correo, password) {
    const data = await request(`${V1}/auth/login`, { method: 'POST', body: { correo, password } });
    setToken(data.token);
    if (data.refreshToken) setRefreshToken(data.refreshToken);
    return toUser(data.usuario);
  },
  async register(u) {
    const data = await request(`${V1}/auth/register`, {
      method: 'POST',
      body: {
        run: u.run.trim().toUpperCase(),
        nombre: u.name.trim(),
        apellidos: u.lastName.trim(),
        correo: u.email.trim(),
        password: u.password,
        fechaNacimiento: u.birthDate || null,
        region: u.region,
        comuna: u.commune,
        direccion: u.address.trim(),
        codigoReferido: u.refCode || null,
      },
    });
    return toUser(data.usuario); // no se inicia sesión automáticamente (igual que antes)
  },
  async me() {
    return toUser(await request(`${V1}/auth/me`));
  },
  logout: clearToken,
};

export const productsApi = {
  list: async () => (await request('/productos')).map(toProduct),
  get: async (code) => toProduct(await request(`/productos/${encodeURIComponent(code)}`)),
  critical: async () => (await request('/productos/criticos')).map(toProduct),
  create: async (p) => toProduct(await request('/productos', { method: 'POST', body: fromProduct(p) })),
  update: async (p) => toProduct(await request(`/productos/${encodeURIComponent(p.code)}`, { method: 'PUT', body: fromProduct(p) })),
  remove: (code) => request(`/productos/${encodeURIComponent(code)}`, { method: 'DELETE' }),
};

// Las categorías se manejan por nombre en el frontend; la API las identifica por id.
export const categoriesApi = {
  listFull: () => request('/categorias'), // [{ id, nombre, cantidadProductos }]
  list: async () => (await request('/categorias')).map((c) => c.nombre),
  create: (nombre) => request('/categorias', { method: 'POST', body: { nombre } }),
  rename: (id, nombre) => request(`/categorias/${id}`, { method: 'PUT', body: { nombre } }),
  remove: (id) => request(`/categorias/${id}`, { method: 'DELETE' }),
};

const ROLE_TO_API = { admin: 'ADMIN', vendedor: 'VENDEDOR', cliente: 'CLIENTE' };
const userBody = (u) => ({
  run: u.run.trim().toUpperCase(),
  nombre: u.name.trim(),
  apellidos: u.lastName.trim(),
  correo: u.email.trim(),
  password: u.password || null,
  fechaNacimiento: u.birthDate || null,
  rol: ROLE_TO_API[u.role] ?? 'CLIENTE',
  puntos: u.points ?? 0,
  region: u.region,
  comuna: u.commune,
  direccion: u.address.trim(),
});

export const usersApi = {
  list: async () => (await request('/usuarios')).map(toUser),
  get: async (id) => toUser(await request(`/usuarios/${id}`)),
  create: async (u) => toUser(await request('/usuarios', { method: 'POST', body: userBody(u) })),
  update: async (id, u) => toUser(await request(`/usuarios/${id}`, { method: 'PUT', body: userBody(u) })),
  remove: (id) => request(`/usuarios/${id}`, { method: 'DELETE' }),
  updateProfile: async (p) =>
    toUser(await request('/usuarios/me', {
      method: 'PUT',
      body: {
        nombre: p.name.trim(),
        apellidos: p.lastName.trim(),
        fechaNacimiento: p.birthDate || null,
        region: p.region,
        comuna: p.commune,
        direccion: p.address.trim(),
        passwordActual: p.currentPass || null,
        passwordNueva: p.newPass || null,
      },
    })),
};

export const ordersApi = {
  list: async (email) => (await request(email ? `/boletas?correo=${encodeURIComponent(email)}` : '/boletas')).map(toOrder),
  mine: async () => (await request('/boletas/mias')).map(toOrder),
  get: async (numero) => toOrder(await request(`/boletas/${encodeURIComponent(numero)}`)),
  checkout: async ({ customer, address, items }) =>
    toOrder(await request('/boletas/checkout', {
      method: 'POST',
      body: { cliente: customer, direccion: address, items: items.map((i) => ({ codigo: i.code, cantidad: i.qty })) },
    })),
};
