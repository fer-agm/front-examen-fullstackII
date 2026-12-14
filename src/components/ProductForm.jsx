import FormField from './FormField.jsx';

// Formulario compartido por NuevoProducto y EditarProducto.
// `errors` y `onBlurField` son opcionales: con ellos cada campo muestra su mensaje de validación.
export default function ProductForm({
  categories = [], values, onChange, onSubmit, isEdit, errors = {}, onBlurField = () => () => {},
  imagePlaceholder, imageLabel, codePlaceholder, originPlaceholder, submitText, submitClass,
}) {
  const set = (field) => (e) => onChange({ ...values, [field]: e.target.value });
  const f = (field, id) => ({ id, value: values[field] ?? '', onChange: set(field), onBlur: onBlurField(field), error: errors[field] });

  return (
    <form noValidate onSubmit={onSubmit}>
      {isEdit ? (
        <FormField id="p-code" label="Código (No editable):" type="text" value={values.code} readOnly style={{ opacity: 0.6 }} />
      ) : (
        <FormField label="Código (mínimo 3 caracteres):" type="text" placeholder={codePlaceholder} {...f('code', 'p-code')} />
      )}

      <FormField label="Categoría:" as="select" {...f('category', 'p-category')}>
        {[...new Set([...categories, values.category])].filter(Boolean).map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </FormField>

      <FormField label="Nombre:" type="text" {...f('name', 'p-name')} />

      <FormField label="Precio (CLP, admite decimales; 0 = FREE):" type="number" min="0" step="any" {...f('price', 'p-price')} />

      <FormField label="Precio de oferta (CLP, opcional):" type="number" min="0" step="any" placeholder="Dejar vacío si no está en oferta" {...f('offerPrice', 'p-offer')} />

      <FormField label="Stock (unidades, entero):" type="number" min="0" step="1" {...f('stock', 'p-stock')} />

      <FormField label="Stock crítico (opcional):" type="number" min="0" step="1" placeholder="Por defecto 5"
        hint="Se avisa cuando el stock es igual o inferior a este valor" {...f('criticalStock', 'p-critical')} />

      <FormField label="Origen / Fabricante (opcional):" type="text" placeholder={originPlaceholder} {...f('origin', 'p-origin')} />

      <FormField label="Descripción (opcional):" as="textarea" rows="3" hint={`${(values.desc ?? '').length}/500 caracteres`} {...f('desc', 'p-desc')} />

      <FormField label={imageLabel} type="text" placeholder={imagePlaceholder} {...f('image', 'p-image')} />

      <button type="submit" className={submitClass} style={{ marginTop: '1.5rem', width: '100%' }}>
        {submitText}
      </button>
    </form>
  );
}
