import { Portfolio } from '@/components/Portfolio'
import { pageMetadata } from '@/lib/pageMetadata'

export const metadata = pageMetadata('home', 'en')

export default function Page() {
  return <Portfolio page="home" locale="en" />
}
