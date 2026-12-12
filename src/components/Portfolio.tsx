import Script from 'next/script'
import '../../portfolio/styles/base.css'
import '../../portfolio/styles/archive-ui.css'
import '../../portfolio/styles/orbit-styles.css'
import '../../portfolio/styles/orbit-dock.css'
import '../../portfolio/styles/orbit-rota.css'
import '../../portfolio/styles/film-world.css'
import '../../portfolio/styles/birth.css'
import '../../portfolio/styles/system.css'
import '../../portfolio/styles/universe.css'
import '../../portfolio/styles/detail-finish.css'
import '../../portfolio/styles/starlight.css'
import '../../portfolio/styles/media-fit.css'
import { IndexableSummary } from '@/components/IndexableSummary'
import {
  HomeStructuredData, ArtworkStructuredData, StartupStructuredData, ExperienceStructuredData, RotaStructuredData,
} from '@/components/StructuredData'
import { RotaSection } from '@/components/sections/RotaSection'
import type { Locale } from '@/lib/locale'
import pages from '../../portfolio/initial.json'
import '../../portfolio/styles/english.css'

const schemas = {
  home: HomeStructuredData,
  artwork: ArtworkStructuredData,
  startup: StartupStructuredData,
  experience: ExperienceStructuredData,
  rota: RotaStructuredData,
} as const

interface PortfolioProps {
  page: keyof typeof schemas
  locale: Locale
}

export function Portfolio({ page, locale }: PortfolioProps) {
  const Schema = schemas[page]
  // Both fragments come from the local portfolio templates at build time.
  const initial = pages[locale][page]
  const en = locale === 'en'
  return (
    <>
      <Schema />
      <IndexableSummary page={page} locale={locale} />
      <a href="#content" className="skip">{en ? 'Skip to content' : '本文へ'}</a>
      <header className="top">
        <div className="bar wrap" dangerouslySetInnerHTML={{ __html: initial.header }} />
      </header>
      {page === 'rota' ? (
        <main id="content" className="wrap" tabIndex={-1} data-portfolio={page}>
          <RotaSection locale={locale} />
        </main>
      ) : (
        <main id="content" className="wrap" tabIndex={-1} data-portfolio={page}
          dangerouslySetInnerHTML={{ __html: initial.content }} />
      )}
      <footer className="bottom wrap">
        <p>© 2026 Keigo Minamida</p><p>Created on the shoulders of history.</p>
      </footer>
      <dialog id="universe" aria-label={en ? 'Site map' : 'サイトマップ'} />
      <dialog id="reading" aria-labelledby="essay" />
      <dialog id="film" aria-labelledby="filmTitle" />
      <dialog id="light" aria-labelledby="photoTitle" />
      <aside id="rota" />
      <Script src={en ? '/portfolio/site.en.js' : '/portfolio/site.js'} strategy="afterInteractive" />
    </>
  )
}
