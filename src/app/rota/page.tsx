import { Portfolio } from '@/components/Portfolio'
import { pageMetadata } from '@/lib/pageMetadata'

export const metadata = pageMetadata('rota', 'en')

export default function RotaPage() {
  return <Portfolio page="rota" locale="en" />
}
