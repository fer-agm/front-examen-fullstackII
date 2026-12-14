import {
  validateEmail, validatePassword, validatePasswordConfirm, validateRun, isValidRun, validateRequiredMax, validateOptionalMax,
  validateBirthDate, calcAge, validateProductCode, validatePrice, validateOfferPrice, validateStock, validateOptionalInt, hasErrors,
} from '../utils/validators.js';

describe('validators (requisitos del cliente)', () => {
  describe('correo', () => {
    it('es obligatorio', () => {
      expect(validateEmail('')).toContain('obligatorio');
      expect(validateEmail('  ')).toContain('obligatorio');
    });
    it('acepta solo @duoc.cl, @profesor.duoc.cl y @gmail.com', () => {
      expect(validateEmail('ana@duoc.cl')).toBe('');
      expect(validateEmail('ana@profesor.duoc.cl')).toBe('');
      expect(validateEmail('ana@gmail.com')).toBe('');
      expect(validateEmail('ANA@GMAIL.COM')).toBe('');
      expect(validateEmail('ana@hotmail.com')).toContain('Solo se permiten');
      expect(validateEmail('ana@duoc.cl.evil.com')).toContain('Solo se permiten');
    });
    it('rechaza un formato inválido', () => {
      expect(validateEmail('ana')).toContain('correo válido');
      expect(validateEmail('ana@')).toContain('correo válido');
    });
    it('admite máximo 100 caracteres', () => {
      expect(validateEmail(`${'a'.repeat(95)}@duoc.cl`)).toContain('máximo 100');
    });
    it('puede ser opcional (formulario de contacto)', () => {
      expect(validateEmail('', { required: false })).toBe('');
      expect(validateEmail('x@hotmail.com', { required: false })).toContain('Solo se permiten');
    });
  });

  describe('contraseña', () => {
    it('debe tener entre 4 y 10 caracteres', () => {
      expect(validatePassword('')).toContain('obligatoria');
      expect(validatePassword('123')).toContain('entre 4 y 10');
      expect(validatePassword('1234')).toBe('');
      expect(validatePassword('1234567890')).toBe('');
      expect(validatePassword('12345678901')).toContain('entre 4 y 10');
    });
    it('la confirmación debe coincidir', () => {
      expect(validatePasswordConfirm('abcd', { password: 'abcd' })).toBe('');
      expect(validatePasswordConfirm('abce', { password: 'abcd' })).toContain('no coinciden');
      expect(validatePasswordConfirm('', { password: 'abcd' })).toContain('Repite');
    });
  });

  describe('RUN', () => {
    it('valida el dígito verificador (módulo 11)', () => {
      expect(isValidRun('111111111')).toBeTrue();
      expect(isValidRun('123456785')).toBeTrue();
      expect(isValidRun('10000013K')).toBeTrue();
      expect(isValidRun('10000013k')).toBeTrue();
      expect(isValidRun('111111112')).toBeFalse();
    });
    it('exige de 7 a 9 caracteres sin puntos ni guion', () => {
      expect(validateRun('')).toContain('obligatorio');
      expect(validateRun('12.345.678-5')).toContain('sin puntos ni guion');
      expect(validateRun('12345')).toContain('7 a 9');
      expect(validateRun('1234567890')).toContain('7 a 9');
      expect(validateRun('111111112')).toContain('dígito verificador');
      expect(validateRun('111111111')).toBe('');
    });
  });

  describe('textos', () => {
    it('obligatorio con máximo', () => {
      const nombre = validateRequiredMax('El nombre', 50);
      expect(nombre('')).toContain('obligatorio');
      expect(nombre('a'.repeat(51))).toContain('máximo 50');
      expect(nombre('Ana')).toBe('');
    });
    it('opcional con máximo', () => {
      const desc = validateOptionalMax('La descripción', 500);
      expect(desc('')).toBe('');
      expect(desc('x'.repeat(501))).toContain('máximo 500');
    });
  });

  describe('fecha de nacimiento (opcional, mayor de 18)', () => {
    const today = new Date();
    const yearsAgo = (n) => `${today.getFullYear() - n}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    it('vacía es válida', () => expect(validateBirthDate('')).toBe(''));
    it('calcula la edad con el cumpleaños', () => {
      expect(calcAge('2000-06-15', new Date('2026-06-14T12:00:00'))).toBe(25);
      expect(calcAge('2000-06-15', new Date('2026-06-15T12:00:00'))).toBe(26);
    });
    it('rechaza menores de 18 y fechas futuras', () => {
      expect(validateBirthDate(yearsAgo(17))).toContain('mayor de 18');
      expect(validateBirthDate(yearsAgo(18))).toBe('');
      expect(validateBirthDate(`${today.getFullYear() + 1}-01-01`)).toContain('futura');
    });
  });

  describe('producto', () => {
    it('código: mínimo 3 caracteres', () => {
      expect(validateProductCode('')).toContain('obligatorio');
      expect(validateProductCode('AB')).toContain('al menos 3');
      expect(validateProductCode('ABC')).toBe('');
    });
    it('precio: obligatorio, no negativo y admite decimales (0 = FREE)', () => {
      expect(validatePrice('')).toContain('obligatorio');
      expect(validatePrice('-1')).toContain('negativo');
      expect(validatePrice('0')).toBe('');
      expect(validatePrice('2695.5')).toBe('');
    });
    it('precio de oferta: opcional, mayor a 0 y menor al precio normal', () => {
      expect(validateOfferPrice('', 100)).toBe('');
      expect(validateOfferPrice('0', 100)).toContain('mayor a 0');
      expect(validateOfferPrice('100', 100)).toContain('menor al precio normal');
      expect(validateOfferPrice('80', 100)).toBe('');
    });
    it('stock: obligatorio y entero >= 0', () => {
      expect(validateStock('')).toContain('obligatorio');
      expect(validateStock('1.5')).toContain('entero');
      expect(validateStock('-1')).toContain('entero');
      expect(validateStock('0')).toBe('');
    });
    it('stock crítico: opcional y entero >= 0', () => {
      const v = validateOptionalInt('El stock crítico');
      expect(v('')).toBe('');
      expect(v('2.5')).toContain('entero');
      expect(v('3')).toBe('');
    });
  });

  it('hasErrors detecta si queda algún mensaje', () => {
    expect(hasErrors({ a: '', b: '' })).toBeFalse();
    expect(hasErrors({ a: '', b: 'mal' })).toBeTrue();
  });
});
