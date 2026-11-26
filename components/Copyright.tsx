'use client'

import { useTranslations } from 'next-intl'

// Client-side so the year follows the visitor's clock instead of the build date
export default function Copyright() {
  const t = useTranslations('footer')
  return (
    <p style={{ margin: 0 }} suppressHydrationWarning>
      {t('copyright', { year: new Date().getFullYear() })}
    </p>
  )
}
