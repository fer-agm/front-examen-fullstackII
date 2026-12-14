import {
  validateProductCode, validateRequiredMax, validatePrice, validateOfferPrice, validateStock,
  validateOptionalInt, validateOptionalMax,
} from './validators.js';

// Reglas del formulario de producto. En edición el código no se modifica, por eso no se valida.
const base = {
  name: validateRequiredMax('El nombre', 100),
  price: validatePrice,
  offerPrice: (v, values) => validateOfferPrice(v, values.price),
  stock: validateStock,
  criticalStock: validateOptionalInt('El stock crítico'),
  desc: validateOptionalMax('La descripción', 500),
  origin: validateOptionalMax('El origen', 150),
};
export const PRODUCT_RULES_NEW = { code: validateProductCode, ...base };
export const PRODUCT_RULES_EDIT = base;

// Valores del formulario -> producto para la API
export function toProductPayload(values, defaultImage = 'default.png') {
  const product = {
    code: values.code.trim(),
    category: values.category,
    name: values.name.trim(),
    price: parseFloat(values.price),
    stock: parseInt(values.stock, 10),
    origin: (values.origin ?? '').trim(),
    desc: (values.desc ?? '').trim(),
    image: (values.image ?? '').trim() || defaultImage,
  };
  if (String(values.offerPrice ?? '') !== '') product.offerPrice = parseFloat(values.offerPrice);
  if (String(values.criticalStock ?? '') !== '') product.criticalStock = parseInt(values.criticalStock, 10);
  return product;
}
