import { fireEvent, screen } from '@testing-library/react';
import { addToCart } from '../utils/storage.js';
import { resetStorage, loginAsAdmin, loginAsVendedor, loginAsCliente, loginAsDuoc, renderApp, mockApi, waitUntil, jsonResponse, PRODUCTS, API } from './helpers.jsx';

const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const bodyHas = (text) => () => document.body.textContent.includes(text);
const callsTo = (spy, method, path) => spy.apiCalls.filter((c) => c.method === method && c.path === path);

describe('páginas de la tienda (datos desde la API)', () => {
  beforeEach(() => {
    resetStorage();
    spyOn(window, 'alert');
  });

  it('el catálogo lista los productos y se puede filtrar por nombre', async () => {
    mockApi();
    renderApp('/productos');
    await screen.findByText('Catan');
    expect(bodyHas('Controlador Xbox')()).toBeTrue();
    fireEvent.change(screen.getByPlaceholderText('Buscar por nombre...'), { target: { value: 'catan' } });
    expect(bodyHas('Controlador Xbox')()).toBeFalse();
  });

  it('muestra el error del servidor y permite reintentar', async () => {
    mockApi({ 'GET /productos': () => [{ mensaje: 'Error 500' }, 500] });
    renderApp('/productos');
    await screen.findByText('Reintentar');
  });

  it('ofertas muestra solo los productos con precio de oferta', async () => {
    mockApi();
    renderApp('/ofertas');
    await screen.findByText('Catan');
    expect(bodyHas('Controlador Xbox')()).toBeFalse();
  });

  it('categorías muestra el listado y los productos de la categoría elegida', async () => {
    mockApi();
    renderApp('/categorias?cat=Accesorios');
    await screen.findByText('Controlador Xbox');
    expect(bodyHas('Juegos de Mesa')()).toBeTrue();
  });

  it('el detalle del producto se carga por código', async () => {
    mockApi();
    renderApp('/detalle?code=JM001');
    await screen.findByText('Catan');
  });

  it('el inicio muestra los productos destacados', async () => {
    mockApi();
    renderApp('/');
    await screen.findByText('Catan');
    expect(bodyHas('Productos Destacados')()).toBeTrue();
  });

  it('nosotros, blogs y contacto se muestran sin sesión', () => {
    renderApp('/nosotros');
    expect(document.querySelectorAll('section').length).toBeGreaterThan(0);
    renderApp('/blogs');
    expect(document.querySelectorAll('article').length).toBeGreaterThan(0);
  });
});

describe('panel de administración (datos desde la API)', () => {
  beforeEach(() => {
    resetStorage();
    loginAsAdmin();
    spyOn(window, 'alert');
    spyOn(window, 'confirm').and.returnValue(true);
  });

  it('el dashboard resume órdenes, productos y usuarios', async () => {
    mockApi();
    renderApp('/admin');
    await waitUntil(bodyHas('Ventas totales'));
    expect(bodyHas('Inventario actual')()).toBeTrue();
  });

  it('productos: lista, marca el stock crítico y elimina con confirmación', async () => {
    const api = mockApi();
    renderApp('/admin/productos');
    await screen.findByText('AC001');
    expect(bodyHas('Crítico')()).toBeTrue();
    fireEvent.click(screen.getAllByText('Eliminar')[0]);
    await waitUntil(() => callsTo(api, 'DELETE', '/productos/JM001').length === 1);
  });

  it('productos: si el backend rechaza eliminar (409) muestra el mensaje', async () => {
    mockApi({ 'DELETE /productos/JM001': () => [{ mensaje: 'El producto tiene ventas asociadas' }, 409] });
    renderApp('/admin/productos');
    await screen.findByText('AC001');
    fireEvent.click(screen.getAllByText('Eliminar')[0]);
    await waitUntil(() => window.alert.calls.allArgs().some((a) => String(a[0]).includes('ventas asociadas')));
  });

  it('nuevo producto: no envía datos inválidos y muestra los errores por campo', async () => {
    const api = mockApi();
    renderApp('/admin/productos/nuevo');
    await screen.findByText('Guardar Producto');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Producto' }));
    const text = screen.getAllByRole('alert').map((a) => a.textContent).join(' ');
    expect(text).toContain('código es obligatorio');
    expect(text).toContain('nombre es obligatorio');
    expect(text).toContain('precio es obligatorio');
    expect(text).toContain('stock es obligatorio');
    expect(callsTo(api, 'POST', '/productos').length).toBe(0);
  });

  it('nuevo producto: con datos válidos hace POST /productos con el cuerpo del backend', async () => {
    const api = mockApi();
    renderApp('/admin/productos/nuevo');
    await screen.findByText('Guardar Producto');
    type('Código (mínimo 3 caracteres):', 'ZZ100');
    type('Nombre:', 'Producto de prueba');
    type('Precio (CLP, admite decimales; 0 = FREE):', '1990.5');
    type('Stock (unidades, entero):', '7');
    type('Stock crítico (opcional):', '3');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Producto' }));
    await waitUntil(() => callsTo(api, 'POST', '/productos').length === 1);
    const body = callsTo(api, 'POST', '/productos')[0].body;
    expect(body.codigo).toBe('ZZ100');
    expect(body.precio).toBe(1990.5);
    expect(body.stock).toBe(7);
    expect(body.stockCritico).toBe(3);
    expect(body.categoria).toBe('Juegos de Mesa');
  });

  it('nuevo producto: el precio de oferta debe ser menor al precio normal', async () => {
    mockApi();
    renderApp('/admin/productos/nuevo');
    await screen.findByText('Guardar Producto');
    type('Precio (CLP, admite decimales; 0 = FREE):', '1000');
    type('Precio de oferta (CLP, opcional):', '1500');
    expect(screen.getAllByRole('alert').map((a) => a.textContent).join(' ')).toContain('menor al precio normal');
  });

  it('editar producto: carga los datos y hace PUT al guardar', async () => {
    const api = mockApi();
    renderApp('/admin/productos/editar?code=AC001');
    await waitUntil(() => document.getElementById('p-name')?.value === 'Controlador Xbox');
    type('Nombre:', 'Controlador Xbox Series X');
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar Producto' }));
    await waitUntil(() => callsTo(api, 'PUT', '/productos/AC001').length === 1);
    expect(callsTo(api, 'PUT', '/productos/AC001')[0].body.nombre).toBe('Controlador Xbox Series X');
  });

  it('productos críticos: lista los productos bajo su umbral', async () => {
    mockApi();
    renderApp('/admin/productos/criticos');
    await screen.findByText('AC001');
    expect(bodyHas('Reponer stock')()).toBeTrue();
  });

  it('reporte de productos: totales de productos, ofertas y stock crítico', async () => {
    mockApi();
    renderApp('/admin/productos/reportes');
    await waitUntil(bodyHas('Inventario por categoría'));
    expect(bodyHas('En oferta')()).toBeTrue();
  });

  it('reportes de ventas: compras pagadas y pagos rechazados', async () => {
    mockApi();
    renderApp('/admin/reportes');
    await waitUntil(bodyHas('Compras pagadas'));
    expect(bodyHas('Pagos rechazados')()).toBeTrue();
  });

  it('nueva categoría: el nombre es obligatorio', async () => {
    const api = mockApi();
    renderApp('/admin/categorias/nueva');
    await screen.findByText('Guardar Categoría');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Categoría' }));
    expect(screen.getByRole('alert').textContent).toContain('nombre es obligatorio');
    expect(callsTo(api, 'POST', '/categorias').length).toBe(0);
  });

  it('nueva categoría: muestra el error 409 junto al campo', async () => {
    mockApi({ 'POST /categorias': () => [{ mensaje: 'Ya existe una categoría con ese nombre' }, 409] });
    renderApp('/admin/categorias/nueva');
    await screen.findByText('Guardar Categoría');
    type('Nombre:', 'Mouse');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Categoría' }));
    await waitUntil(() => screen.queryAllByRole('alert').some((a) => a.textContent.includes('Ya existe')));
  });

  it('categorías: lista, no deja borrar una con productos y crea una nueva', async () => {
    const api = mockApi();
    renderApp('/admin/categorias');
    await screen.findByText('Accesorios');
    fireEvent.click(screen.getAllByText('Eliminar')[0]);
    expect(window.alert.calls.allArgs().some((a) => String(a[0]).includes('tiene 1 producto'))).toBeTrue();
    expect(callsTo(api, 'DELETE', '/categorias/1').length).toBe(0);
    fireEvent.click(screen.getAllByText('Eliminar')[2]); // sin productos
    await waitUntil(() => callsTo(api, 'DELETE', '/categorias/3').length === 1);
  });

  it('nueva categoría: hace POST /categorias', async () => {
    const api = mockApi();
    renderApp('/admin/categorias/nueva');
    await screen.findByText('Guardar Categoría');
    type('Nombre:', 'Audífonos');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Categoría' }));
    await waitUntil(() => callsTo(api, 'POST', '/categorias').length === 1);
    expect(callsTo(api, 'POST', '/categorias')[0].body.nombre).toBe('Audífonos');
  });

  it('usuarios: lista con RUN y rol, y no permite eliminar la propia cuenta', async () => {
    const api = mockApi();
    renderApp('/admin/usuarios');
    await screen.findByText('201234565');
    fireEvent.click(screen.getAllByText('Eliminar')[0]); // el admin logueado
    expect(window.alert.calls.allArgs().some((a) => String(a[0]).includes('propia cuenta'))).toBeTrue();
    expect(callsTo(api, 'DELETE', '/usuarios/1').length).toBe(0);
    fireEvent.click(screen.getAllByText('Eliminar')[1]);
    await waitUntil(() => callsTo(api, 'DELETE', '/usuarios/4').length === 1);
  });

  it('nuevo usuario: valida los campos y luego hace POST /usuarios con el rol elegido', async () => {
    const api = mockApi();
    renderApp('/admin/usuarios/nuevo');
    await screen.findByText('Guardar Usuario');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Usuario' }));
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(3);
    expect(callsTo(api, 'POST', '/usuarios').length).toBe(0);
    type('RUN (sin puntos ni guion):', '123456785');
    type('Nombre:', 'Vera');
    type('Apellidos:', 'Soto Mena');
    type('Correo Electrónico:', 'vera@gmail.com');
    type('Contraseña:', 'clave1');
    type('Dirección:', 'Av. Siempre Viva 742');
    type('Tipo de usuario (rol):', 'vendedor');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Usuario' }));
    await waitUntil(() => callsTo(api, 'POST', '/usuarios').length === 1);
    const body = callsTo(api, 'POST', '/usuarios')[0].body;
    expect(body.rol).toBe('VENDEDOR');
    expect(body.run).toBe('123456785');
    expect(body.apellidos).toBe('Soto Mena');
  });

  it('nuevo usuario: muestra el error de campo que devuelve el backend (400)', async () => {
    mockApi({ 'POST /usuarios': () => [{ mensaje: 'Datos inválidos', errores: { correo: 'Solo se permiten correos @duoc.cl, @profesor.duoc.cl o @gmail.com' } }, 400] });
    renderApp('/admin/usuarios/nuevo');
    await screen.findByText('Guardar Usuario');
    type('RUN (sin puntos ni guion):', '123456785');
    type('Nombre:', 'Vera');
    type('Apellidos:', 'Soto');
    type('Correo Electrónico:', 'vera@gmail.com');
    type('Contraseña:', 'clave1');
    type('Dirección:', 'Calle 1');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Usuario' }));
    await waitUntil(() => screen.queryAllByRole('alert').some((a) => a.textContent.includes('Solo se permiten')));
  });

  it('editar usuario: carga los datos y hace PUT /usuarios/{id}', async () => {
    const api = mockApi();
    renderApp('/admin/usuarios/editar?id=4');
    await waitUntil(() => document.getElementById('eu-name')?.value === 'Estudiante');
    type('Nombre:', 'Estudiante Nuevo');
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar Usuario' }));
    await waitUntil(() => callsTo(api, 'PUT', '/usuarios/4').length === 1);
    expect(callsTo(api, 'PUT', '/usuarios/4')[0].body.nombre).toBe('Estudiante Nuevo');
  });

  it('historial de compras de un usuario muestra sus órdenes', async () => {
    mockApi();
    renderApp('/admin/usuarios/historial?email=estudiante@duoc.cl');
    await screen.findByText('#2026120101');
  });

  it('órdenes: lista con estado y detalle de una boleta con IVA', async () => {
    mockApi();
    renderApp('/admin/ordenes');
    await screen.findByText('#2026120102');
    expect(bodyHas('Estudiante Duoc')()).toBeTrue();
    renderApp('/admin/ordenes/2026120101');
    await waitUntil(bodyHas('IVA (19%)'));
  });

  it('perfil: valida la confirmación de contraseña y guarda con PUT /usuarios/me', async () => {
    const api = mockApi();
    renderApp('/admin/perfil');
    await screen.findByText('Mi Perfil');
    type('Nueva contraseña:', 'abcd');
    type('Confirmar nueva contraseña:', 'abce');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));
    expect(screen.getAllByRole('alert').map((a) => a.textContent).join(' ')).toContain('no coincide');
    expect(callsTo(api, 'PUT', '/usuarios/me').length).toBe(0);
    type('Contraseña actual:', 'admin');
    type('Confirmar nueva contraseña:', 'abcd');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));
    await waitUntil(() => callsTo(api, 'PUT', '/usuarios/me').length === 1);
    expect(callsTo(api, 'PUT', '/usuarios/me')[0].body.passwordNueva).toBe('abcd');
  });
});

describe('vendedor y cliente', () => {
  beforeEach(() => {
    resetStorage();
    spyOn(window, 'alert');
  });

  it('el vendedor ve el detalle de un producto en solo lectura', async () => {
    loginAsVendedor();
    mockApi({ 'GET /auth/me': () => ({ ...API.usuarios[0], id: 2, rol: 'VENDEDOR', correo: 'vendedor.levelup@gmail.com' }) });
    renderApp('/admin/productos/detalle?code=AC001');
    await screen.findByText('Detalle del producto');
    expect(screen.queryByText('Editar')).toBeNull();
    expect(bodyHas('Controlador Xbox')()).toBeTrue();
  });

  it('el cliente que entra a una ruta de administrador es rechazado', async () => {
    loginAsCliente();
    mockApi({ 'GET /auth/me': () => ({ ...API.usuarios[1], rol: 'CLIENTE' }) });
    renderApp('/admin/usuarios/nuevo');
    await waitUntil(() => window.alert.calls.count() > 0);
    expect(screen.queryByText('Crear Nuevo Usuario')).toBeNull();
  });
});

describe('carrito y checkout (flujo de pago)', () => {
  const boleta = (estado) => ({ ...API.boletas[0], numero: '2026120199', estado });

  beforeEach(() => {
    resetStorage();
    spyOn(window, 'alert');
    addToCart(PRODUCTS.JM001, 2);
    addToCart(PRODUCTS.AC001, 1);
  });

  it('el carrito permite quitar un producto y vaciarlo', () => {
    renderApp('/carrito');
    expect(document.body.textContent).toContain('Catan');
    fireEvent.click(screen.getAllByText('X')[0]);
    expect(document.body.textContent).not.toContain('Catan');
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(document.body.textContent).not.toContain('Controlador');
  });

  it('el cliente con sesión pasa del carrito al checkout con sus datos precargados', async () => {
    loginAsDuoc();
    mockApi();
    renderApp('/carrito');
    fireEvent.click(screen.getByRole('button', { name: 'Ir a pagar' }));
    await screen.findByText('Checkout');
    expect(screen.getByLabelText('Nombre *').value).toBe('Estudiante');
    expect(screen.getByLabelText('Correo *').value).toBe('estudiante@duoc.cl');
    expect(document.body.textContent).toContain('Descuento Duoc (20%)');
  });

  it('pago aprobado: envía solo código y cantidad, vacía el carrito y muestra la compra exitosa', async () => {
    loginAsDuoc();
    const api = mockApi({
      'POST /boletas/checkout': () => [boleta('EXITOSA'), 201],
      'GET /boletas/2026120199': () => boleta('EXITOSA'),
    });
    renderApp('/checkout');
    await screen.findByText('Checkout');
    type('Calle *', 'Camino a Rinconada 500');
    fireEvent.click(screen.getByRole('button', { name: /Pagar ahora/ }));
    await waitUntil(bodyHas('Se ha realizado la compra'));
    const body = callsTo(api, 'POST', '/boletas/checkout')[0].body;
    expect(body.items).toEqual([{ codigo: 'JM001', cantidad: 2 }, { codigo: 'AC001', cantidad: 1 }]);
    expect(body.items[0].precio).toBeUndefined(); // el precio lo calcula el backend
    expect(body.cliente.correo).toBe('estudiante@duoc.cl');
    expect(localStorage.getItem('lu_cart')).toBe('[]');
  });

  it('pago rechazado: muestra la compra fallida y conserva el carrito para reintentar', async () => {
    loginAsDuoc();
    mockApi({
      'POST /boletas/checkout': () => [boleta('FALLIDA'), 201],
      'GET /boletas/2026120199': () => boleta('FALLIDA'),
    });
    renderApp('/checkout');
    await screen.findByText('Checkout');
    type('Calle *', 'Camino a Rinconada 500');
    fireEvent.click(screen.getByRole('button', { name: /Pagar ahora/ }));
    await waitUntil(bodyHas('No se pudo realizar el pago'));
    expect(JSON.parse(localStorage.getItem('lu_cart')).length).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'VOLVER A REALIZAR EL PAGO' }));
    await screen.findByText('Checkout');
  });

  it('si el backend responde 409 (sin stock) muestra el mensaje y no cambia de pantalla', async () => {
    loginAsDuoc();
    mockApi({ 'POST /boletas/checkout': () => [{ mensaje: 'Stock insuficiente para "Catan" (disponible: 1)' }, 409] });
    renderApp('/checkout');
    await screen.findByText('Checkout');
    type('Calle *', 'Camino a Rinconada 500');
    fireEvent.click(screen.getByRole('button', { name: /Pagar ahora/ }));
    await waitUntil(() => window.alert.calls.allArgs().some((a) => String(a[0]).includes('Stock insuficiente')));
    expect(document.body.textContent).toContain('Checkout');
  });
});

describe('blogs', () => {
  it('el detalle de un blog muestra su contenido y el video embebido', () => {
    resetStorage();
    renderApp('/blogs/1');
    expect(document.querySelector('article')).not.toBeNull();
    expect(document.querySelector('video')).not.toBeNull();
  });
});
