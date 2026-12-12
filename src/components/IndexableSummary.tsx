import type { Locale } from '@/lib/locale'
import { pageDescriptions } from '@/lib/pageMetadata'

export function IndexableSummary({ page, locale }: { page: keyof typeof pageDescriptions.en; locale: Locale }) {
  const copy = pageDescriptions[locale]
  return <p className="sr-only" data-descriptions={JSON.stringify(copy)}>{copy[page]}</p>
}
