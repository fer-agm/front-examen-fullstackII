import { useState } from 'react';
import { useForm } from '../hooks/useForm.js';
import FormField from '../components/FormField.jsx';
import { validateEmail, validateRequiredMax } from '../utils/validators.js';

const RULES = {
  name: validateRequiredMax('El nombre', 100),
  email: (v) => validateEmail(v, { required: false }), // el correo es opcional, pero si se informa debe ser válido
  message: validateRequiredMax('El comentario', 500),
};

export default function Contacto() {
  const form = useForm({ name: '', email: '', message: '' }, RULES);
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(false);
    if (!form.validateAll()) return;
    setSent(true); // el mensaje queda registrado internamente (simulado en esta versión)
    form.reset({ name: '', email: '', message: '' });
  };

  return (
    <div className="container" style={{ maxWidth: '600px' }}>
      <section className="card">
        <h2>Contacto y Soporte Técnico</h2>
        <form noValidate onSubmit={handleSubmit}>
          <FormField id="ct-name" label="Tu Nombre:" type="text" autoComplete="name"
            value={form.values.name} onChange={form.onChange('name')} onBlur={form.onBlur('name')} error={form.errors.name} />

          <FormField id="ct-email" label="Tu Correo (opcional):" type="email" autoComplete="email" placeholder="ejemplo@duoc.cl"
            hint="Solo correos @duoc.cl, @profesor.duoc.cl o @gmail.com"
            value={form.values.email} onChange={form.onChange('email')} onBlur={form.onBlur('email')} error={form.errors.email} />

          <FormField id="ct-message" label="Mensaje:" as="textarea" rows="4"
            hint={`${form.values.message.length}/500 caracteres`}
            value={form.values.message} onChange={form.onChange('message')} onBlur={form.onBlur('message')} error={form.errors.message} />

          {sent && <div role="status" className="alert alert-success mt-3 mb-0">Mensaje enviado. Te responderemos a la brevedad.</div>}

          <button type="submit" className="btn-blue" style={{ marginTop: '1rem', width: '100%' }}>Enviar Consulta</button>
        </form>
      </section>
    </div>
  );
}
