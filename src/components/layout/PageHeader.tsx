import Link from 'next/link';

type PageHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
  action?: string;
  href?: string;
};

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  href = '/proposals/new',
}: PageHeaderProps) {
  return (
    <header className="page-header">
      <div className="page-header-copy">
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="h1">{title}</h1>
        <p className="sub">{description}</p>
      </div>
      {action && (
        <Link className="btn" href={href}>
          ＋ {action}
        </Link>
      )}
    </header>
  );
}
