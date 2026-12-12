import { Portfolio } from '@/components/Portfolio'
import { pageMetadata } from '@/lib/pageMetadata'

export const metadata = pageMetadata('artwork', 'en')

export default function Page() {
  return <Portfolio page="artwork" locale="en" />
}
