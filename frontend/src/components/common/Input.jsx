export default function Input({
  label, name, type = 'text', placeholder = '', error,
  register, disabled = false, required = false, className = '', ...rest
}) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label htmlFor={name} className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <input
        id={name}
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        className={`input-base ${error ? 'border-red-500 focus:ring-red-500' : ''}`}
        {...(register ? register(name) : {})}
        {...rest}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
