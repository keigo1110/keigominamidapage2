import { pageMetadata } from '@/lib/pageMetadata'
import { Portfolio } from '@/components/Portfolio'

export const metadata = pageMetadata('rota', 'ja')

export default function RotaPage() {
  return <Portfolio page="rota" locale="ja" />
}
