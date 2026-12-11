import Link from 'next/link';
import { ArrowLeft, BookOpenCheck } from 'lucide-react';
import PageShell from '@/components/PageShell';
import { getCurrentUser } from '@/lib/auth/session';
import { HEALTH_DISCLAIMER, listArticles } from '@/lib/railcare/articles';
import { formatDate } from '@/lib/railcare/format';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Travel-health library',
  description:
    'Reviewed general travel-health information for rail passengers. Not medical advice.',
};

export default async function RailCareHealthPage() {
  let user = null;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }

  const articles = listArticles();

  return (
    <PageShell user={user}>
      <div className="site-page rc-page">
        <nav className="rc-breadcrumb" aria-label="Breadcrumb">
          <Link href="/railcare">
            <ArrowLeft size={13} aria-hidden="true" /> RailCare
          </Link>
          <span>/</span>
          <span>Travel health</span>
        </nav>

        <header className="site-page-head rc-page-head">
          <span className="sr-label">RailCare · reviewed information</span>
          <h1>Travel-health library</h1>
          <p>
            Short, plain-language notes on travelling well. Each article carries a review
            date. This is general information, not a diagnosis or a treatment plan.
          </p>
        </header>

        <p className="rc-health-disclaimer" role="note">
          {HEALTH_DISCLAIMER}
        </p>

        <section className="rc-health-grid" aria-label="Health articles">
          {articles.map((article) => (
            <article className="rc-health-card" key={article.slug}>
              <div className="rc-health-head">
                <BookOpenCheck size={16} aria-hidden="true" />
                <span className="sr-label">
                  Reviewed {formatDate(article.reviewedAt) || article.reviewedAt}
                </span>
              </div>
              <h2>
                <Link href={`/railcare/health/${article.slug}`}>{article.title}</Link>
              </h2>
              <p>{article.summary}</p>
              <div className="rc-tags">
                {article.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              <Link className="sr-textbtn" href={`/railcare/health/${article.slug}`}>
                Read the note
              </Link>
            </article>
          ))}
        </section>

        <section className="rc-prefs-help">
          <span className="sr-label">If this is urgent</span>
          <p>
            For an emergency, contact railway staff or emergency services — medical 108,
            national 112, RailMadad 139. RailCare does not assess symptoms or send help.
          </p>
          <div className="rc-error-actions">
            <Link className="rail-btn-secondary" href="/railcare">
              Back to journey support
            </Link>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
