import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { localizedMetadata } from '@/i18n/seo'
import type { Metadata } from 'next'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import Container from '@/components/Container'
import { PUBLIC_EMAIL } from '@/lib/site'

type Props = {
  params: Promise<{ locale: string }>
}

// Same text styles as the privacy page
const pStyle: React.CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: '1.0625rem',
  lineHeight: 1.75,
  color: 'var(--color-ink)',
  margin: '0 0 1rem',
}

const sectionStyle: React.CSSProperties = { marginTop: '3rem' }

// Bold lead-in for the "label: text" lines
const Lead = ({ children }: { children: React.ReactNode }) => <strong style={{ fontWeight: 700 }}>{children}</strong>

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  return localizedMetadata(locale, '/legal', 'legal.meta')
}

export default async function LegalPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('legal')

  return (
    <>
      <Navbar />
      <main style={{ backgroundColor: 'var(--color-bg)', padding: '4.5rem 0 6rem' }}>
        <Container>
          <article style={{ maxWidth: '680px', margin: '0 auto' }}>
            <h1 style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 'clamp(2rem, 4vw, 2.75rem)',
              fontWeight: 700,
              lineHeight: 1.2,
              color: 'var(--color-ink)',
              margin: '0 0 0.75rem',
            }}>
              {t('title')}
            </h1>
            <p style={pStyle}>{t('tradeName')}</p>

            <section style={sectionStyle}>
              <p style={pStyle}>
                <Lead>{t('company.label')}:</Lead> {t('company.value')}
              </p>
              <p style={pStyle}>
                <Lead>{t('address.label')}:</Lead> {t('address.value')}
              </p>
              <p style={pStyle}>
                <Lead>{t('enterpriseNumber.label')}:</Lead> {t('enterpriseNumber.value')}
              </p>
              <p style={pStyle}>
                <Lead>{t('email.label')}:</Lead>{' '}
                <a href={`mailto:${PUBLIC_EMAIL}`} className="link-ink" style={{ textDecoration: 'underline' }}>
                  {PUBLIC_EMAIL}
                </a>
              </p>
            </section>
          </article>
        </Container>
      </main>
      <Footer />
    </>
  )
}
