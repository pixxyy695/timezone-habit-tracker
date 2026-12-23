import type { PaginationState } from '@/types';

export function Pagination({ pagination, onPage }: { pagination: PaginationState; onPage: (page: number) => void }) {
  return (
    <div className="pagination" aria-label="History pagination">
      <button className="btn btn-ghost" disabled={!pagination.hasPreviousPage} onClick={() => onPage(pagination.page - 1)}>← Previous</button>
      <span>Page {pagination.page} of {Math.max(pagination.totalPages, 1)} · {pagination.total} records</span>
      <button className="btn btn-ghost" disabled={!pagination.hasNextPage} onClick={() => onPage(pagination.page + 1)}>Next →</button>
    </div>
  );
}
