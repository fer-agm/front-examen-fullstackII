// Campo de formulario accesible: etiqueta asociada (htmlFor), mensaje de error junto al campo y pista opcional.
// `as` permite usar input (por defecto), select o textarea.
export default function FormField({ id, label, error, hint, as: Control = 'input', style, children, ...props }) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="mb-1">
      <label htmlFor={id}>{label}</label>
      <Control
        id={id}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        style={error ? { ...style, borderColor: '#ff5c5c' } : style}
        {...props}
      >
        {children}
      </Control>
      {error && (
        <div id={errorId} role="alert" style={{ color: '#ff5c5c', fontSize: '0.82rem', marginTop: '0.2rem' }}>{error}</div>
      )}
      {hint && (
        <div id={hintId} style={{ color: 'var(--text-sub)', fontSize: '0.78rem', marginTop: '0.2rem' }}>{hint}</div>
      )}
    </div>
  );
}
