import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import PageShell from '@/components/PageShell';
import { getCurrentUser } from '@/lib/auth/session';
import { HEALTH_DISCLAIMER, getArticle, listArticles } from '@/lib/railcare/articles';
import { formatDate } from '@/lib/railcare/format';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = getArticle(slug);
  return {
    title: article ? article.title : 'Travel-health note',
    description: article?.summary,
  };
}

export default async function HealthArticlePage({ params }) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  let user = null;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }

  const others = listArticles().filter((entry) => entry.slug !== article.slug).slice(0, 3);

  return (
    <PageShell user={user}>
      <div className="site-page rc-page">
        <nav className="rc-breadcrumb" aria-label="Breadcrumb">
          <Link href="/railcare">
            <ArrowLeft size={13} aria-hidden="true" /> RailCare
          </Link>
          <span>/</span>
          <Link href="/railcare/health">Travel health</Link>
          <span>/</span>
          <span>{article.title}</span>
        </nav>

        <article className="rc-article">
          <header className="site-page-head rc-page-head">
            <span className="sr-label">
              Reviewed {formatDate(article.reviewedAt) || article.reviewedAt}
            </span>
            <h1>{article.title}</h1>
            <p>{article.summary}</p>
            <div className="rc-tags">
              {article.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          </header>

          <p className="rc-health-disclaimer" role="note">
            {HEALTH_DISCLAIMER}
          </p>

          <div className="rc-article-body">
            {article.sections.map((section) => (
              <section key={section.heading}>
                <h2>{section.heading}</h2>
                {section.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </section>
            ))}
          </div>

          <footer className="rc-article-foot">
            <span className="sr-label">Review note</span>
            <p>{article.reviewNote}</p>
            <p>
              Reviewed {formatDate(article.reviewedAt) || article.reviewedAt}. This page is
              plain information and is not personalised to your health.
            </p>
          </footer>
        </article>

        <section className="rc-prefs-help">
          <span className="sr-label">More travel-health notes</span>
          <div className="rc-article-links">
            {others.map((entry) => (
              <Link key={entry.slug} href={`/railcare/health/${entry.slug}`}>
                {entry.title}
              </Link>
            ))}
          </div>
          <div className="rc-error-actions">
            <Link className="rail-btn-secondary" href="/railcare/health">
              All travel-health notes
            </Link>
            <Link className="sr-textbtn" href="/railcare">
              Journey support
            </Link>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
