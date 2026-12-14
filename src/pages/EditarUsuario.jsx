import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { usersApi } from '../api/index.js';
import { mapFieldErrors } from '../api/mappers.js';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import FormField from '../components/FormField.jsx';
import LoadState from '../components/LoadState.jsx';
import UserFormFields, { emptyUser, userRules } from '../components/UserFormFields.jsx';
import { validateOptionalInt } from '../utils/validators.js';

// El correo no se edita; la contraseña no se cambia desde aquí
const RULES = { ...userRules({ withEmail: false }), points: validateOptionalInt('Los puntos') };

export default function EditarUsuario() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user: sessionUser, setSessionUser } = useAuth();
  const id = params.get('id');
  const { data: original, loading, error, reload } = useApi(() => usersApi.get(id), [id]);
  const form = useForm(emptyUser({ role: 'cliente', points: 0 }), RULES);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (original) {
      form.reset({ ...emptyUser(), ...original, password: '', passwordConfirm: '', role: original.role, points: original.points ?? 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [original]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.validateAll()) return;
    try {
      const updated = await usersApi.update(original.id, {
        ...form.values, email: original.email, points: parseInt(form.values.points, 10) || 0,
      });
      // si el admin se edita a sí mismo, mantener la sesión sincronizada
      if (sessionUser && sessionUser.email.toLowerCase() === updated.email.toLowerCase()) setSessionUser(updated);
      alert('Usuario actualizado correctamente.');
      navigate('/admin/usuarios');
    } catch (err) {
      if (err.fieldErrors) form.setFieldErrors(mapFieldErrors(err.fieldErrors));
      else setFormError(err.userMessage || err.message);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '600px' }}>
      <section className="card">
        <h2>Editar Usuario</h2>
        <LoadState loading={loading} error={error} onRetry={reload}>
          {original && (
            <form noValidate onSubmit={handleSubmit}>
              <UserFormFields form={form} idPrefix="eu" emailReadOnly>
                <FormField id="eu-role" label="Tipo de usuario (rol):" as="select" value={form.values.role} onChange={form.onChange('role')}>
                  <option value="cliente">Cliente</option>
                  <option value="vendedor">Vendedor</option>
                  <option value="admin">Administrador</option>
                </FormField>
                <FormField id="eu-points" label="Puntos LevelUp:" type="number" min="0" value={form.values.points}
                  onChange={form.onChange('points')} onBlur={form.onBlur('points')} error={form.errors.points} />
              </UserFormFields>

              {formError && <div role="alert" className="alert alert-danger mt-3 mb-0">{formError}</div>}

              <button type="submit" className="btn-blue" style={{ marginTop: '1.5rem', width: '100%' }}>Actualizar Usuario</button>
            </form>
          )}
        </LoadState>
      </section>
    </div>
  );
}
