import { useNavigate, useSearchParams } from 'react-router-dom';
import { categoriesApi } from '../../api/index.js';
import { useForm } from '../../hooks/useForm.js';
import FormField from '../../components/FormField.jsx';
import { validateRequiredMax } from '../../utils/validators.js';

const RULES = { name: validateRequiredMax('El nombre', 100) };

// Sirve para crear (isEdit = false) y editar (isEdit = true) una categoría
export default function AdminCategoriaForm({ isEdit = false }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const id = params.get('id');
  const form = useForm({ name: isEdit ? params.get('name') || '' : '' }, RULES);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.validateAll()) return;
    const clean = form.values.name.trim();
    try {
      if (isEdit) {
        await categoriesApi.rename(id, clean);
        alert('Categoría actualizada correctamente. Los productos asociados se actualizaron.');
      } else {
        await categoriesApi.create(clean);
        alert('Categoría creada exitosamente.');
      }
      navigate('/admin/categorias');
    } catch (err) {
      if (err.status === 409) form.setFieldErrors({ name: err.message }); // ej: "Ya existe una categoría con ese nombre"
      else if (err.fieldErrors) form.setFieldErrors({ name: err.fieldErrors.nombre || err.userMessage });
      else alert(err.userMessage || err.message);
    }
  };

  if (isEdit && !id) {
    return <div className="card"><p>Categoría no encontrada.</p></div>;
  }

  return (
    <div style={{ maxWidth: '500px' }}>
      <section className="card">
        <h2>{isEdit ? 'Editar Categoría' : 'Nueva Categoría'}</h2>
        <form noValidate onSubmit={handleSubmit}>
          <FormField id="cat-name" label="Nombre:" type="text" autoComplete="off"
            value={form.values.name} onChange={form.onChange('name')} onBlur={form.onBlur('name')} error={form.errors.name} />
          <button type="submit" className={isEdit ? 'btn-blue' : 'btn-green'} style={{ marginTop: '1.5rem', width: '100%' }}>
            {isEdit ? 'Actualizar Categoría' : 'Guardar Categoría'}
          </button>
        </form>
      </section>
    </div>
  );
}
