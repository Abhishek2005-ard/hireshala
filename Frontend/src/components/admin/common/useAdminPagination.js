import { useState } from "react";

/**
 * Shared client-side pagination state & derived slice helper for Admin tables.
 * Resets to page 1 whenever `resetDeps` values change.
 */
export function useAdminPagination(items = [], resetDeps = [], initialRowsPerPage = 10) {
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(initialRowsPerPage);
  const [prevResetDeps, setPrevResetDeps] = useState(resetDeps);

  const hasResetChanged =
    prevResetDeps.length !== resetDeps.length ||
    resetDeps.some((dep, index) => dep !== prevResetDeps[index]);

  if (hasResetChanged) {
    setPrevResetDeps(resetDeps);
    setCurrentPage(1);
  }

  const totalEntries = items.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / rowsPerPage));
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = Math.min(startIndex + rowsPerPage, totalEntries);
  const currentRecords = items.slice(startIndex, endIndex);

  const paginationProps = {
    currentPage,
    totalPages,
    totalItems: totalEntries,
    rowsPerPage,
    onPageChange: setCurrentPage,
    onRowsPerPageChange: (size) => {
      setRowsPerPage(size);
      setCurrentPage(1);
    },
  };

  return {
    currentPage,
    setCurrentPage,
    rowsPerPage,
    setRowsPerPage,
    totalEntries,
    totalPages,
    startIndex,
    endIndex,
    currentRecords,
    paginationProps,
  };
}
