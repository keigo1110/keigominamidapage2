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
import { profileFacts } from '@/data/profile'
import { RotaSection } from '@/components/sections/RotaSection'
import { portfolioContent } from '@/lib/portfolio'
import { localizedPath, type Locale } from '@/lib/locale'
import '../../portfolio/styles/english.css'

const tabs = {
  home: { ja: 'ホーム', en: 'Home', path: '/', Schema: HomeStructuredData },
  artwork: { ja: '制作', en: 'Artwork', path: '/artwork', Schema: ArtworkStructuredData },
  startup: { ja: 'スタートアップ', en: 'Startup', path: '/startup', Schema: StartupStructuredData },
  experience: { ja: '経歴', en: 'Experience', path: '/experience', Schema: ExperienceStructuredData },
} as const

interface PortfolioProps {
  page: keyof typeof tabs | 'rota'
  locale: Locale
}

// Render the same project records before the interactive scene loads.
function Overview({ page, locale }: { page: keyof typeof tabs; locale: Locale }) {
  const { works, record } = portfolioContent[locale]
  const en = locale === 'en'
  if (page === 'experience') {
    const groups = { Publications: '論文・学会発表', Awards: '受賞', Education: '学歴', Experience: '活動歴' }
    return <>{(Object.keys(groups) as Array<keyof typeof groups>).map(group => (
      <section key={group}>
        <h2>{en ? group : groups[group]}</h2>
        {record[group].map((item, i) => (
          <article key={i}>
            <h3>{item.url ? <a href={item.url}>{item.title}</a> : item.title}</h3>
            <p>{item.date} {item.sub}</p>
            {item.links?.map(link => <a key={link.url} href={link.url}>{link.name}</a>)}
          </article>
        ))}
      </section>
    ))}</>
  }
  const path = localizedPath(tabs[page].path, locale)
  if (page === 'startup') return (
    <section>
      <h2><a href="https://wakabar.net/">wakabar</a></h2>
      <p>{en ? 'Audio tours and safety alerts for cyclists.' : '自転車で街をめぐる人のための音声ツアーと安全支援。'}</p>
      <a href={path + '#tours'}>{en ? 'Self-guided audio tours' : '音声でめぐるセルフツアー'}</a>
      <a href={path + '#safety'}>{en ? 'Cycling safety' : '自転車の安全支援'}</a>
    </section>
  )
  const items = page === 'home' ? works.research : [...works.team, ...works.personal]
  return <>
    {page === 'home' && <p>{profileFacts.affiliation[locale]} {profileFacts.coreTheme[locale]}</p>}
    {items.map(item => (
      <article key={item.id}>
        <h2><a href={path + '#' + item.id}>{item.title}</a></h2>
        <p>{item.desc}</p>
        {item.links.map(link => <a key={link.url} href={link.url}>{link.name}</a>)}
      </article>
    ))}
  </>
}

export function Portfolio({ page, locale }: PortfolioProps) {
  const Schema = page === 'rota' ? RotaStructuredData : tabs[page].Schema
  const name = profileFacts.name[locale]
  const en = locale === 'en'
  return (
    <>
      <Schema />
      <IndexableSummary page={page} locale={locale} />
      <a href="#content" className="skip">{en ? 'Skip to content' : '本文へ'}</a>
      <header className="top">
        <div className="bar wrap">
          <a href={localizedPath('/', locale)} className="wordmark">{name}</a>
          <nav className="tabs" aria-label={en ? 'Main' : 'メイン'}>
            {Object.values(tabs).map(t => <a key={t.path} href={localizedPath(t.path, locale)}>{t[locale]}</a>)}
          </nav>
        </div>
      </header>
      <main id="content" className="wrap" tabIndex={-1} data-portfolio={page}>
        {page === 'rota' ? <RotaSection locale={locale} /> : <div className="portfolio-index">
          <h1>{page === 'home' ? name : tabs[page][locale]}</h1>
          {page === 'home' && !en && <p lang="en">{profileFacts.name.en}</p>}
          <Overview page={page} locale={locale} />
        </div>}
      </main>
      <footer className="bottom wrap" />
      <dialog id="universe" aria-label={en ? 'Site map' : 'サイトマップ'} />
      <dialog id="reading" aria-labelledby="essay" />
      <dialog id="film" aria-labelledby="filmTitle" />
      <dialog id="light" aria-labelledby="photoTitle" />
      <aside id="rota" />
      <Script src={en ? '/portfolio/site.en.js' : '/portfolio/site.js'} strategy="afterInteractive" />
    </>
  )
}
