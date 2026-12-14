import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/index.js';
import { mapFieldErrors } from '../api/mappers.js';
import { useForm } from '../hooks/useForm.js';
import FormField from '../components/FormField.jsx';
import UserFormFields, { emptyUser, userRules } from '../components/UserFormFields.jsx';

const RULES = userRules({ withPassword: true, withConfirm: true });

export default function RegistroUsuario() {
  const form = useForm(emptyUser({ ref: '' }), RULES);
  const [formError, setFormError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.validateAll()) return;
    try {
      const v = form.values;
      const user = await authApi.register({ ...v, password: v.password, refCode: v.ref });
      alert(`¡Registro Exitoso! ${user.isDuoc ? 'Se ha activado tu beneficio vitalicio del 20% de descuento por ser Duoc UC.' : ''}`);
      navigate('/login');
    } catch (err) {
      if (err.fieldErrors) form.setFieldErrors(mapFieldErrors(err.fieldErrors));
      else setFormError(err.userMessage || err.message);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '600px' }}>
      <section className="card">
        <h2>Registro de Usuario</h2>
        <p style={{ color: 'var(--text-sub)', fontSize: '0.85rem', marginBottom: '1rem' }}>
          * Requisito: Solo mayores de 18 años. Usa tu correo @duoc.cl para obtener un 20% de descuento de por vida.
        </p>

        <form noValidate onSubmit={handleSubmit}>
          <UserFormFields form={form} idPrefix="reg" showPassword showConfirm>
            <FormField id="reg-ref" label="Código de Referido (Opcional):" type="text" placeholder="Ej: REF123"
              value={form.values.ref} onChange={form.onChange('ref')} />
          </UserFormFields>

          {formError && <div role="alert" className="alert alert-danger mt-3 mb-0">{formError}</div>}

          <button type="submit" className="btn-green" style={{ marginTop: '1.5rem', width: '100%' }}>Crear Cuenta</button>
        </form>
      </section>
    </div>
  );
}
