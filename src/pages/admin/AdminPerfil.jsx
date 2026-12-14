import { useAuth } from '../../context/AuthContext.jsx';
import { usersApi } from '../../api/index.js';
import { mapFieldErrors } from '../../api/mappers.js';
import { useForm } from '../../hooks/useForm.js';
import FormField from '../../components/FormField.jsx';
import { RegionCommuneFields } from '../../components/UserFormFields.jsx';
import {
  validateRequiredMax, validateOptionalMax, validateBirthDate, validatePassword,
} from '../../utils/validators.js';

// Cambiar contraseña es opcional, pero si se toca alguno de los tres campos, los tres se vuelven obligatorios
const wantsPasswordChange = (v) => Boolean(v.currentPass || v.newPass || v.confirmPass);
const RULES = {
  name: validateRequiredMax('El nombre', 50),
  lastName: validateRequiredMax('Los apellidos', 100),
  birthDate: validateBirthDate,
  address: validateRequiredMax('La dirección', 300),
  region: validateOptionalMax('La región', 100),
  commune: validateOptionalMax('La comuna', 100),
  currentPass: (v, vals) => (wantsPasswordChange(vals) && !v ? 'Ingresa tu contraseña actual.' : ''),
  newPass: (v, vals) => (wantsPasswordChange(vals) ? validatePassword(v) : ''),
  confirmPass: (v, vals) => (wantsPasswordChange(vals) && v !== vals.newPass ? 'La confirmación no coincide con la nueva contraseña.' : ''),
};

export default function AdminPerfil() {
  const { user, setSessionUser } = useAuth();
  const form = useForm({
    name: user.name, lastName: user.lastName || '', birthDate: user.birthDate || '', region: user.region || '',
    commune: user.commune || '', address: user.address || '', currentPass: '', newPass: '', confirmPass: '',
  }, RULES);
  const { values, errors, onChange, onBlur } = form;
  const field = (name) => ({ value: values[name], onChange: onChange(name), onBlur: onBlur(name), error: errors[name] });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.validateAll()) return;
    try {
      // La contraseña actual la valida el backend
      const updated = await usersApi.updateProfile(values);
      setSessionUser(updated); // mantiene la sesión sincronizada
      form.patch({ currentPass: '', newPass: '', confirmPass: '' });
      alert('Perfil actualizado correctamente.');
    } catch (err) {
      if (err.fieldErrors) form.setFieldErrors(mapFieldErrors(err.fieldErrors));
      else alert(err.userMessage || err.message);
    }
  };

  return (
    <div style={{ maxWidth: '560px' }}>
      <section className="card">
        <h2>Mi Perfil</h2>
        <form noValidate onSubmit={handleSubmit}>
          <FormField id="pf-run" label="RUN (No editable):" type="text" value={user.run || ''} readOnly style={{ opacity: 0.6 }} />
          <FormField id="pf-email" label="Correo (No editable):" type="email" value={user.email} readOnly style={{ opacity: 0.6 }} />
          <FormField id="pf-name" label="Nombre:" type="text" autoComplete="given-name" {...field('name')} />
          <FormField id="pf-lastName" label="Apellidos:" type="text" autoComplete="family-name" {...field('lastName')} />
          <FormField id="pf-birthDate" label="Fecha de nacimiento (opcional):" type="date" autoComplete="bday" {...field('birthDate')} />
          <RegionCommuneFields form={form} idPrefix="pf" />
          <FormField id="pf-address" label="Dirección:" type="text" autoComplete="street-address" {...field('address')} />

          <h5 className="mt-4">Cambiar contraseña (opcional)</h5>
          <FormField id="pf-current" label="Contraseña actual:" type="password" autoComplete="current-password" {...field('currentPass')} />
          <FormField id="pf-new" label="Nueva contraseña:" type="password" autoComplete="new-password" hint="Entre 4 y 10 caracteres" {...field('newPass')} />
          <FormField id="pf-confirm" label="Confirmar nueva contraseña:" type="password" autoComplete="new-password" {...field('confirmPass')} />

          <button type="submit" className="btn-blue" style={{ marginTop: '1.5rem', width: '100%' }}>Guardar Cambios</button>
        </form>
      </section>
    </div>
  );
}
