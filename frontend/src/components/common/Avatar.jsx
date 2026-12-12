import { getInitials } from '../../utils/formatters';

const sizes = { xs: 'h-6 w-6 text-xs', sm: 'h-8 w-8 text-sm', md: 'h-10 w-10 text-base', lg: 'h-14 w-14 text-xl' };

const colors = ['bg-blue-500','bg-purple-500','bg-green-500','bg-orange-500','bg-pink-500','bg-teal-500','bg-red-500'];
function colorFor(name = '') {
  const idx = name.charCodeAt(0) % colors.length;
  return colors[idx];
}

export default function Avatar({ src, name = '', size = 'md', className = '' }) {
  if (src) {
    return (
      <img
        src={src} alt={name}
        className={`${sizes[size]} rounded-full object-cover flex-shrink-0 ${className}`}
        onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling?.style.removeProperty('display'); }}
      />
    );
  }
  return (
    <div className={`${sizes[size]} rounded-full flex-shrink-0 flex items-center justify-center font-semibold text-white ${colorFor(name)} ${className}`}>
      {getInitials(name)}
    </div>
  );
}
