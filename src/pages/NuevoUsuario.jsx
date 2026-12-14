import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usersApi } from '../api/index.js';
import { mapFieldErrors } from '../api/mappers.js';
import { useForm } from '../hooks/useForm.js';
import FormField from '../components/FormField.jsx';
import UserFormFields, { emptyUser, userRules } from '../components/UserFormFields.jsx';

const RULES = userRules({ withPassword: true });

export default function NuevoUsuario() {
  const navigate = useNavigate();
  const form = useForm(emptyUser({ role: 'cliente' }), RULES);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.validateAll()) return;
    try {
      await usersApi.create({ ...form.values, points: 0 });
      alert('Usuario creado exitosamente.');
      navigate('/admin/usuarios');
    } catch (err) {
      if (err.fieldErrors) form.setFieldErrors(mapFieldErrors(err.fieldErrors));
      else setFormError(err.userMessage || err.message);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '600px' }}>
      <section className="card">
        <h2>Crear Nuevo Usuario</h2>
        <form noValidate onSubmit={handleSubmit}>
          <UserFormFields form={form} idPrefix="nu" showPassword>
            <FormField id="nu-role" label="Tipo de usuario (rol):" as="select" value={form.values.role} onChange={form.onChange('role')}>
              <option value="cliente">Cliente</option>
              <option value="vendedor">Vendedor</option>
              <option value="admin">Administrador</option>
            </FormField>
          </UserFormFields>

          {formError && <div role="alert" className="alert alert-danger mt-3 mb-0">{formError}</div>}

          <button type="submit" className="btn-green" style={{ marginTop: '1.5rem', width: '100%' }}>Guardar Usuario</button>
        </form>
      </section>
    </div>
  );
}
