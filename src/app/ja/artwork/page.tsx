import { Portfolio } from '@/components/Portfolio'
import { pageMetadata } from '@/lib/pageMetadata'

export const metadata = pageMetadata('artwork', 'ja')

export default function Page() {
  return <Portfolio page="artwork" locale="ja" />
}
