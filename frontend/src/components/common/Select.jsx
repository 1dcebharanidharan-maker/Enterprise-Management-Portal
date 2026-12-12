export default function Select({
  label, name, options = [], error, register,
  disabled = false, required = false, placeholder = 'Select...',
  className = '', value, onChange, ...rest
}) {
  const registerProps = register ? register(name) : {};

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label htmlFor={name} className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <select
        id={name}
        disabled={disabled}
        value={value}
        onChange={onChange}
        className={`input-base ${error ? 'border-red-500 focus:ring-red-500' : ''}`}
        {...registerProps}
        {...rest}
      >
        <option value="">{placeholder}</option>
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
