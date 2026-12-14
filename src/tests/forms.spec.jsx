import { fireEvent, screen } from '@testing-library/react';
import { resetStorage, renderApp, jsonResponse, waitUntil } from './helpers.jsx';

const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const leave = (label) => fireEvent.blur(screen.getByLabelText(label));
const alerts = () => screen.queryAllByRole('alert').map((a) => a.textContent);

const yearsAgo = (n) => {
  const d = new Date();
  return `${d.getFullYear() - n}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

describe('formularios con validación', () => {
  beforeEach(() => {
    resetStorage();
    spyOn(window, 'alert');
  });

  describe('inicio de sesión', () => {
    it('muestra el error de dominio de correo apenas se escribe', () => {
      renderApp('/login');
      type('Correo Electrónico:', 'ana@hotmail.com');
      expect(alerts().join(' ')).toContain('Solo se permiten correos');
    });

    it('valida el largo de la contraseña (4 a 10) al salir del campo', () => {
      renderApp('/login');
      type('Contraseña:', '123');
      leave('Contraseña:');
      expect(alerts().join(' ')).toContain('entre 4 y 10 caracteres');
    });

    it('no envía nada al backend si hay errores y muestra los obligatorios', () => {
      const fetchSpy = spyOn(window, 'fetch').and.callFake(() => jsonResponse({}));
      renderApp('/login');
      fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
      expect(alerts().length).toBe(2);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('con datos válidos llama a POST /auth/login y guarda ambos tokens', async () => {
      const fetchSpy = spyOn(window, 'fetch').and.callFake(() => jsonResponse({
        token: 't1', refreshToken: 'r1',
        usuario: { id: 4, run: '201234565', nombre: 'Estudiante', apellidos: 'Duoc', correo: 'estudiante@duoc.cl', rol: 'CLIENTE', puntos: 0, duoc: true, direccion: 'x' },
      }));
      renderApp('/login');
      type('Correo Electrónico:', 'estudiante@duoc.cl');
      type('Contraseña:', '1234');
      fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
      await waitUntil(() => localStorage.getItem('lu_token') === 't1');
      expect(localStorage.getItem('lu_refresh')).toBe('r1');
      expect(fetchSpy.calls.allArgs().some((args) => String(args[0]).endsWith('/auth/login'))).toBeTrue();
    });

    it('muestra "Correo o contraseña incorrectos" cuando el backend responde 401', async () => {
      spyOn(window, 'fetch').and.callFake(() => jsonResponse({ mensaje: 'Correo o contraseña incorrectos' }, 401));
      renderApp('/login');
      type('Correo Electrónico:', 'admin.levelup@gmail.com');
      type('Contraseña:', 'mala1');
      fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
      await waitUntil(() => alerts().join(' ').includes('Correo o contraseña incorrectos'));
    });
  });

  describe('registro de usuario', () => {
    it('valida el dígito verificador del RUN', () => {
      renderApp('/registro');
      type('RUN (sin puntos ni guion):', '111111112');
      expect(alerts().join(' ')).toContain('dígito verificador');
      type('RUN (sin puntos ni guion):', '111111111');
      expect(alerts().join(' ')).not.toContain('dígito verificador');
    });

    it('rechaza un RUN con puntos o guion', () => {
      renderApp('/registro');
      type('RUN (sin puntos ni guion):', '12.345.678-5');
      expect(alerts().join(' ')).toContain('sin puntos ni guion');
    });

    it('exige que la confirmación coincida con la contraseña', () => {
      renderApp('/registro');
      type('Contraseña:', 'abcd');
      type('Confirmar contraseña:', 'abce');
      expect(alerts().join(' ')).toContain('no coinciden');
    });

    it('rechaza menores de 18 años en la fecha de nacimiento (opcional)', () => {
      renderApp('/registro');
      type('Fecha de nacimiento (opcional):', yearsAgo(15));
      expect(alerts().join(' ')).toContain('mayor de 18');
      type('Fecha de nacimiento (opcional):', yearsAgo(30));
      expect(alerts().join(' ')).not.toContain('mayor de 18');
    });

    it('al cambiar la región se actualizan las comunas', () => {
      renderApp('/registro');
      type('Región:', 'Región de Tarapacá');
      const comuna = screen.getByLabelText('Comuna:');
      expect(comuna.value).toBe('Iquique');
      expect(comuna.querySelectorAll('option').length).toBe(4);
    });

    it('al enviar vacío marca todos los campos obligatorios y no llama al backend', () => {
      const fetchSpy = spyOn(window, 'fetch').and.callFake(() => jsonResponse({}));
      renderApp('/registro');
      fireEvent.click(screen.getByRole('button', { name: 'Crear Cuenta' }));
      const text = alerts().join(' ');
      ['RUN es obligatorio', 'nombre es obligatorio', 'apellidos es obligatorio', 'correo es obligatorio', 'contraseña es obligatoria', 'dirección es obligatorio']
        .forEach((t) => expect(text).toContain(t));
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('los campos declaran autocomplete', () => {
      renderApp('/registro');
      expect(screen.getByLabelText('Correo Electrónico:').getAttribute('autocomplete')).toBe('email');
      expect(screen.getByLabelText('Contraseña:').getAttribute('autocomplete')).toBe('new-password');
      expect(screen.getByLabelText('Nombre:').getAttribute('autocomplete')).toBe('given-name');
    });
  });

  describe('contacto', () => {
    it('exige nombre y comentario, pero no el correo', () => {
      renderApp('/contacto');
      fireEvent.click(screen.getByRole('button', { name: 'Enviar Consulta' }));
      const text = alerts().join(' ');
      expect(text).toContain('nombre es obligatorio');
      expect(text).toContain('comentario es obligatorio');
      expect(text).not.toContain('correo');
    });

    it('limita el comentario a 500 caracteres y muestra el contador', () => {
      renderApp('/contacto');
      type('Mensaje:', 'x'.repeat(501));
      expect(alerts().join(' ')).toContain('máximo 500');
      expect(document.body.textContent).toContain('501/500 caracteres');
    });

    it('valida el dominio del correo cuando se informa', () => {
      renderApp('/contacto');
      type('Tu Correo (opcional):', 'ana@hotmail.com');
      expect(alerts().join(' ')).toContain('Solo se permiten correos');
    });

    it('con datos válidos confirma el envío', () => {
      renderApp('/contacto');
      type('Tu Nombre:', 'Ana');
      type('Mensaje:', 'Necesito ayuda con mi pedido');
      fireEvent.click(screen.getByRole('button', { name: 'Enviar Consulta' }));
      expect(screen.getByRole('status').textContent).toContain('Mensaje enviado');
    });
  });
});
