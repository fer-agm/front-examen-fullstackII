// Reglas de validación del frontend (requisitos del cliente). Cada función devuelve '' si es válido o el mensaje de error.
// El backend repite las mismas reglas con Bean Validation, así que un dato inválido nunca llega a la base de datos.

export const ALLOWED_EMAIL_DOMAINS = ['duoc.cl', 'profesor.duoc.cl', 'gmail.com'];
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+)$/;

const text = (v) => (v ?? '').toString().trim();

export function validateEmail(v, { required = true } = {}) {
  const value = text(v);
  if (!value) return required ? 'El correo es obligatorio.' : '';
  if (value.length > 100) return 'El correo admite máximo 100 caracteres.';
  const match = value.match(EMAIL_RE);
  if (!match) return 'Ingresa un correo válido, por ejemplo nombre@duoc.cl.';
  if (!ALLOWED_EMAIL_DOMAINS.includes(match[1].toLowerCase())) {
    return 'Solo se permiten correos @duoc.cl, @profesor.duoc.cl o @gmail.com.';
  }
  return '';
}

export function validatePassword(v) {
  const value = v ?? '';
  if (!value) return 'La contraseña es obligatoria.';
  if (value.length < 4 || value.length > 10) return 'La contraseña debe tener entre 4 y 10 caracteres.';
  return '';
}

export function validatePasswordConfirm(v, values) {
  if (!v) return 'Repite la contraseña.';
  return v === values.password ? '' : 'Las contraseñas no coinciden.';
}

// RUN chileno sin puntos ni guion, con dígito verificador (módulo 11)
export function isValidRun(run) {
  const value = text(run).toUpperCase();
  if (!/^[0-9]{6,8}[0-9K]$/.test(value)) return false;
  const body = value.slice(0, -1);
  const dv = value.slice(-1);
  let sum = 0;
  let mult = 2;
  for (let i = body.length - 1; i >= 0; i -= 1) {
    sum += Number(body[i]) * mult;
    mult = mult === 7 ? 2 : mult + 1;
  }
  const rest = 11 - (sum % 11);
  const expected = rest === 11 ? '0' : rest === 10 ? 'K' : String(rest);
  return dv === expected;
}

export function validateRun(v) {
  const value = text(v);
  if (!value) return 'El RUN es obligatorio.';
  if (!/^[0-9]{6,8}[0-9kK]$/.test(value)) return 'El RUN debe tener de 7 a 9 caracteres, sin puntos ni guion (ej: 190110222).';
  if (!isValidRun(value)) return 'El RUN no es válido: revisa el dígito verificador.';
  return '';
}

export const validateRequiredMax = (label, max) => (v) => {
  const value = text(v);
  if (!value) return `${label} es obligatorio.`;
  if (value.length > max) return `${label} admite máximo ${max} caracteres.`;
  return '';
};

export const validateOptionalMax = (label, max) => (v) => (text(v).length > max ? `${label} admite máximo ${max} caracteres.` : '');

export function calcAge(dateStr, today = new Date()) {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return NaN;
  let age = today.getFullYear() - d.getFullYear();
  const beforeBirthday = today.getMonth() < d.getMonth() || (today.getMonth() === d.getMonth() && today.getDate() < d.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

// Fecha de nacimiento: opcional; si se informa, debe ser pasada y la persona mayor de 18 años
export function validateBirthDate(v) {
  const value = text(v);
  if (!value) return '';
  const age = calcAge(value);
  if (Number.isNaN(age)) return 'Ingresa una fecha válida.';
  if (new Date(`${value}T00:00:00`) > new Date()) return 'La fecha de nacimiento no puede ser futura.';
  if (age < 18) return 'Debes ser mayor de 18 años.';
  return '';
}

// ---------- producto ----------
export function validateProductCode(v) {
  const value = text(v);
  if (!value) return 'El código es obligatorio.';
  if (value.length < 3) return 'El código debe tener al menos 3 caracteres.';
  if (value.length > 30) return 'El código admite máximo 30 caracteres.';
  return '';
}

export function validatePrice(v) {
  if (text(v) === '') return 'El precio es obligatorio.';
  const n = Number(v);
  if (!Number.isFinite(n)) return 'El precio debe ser un número.';
  if (n < 0) return 'El precio no puede ser negativo (0 = producto FREE).';
  return '';
}

export function validateOfferPrice(v, price) {
  if (text(v) === '') return '';
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return 'El precio de oferta debe ser mayor a 0.';
  if (text(price) !== '' && Number.isFinite(Number(price)) && n >= Number(price)) return 'El precio de oferta debe ser menor al precio normal.';
  return '';
}

export function validateStock(v) {
  if (text(v) === '') return 'El stock es obligatorio.';
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) return 'El stock debe ser un número entero mayor o igual a 0.';
  return '';
}

export function validateOptionalInt(label) {
  return (v) => {
    if (text(v) === '') return '';
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 ? '' : `${label} debe ser un número entero mayor o igual a 0.`;
  };
}

export const hasErrors = (errors) => Object.values(errors).some(Boolean);
