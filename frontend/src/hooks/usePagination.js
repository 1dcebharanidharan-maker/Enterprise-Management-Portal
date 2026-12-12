import { useState } from 'react';

export default function usePagination(initialPage = 1, initialLimit = 10) {
  const [page,  setPage]  = useState(initialPage);
  const [limit, setLimit] = useState(initialLimit);

  const resetPage = () => setPage(1);

  const handleLimitChange = (newLimit) => {
    setLimit(Number(newLimit));
    setPage(1);
  };

  return { page, limit, setPage, setLimit: handleLimitChange, resetPage };
}
