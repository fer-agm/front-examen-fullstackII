# Level-Up Gamer — Frontend (React + Vite)

Tienda online conectada por `fetch` al backend Spring Boot (`../backend`), con autenticación JWT y roles.

## Ejecutar
```bash
# 1) Backend (otra terminal): ver ../backend/README.md  -> http://localhost:8080
# 2) Frontend
npm install --legacy-peer-deps
npm run dev            # http://localhost:5173
```
La URL del API se cambia en `.env` (`VITE_API_URL`, ver `.env.example`).

## Roles
| Rol | Qué ve |
|---|---|
| **Administrador** | Todo: dashboard, órdenes, productos (CRUD), categorías, usuarios, reportes, perfil |
| **Vendedor** | Solo lista y detalle de **productos** y de **órdenes** (solo lectura). El resto del menú no aparece |
| **Cliente** | Solo la tienda (catálogo, carrito, checkout, compras) |

Usuarios de prueba: `admin.levelup@gmail.com / admin`, `vendedor.levelup@gmail.com / vendedor`, `cliente.levelup@gmail.com / cliente`, `estudiante@duoc.cl / 1234` (20% Duoc).

## Sesión y seguridad
- El login entrega un token de acceso (15 min) y uno de renovación (7 días). `src/api/http.js` renueva la sesión solo cuando recibe un 401 y repite la petición; si la renovación falla, cierra la sesión.
- La sesión se mantiene al recargar la página (token y usuario en `localStorage`; al abrir la app se vuelve a validar con `/auth/me`).

## Validaciones
`src/utils/validators.js` (reglas), `src/hooks/useForm.js` (validación en tiempo real) y `src/components/FormField.jsx` (etiqueta asociada, mensaje junto al campo, `autocomplete`). Correos solo `@duoc.cl`, `@profesor.duoc.cl`, `@gmail.com`; contraseña 4 a 10; RUN con dígito verificador; etc.

## Vistas de compra
- **Carrito** (`/carrito`): detalle con subtotal, descuento Duoc, **IVA 19%** y total.
- **Checkout** (`/checkout`): datos del cliente y dirección de entrega (requiere sesión).
- **Compra exitosa** (`/pago-correcto/:n`) y **Compra fallida** (`/pago-error/:n`, con botón para reintentar).

## Estructura relevante
- `src/api/` cliente HTTP (`http.js`), traductores backend↔frontend (`mappers.js`) y endpoints (`index.js`).
- `src/components/auth/RequireRole.jsx` protege rutas por rol; `src/utils/roles.js` define los roles.
- `src/utils/storage.js` ahora guarda solo carrito y sesión (el resto vive en la base de datos).

## Pruebas
`npm test` (Karma + Jasmine en Chrome Headless; necesita Chrome o `CHROME_BIN`). Resultado actual: **164 pruebas correctas**, cobertura **90,1 % sentencias · 77,1 % ramas · 91,1 % funciones · 90,6 % líneas** (informe en `coverage/index.html`).

Archivos en `src/tests/`: `logic`, `validators`, `storage`, `api`, `components`, `forms`, `roles`, `checkout` y `pages` (páginas y panel con la API simulada). En Jasmine no se debe usar `expect()` dentro de `waitFor`: usa `waitUntil` o `findBy…` (ver `src/tests/helpers.jsx`).
