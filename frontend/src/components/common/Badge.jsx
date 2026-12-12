import { STATUS_COLORS, ROLE_COLORS, NOTIF_COLORS } from '../../utils/constants';
import { capitalize } from '../../utils/formatters';

export default function Badge({ value, type = 'status' }) {
  const colorMap = type === 'role' ? ROLE_COLORS : type === 'notif' ? NOTIF_COLORS : STATUS_COLORS;
  const colorClass = colorMap[value] || 'bg-gray-100 text-gray-700';
  return (
    <span className={`badge ${colorClass}`}>
      {capitalize(value)}
    </span>
  );
}
