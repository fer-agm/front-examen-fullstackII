import { useNavigate } from 'react-router-dom';
import ProductForm from '../components/ProductForm.jsx';
import LoadState from '../components/LoadState.jsx';
import { categoriesApi, productsApi } from '../api/index.js';
import { mapFieldErrors } from '../api/mappers.js';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { PRODUCT_RULES_NEW, toProductPayload } from '../utils/productRules.js';

const INITIAL = { code: '', category: '', name: '', price: '', offerPrice: '', stock: '', criticalStock: '', origin: '', desc: '', image: '' };

export default function NuevoProducto() {
  const navigate = useNavigate();
  const { data: categories, loading, error, reload } = useApi(() => categoriesApi.list());
  const form = useForm(INITIAL, PRODUCT_RULES_NEW);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.validateAll()) return;
    try {
      await productsApi.create(toProductPayload({ ...form.values, category: form.values.category || categories[0] }));
      alert('Producto guardado exitosamente. Ahora es visible en la página de productos.');
      navigate('/admin/productos');
    } catch (err) {
      if (err.fieldErrors) form.setFieldErrors(mapFieldErrors(err.fieldErrors));
      else alert(err.userMessage || err.message);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '600px' }}>
      <section className="card">
        <h2>Agregar Nuevo Producto</h2>
        <LoadState loading={loading} error={error} onRetry={reload}>
          <ProductForm
            categories={categories || []}
            values={{ ...form.values, category: form.values.category || (categories || [])[0] || '' }}
            onChange={form.setAll}
            errors={form.errors}
            onBlurField={form.onBlur}
            onSubmit={handleSubmit}
            codePlaceholder="Ej: AC003"
            originPlaceholder="Ej: Sony / Japón"
            imageLabel="Nombre de la Imagen (opcional, guardada en assets/img/):"
            imagePlaceholder="Ejemplo: ps5.png o auricular.jpg"
            submitText="Guardar Producto"
            submitClass="btn-green"
          />
        </LoadState>
      </section>
    </div>
  );
}
