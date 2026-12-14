// El backend usa nombres en español (codigo, nombre, precio...). El frontend conserva su modelo original
// (code, name, price...), por eso se traduce en un solo lugar.
export const toProduct = (p) => ({
  id: p.id,
  code: p.codigo,
  name: p.nombre,
  desc: p.descripcion ?? '',
  origin: p.origen ?? '',
  price: Number(p.precio),
  offerPrice: p.precioOferta == null ? undefined : Number(p.precioOferta),
  stock: p.stock,
  criticalStock: p.stockCritico ?? undefined, // umbral propio del producto (opcional)
  image: p.imagen,
  category: p.categoria,
});

export const fromProduct = (p) => ({
  codigo: p.code,
  nombre: p.name,
  descripcion: p.desc,
  origen: p.origin,
  precio: p.price,
  precioOferta: p.offerPrice ?? null,
  stock: p.stock,
  stockCritico: p.criticalStock ?? null,
  imagen: p.image,
  categoria: p.category,
});

// Roles del frontend: 'admin' | 'vendedor' | 'cliente'
export const toUser = (u) => ({
  id: u.id,
  run: u.run,
  name: u.nombre,
  lastName: u.apellidos,
  email: u.correo,
  birthDate: u.fechaNacimiento ?? '',
  role: u.rol.toLowerCase(),
  points: u.puntos,
  isDuoc: u.duoc,
  region: u.region ?? '',
  commune: u.comuna ?? '',
  address: u.direccion ?? '',
});

export const toOrder = (b) => ({
  id: b.numero,
  code: `ORDER${b.numero}`,
  date: b.fecha,
  status: b.estado === 'EXITOSA' ? 'success' : 'failed',
  userEmail: b.usuarioCorreo,
  customer: b.cliente,
  address: b.direccion,
  items: b.items.map((i) => ({ code: i.codigo, name: i.nombre, image: i.imagen, price: Number(i.precio), qty: i.cantidad })),
  subtotal: b.subtotal,
  discount: b.descuento,
  tax: b.impuesto,
  total: b.total,
});

// Errores de validación del backend (nombres en español) -> campos del formulario del frontend
const FIELD_MAP = {
  run: 'run', nombre: 'name', apellidos: 'lastName', correo: 'email', password: 'password',
  fechaNacimiento: 'birthDate', region: 'region', comuna: 'commune', direccion: 'address',
  codigo: 'code', precio: 'price', precioOferta: 'offerPrice', stock: 'stock', stockCritico: 'criticalStock',
  descripcion: 'desc', origen: 'origin', categoria: 'category',
};
export const mapFieldErrors = (fieldErrors) =>
  Object.fromEntries(Object.entries(fieldErrors || {}).map(([k, v]) => [FIELD_MAP[k] || k, v]));
