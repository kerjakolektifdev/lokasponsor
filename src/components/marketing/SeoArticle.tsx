import Link from 'next/link';

type SeoSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

type SeoArticleProps = {
  eyebrow: string;
  title: string;
  intro: string;
  sections: SeoSection[];
  relatedLinks: Array<{ href: string; label: string }>;
};

export function SeoArticle({
  eyebrow,
  title,
  intro,
  sections,
  relatedLinks,
}: SeoArticleProps) {
  return (
    <div className="seo-page">
      <header className="seo-header">
        <Link href="/" className="seo-brand" aria-label="LokaSponsor - Beranda">
          <span className="seo-brand-mark">L</span>
          LokaSponsor
        </Link>
        <Link href="/register" className="seo-header-action">
          Mulai gratis
        </Link>
      </header>

      <main>
        <article className="seo-article">
          <p className="seo-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="seo-intro">{intro}</p>

          {sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.bullets ? (
                <ul>
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}

          <section className="seo-callout">
            <h2>Siapkan sponsorship secara lebih terstruktur</h2>
            <p>
              Gunakan LokaSponsor untuk menyusun proposal, mengelola daftar brand,
              mencatat pitch, dan memantau status kerja sama dalam satu workspace.
            </p>
            <Link href="/register" className="seo-primary-link">
              Coba LokaSponsor
            </Link>
          </section>

          <nav className="seo-related" aria-label="Artikel terkait">
            <h2>Baca juga</h2>
            <ul>
              {relatedLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </article>
      </main>

      <footer className="seo-footer">
        <span>© 2026 LokaSponsor</span>
        <nav aria-label="Kebijakan">
          <Link href="/privacy">Privasi</Link>
          <Link href="/terms">Ketentuan</Link>
        </nav>
      </footer>
    </div>
  );
}
