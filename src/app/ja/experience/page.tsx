import { Portfolio } from '@/components/Portfolio'
import { pageMetadata } from '@/lib/pageMetadata'

export const metadata = pageMetadata('experience', 'ja')

export default function Page() {
  return <Portfolio page="experience" locale="ja" />
}
