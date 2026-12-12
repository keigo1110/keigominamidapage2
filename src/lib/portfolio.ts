import { localize } from '../../portfolio/localize.mjs'
import works from '../../portfolio/works.json'
import record from '../../portfolio/record.json'
import identity from '../../portfolio/identity.json'
import viewingNotes from '../../portfolio/viewingNotes.json'
import worksEn from '../../portfolio/en/works.json'
import recordEn from '../../portfolio/en/record.json'
import identityEn from '../../portfolio/en/identity.json'
import viewingNotesEn from '../../portfolio/en/viewingNotes.json'

export const portfolioContent = {
  ja: { works, record, identity, viewingNotes },
  en: {
    works: localize(works, worksEn),
    record: localize(record, recordEn),
    identity: localize(identity, identityEn),
    viewingNotes: localize(viewingNotes, viewingNotesEn),
  },
}
