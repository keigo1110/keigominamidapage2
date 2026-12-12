import type { Metadata } from 'next'
import type { Locale } from '@/lib/locale'
import { localizedPath } from '@/lib/locale'
import { profileFacts } from '@/data/profile'
import { SITE_URL } from '@/data/site'

type PageKey = 'home' | 'artwork' | 'startup' | 'experience' | 'rota'

export const homePageCopy = {
  en: {
    title: profileFacts.name.en,
    description:
      'Keigo Minamida (南田桂吾) researches humanoid teleoperation, 3D reconstruction and human augmentation at the University of Tokyo. He creates interactive art with 4ZIGEN and develops the cycling app wakabar.',
  },
  ja: {
    title: profileFacts.name.ja,
    description:
      '南田桂吾（Keigo Minamida）は東京大学大学院でヒューマノイドの遠隔操作、3次元再構成、人間拡張を研究しています。4ZIGENでの作品制作やサイクリングアプリ「wakabar」の開発にも取り組んでいます。',
  },
} as const

const pages = {
  home: { path: '/', ...homePageCopy },
  artwork: {
    path: '/artwork',
    en: {
      title: 'Artwork',
      description:
        'Team and personal creative projects by Keigo Minamida: 4ZIGEN interactive art (GUGEN2024 Grand Prize), installations, and personal works. Interactive art and digital media.',
    },
    ja: {
      title: '制作',
      description:
        '南田桂吾と4ZIGENのインタラクティブ作品（Geocussion、Protophysica など）と個人制作。GUGEN2024 大賞・ほしいね賞。',
    },
  },
  startup: {
    path: '/startup',
    en: {
      title: 'Startup',
      description:
        'wakabar by Keigo Minamida: discover local stories through self-guided cycling tours and location-based audio guides, supported by our work on cycling safety. Available in your browser, on iOS and on Android.',
    },
    ja: {
      title: 'スタートアップ',
      description:
        'wakabarは南田桂吾が取り組むスタートアップ。自転車と音声ガイドで街の物語をめぐるセルフツアーと、危険地点の地図・音声警告による安全への取り組みを紹介。Web・iOS・Androidで公開。',
    },
  },
  experience: {
    path: '/experience',
    en: {
      title: 'Experience',
      description:
        'Keigo Minamida: publications (UIST Adjunct 2026, Spatial Media Conference 2026, Augmented Humans 2026, SIGGRAPH Asia 2024), awards (GUGEN2024), education (University of Tokyo, Ishiguro Laboratory, prior Rekimoto Lab work), and professional experience.',
    },
    ja: {
      title: '経歴',
      description:
        '南田桂吾の論文、受賞、学歴、経歴。UIST Adjunct 2026、空間メディアコンファレンス2026、Augmented Humans 2026、SIGGRAPH Asia 2024。',
    },
  },
  rota: {
    path: '/rota',
    en: {
      title: 'ROTA',
      description:
        'ROTA is a computational wizard by Keigo Minamida. The name comes from the Latin rotare — to rotate.',
    },
    ja: {
      title: 'ROTA',
      description:
        'ROTAは南田桂吾のオリジナルキャラクター、計算機魔法使い。名前はラテン語の rotare（回る）に由来する。',
    },
  },
} as const satisfies Record<PageKey, { path: string; en: { title: string; description: string }; ja: { title: string; description: string } }>

function descriptionsFor(locale: Locale) {
  return Object.fromEntries(Object.entries(pages).map(([page, entry]) => [page, entry[locale].description])) as Record<PageKey, string>
}

// Keep descriptions in sync when the gallery changes tabs without reloading.
export const pageDescriptions = { ja: descriptionsFor('ja'), en: descriptionsFor('en') }

function absolute(path: string) {
  return path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`
}

export function pageMetadata(page: PageKey, locale: Locale): Metadata {
  const entry = pages[page]
  const copy = entry[locale]
  const canonical = localizedPath(entry.path, locale)
  const enPath = entry.path
  const jaPath = localizedPath(entry.path, 'ja')
  // The home title is already the full name. Bypass the layout's suffix.
  const title = page === 'home' ? { absolute: copy.title } : copy.title
  const image = page === 'rota'
    ? [{ url: '/images/rota/portrait.png', width: 960, height: 960, alt: locale === 'ja' ? '計算機魔法使い ROTA' : 'ROTA, computational wizard' }]
    : [{ url: '/opengraph-image', width: 1200, height: 630, alt: profileFacts.name.en }]

  return {
    title,
    description: copy.description,
    ...(page === 'rota'
      ? {
          keywords: ['ROTA', '計算機魔法使い', 'computational wizard', 'Keigo Minamida', '南田桂吾', 'LINE stamp', 'LINEスタンプ'],
        }
      : {}),
    alternates: {
      canonical,
      languages: {
        en: enPath,
        ja: jaPath,
        'x-default': enPath,
      },
    },
    openGraph: {
      title: copy.title,
      description: copy.description,
      url: absolute(canonical),
      siteName: profileFacts.name[locale],
      locale: locale === 'ja' ? 'ja_JP' : 'en_US',
      alternateLocale: locale === 'ja' ? ['en_US'] : ['ja_JP'],
      type: 'website',
      images: image,
    },
    twitter: {
      card: page === 'rota' ? 'summary' : 'summary_large_image',
      title: copy.title,
      description: copy.description,
      images: image,
    },
    robots: { index: true, follow: true },
  }
}
