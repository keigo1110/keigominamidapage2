import { Portfolio } from '@/components/Portfolio'
import { pageMetadata } from '@/lib/pageMetadata'

export const metadata = pageMetadata('experience', 'en')

export default function Page() {
  return <Portfolio page="experience" locale="en" />
}
