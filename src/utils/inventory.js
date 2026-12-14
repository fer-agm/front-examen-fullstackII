export const CRITICAL_STOCK = 5; // umbral por defecto cuando el producto no define su propio stock crítico
// Crítico = stock igual o inferior al umbral del producto (stock crítico opcional por producto) o al umbral por defecto
export const criticalThreshold = (p) => p.criticalStock ?? CRITICAL_STOCK;
export const isCritical = (p) => (p.stock ?? 0) <= criticalThreshold(p);
