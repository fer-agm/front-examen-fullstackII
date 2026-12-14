import { useCallback, useState } from 'react';

// Estado de un formulario con validación en tiempo real.
// `rules`: { campo: (valor, todosLosValores) => 'mensaje de error' | '' }
// - Al escribir se valida el campo en el acto (los errores de "obligatorio" aparecen al salir del campo).
// - Al enviar, validateAll() revisa todo y marca los errores.
export function useForm(initialValues, rules) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const check = useCallback((field, vals) => (rules[field] ? rules[field](vals[field], vals) : ''), [rules]);

  // Revalida los campos cuyo valor cambió (y los campos que dependen de otros, ej: confirmar contraseña)
  const applyChange = (next, changedFields) => {
    setValues(next);
    setErrors((prev) => {
      const out = { ...prev };
      Object.keys(rules).forEach((f) => {
        const changed = changedFields.includes(f);
        const alreadyShown = touched[f] || prev[f];
        const hasText = String(next[f] ?? '') !== '';
        if ((changed && (alreadyShown || hasText)) || (!changed && prev[f])) out[f] = check(f, next);
      });
      return out;
    });
  };

  const setValue = (field, value) => applyChange({ ...values, [field]: value }, [field]);
  const onChange = (field) => (e) => setValue(field, e.target.value);
  const onBlur = (field) => () => {
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: check(field, values) }));
  };

  // Cambia varios campos a la vez (ej: región + comuna)
  const patch = (partial) => applyChange({ ...values, ...partial }, Object.keys(partial));

  // Reemplaza todos los valores (formularios que entregan el objeto completo)
  const setAll = (next) => applyChange(next, Object.keys(next).filter((k) => next[k] !== values[k]));

  const validateAll = () => {
    const all = {};
    Object.keys(rules).forEach((f) => { all[f] = check(f, values); });
    setErrors(all);
    setTouched(Object.fromEntries(Object.keys(rules).map((f) => [f, true])));
    return Object.values(all).every((m) => !m);
  };

  // Muestra errores que devolvió el backend (campo -> mensaje)
  const setFieldErrors = (serverErrors) => setErrors((prev) => ({ ...prev, ...serverErrors }));

  const reset = (next = initialValues) => { setValues(next); setErrors({}); setTouched({}); };

  return { values, setValues, setValue, setAll, patch, errors, onChange, onBlur, validateAll, setFieldErrors, reset };
}
