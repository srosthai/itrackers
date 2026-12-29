import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { DashboardPreview } from '@/components/landing/DashboardPreview';
import { Icons, type IconName } from '@/components/ui/Icons';
import { ThemeButton } from '@/components/ui/PreferenceToggles';
import { getPublicStats } from '@/lib/public-stats';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';

// =====================================================
// LANDING PAGE
//
// Rendered on the server so search engines get the full
// page. Rebuilt hourly to refresh the user totals.
// =====================================================

export const revalidate = 3600;

export const metadata: Metadata = {
    alternates: { canonical: '/' },
};

const features: { icon: IconName; title: string; text: string; tone: string }[] = [
    { icon: 'ArrowDown', title: 'Track income', text: 'Record salary, sales and side work under your own categories.', tone: 'bg-brand/15 text-accent' },
    { icon: 'ArrowUp', title: 'Monitor expenses', text: 'Log spending in seconds and see which categories take the most.', tone: 'bg-danger/10 text-danger' },
    { icon: 'ChartBar', title: 'Read clear charts', text: 'Compare income with expenses by week, month or year.', tone: 'bg-info/10 text-info' },
    { icon: 'PaperClip', title: 'Keep receipts together', text: 'Attach several photos or PDFs to any transaction.', tone: 'bg-brand/15 text-accent' },
    { icon: 'Calendar', title: 'Find anything by date', text: 'Filter by date range, type or category, or search your notes.', tone: 'bg-info/10 text-info' },
    { icon: 'Home', title: 'Use it on any screen', text: 'Works in the browser on your phone or computer, in light or dark mode.', tone: 'bg-brand/15 text-accent' },
];

const steps = [
    { title: 'Create your account', text: 'Sign up with your email address or your Google account.' },
    { title: 'Add your transactions', text: 'Enter the amount, choose a category and attach the receipt.' },
    { title: 'See where money goes', text: 'Your dashboard updates with totals, trends and top categories.' },
];

const questions = [
    { question: 'Is I-Tracker free?', answer: 'Yes. You can create an account and track income and expenses for free, with no credit card.' },
    { question: 'Can other users see my transactions?', answer: 'No. Your transactions and files are only shown to you when you are signed in.' },
    { question: 'Does I-Tracker work in Khmer?', answer: 'Yes. After you sign in, you can switch between English and Khmer at any time.' },
    { question: 'Do I need to install an app?', answer: 'No. It runs in your browser. You can also add it to your phone’s home screen to open it like an app.' },
];

const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
        { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: SITE_NAME, description: SITE_DESCRIPTION, inLanguage: 'en' },
        { '@type': 'Organization', '@id': `${SITE_URL}/#organization`, name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/icon-512.png` },
        {
            '@type': 'WebApplication',
            name: SITE_NAME,
            url: SITE_URL,
            description: SITE_DESCRIPTION,
            applicationCategory: 'FinanceApplication',
            operatingSystem: 'Any',
            browserRequirements: 'Requires JavaScript',
            inLanguage: ['en', 'km'],
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            publisher: { '@id': `${SITE_URL}/#organization` },
        },
        {
            '@type': 'FAQPage',
            mainEntity: questions.map(({ question, answer }) => ({
                '@type': 'Question',
                name: question,
                acceptedAnswer: { '@type': 'Answer', text: answer },
            })),
        },
    ],
};

const formatCount = (count: number) => new Intl.NumberFormat('en-US').format(count);

export default async function HomePage() {
    const stats = await getPublicStats();
    const facts = [
        ...(stats ? [
            { value: formatCount(stats.users), label: stats.users === 1 ? 'Registered user' : 'Registered users' },
            { value: formatCount(stats.transactions), label: 'Transactions recorded' },
        ] : []),
        { value: '$0', label: 'Cost to use' },
        { value: '2', label: 'Languages: English and Khmer' },
    ];

    const primaryButton = 'inline-flex items-center justify-center gap-2 px-7 h-13 rounded-xl bg-brand hover:bg-brand-hover text-on-brand font-semibold transition-colors';

    return (
        <div className="min-h-dvh bg-page flex flex-col">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
            />

            <header className="sticky top-0 z-20 bg-page/90 backdrop-blur border-b border-line safe-area-top">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-18 flex items-center justify-between gap-3">
                    <Link href="/" className="shrink-0">
                        <Image src="/i-tracker.png" alt="I-Tracker" width={976} height={263} sizes="180px" className="h-8 sm:h-11 w-auto" priority />
                    </Link>
                    <nav aria-label="Page sections" className="hidden md:flex items-center gap-6 text-sm font-medium text-muted">
                        <a href="#features" className="hover:text-ink transition-colors">Features</a>
                        <a href="#how-it-works" className="hover:text-ink transition-colors">How it works</a>
                        <a href="#questions" className="hover:text-ink transition-colors">Questions</a>
                    </nav>
                    <div className="flex items-center gap-1 sm:gap-2">
                        <ThemeButton />
                        <Link href="/login" className="px-2 sm:px-3 py-2 text-sm font-medium text-soft hover:text-ink whitespace-nowrap transition-colors">Sign in</Link>
                        <Link href="/register" className="px-3 sm:px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-on-brand text-sm font-semibold whitespace-nowrap transition-colors">Get started</Link>
                    </div>
                </div>
            </header>

            <main className="flex-1">
                <section className="bg-gradient-to-b from-brand/10 to-transparent">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-16 sm:pb-24 text-center">
                        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-ink leading-tight text-balance">
                            Track your money, <span className="text-accent">build your future</span>
                        </h1>
                        <p className="mt-5 text-lg text-muted max-w-2xl mx-auto text-pretty">
                            I-Tracker is a free expense tracker and budget app. Record what you earn and spend, keep your receipts, and see where your money goes.
                        </p>
                        <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
                            <Link href="/register" className={primaryButton}>Start tracking free</Link>
                            <Link href="/login" className="inline-flex items-center justify-center px-7 h-13 rounded-xl border border-line-strong bg-card hover:bg-surface text-ink font-medium transition-colors">Sign in to dashboard</Link>
                        </div>
                        <div className="mt-12 sm:mt-16"><DashboardPreview /></div>
                    </div>
                </section>

                <section aria-label="I-Tracker in numbers" className="border-y border-line bg-card">
                    <dl className={`max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12 grid grid-cols-2 gap-8 text-center ${stats ? 'lg:grid-cols-4' : ''}`}>
                        {facts.map((fact) => (
                            <div key={fact.label} className="flex flex-col-reverse">
                                <dt className="mt-1 text-sm text-muted">{fact.label}</dt>
                                <dd className="text-3xl sm:text-4xl font-bold text-ink tabular-nums">{fact.value}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                <section id="features" className="scroll-mt-20 py-16 sm:py-24">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6">
                        <h2 className="text-3xl sm:text-4xl font-bold text-ink text-balance">Everything you need to manage money</h2>
                        <p className="mt-3 text-muted max-w-2xl">Simple tools for daily income and spending, without a spreadsheet.</p>
                        <ul className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                            {features.map((feature) => {
                                const Icon = Icons[feature.icon];
                                return (
                                    <li key={feature.title} className="p-6 rounded-2xl bg-card border border-line">
                                        <span className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${feature.tone}`}><Icon className="w-6 h-6" /></span>
                                        <h3 className="text-lg font-semibold text-ink">{feature.title}</h3>
                                        <p className="mt-1.5 text-muted">{feature.text}</p>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </section>

                <section id="how-it-works" className="scroll-mt-20 py-16 sm:py-24 bg-card border-y border-line">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6">
                        <h2 className="text-3xl sm:text-4xl font-bold text-ink">How it works</h2>
                        <ol className="mt-10 grid md:grid-cols-3 gap-8">
                            {steps.map((step, i) => (
                                <li key={step.title}>
                                    <span className="w-10 h-10 rounded-full bg-brand text-on-brand font-bold flex items-center justify-center" aria-hidden="true">{i + 1}</span>
                                    <h3 className="mt-4 text-lg font-semibold text-ink">{step.title}</h3>
                                    <p className="mt-1.5 text-muted">{step.text}</p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                <section id="questions" className="scroll-mt-20 py-16 sm:py-24">
                    <div className="max-w-3xl mx-auto px-4 sm:px-6">
                        <h2 className="text-3xl sm:text-4xl font-bold text-ink">Common questions</h2>
                        <div className="mt-8 divide-y divide-line border-y border-line">
                            {questions.map(({ question, answer }) => (
                                <details key={question} className="group">
                                    <summary className="flex items-center justify-between gap-4 py-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden font-semibold text-ink">
                                        {question}
                                        <Icons.ChevronDown className="w-4 h-4 shrink-0 text-subtle transition-transform group-open:rotate-180" />
                                    </summary>
                                    <p className="pb-5 text-muted">{answer}</p>
                                </details>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="pb-16 sm:pb-24 px-4 sm:px-6">
                    <div className="max-w-6xl mx-auto rounded-3xl bg-income-soft border border-line-strong px-6 py-12 sm:py-16 text-center">
                        <h2 className="text-3xl sm:text-4xl font-bold text-ink">Ready to take control?</h2>
                        <p className="mt-3 text-muted">Create an account and add your first transaction today.</p>
                        <Link href="/register" className={`${primaryButton} mt-8`}>
                            Create free account
                            <Icons.ArrowRight className="w-5 h-5" />
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="bg-card border-t border-line py-8 safe-area-bottom">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <Image src="/i-tracker.png" alt="I-Tracker" width={976} height={263} sizes="140px" className="h-8 w-auto" />
                    <p className="text-sm text-subtle">© {new Date().getFullYear()} I-Tracker. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
}
