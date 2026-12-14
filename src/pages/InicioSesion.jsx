import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useForm } from '../hooks/useForm.js';
import FormField from '../components/FormField.jsx';
import { homeFor } from '../utils/roles.js';
import { validateEmail, validatePassword } from '../utils/validators.js';

const RULES = { email: (v) => validateEmail(v), password: validatePassword };

export default function InicioSesion() {
  const form = useForm({ email: '', password: '' }, RULES);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.validateAll()) return;
    setLoading(true);
    try {
      const user = await signIn(form.values.email.trim(), form.values.password);
      // Cliente: vuelve a donde estaba (ej. checkout). Administrador/Vendedor: a su panel.
      const back = state?.from && user.role === 'cliente' ? state.from : homeFor(user);
      navigate(back);
    } catch (err) {
      setFormError(err.status === 401 ? 'Correo o contraseña incorrectos.' : err.userMessage || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '500px' }}>
      <section className="card">
        <h2>Iniciar Sesión</h2>

        <div style={{ background: '#1e1e1e', padding: '0.8rem', borderLeft: '3px solid var(--accent-green)', margin: '1rem 0', fontSize: '0.85rem' }}>
          <strong>Credenciales de prueba:</strong><br />
          • <strong>Administrador:</strong> admin.levelup@gmail.com | clave: admin<br />
          • <strong>Vendedor:</strong> vendedor.levelup@gmail.com | clave: vendedor<br />
          • <strong>Cliente:</strong> cliente.levelup@gmail.com | clave: cliente<br />
          • <strong>Cliente Duoc:</strong> estudiante@duoc.cl | clave: 1234
        </div>

        <form noValidate onSubmit={handleSubmit}>
          <FormField id="login-email" label="Correo Electrónico:" type="email" autoComplete="username" placeholder="ejemplo@duoc.cl"
            value={form.values.email} onChange={form.onChange('email')} onBlur={form.onBlur('email')} error={form.errors.email}
            hint="Solo correos @duoc.cl, @profesor.duoc.cl o @gmail.com" />

          <FormField id="login-password" label="Contraseña:" type="password" autoComplete="current-password"
            value={form.values.password} onChange={form.onChange('password')} onBlur={form.onBlur('password')} error={form.errors.password}
            hint="Entre 4 y 10 caracteres" />

          {formError && <div role="alert" className="alert alert-danger mt-3 mb-0">{formError}</div>}

          <button type="submit" className="btn-blue" disabled={loading} style={{ marginTop: '1.5rem', width: '100%' }}>
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <p style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.9rem' }}>
          ¿No tienes cuenta? <Link to="/registro" style={{ color: 'var(--accent-green)' }}>Regístrate aquí</Link>
        </p>
      </section>
    </div>
  );
}
