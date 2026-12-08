import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './StatusPage.module.css';

type StatusAction = { label: string; href: string } | { label: string; onClick: () => void };

type StatusPageProps = {
  code: string;
  title: string;
  description: string;
  action: StatusAction;
  secondaryAction?: { label: string; href: string };
  children?: ReactNode;
};

export function StatusPage({
  code,
  title,
  description,
  action,
  secondaryAction,
  children,
}: StatusPageProps) {
  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="status-title">
        <Link href="/" className={styles.brand} aria-label="LokaSponsor, kembali ke beranda">
          <Image src="/brand/logo-utama-horizontal.png" width={3000} height={402} alt="" priority />
        </Link>
        <p className={styles.code}>{code}</p>
        <h1 id="status-title" className={styles.title}>
          {title}
        </h1>
        <p className={styles.description}>{description}</p>
        {children}
        <div className={styles.actions}>
          {'href' in action ? (
            <Link href={action.href} className={styles.primaryAction}>
              {action.label}
            </Link>
          ) : (
            <button type="button" className={styles.primaryAction} onClick={action.onClick}>
              {action.label}
            </button>
          )}
          {secondaryAction && (
            <Link href={secondaryAction.href} className={styles.secondaryAction}>
              {secondaryAction.label}
            </Link>
          )}
        </div>
        <p className={styles.footer}>Sponsor lokal, deal nyata.</p>
      </section>
    </main>
  );
}
