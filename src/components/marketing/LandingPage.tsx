'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  BarChart3,
  Building2,
  CalendarDays,
  ChevronDown,
  FileText,
  Handshake,
  Menu,
  MessageSquare,
  Send,
  Sparkles,
  Target,
  Users,
  X,
} from 'lucide-react';
import styles from './LandingPage.module.css';

const features = [
  {
    title: 'AI Pitch Generator',
    description:
      'Buat draft email, pesan WhatsApp, dan pendekatan sponsor yang disesuaikan dengan karakter event serta brand tujuan.',
    icon: Sparkles,
    href: '#how',
  },
  {
    title: 'Sponsor Match',
    description:
      'Temukan kandidat sponsor berdasarkan kategori event, target audiens, kebutuhan dukungan, dan relevansi brand.',
    icon: Target,
    href: '#categories',
  },
  {
    title: 'Outreach Tracker',
    description:
      'Kelola tahapan prospek, kontak, negosiasi, hingga konfirmasi agar tindak lanjut tidak terlewat.',
    icon: BarChart3,
    href: '#how',
  },
  {
    title: 'Proposal Studio',
    description:
      'Susun proposal sponsorship dengan profil event, tujuan, benefit, paket penawaran, dan kebutuhan pendanaan.',
    icon: FileText,
    href: '#how',
  },
  {
    title: 'Brand Directory',
    description:
      'Jelajahi direktori brand menurut kategori industri untuk membangun shortlist prospek yang lebih fokus.',
    icon: Building2,
    href: '#categories',
  },
  {
    title: 'Partnership Analytics',
    description:
      'Pantau pipeline, target pendanaan, nilai paket, progres follow-up, dan status kerja sama dalam satu ringkasan.',
    icon: BarChart3,
    href: '#resources',
  },
];

const steps = [
  [
    '01',
    'Set up your event',
    'Masukkan profil event, kategori, lokasi, tanggal, target audiens, dan kebutuhan sponsorship.',
  ],
  [
    '02',
    'Discover sponsors',
    'Jelajahi direktori dan susun shortlist brand yang relevan dengan karakter event.',
  ],
  [
    '03',
    'Create your pitch',
    'Siapkan pitch, paket sponsorship, budget, dan proposal yang profesional.',
  ],
  [
    '04',
    'Manage & measure',
    'Catat komunikasi, follow-up, status prospek, dan evaluasi progres kerja sama.',
  ],
];

const categories = [
  {
    id: 'music',
    label: 'Music & Festival',
    audience: 'Entertainment',
    sponsorTypes: 'Beverage, lifestyle, media, ticketing.',
  },
  {
    id: 'sports',
    label: 'Sports & Fitness',
    audience: 'Active lifestyle',
    sponsorTypes: 'Sportswear, nutrition, hydration, wellness.',
  },
  {
    id: 'education',
    label: 'Education',
    audience: 'Students',
    sponsorTypes: 'Learning platform, stationery, finance, career.',
  },
  {
    id: 'technology',
    label: 'Technology',
    audience: 'Digital community',
    sponsorTypes: 'Software, devices, cloud, digital services.',
  },
  {
    id: 'community',
    label: 'Community',
    audience: 'Local network',
    sponsorTypes: 'Local business, retail, food, public services.',
  },
  {
    id: 'music',
    label: 'Arts & Culture',
    audience: 'Creative',
    sponsorTypes: 'Creative tools, fashion, media, hospitality.',
  },
  {
    id: 'sports',
    label: 'Running Event',
    audience: 'Sport enthusiasts',
    sponsorTypes: 'Athletic apparel, hydration, health services.',
  },
  {
    id: 'education',
    label: 'Innovation Forum',
    audience: 'Professionals',
    sponsorTypes: 'Enterprise technology, banking, consulting.',
  },
];

const categoryFilters = [
  { id: 'all', label: 'All categories' },
  { id: 'music', label: 'Music & Festival' },
  { id: 'sports', label: 'Sports' },
  { id: 'education', label: 'Education' },
  { id: 'technology', label: 'Technology' },
  { id: 'community', label: 'Community' },
];

const faqs = [
  [
    'What is LokaSponsor?',
    'LokaSponsor membantu penyelenggara event menemukan calon partner, membuat materi pendekatan, dan mengelola proses kerja sama.',
  ],
  [
    'Who can use LokaSponsor?',
    'Organizer event, komunitas, organisasi kampus, festival, dan tim yang membutuhkan proses pencarian sponsor lebih terstruktur.',
  ],
  [
    'Does Sponsor Match guarantee a sponsor?',
    'Tidak. Rekomendasi hanya membantu menyusun kandidat berdasarkan relevansi. Keputusan sponsorship tetap berada pada brand dan perlu diverifikasi langsung.',
  ],
  [
    'Can I customize my sponsorship proposal?',
    'Ya. Informasi event, benefit, paket, dan kebutuhan dukungan dapat disesuaikan sebelum dokumen dibagikan.',
  ],
  [
    'Are the prices final?',
    'Tidak. Harga pada halaman ini merupakan contoh untuk demonstrasi. Paket dan billing aktif dapat dilihat setelah masuk ke aplikasi.',
  ],
  [
    'Is the website connected to a live sponsor database?',
    'Halaman ini tidak mengklaim daftar sponsor pada kartu contoh sebagai mitra resmi. Data dan rekomendasi aktual mengikuti fitur di workspace.',
  ],
];

const resources = [
  {
    icon: CalendarDays,
    title: 'My Events',
    description: 'Kelola beberapa event, detail kegiatan, dan kebutuhan partner.',
  },
  {
    icon: CalendarDays,
    title: 'Follow-up Calendar',
    description: 'Atur jadwal komunikasi, tenggat, dan agenda tim.',
  },
  {
    icon: Users,
    title: 'Task Manager',
    description: 'Bagikan tanggung jawab, PIC, dan status pekerjaan.',
  },
  {
    icon: MessageSquare,
    title: 'Contact CRM',
    description: 'Rapikan informasi brand, PIC, kontak, dan riwayat catatan.',
  },
  {
    icon: BarChart3,
    title: 'Budget Planner',
    description: 'Hitung estimasi biaya, target dana, dan realisasi dukungan.',
  },
  {
    icon: Handshake,
    title: 'Analytics',
    description: 'Lihat progres pipeline dan ringkasan performa event.',
  },
];

const footerLinks: { heading: string; links: [string, string][] }[] = [
  {
    heading: 'Product',
    links: [
      ['Features', '#product'],
      ['Workspace', '#workspace'],
      ['How it works', '#how'],
      ['Pricing', '#pricing'],
    ],
  },
  {
    heading: 'Explore',
    links: [
      ['Cara membuat proposal', '/cara-membuat-proposal-sponsorship'],
      ['Template proposal', '/template-proposal-sponsorship'],
      ['Cari brand sponsor', '/cara-mencari-brand-sponsor'],
    ],
  },
  {
    heading: 'Company',
    links: [
      ['Tentang LokaSponsor', '/tentang-lokasponsor'],
      ['FAQ', '/faq'],
      ['Media kit sponsorship', '/media-kit-sponsorship'],
    ],
  },
];

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setHydrated(true);

    const pageClass = styles.page;
    const revealClass = styles.reveal;
    const visibleClass = styles.visible;
    const revealReadyClass = styles.revealReady;
    if (!pageClass || !revealClass || !visibleClass || !revealReadyClass) return;

    const page = document.querySelector<HTMLElement>(`.${pageClass}`);
    if (!page) return;
    page.classList.add(revealReadyClass);

    const elements = Array.from(page.querySelectorAll<HTMLElement>(`.${revealClass}`));
    if (!('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add(visibleClass));
      return () => page.classList.remove(revealReadyClass);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add(visibleClass);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    elements.forEach((element) => observer.observe(element));
    return () => {
      observer.disconnect();
      page.classList.remove(revealReadyClass);
    };
  }, []);

  async function submitInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setSubmitting(true);
    try {
      const response = await fetch('/api/public/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: String(values.get('name') ?? ''),
          email: String(values.get('email') ?? ''),
          category: String(values.get('category') ?? ''),
          message: String(values.get('message') ?? ''),
          website: String(values.get('website') ?? ''),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(result?.error?.message ?? 'Inquiry belum dapat dikirim.');
      }
      form.reset();
      setToast('Inquiry berhasil dikirim. Tim kami akan menghubungi kamu.');
    } catch (error) {
      setToast(
        error instanceof Error
          ? `Inquiry gagal dikirim: ${error.message}`
          : 'Inquiry belum dapat dikirim.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page} id="home">
      <div className={styles.topnote}>
        ✨ LokaSponsor — one workspace for smarter event partnerships
      </div>
      <header className={styles.header}>
        <div className={`${styles.container} ${styles.nav}`}>
          <a href="#home" className={styles.logo} aria-label="LokaSponsor, kembali ke atas">
            <Image
              src="/brand/logo-utama-horizontal.png"
              width={3000}
              height={402}
              alt="LokaSponsor"
              className={styles.logoImage}
              priority
            />
          </a>
          <nav
            id="landing-nav"
            className={`${styles.navLinks} ${menuOpen ? styles.navOpen : ''}`}
            aria-label="Navigasi landing page"
          >
            {[
              ['Product', '#product'],
              ['How it works', '#how'],
              ['Categories', '#categories'],
              ['Pricing', '#pricing'],
              ['Resources', '#resources'],
              ['FAQ', '#faq'],
            ].map(([label, href]) => (
              <a href={href} key={href} onClick={() => setMenuOpen(false)}>
                {label}
              </a>
            ))}
          </nav>
          <div className={styles.navActions}>
            <a
              className={`${styles.button} ${styles.buttonLight} ${styles.talkLink}`}
              href="#contact"
            >
              Talk to us
            </a>
            <Link className={styles.button} href="/login">
              Get started <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <button
              className={styles.menuButton}
              type="button"
              disabled={!hydrated}
              aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
              aria-controls="landing-nav"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <section className={styles.hero}>
        <span className={`${styles.envelope} ${styles.envelopeOne}`} aria-hidden="true" />
        <span className={`${styles.envelope} ${styles.envelopeTwo}`} aria-hidden="true" />
        <div className={`${styles.container} ${styles.heroInner}`}>
          <div className={styles.heroPill}>
            <Sparkles size={14} /> THE SMARTER WAY TO FIND SPONSORS
          </div>
          <h1>
            Great events.
            <br />
            <span>Better sponsors.</span>
          </h1>
          <p>
            Temukan partner yang tepat, bangun pitch yang meyakinkan, dan kelola seluruh proses
            sponsorship event dalam satu workspace yang lebih terstruktur.
          </p>
          <div className={styles.heroActions}>
            <Link className={`${styles.button} ${styles.buttonInk}`} href="/login">
              Get started <ArrowRight size={15} />
            </Link>
            <a className={`${styles.button} ${styles.buttonLight}`} href="#product">
              Explore tools <ChevronDown size={15} />
            </a>
          </div>
          <div className={styles.micro}>
            Built for event organizers · Communities · Campus teams
          </div>
        </div>
      </section>

      <div className={styles.trust}>
        <div className={`${styles.container} ${styles.trustRow}`}>
          <span>MADE FOR EVERY KIND OF EVENT</span>
          {['COMMUNITY', 'FESTIVAL', 'CAMPUS', 'CREATIVE', 'SPORTS'].map((item) => (
            <b key={item}>{item}</b>
          ))}
        </div>
      </div>

      <section className={styles.features} id="product">
        <div className={styles.container}>
          <div className={`${styles.sectionHead} ${styles.reveal}`}>
            <div className={styles.eyebrow}>Everything in one place</div>
            <h2>
              Tools that move your
              <br />
              partnership forward.
            </h2>
            <p>
              Mulai dari mencari brand yang relevan sampai mengelola komunikasi dan proposal, semua
              kebutuhan sponsorship dirancang dalam satu alur kerja.
            </p>
          </div>
          <div className={styles.featureGrid}>
            {features.map(({ title, description, icon: Icon, href }) => (
              <article className={`${styles.feature} ${styles.reveal}`} key={title}>
                <div className={styles.icon}>
                  <Icon size={20} />
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
                <a className={styles.more} href={href}>
                  Explore feature <ArrowRight size={13} />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="workspace">
        <div className={`${styles.container} ${styles.split}`}>
          <div className={`${styles.copy} ${styles.reveal}`}>
            <div className={styles.eyebrow}>One organized workspace</div>
            <h2>Keep every event detail connected.</h2>
            <p>
              Jangan biarkan detail event, daftar sponsor, kontak, dan dokumen tersebar di banyak
              tempat. LokaSponsor membantu tim bekerja dengan konteks yang lebih konsisten.
            </p>
            <div className={styles.checklist}>
              {[
                [
                  'Event management',
                  'Atur tanggal, lokasi, kategori, target peserta, dan kebutuhan event.',
                ],
                [
                  'Package & budget planner',
                  'Rancang tier sponsorship, benefit, biaya, dan target pendanaan.',
                ],
                [
                  'Contact CRM & task manager',
                  'Simpan PIC, catatan komunikasi, penanggung jawab, dan deadline.',
                ],
                ['Saved document library', 'Temukan kembali pitch dan proposal yang sudah dibuat.'],
              ].map(([title, description]) => (
                <div className={styles.check} key={title}>
                  <span aria-hidden="true">✓</span>
                  <p>
                    <b>{title}</b>
                    <br />
                    {description}
                  </p>
                </div>
              ))}
            </div>
            <Link className={styles.button} href="/register">
              Explore LokaSponsor <ArrowRight size={15} />
            </Link>
          </div>
          <div
            className={`${styles.visual} ${styles.reveal}`}
            aria-label="Ilustrasi workspace LokaSponsor"
          >
            <div className={styles.mockWindow}>
              <div className={styles.mockTop}>
                <i />
                <i />
                <i />
                <span>LOKASPONSOR WORKSPACE</span>
              </div>
              <div className={styles.mockBody}>
                <div className={styles.mockTitle}>Your workspace.</div>
                <div className={styles.mockStats}>
                  {[
                    ['Events', '08'],
                    ['Saved items', '24'],
                    ['Prospects', '36'],
                  ].map(([label, value]) => (
                    <div className={styles.mockStat} key={label}>
                      <small>{label}</small>
                      <b>{value}</b>
                    </div>
                  ))}
                </div>
                <div className={styles.mockBanner}>
                  <b>Turn connections into partnerships.</b>
                  <p>Plan your event, discover sponsors, create proposals and track progress.</p>
                </div>
                <div className={styles.mockRow} />
                <div className={styles.mockRow} />
                <div className={styles.mockRow} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.features} id="how">
        <div className={styles.container}>
          <div className={`${styles.sectionHead} ${styles.reveal}`}>
            <div className={styles.eyebrow}>Simple workflow</div>
            <h2>
              From event idea to
              <br />
              stronger partnerships.
            </h2>
            <p>
              Alur yang jelas membantu tim fokus pada hal penting: menemukan partner yang tepat dan
              membangun penawaran bernilai.
            </p>
          </div>
          <div className={styles.stepGrid}>
            {steps.map(([number, title, description]) => (
              <article className={`${styles.step} ${styles.reveal}`} key={number}>
                <span className={styles.stepNumber}>{number}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="categories">
        <div className={styles.container}>
          <div className={`${styles.sectionHead} ${styles.reveal}`}>
            <div className={styles.eyebrow}>Find your category</div>
            <h2>
              What kind of event
              <br />
              are you building?
            </h2>
            <p>Setiap kategori punya karakter audiens dan peluang kolaborasi yang berbeda.</p>
          </div>
          <div className={styles.categories} aria-label="Filter kategori event">
            {categoryFilters.map(({ id, label }) => (
              <button
                className={`${styles.chip} ${activeCategory === id ? styles.chipActive : ''}`}
                type="button"
                key={id}
                aria-pressed={activeCategory === id}
                onClick={() => setActiveCategory(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className={styles.sponsorGrid}>
            {categories
              .filter((category) => activeCategory === 'all' || category.id === activeCategory)
              .map((category, index) => (
                <article
                  className={`${styles.sponsor} ${styles.reveal}`}
                  key={`${category.label}-${index}`}
                >
                  <span className={styles.sponsorLogo}>{category.label.charAt(0)}</span>
                  <b>{category.label}</b>
                  <small>Audience · {category.audience}</small>
                  <p>Contoh kategori sponsor: {category.sponsorTypes}</p>
                </article>
              ))}
          </div>
          <p className={styles.disclaimer}>
            Kategori di atas merupakan contoh area pencarian, bukan daftar sponsor atau klaim
            kemitraan resmi.
          </p>
        </div>
      </section>

      <section className={styles.features} id="resources">
        <div className={styles.container}>
          <div className={`${styles.sectionHead} ${styles.reveal}`}>
            <div className={styles.eyebrow}>Built for the whole team</div>
            <h2>More than a pitch generator.</h2>
            <p>Perangkat pendukung untuk menjaga seluruh proses sponsorship tetap terorganisir.</p>
          </div>
          <div className={styles.featureGrid}>
            {resources.map(({ icon: Icon, title, description }) => (
              <article className={`${styles.feature} ${styles.reveal}`} key={title}>
                <div className={styles.icon}>
                  <Icon size={20} />
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.pricing} id="pricing">
        <div className={styles.container}>
          <div className={`${styles.sectionHead} ${styles.reveal}`}>
            <div className={styles.eyebrow}>Simple pricing</div>
            <h2>
              Choose a plan that
              <br />
              fits your workflow.
            </h2>
            <p>
              Harga contoh untuk kebutuhan demo dan presentasi. Paket aktif dapat dilihat di halaman
              billing.
            </p>
          </div>
          <div className={styles.priceGrid}>
            {[
              {
                name: 'Local Workspace',
                description: 'Untuk organizer yang baru mulai menata sponsorship.',
                price: 'Rp0',
                period: '/ selamanya',
                benefits: [
                  'Single local workspace',
                  'Basic event management',
                  'Pitch & proposal templates',
                  'Basic sponsor directory',
                  'Local data storage',
                ],
              },
              {
                name: 'Team',
                description: 'Untuk tim event yang membutuhkan alur kerja lebih terstruktur.',
                price: 'Rp149K',
                period: '/ bulan · contoh',
                benefits: [
                  'Multiple event workspaces',
                  'Sponsor matching tools',
                  'Pitch & proposal studio',
                  'Outreach tracker & CRM',
                  'Budget & analytics',
                  'Team workflow concept',
                ],
                popular: true,
              },
              {
                name: 'Pro AI',
                description: 'Untuk tim yang ingin mengembangkan proses berbantuan AI.',
                price: 'Rp399K',
                period: '/ bulan · contoh',
                benefits: [
                  'Everything in Team',
                  'AI-assisted pitch drafting',
                  'Advanced proposal workflow',
                  'Expanded analytics concept',
                  'Priority support concept',
                ],
              },
            ].map((plan) => (
              <article
                className={`${styles.priceCard} ${plan.popular ? styles.popular : ''} ${styles.reveal}`}
                key={plan.name}
              >
                {plan.popular && <span className={styles.popularTag}>POPULAR</span>}
                <h3>{plan.name}</h3>
                <p>{plan.description}</p>
                <div className={styles.price}>
                  {plan.price} <small>{plan.period}</small>
                </div>
                <ul>
                  {plan.benefits.map((benefit) => (
                    <li key={benefit}>{benefit}</li>
                  ))}
                </ul>
                <Link
                  className={`${styles.button} ${plan.popular ? '' : styles.buttonLight}`}
                  href="/register"
                >
                  Pilih paket
                </Link>
              </article>
            ))}
          </div>
          <p className={styles.priceNote}>
            Harga dan fitur paket di halaman ini adalah contoh untuk demonstrasi, bukan penawaran
            komersial aktif.
          </p>
        </div>
      </section>

      <section id="faq">
        <div className={styles.container}>
          <div className={`${styles.sectionHead} ${styles.reveal}`}>
            <div className={styles.eyebrow}>Frequently asked questions</div>
            <h2>Questions? We&apos;ve got you.</h2>
            <p>Informasi singkat tentang cara kerja dan ruang lingkup LokaSponsor.</p>
          </div>
          <div className={styles.faqList}>
            {faqs.map(([question, answer], index) => (
              <article className={styles.faq} key={question}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={openFaq === index}
                    aria-controls={`landing-faq-${index}`}
                    onClick={() => setOpenFaq((current) => (current === index ? null : index))}
                  >
                    {question}
                    <span aria-hidden="true">{openFaq === index ? '−' : '+'}</span>
                  </button>
                </h3>
                <div
                  className={styles.faqContent}
                  id={`landing-faq-${index}`}
                  hidden={openFaq !== index}
                >
                  {answer}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.contact} id="contact">
        <div className={`${styles.container} ${styles.contactGrid}`}>
          <div className={`${styles.contactInfo} ${styles.reveal}`}>
            <div className={styles.eyebrow}>Let&apos;s connect</div>
            <h2>Make your next event sponsor-ready.</h2>
            <p>
              Ceritakan event dan kebutuhan partnership kamu. Tim dapat menindaklanjuti detail
              kebutuhan dan demo produk.
            </p>
            <div className={styles.checklist}>
              <div className={styles.check}>
                <span aria-hidden="true">✉</span>
                <p>
                  <b>Partnership inquiry</b>
                  <br />
                  Diskusikan kebutuhan sponsorship event.
                </p>
              </div>
              <div className={styles.check}>
                <span aria-hidden="true">✦</span>
                <p>
                  <b>Product walkthrough</b>
                  <br />
                  Kenali alur dan tools LokaSponsor.
                </p>
              </div>
            </div>
          </div>
          <form
            className={`${styles.contactForm} ${styles.reveal}`}
            onSubmit={(event) => void submitInquiry(event)}
          >
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{ position: 'absolute', left: '-10000px' }}
            />
            <div className={styles.field}>
              <label htmlFor="inquiry-name">Full name</label>
              <input
                id="inquiry-name"
                name="name"
                autoComplete="name"
                required
                placeholder="Your name"
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="inquiry-email">Email address</label>
              <input
                id="inquiry-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="name@email.com"
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="inquiry-category">Event category</label>
              <select id="inquiry-category" name="category">
                <option>Music & Festival</option>
                <option>Sports</option>
                <option>Education</option>
                <option>Technology</option>
                <option>Community</option>
                <option>Other</option>
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="inquiry-message">Tell us about your event</label>
              <textarea
                id="inquiry-message"
                name="message"
                required
                placeholder="Event name, date, audience, and what kind of support you need..."
              />
            </div>
            <button className={styles.button} type="submit" disabled={submitting}>
              <Send size={15} /> {submitting ? 'Mengirim...' : 'Send inquiry'}
            </button>
            <p className={styles.formNote}>
              Dengan mengirim form ini, kamu setuju data inquiry diproses untuk tindak lanjut.
            </p>
          </form>
        </div>
      </section>

      <section className={styles.cta}>
        <div className={`${styles.container} ${styles.reveal}`}>
          <h2>Ready to build better partnerships?</h2>
          <p>
            Make every connection count. Mulai susun proses sponsorship event kamu dengan lebih
            terarah.
          </p>
          <Link className={`${styles.button} ${styles.buttonInk}`} href="/login">
            Get started with LokaSponsor <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerGrid}>
            <div className={styles.footerBrand}>
              <a href="#home" className={styles.logo}>
                <Image
                  src="/brand/logo-utama-horizontal.png"
                  width={3000}
                  height={402}
                  alt="LokaSponsor"
                  className={styles.logoImage}
                />
              </a>
              <p>
                Great events. Better sponsors. Cara yang lebih terarah untuk menemukan, membuat, dan
                mengelola partnership event.
              </p>
              <span className={styles.developer}>Development by KerjaKolektif</span>
            </div>
            {footerLinks.map(({ heading, links }) => (
              <div className={styles.footerColumn} key={heading}>
                <b>{heading}</b>
                {links.map(([label, href]) => (
                  <a href={href} key={label}>
                    {label}
                  </a>
                ))}
              </div>
            ))}
          </div>
          <div className={styles.footerBottom}>
            <span>© {new Date().getFullYear()} LokaSponsor. All rights reserved.</span>
            <span>Designed &amp; developed by KerjaKolektif</span>
          </div>
        </div>
      </footer>

      <div
        className={`${styles.toast} ${toast ? styles.toastVisible : ''}`}
        role="status"
        aria-live="polite"
      >
        {toast}
      </div>
    </main>
  );
}
