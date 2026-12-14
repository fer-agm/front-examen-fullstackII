import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ProductForm from '../components/ProductForm.jsx';
import LoadState from '../components/LoadState.jsx';
import { categoriesApi, productsApi } from '../api/index.js';
import { mapFieldErrors } from '../api/mappers.js';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { PRODUCT_RULES_EDIT, toProductPayload } from '../utils/productRules.js';

const INITIAL = { code: '', category: '', name: '', price: '', offerPrice: '', stock: '', criticalStock: '', origin: '', desc: '', image: '' };

export default function EditarProducto() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const code = params.get('code');

  const { data, loading, error, reload } = useApi(() => Promise.all([productsApi.get(code), categoriesApi.list()]), [code]);
  const form = useForm(INITIAL, PRODUCT_RULES_EDIT);

  // Cuando llega el producto desde la API se carga el formulario
  useEffect(() => {
    if (data) {
      const prod = data[0];
      form.reset({
        ...prod,
        image: prod.image || '',
        offerPrice: prod.offerPrice ?? '',
        criticalStock: prod.criticalStock ?? '',
        stock: prod.stock ?? 0,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.validateAll()) return;
    try {
      await productsApi.update(toProductPayload(form.values, data[0].image));
      alert('Producto actualizado correctamente.');
      navigate('/admin/productos');
    } catch (err) {
      if (err.fieldErrors) form.setFieldErrors(mapFieldErrors(err.fieldErrors));
      else alert(err.userMessage || err.message);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '600px' }}>
      <section className="card">
        <h2>Editar Producto</h2>
        <LoadState loading={loading} error={error} onRetry={reload}>
          {data && form.values.code && (
            <ProductForm
              isEdit
              categories={data[1]}
              values={form.values}
              onChange={form.setAll}
              errors={form.errors}
              onBlurField={form.onBlur}
              onSubmit={handleSubmit}
              imageLabel="Nombre de la Imagen (assets/img/):"
              imagePlaceholder="Ejemplo: ps5.png"
              submitText="Actualizar Producto"
              submitClass="btn-blue"
            />
          )}
        </LoadState>
      </section>
    </div>
  );
}
