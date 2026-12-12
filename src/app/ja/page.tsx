import { Portfolio } from '@/components/Portfolio'
import { pageMetadata } from '@/lib/pageMetadata'

export const metadata = pageMetadata('home', 'ja')

export default function Page() {
  return <Portfolio page="home" locale="ja" />
}
