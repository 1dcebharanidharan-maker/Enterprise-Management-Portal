import { useState, useEffect } from 'react';
import { FiSearch, FiX } from 'react-icons/fi';

export default function SearchInput({ value, onChange, placeholder = 'Search...', debounceMs = 400 }) {
  const [local, setLocal] = useState(value);

  useEffect(() => { setLocal(value); }, [value]);

  useEffect(() => {
    const timer = setTimeout(() => { if (local !== value) onChange(local); }, debounceMs);
    return () => clearTimeout(timer);
  }, [local, debounceMs]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative">
      <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
      <input
        type="text"
        value={local}
        onChange={e => setLocal(e.target.value)}
        placeholder={placeholder}
        className="input-base pl-9 pr-8 w-64"
      />
      {local && (
        <button onClick={() => { setLocal(''); onChange(''); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
          <FiX size={14} />
        </button>
      )}
    </div>
  );
}
