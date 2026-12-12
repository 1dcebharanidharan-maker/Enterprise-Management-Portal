import { FiChevronUp, FiChevronDown } from 'react-icons/fi';
import { TableSkeleton } from '../common/Skeleton';
import EmptyState from '../common/EmptyState';

export default function DataTable({
  columns = [], data = [], loading = false,
  selectable = false, selectedIds = [], onSelectChange,
  sortBy, sortOrder, onSort,
  emptyMessage = 'No records found',
}) {
  const allSelected = data.length > 0 && data.every(r => selectedIds.includes(r.id));

  const toggleAll = () => {
    if (allSelected) onSelectChange([]);
    else onSelectChange(data.map(r => r.id));
  };

  const toggleRow = (id) => {
    if (selectedIds.includes(id)) onSelectChange(selectedIds.filter(x => x !== id));
    else onSelectChange([...selectedIds, id]);
  };

  const SortIcon = ({ col }) => {
    if (!col.sortable) return null;
    if (sortBy !== col.key) return <FiChevronUp className="opacity-30" size={14} />;
    return sortOrder === 'asc' ? <FiChevronUp size={14} className="text-primary-600" /> : <FiChevronDown size={14} className="text-primary-600" />;
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-700">
            {selectable && (
              <th className="w-10 px-4 py-3">
                <input type="checkbox" checked={allSelected} onChange={toggleAll}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
              </th>
            )}
            {columns.map(col => (
              <th key={col.key}
                className={`px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap ${col.sortable ? 'cursor-pointer select-none hover:text-gray-700 dark:hover:text-gray-200' : ''}`}
                style={col.width ? { width: col.width } : {}}
                onClick={() => col.sortable && onSort(col.key)}
              >
                <span className="flex items-center gap-1">{col.header} <SortIcon col={col} /></span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {loading ? (
            <TableSkeleton rows={8} cols={columns.length + (selectable ? 1 : 0)} />
          ) : data.length === 0 ? (
            <tr><td colSpan={columns.length + (selectable ? 1 : 0)}>
              <EmptyState title={emptyMessage} />
            </td></tr>
          ) : (
            data.map(row => (
              <tr key={row.id} className={`hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors ${selectedIds.includes(row.id) ? 'bg-primary-50 dark:bg-primary-900/10' : ''}`}>
                {selectable && (
                  <td className="px-4 py-3">
                    <input type="checkbox" checked={selectedIds.includes(row.id)} onChange={() => toggleRow(row.id)}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                  </td>
                )}
                {columns.map(col => (
                  <td key={col.key} className="px-4 py-3 text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    {col.render ? col.render(row) : (row[col.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
