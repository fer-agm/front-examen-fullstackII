import { MemoryRouter } from 'react-router-dom';
import { render, waitFor } from '@testing-library/react';
import App from '../App.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { CartProvider, useCart } from '../context/CartContext.jsx';
import { setCurrentUser } from '../utils/storage.js';
import { TOKEN_KEY } from '../api/http.js';

// Datos de ejemplo (los reales vienen del backend)
const baseUser = { run: '111111111', lastName: 'Demo', birthDate: '1995-05-10', region: 'Región Metropolitana de Santiago', commune: 'Santiago', address: 'Calle 1' };
export const USERS = {
  admin: { ...baseUser, id: 1, name: 'Administrador', lastName: 'Principal', email: 'admin.levelup@gmail.com', role: 'admin', points: 1000, isDuoc: false },
  vendedor: { ...baseUser, id: 2, name: 'Vendedor', email: 'vendedor.levelup@gmail.com', role: 'vendedor', points: 0, isDuoc: false },
  cliente: { ...baseUser, id: 3, name: 'Cliente', email: 'cliente.levelup@gmail.com', role: 'cliente', points: 0, isDuoc: false },
  duoc: { ...baseUser, id: 4, name: 'Estudiante', lastName: 'Duoc', email: 'estudiante@duoc.cl', role: 'cliente', points: 100, isDuoc: true },
};

export const PRODUCTS = {
  AC001: { id: 3, code: 'AC001', category: 'Accesorios', name: 'Controlador Inalámbrico Xbox Series X', price: 59990, origin: 'Microsoft', desc: 'Ofrece una experiencia de juego cómoda con botones mapeables.', image: 'placeholder.jpg', stock: 25 },
  JM001: { id: 1, code: 'JM001', category: 'Juegos de Mesa', name: 'Catan', price: 29990, offerPrice: 24990, origin: 'Devir', desc: 'Juego de estrategia.', image: 'catan.jpg', stock: 12 },
};

// Deja localStorage como una instalación nueva (sin sesión ni carrito)
export function resetStorage() {
  localStorage.clear();
}

// Simula una sesión iniciada (el token solo necesita existir: no se valida en el navegador)
export function loginAs(user) {
  localStorage.setItem(TOKEN_KEY, 'token-de-prueba');
  setCurrentUser(user);
}
export const loginAsAdmin = () => loginAs(USERS.admin);
export const loginAsVendedor = () => loginAs(USERS.vendedor);
export const loginAsCliente = () => loginAs(USERS.cliente);
export const loginAsDuoc = () => loginAs(USERS.duoc);

// Respuesta JSON falsa para spyOn(window, 'fetch')
export const jsonResponse = (body, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

// Renderiza un componente con Router, sesión y carrito (igual que en la app real)
export function renderWithProviders(ui, { route = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <CartProvider>{ui}</CartProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

// Renderiza toda la aplicación (rutas incluidas) partiendo en `route`
export const renderApp = (route = '/') => renderWithProviders(<App />, { route });

// Componente auxiliar que expone el estado del carrito en el DOM
export function CartProbe() {
  const { count, subtotal } = useCart();
  return <div data-testid="cart-probe">{count}|{subtotal}</div>;
}

// Espera hasta que `condition()` sea verdadera. Ojo: dentro de waitFor NO se debe usar expect() con Jasmine
// (cada intento fallido quedaría registrado como falla); por eso aquí se lanza un Error que waitFor reintenta.
export const waitUntil = (condition, message = 'la condición aún no se cumple') =>
  waitFor(() => {
    if (!condition()) throw new Error(message);
  });

// ---------- API simulada (formato del backend) ----------
export const API = {
  categorias: [
    { id: 1, nombre: 'Juegos de Mesa', cantidadProductos: 1 },
    { id: 2, nombre: 'Accesorios', cantidadProductos: 1 },
    { id: 3, nombre: 'Mouse', cantidadProductos: 0 },
  ],
  productos: [
    { id: 1, codigo: 'JM001', nombre: 'Catan', descripcion: 'Juego de estrategia', origen: 'Devir', precio: 29990, precioOferta: 24990, stock: 12, stockCritico: null, imagen: 'catan.jpg', categoria: 'Juegos de Mesa' },
    { id: 3, codigo: 'AC001', nombre: 'Controlador Xbox', descripcion: 'Control inalámbrico', origen: 'Microsoft', precio: 59990, precioOferta: null, stock: 2, stockCritico: null, imagen: 'placeholder.jpg', categoria: 'Accesorios' },
  ],
  usuarios: [
    { id: 1, run: '111111111', nombre: 'Administrador', apellidos: 'Principal', correo: 'admin.levelup@gmail.com', fechaNacimiento: '1990-03-12', rol: 'ADMIN', puntos: 1000, duoc: false, region: 'Región Metropolitana de Santiago', comuna: 'Santiago', direccion: 'Calle 1' },
    { id: 4, run: '201234565', nombre: 'Estudiante', apellidos: 'Duoc', correo: 'estudiante@duoc.cl', fechaNacimiento: null, rol: 'CLIENTE', puntos: 100, duoc: true, region: 'Región Metropolitana de Santiago', comuna: 'Maipú', direccion: 'Calle 2' },
  ],
  boletas: [
    { id: 1, numero: '2026120101', fecha: '2026-12-01T10:00:00', estado: 'EXITOSA', usuarioCorreo: 'estudiante@duoc.cl',
      cliente: { nombre: 'Estudiante', apellidos: 'Duoc', correo: 'estudiante@duoc.cl' },
      direccion: { calle: 'Calle 2', departamento: '', region: 'Región Metropolitana de Santiago', comuna: 'Maipú', indicaciones: '' },
      items: [{ codigo: 'JM001', nombre: 'Catan', imagen: 'catan.jpg', precio: 24990, cantidad: 2, subtotal: 49980 }],
      subtotal: 49980, descuento: 9996, impuesto: 7597, total: 47581 },
    { id: 2, numero: '2026120102', fecha: '2026-12-02T11:00:00', estado: 'FALLIDA', usuarioCorreo: 'estudiante@duoc.cl',
      cliente: { nombre: 'Estudiante', apellidos: 'Duoc', correo: 'estudiante@duoc.cl' },
      direccion: { calle: 'Calle 2', departamento: '', region: 'Región Metropolitana de Santiago', comuna: 'Maipú', indicaciones: '' },
      items: [{ codigo: 'AC001', nombre: 'Controlador Xbox', imagen: 'placeholder.jpg', precio: 59990, cantidad: 1, subtotal: 59990 }],
      subtotal: 59990, descuento: 11998, impuesto: 9118, total: 57110 },
  ],
};

// Simula el backend: `overrides` { 'METODO /ruta': (opts) => cuerpo | [cuerpo, status] }. Devuelve el espía de fetch.
export function mockApi(overrides = {}) {
  const calls = [];
  const spy = spyOn(window, 'fetch').and.callFake((url, opts = {}) => {
    const path = String(url).replace(/^.*\/api\/v1/, '').split('?')[0];
    const method = opts.method || 'GET';
    const key = `${method} ${path}`;
    calls.push({ method, path, body: opts.body ? JSON.parse(opts.body) : undefined });
    if (overrides[key]) {
      const out = overrides[key](opts);
      return Array.isArray(out) ? jsonResponse(out[0], out[1]) : jsonResponse(out);
    }
    const me = API.usuarios[0];
    if (key === 'GET /auth/me') return jsonResponse(me);
    if (key === 'GET /productos') return jsonResponse(API.productos);
    if (key === 'GET /productos/criticos') return jsonResponse(API.productos.filter((p) => p.stock <= 5));
    const prod = path.match(/^\/productos\/([^/]+)$/);
    if (method === 'GET' && prod) return jsonResponse(API.productos.find((p) => p.codigo === prod[1]) || { mensaje: 'no' }, API.productos.find((p) => p.codigo === prod[1]) ? 200 : 404);
    if (key === 'GET /categorias') return jsonResponse(API.categorias);
    if (key === 'GET /usuarios') return jsonResponse(API.usuarios);
    const usr = path.match(/^\/usuarios\/(\d+)$/);
    if (method === 'GET' && usr) return jsonResponse(API.usuarios.find((u) => String(u.id) === usr[1]));
    if (key === 'GET /boletas') return jsonResponse(API.boletas);
    const bol = path.match(/^\/boletas\/(\d+)$/);
    if (method === 'GET' && bol) return jsonResponse(API.boletas.find((b) => b.numero === bol[1]));
    if (['POST', 'PUT', 'DELETE'].includes(method)) return method === 'DELETE' ? Promise.resolve(new Response(null, { status: 204 })) : jsonResponse(opts.body ? JSON.parse(opts.body) : {});
    return jsonResponse([]);
  });
  spy.apiCalls = calls;
  return spy;
}
