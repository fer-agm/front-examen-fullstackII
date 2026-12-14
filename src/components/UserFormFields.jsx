import FormField from './FormField.jsx';
import { getRegions, getCommunes, DEFAULT_REGION } from '../utils/chile.js';
import {
  validateRun, validateRequiredMax, validateOptionalMax, validateEmail, validatePassword,
  validatePasswordConfirm, validateBirthDate,
} from '../utils/validators.js';

// Reglas compartidas por registro, nuevo usuario y editar usuario
export function userRules({ withEmail = true, withPassword = false, withConfirm = false, optionalPassword = false } = {}) {
  const rules = {
    run: validateRun,
    name: validateRequiredMax('El nombre', 50),
    lastName: validateRequiredMax('Los apellidos', 100),
    birthDate: validateBirthDate,
    address: validateRequiredMax('La dirección', 300),
    region: validateOptionalMax('La región', 100),
    commune: validateOptionalMax('La comuna', 100),
  };
  if (withEmail) rules.email = (v) => validateEmail(v);
  if (withPassword) rules.password = optionalPassword ? (v) => (v ? validatePassword(v) : '') : validatePassword;
  if (withConfirm) rules.passwordConfirm = validatePasswordConfirm;
  return rules;
}

export const emptyUser = (extra = {}) => ({
  run: '', name: '', lastName: '', email: '', password: '', passwordConfirm: '', birthDate: '',
  region: DEFAULT_REGION, commune: getCommunes(DEFAULT_REGION)[0], address: '', ...extra,
});

// Región y comuna dependientes: al cambiar la región se reinicia la comuna a la primera de esa región
export function RegionCommuneFields({ form, idPrefix = 'u' }) {
  const { values, errors, onChange, onBlur, patch } = form;
  return (
    <>
      <FormField
        id={`${idPrefix}-region`}
        label="Región:"
        as="select"
        autoComplete="address-level1"
        value={values.region}
        error={errors.region}
        onBlur={onBlur('region')}
        onChange={(e) => patch({ region: e.target.value, commune: getCommunes(e.target.value)[0] })}
      >
        {getRegions().map((r) => <option key={r} value={r}>{r}</option>)}
      </FormField>
      <FormField id={`${idPrefix}-commune`} label="Comuna:" as="select" autoComplete="address-level2"
        value={values.commune} error={errors.commune} onBlur={onBlur('commune')} onChange={onChange('commune')}>
        {getCommunes(values.region).map((c) => <option key={c} value={c}>{c}</option>)}
      </FormField>
    </>
  );
}

// Campos de usuario. `form` es lo que devuelve useForm. Las opciones muestran u ocultan campos según la pantalla.
export default function UserFormFields({ form, idPrefix = 'u', emailReadOnly = false, showPassword = false, showConfirm = false, children }) {
  const { values, errors, onChange, onBlur, patch } = form;
  const field = (name) => ({ id: `${idPrefix}-${name}`, value: values[name] ?? '', onChange: onChange(name), onBlur: onBlur(name), error: errors[name] });
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <FormField label="RUN (sin puntos ni guion):" placeholder="Ej: 190110222" autoComplete="off" {...field('run')} />
      <FormField label="Nombre:" type="text" autoComplete="given-name" {...field('name')} />
      <FormField label="Apellidos:" type="text" autoComplete="family-name" {...field('lastName')} />
      {emailReadOnly ? (
        <FormField label="Correo (No editable):" type="email" id={`${idPrefix}-email`} value={values.email} readOnly style={{ opacity: 0.6 }} />
      ) : (
        <FormField label="Correo Electrónico:" type="email" placeholder="ejemplo@duoc.cl" autoComplete="email"
          hint="Solo correos @duoc.cl, @profesor.duoc.cl o @gmail.com" {...field('email')} />
      )}
      {showPassword && (
        <FormField label="Contraseña:" type="password" autoComplete="new-password" hint="Entre 4 y 10 caracteres" {...field('password')} />
      )}
      {showConfirm && (
        <FormField label="Confirmar contraseña:" type="password" autoComplete="new-password" {...field('passwordConfirm')} />
      )}
      <FormField label="Fecha de nacimiento (opcional):" type="date" max={today} autoComplete="bday" {...field('birthDate')} />

      <RegionCommuneFields form={form} idPrefix={idPrefix} />
      <FormField label="Dirección:" type="text" autoComplete="street-address" {...field('address')} />
      {children}
    </>
  );
}
