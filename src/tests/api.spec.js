import { request, ApiError, setToken, setRefreshToken, getToken, getRefreshToken, clearToken, UNAUTHORIZED_EVENT } from '../api/http.js';
import { toProduct, fromProduct, toUser, toOrder, mapFieldErrors } from '../api/mappers.js';
import { productsApi, authApi } from '../api/index.js';
import { jsonResponse } from './helpers.jsx';

describe('api (fetch + JWT)', () => {
  beforeEach(() => clearToken());

  describe('request', () => {
    it('envía el token JWT en el header Authorization cuando hay sesión', async () => {
      setToken('abc123');
      const spy = spyOn(window, 'fetch').and.callFake(() => jsonResponse([]));
      await request('/productos');
      expect(spy.calls.mostRecent().args[1].headers.Authorization).toBe('Bearer abc123');
    });

    it('no envía Authorization sin sesión y manda el body como JSON', async () => {
      const spy = spyOn(window, 'fetch').and.callFake(() => jsonResponse({}));
      await request('/auth/login', { method: 'POST', body: { correo: 'a@b.cl', password: 'x' } });
      const [, opts] = spy.calls.mostRecent().args;
      expect(opts.headers.Authorization).toBeUndefined();
      expect(opts.headers['Content-Type']).toBe('application/json');
      expect(JSON.parse(opts.body)).toEqual({ correo: 'a@b.cl', password: 'x' });
    });

    it('lanza ApiError con el mensaje y los errores de validación del backend', async () => {
      spyOn(window, 'fetch').and.callFake(() => jsonResponse({ mensaje: 'Datos inválidos', errores: { edad: 'Debes ser mayor de 18 años' } }, 400));
      try {
        await request('/auth/register', { method: 'POST', body: {} });
        fail('debió lanzar ApiError');
      } catch (e) {
        expect(e instanceof ApiError).toBeTrue();
        expect(e.status).toBe(400);
        expect(e.userMessage).toContain('Debes ser mayor de 18 años');
      }
    });

    it('con 401 y token guardado avisa que la sesión venció', async () => {
      setToken('vencido');
      const handler = jasmine.createSpy('unauthorized');
      window.addEventListener(UNAUTHORIZED_EVENT, handler);
      spyOn(window, 'fetch').and.callFake(() => jsonResponse({ mensaje: 'Debes iniciar sesión' }, 401));
      await request('/boletas').catch(() => {});
      window.removeEventListener(UNAUTHORIZED_EVENT, handler);
      expect(handler).toHaveBeenCalled();
    });

    it('con 401 renueva el token con el refresh token y repite la petición', async () => {
      setToken('vencido');
      setRefreshToken('refresh-1');
      const calls = [];
      spyOn(window, 'fetch').and.callFake((url, opts) => {
        calls.push({ url: String(url), auth: opts.headers?.Authorization });
        if (String(url).endsWith('/auth/refresh')) return jsonResponse({ token: 'nuevo', refreshToken: 'refresh-2', usuario: {} });
        return calls.filter((c) => c.url.endsWith('/boletas')).length === 1 ? jsonResponse({ mensaje: 'expirado' }, 401) : jsonResponse([{ ok: true }]);
      });
      const result = await request('/boletas');
      expect(result).toEqual([{ ok: true }]);
      expect(getToken()).toBe('nuevo');
      expect(getRefreshToken()).toBe('refresh-2');
      expect(calls.filter((c) => c.url.endsWith('/boletas'))[1].auth).toBe('Bearer nuevo');
    });

    it('si la renovación falla cierra la sesión (evento) y no entra en bucle', async () => {
      setToken('vencido');
      setRefreshToken('refresh-malo');
      const handler = jasmine.createSpy('unauthorized');
      window.addEventListener(UNAUTHORIZED_EVENT, handler);
      const spy = spyOn(window, 'fetch').and.callFake((url) =>
        String(url).endsWith('/auth/refresh') ? jsonResponse({ mensaje: 'sesión expirada' }, 401) : jsonResponse({ mensaje: 'expirado' }, 401));
      await request('/boletas').catch(() => {});
      window.removeEventListener(UNAUTHORIZED_EVENT, handler);
      expect(handler).toHaveBeenCalled();
      expect(spy.calls.count()).toBe(2); // la petición original + un único intento de renovación
    });

    it('responde con ApiError status 0 si no hay conexión con el servidor', async () => {
      spyOn(window, 'fetch').and.callFake(() => Promise.reject(new TypeError('Failed to fetch')));
      try {
        await request('/productos');
        fail('debió lanzar ApiError');
      } catch (e) {
        expect(e.status).toBe(0);
      }
    });

    it('devuelve null en una respuesta 204', async () => {
      spyOn(window, 'fetch').and.callFake(() => Promise.resolve(new Response(null, { status: 204 })));
      expect(await request('/productos/X', { method: 'DELETE' })).toBeNull();
    });
  });

  describe('mappers', () => {
    const api = { id: 1, codigo: 'JM001', nombre: 'Catan', descripcion: 'd', origen: 'o', precio: 100, precioOferta: 80, stock: 3, imagen: 'c.jpg', categoria: 'Juegos de Mesa' };

    it('traduce un producto del backend al modelo del frontend y viceversa', () => {
      const p = toProduct(api);
      expect(p).toEqual({ id: 1, code: 'JM001', name: 'Catan', desc: 'd', origin: 'o', price: 100, offerPrice: 80, stock: 3, criticalStock: undefined, image: 'c.jpg', category: 'Juegos de Mesa' });
      expect(fromProduct(p)).toEqual({ codigo: 'JM001', nombre: 'Catan', descripcion: 'd', origen: 'o', precio: 100, precioOferta: 80, stock: 3, stockCritico: null, imagen: 'c.jpg', categoria: 'Juegos de Mesa' });
    });

    it('un producto sin oferta no trae offerPrice', () => {
      expect(toProduct({ ...api, precioOferta: null }).offerPrice).toBeUndefined();
    });

    it('convierte el rol del backend a minúsculas', () => {
      expect(toUser({ id: 1, nombre: 'A', correo: 'a@b.cl', rol: 'VENDEDOR', puntos: 0, duoc: false }).role).toBe('vendedor');
    });

    it('traduce los datos personales y de dirección del usuario', () => {
      const u = toUser({ id: 1, run: '111111111', nombre: 'Ana', apellidos: 'Pérez', correo: 'a@duoc.cl', fechaNacimiento: '2000-01-02',
        rol: 'CLIENTE', puntos: 5, duoc: true, region: 'R', comuna: 'C', direccion: 'Calle 1' });
      expect(u).toEqual({ id: 1, run: '111111111', name: 'Ana', lastName: 'Pérez', email: 'a@duoc.cl', birthDate: '2000-01-02',
        role: 'cliente', points: 5, isDuoc: true, region: 'R', commune: 'C', address: 'Calle 1' });
    });

    it('un producto con stock crítico propio lo conserva', () => {
      expect(toProduct({ ...api, stockCritico: 8 }).criticalStock).toBe(8);
      expect(fromProduct(toProduct({ ...api, stockCritico: 8 })).stockCritico).toBe(8);
    });

    it('traduce los errores de validación del backend a campos del formulario', () => {
      expect(mapFieldErrors({ nombre: 'x', correo: 'y', direccion: 'z' })).toEqual({ name: 'x', email: 'y', address: 'z' });
    });

    it('traduce una boleta con IVA y estado', () => {
      const o = toOrder({
        numero: '2026111901', fecha: '2026-11-19T10:00:00', estado: 'FALLIDA', usuarioCorreo: 'a@b.cl',
        cliente: { nombre: 'A', apellidos: 'B', correo: 'a@b.cl' }, direccion: { calle: 'c', region: 'r', comuna: 'm' },
        items: [{ codigo: 'X', nombre: 'Prod', imagen: 'i.png', precio: 100, cantidad: 2, subtotal: 200 }],
        subtotal: 200, descuento: 0, impuesto: 38, total: 238,
      });
      expect(o.id).toBe('2026111901');
      expect(o.status).toBe('failed');
      expect(o.tax).toBe(38);
      expect(o.items[0]).toEqual({ code: 'X', name: 'Prod', image: 'i.png', price: 100, qty: 2 });
    });
  });

  describe('endpoints', () => {
    it('lista los productos desde GET /productos', async () => {
      const spy = spyOn(window, 'fetch').and.callFake(() => jsonResponse([{ id: 1, codigo: 'A', nombre: 'N', precio: 1, stock: 1, categoria: 'C' }]));
      const list = await productsApi.list();
      expect(spy.calls.mostRecent().args[0]).toContain('/productos');
      expect(list[0].code).toBe('A');
    });

    it('el login guarda el token JWT recibido', async () => {
      spyOn(window, 'fetch').and.callFake(() => jsonResponse({ token: 'jwt-123', refreshToken: 'ref-456', usuario: { id: 1, nombre: 'A', correo: 'a@b.cl', rol: 'ADMIN', puntos: 0, duoc: false } }));
      const user = await authApi.login('a@b.cl', 'x');
      expect(user.role).toBe('admin');
      expect(localStorage.getItem('lu_token')).toBe('jwt-123');
      expect(localStorage.getItem('lu_refresh')).toBe('ref-456');
    });
  });
});
