// Share links, IDs and media across the page, client gallery and ROTA.
// Reject partial lists rather than silently linking a translation to the wrong item.
/**
 * @template T
 * @param {T} original
 * @param {unknown} translation
 * @returns {T}
 */
export function localize(original, translation) {
  if (Array.isArray(original)) {
    if (!Array.isArray(translation) || translation.length !== original.length) {
      throw new Error('Mismatched portfolio translation list')
    }
    return original.map((item, i) => localize(item, translation[i]))
  }
  if (original && typeof original === 'object') {
    if (!translation || typeof translation !== 'object' || Array.isArray(translation)) {
      throw new Error('Missing portfolio translation')
    }
    if (original.id && original.id !== translation.id) {
      throw new Error('Mismatched translation for ' + original.id)
    }
    const result = { ...original }
    for (const [key, text] of Object.entries(translation)) {
      if (!Object.hasOwn(original, key)) throw new Error('Unknown portfolio field ' + key)
      result[key] = localize(original[key], text)
    }
    return result
  }
  if (typeof translation !== 'string') throw new Error('Invalid portfolio translation')
  return translation
}
