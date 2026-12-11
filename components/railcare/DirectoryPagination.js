import Link from 'next/link';

function buildHref(basePath, query, page) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query || {})) {
    if (value !== undefined && value !== null && String(value).length) {
      params.set(key, String(value));
    }
  }
  params.set('page', String(page));
  return `${basePath}?${params.toString()}`;
}

export default function DirectoryPagination({ basePath, query, page, limit, total }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;

  return (
    <nav className="rc-pagination" aria-label="Directory pages">
      {page > 1 ? (
        <Link href={buildHref(basePath, query, page - 1)}>Previous</Link>
      ) : (
        <span>Previous</span>
      )}
      <span>
        Page {page} of {pages} · {total} records
      </span>
      {page < pages ? (
        <Link href={buildHref(basePath, query, page + 1)}>Next</Link>
      ) : (
        <span>Next</span>
      )}
    </nav>
  );
}
