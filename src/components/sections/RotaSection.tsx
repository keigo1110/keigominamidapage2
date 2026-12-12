import Image from 'next/image'
import type { Locale } from '@/lib/locale'
import { ROTA_CHARACTER_IMAGE, rotaLineStampPreviews, rotaLineStampUrls, rotaProfile } from '@/data/rota'
import '../../../portfolio/styles/rota-profile.css'

export function RotaSection({ locale }: { locale: Locale }) {
  const { name, eyebrow, badge, lead, story, traits, askHint, lineStamp } = rotaProfile
  return (
    <article className="rota-profile">
      <div className="rota-bio">
        <div className="rota-portrait">
          <Image src={ROTA_CHARACTER_IMAGE} width={960} height={960} alt={name} priority sizes="(max-width: 730px) 55vw, 400px" />
        </div>
        <div>
          <span>{eyebrow[locale]}</span>
          <h1>{name}</h1>
          <small>{badge[locale]}</small>
          <p>{lead[locale]}</p>
          <p>{story[locale]}</p>
        </div>
      </div>
      <div className="rota-traits">
        {traits.map(trait => (
          <section key={trait.id}>
            <h2>{trait.title[locale]}</h2>
            <p>{trait.description[locale]}</p>
          </section>
        ))}
      </div>
      <p className="rota-invite">{askHint[locale]}</p>
      <a className="rota-line" href={rotaLineStampUrls[locale]} target="_blank" rel="noopener noreferrer">
        <span className="rota-stickers">
          {rotaLineStampPreviews.map(({ src, alt }) =>
            <Image key={src} src={src} alt={alt[locale]} width={60} height={60} />)}
        </span>
        <span>
          <small>{lineStamp.eyebrow[locale]}</small>
          <strong>{lineStamp.title[locale]}</strong>
          <span>{lineStamp.blurb[locale]}</span>
        </span>
        <span className="linkline gold">{lineStamp.cta[locale]}</span>
      </a>
    </article>
  )
}
