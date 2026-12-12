import { Portfolio } from '@/components/Portfolio'
import { pageMetadata } from '@/lib/pageMetadata'

export const metadata = pageMetadata('startup', 'en')

export default function Page() {
  return <Portfolio page="startup" locale="en" />
}
