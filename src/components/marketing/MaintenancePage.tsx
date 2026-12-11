import Link from 'next/link';
import styles from './MaintenancePage.module.css';

export function MaintenancePage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand} aria-label="LokaSponsor">
          <span className={styles.brandmark}>L</span>
          <span>LokaSponsor</span>
        </Link>
        <span className={styles.label}>SEDANG DIPERSIAPKAN</span>
      </header>

      <section className={styles.content} aria-labelledby="maintenance-title">
        <div className={styles.orbit} aria-hidden="true">
          <span className={styles.orbitDot} />
          <span className={styles.orbitCore}>L</span>
        </div>
        <p className={styles.eyebrow}>SEGERA KEMBALI</p>
        <h1 id="maintenance-title">
          Kami sedang menyiapkan
          <span> sesuatu yang lebih baik.</span>
        </h1>
        <p className={styles.description}>
          LokaSponsor sedang dalam pemeliharaan sementara. Kami akan segera kembali membantu peluang
          sponsorship jadi lebih terarah.
        </p>
        <div className={styles.status}>
          <span className={styles.statusDot} />
          Tim kami sedang melakukan pembaruan
        </div>
      </section>

      <footer className={styles.footer}>
        <span>© {new Date().getFullYear()} LokaSponsor</span>
        <Link href="/login?next=%2Fdashboard" className={styles.accessLink}>
          Akses tim
        </Link>
      </footer>
    </main>
  );
}
