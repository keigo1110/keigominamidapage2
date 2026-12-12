function archivePage(records) {
  const chapters = [
    ['pub', 'Publications', tr('論文・学会発表', 'Publications'), tr('論文', 'Papers')],
    ['awards', 'Awards', tr('受賞', 'Awards'), tr('受賞', 'Awards')],
    ['education', 'Education', tr('学歴', 'Education'), tr('学歴', 'Education')],
    ['experience', 'Experience', tr('活動歴', 'Activities'), tr('活動歴', 'Activities')]
  ]
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c])
  const anchor = (name, url) => /^https?:\/\//i.test(url || '')
    ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(name) + '</a>'
    : esc(name)
  const linkList = links => links.length
    ? '<ul class="kmcv-links">' + links.map(link => '<li>' + anchor(link.name, link.url) + '</li>').join('') + '</ul>'
    : ''
  const logos = {
    'Sony CSL': 'cvSony',
    '4ZIGEN': 'cv4zigen',
    'wakabar株式会社': 'wakabar',
    '東京大学制作展 2024': 'cvIII',
    'センセン隊': 'cv1000ya',
    'イシス編集学校 57[守]': 'cvShu',
    'イシス編集学校 51[守]': 'cvShu',
    'イシス編集学校 51[破]': 'cvHa'
  }
  const current = tr(' · 進行中', 'Present')
  const dateLabel = item => item.title + tr('　', ' · ') + item.date
  function entry(item, id) {
    const links = item.links || []
    let title = anchor(item.title, item.url)
    let extra = linkList(links)
    let info = esc(item.sub)
    if (id === 'awards' && links.length) {
      let from = 0
      title = ''
      for (const link of links) {
        const at = item.title.indexOf(link.name, from)
        if (at < 0) break
        title += esc(item.title.slice(from, at)) + anchor(link.name, link.url)
        from = at + link.name.length
      }
      title += esc(item.title.slice(from))
      if (from === item.title.length) extra = ''
    }
    if (id === 'pub') {
      const [authors, venue] = info.split('\n')
      info = '<span class="kmcv-authors">' + authors.replace(/Keigo Minamida|南田桂吾/g, '<strong>$&</strong>') + '</span>' +
        '<span class="kmcv-venue">' + venue + links.map(link => '<span class="kmcv-sep" aria-hidden="true">·</span>' + anchor(link.name, link.url)).join('') + '</span>'
      extra = ''
    }
    if (id === 'experience' && links.length > 3) {
      const count = links.length - 3
      const more = tr('さらに' + count + '件を見る', 'Show ' + count + ' more')
      extra = linkList(links.slice(0,3)) + '<details class="kmcv-more"><summary><span>' +
        more + '</span><span>' + tr('閉じる', 'Show less') + '</span></summary>' + linkList(links.slice(3)) + '</details>'
    }
    const when = esc(item.date).replace(current, '<span class="kmcv-active">$&</span>')
    const heading = id === 'experience' ? 'h4' : 'h3'
    const index = id === 'experience' ? records.Experience.indexOf(item) : -1
    const logo = index >= 0 && media[logos[activityLogos[index]]]
    const image = logo ? '<img class="kmcv-logo" src="' + esc(logo) + '" alt="" width="36" height="36">' : ''
    const activity = index >= 0 ? ' data-track-index="' + index + '"' : ''
    return '<li class="kmcv-row"' + activity + '><p class="kmcv-date">' + when + '</p><div class="kmcv-entry">' +
      image + '<' + heading + ' class="kmcv-name">' + title + '</' + heading + '><p class="kmcv-info">' + info + '</p>' + extra + '</div></li>'
  }
  function timeline(items, id) {
    return '<ol class="kmcv-track">' + items.map(item => entry(item, id)).join('') + '</ol>'
  }
  function experienceTracks(items) {
    // record.json preserves the three lanes in DOM order, with current items first.
    const lanes = [
      [tr('パーソナル', 'Personal'), items.slice(0, 1)],
      [tr('ソーシャル', 'Work'), items.slice(1, 6)],
      [tr('コミュニティ', 'Community'), items.slice(6)]
    ]
    const active = item => item.date.endsWith(current)
    const periods = date => Array.from(date.matchAll(/(\d{4})[年.](\d{1,2})月?/g),
      match => Number(match[1]) * 12 + Number(match[2]) - 1)
    const origin = periods(items[0].date)[0]
    const starts = items.slice(1).map(item => periods(item.date)[0])
    const first = Math.floor(Math.min(...starts) / 12)
    const last = Math.floor(Math.max(...items.slice(1).flatMap(item => periods(item.date))) / 12)
    const years = Array.from({length:last-first+1}, (_, n) => first+n)
    const month = value => (value - first * 12) / (12 * years.length) * 100
    function bars(rows) {
      return rows.map(item => {
        const [start, end] = periods(item.date)
        const x = month(start)
        const width = (active(item) ? 100 : month(end+1)) - x
        return '<span data-activity="'+items.indexOf(item)+'" class="kmcv-band' + (active(item) ? ' is-current' : '') +
          '" title="' + esc(dateLabel(item)) + '" style="margin-left:' + x.toFixed(3) +
          '%;width:' + width.toFixed(3) + '%"></span>'
      }).join('')
    }
    const overview = '<div class="kmcv-map" role="group" aria-label="' + tr('年別の活動', 'Activities by year') + '" style="--kmcv-years:' + years.length + '">' +
      '<div class="kmcv-mapline kmcv-axis"><span></span><span>' + Math.floor(origin/12) + '</span><span aria-hidden="true">∕∕</span>' +
      '<div>' + years.map(year => '<button type="button" aria-pressed="false" aria-label="'+tr(year+'年の活動', 'Activities in '+year)+'" data-year="'+year+'"><small>20</small>' + String(year).slice(-2) + '</button>').join('') + '</div></div>' +
      lanes.map(([label, rows], n) =>
        '<div class="kmcv-mapline"><span>' + label + '</span><span>' +
        (n === 0 ? '<i title="' + esc(dateLabel(rows[0])) + '"></i>' : '') +
        '</span><span></span><div class="kmcv-bands">' + (n === 0 ? '' : bars(rows)) + '</div></div>').join('') + '<div class="kmcv-comparison" aria-live="polite" hidden></div></div>'
    const columns = lanes.map(([label, rows]) => {
      const present = rows.filter(active)
      const past = rows.filter(item => !active(item))
      const part = (set, name, css) => set.length ? '<div class="kmcv-period ' + css + '"><p>' + name +
        '</p>' + timeline(set, 'experience') + '</div>' : ''
      return '<div class="kmcv-group"><h3 class="kmcv-lane">' + label + '</h3>' +
        part(present, tr('現在', 'Current'), 'kmcv-now') + part(past, tr('過去', 'Past'), 'kmcv-past') + '</div>'
    }).join('')
    return '<div role="region" aria-label="' + tr('活動歴', 'Activities') + '">' + overview + '<div class="kmcv-columns">' +
      columns + '</div></div>'
  }
  function renderChapter([id, title, subtitle]) {
    const items = records[title]
    const content = id === 'experience' ? experienceTracks(items) : timeline(items, id)
    return '<section class="kmcv-chapter kmcv-' + id + '" id="section-' + id + '" aria-labelledby="kmcv-' + id + '-title" tabindex="-1">' +
      '<div class="kmcv-heading"><h2 id="kmcv-' + id + '-title" lang="en">' + (isEn ? subtitle : title) + '</h2>' +
      (isEn ? '' : '<p>' + subtitle + '</p>') + '</div>' + content + '</section>'
  }
  const jump = chapters.map(([id, , label, short], n) =>
    '<button type="button" data-jump="' + id + '" aria-controls="section-' + id + '" aria-label="' + tr(label + 'に移動', 'Go to ' + label) + '">' +
    '<span class="kmcv-number" aria-hidden="true">0' + (n+1) + '</span>' +
    '<span class="kmcv-wide">' + label + '</span><span class="kmcv-narrow">' + short + '</span></button>').join('')
  return '<div class="kmcv"><div class="kmcv-index" role="navigation" aria-label="' + tr('経歴の目次', 'Experience sections') + '">' +
    '<h1>' + tr('経歴', 'Experience') + '</h1><div class="kmcv-buttons">' + jump + '</div></div>' +
    '<div class="kmcv-pages">' + chapters.map(renderChapter).join('') + '</div></div>'
}

function compareYear(el) {
  const year = el.getAttribute('aria-pressed') === 'true' ? 0 : Number(el.dataset.year)
  const chart = el.closest('.kmcv-map')
  const chapter = chart.closest('.kmcv-experience')
  const report = chart.querySelector('.kmcv-comparison')
  chart.querySelectorAll('[data-year]').forEach((button, i) => {
    const selected = year === Number(button.dataset.year)
    button.setAttribute('aria-pressed', String(selected))
    if (selected) chart.style.setProperty('--kmcv-year-index', i)
  })
  chart.classList.toggle('comparing', Boolean(year))
  const summary = []
  chart.querySelectorAll('.kmcv-bands').forEach(lane => {
    const selected = []
    for (const band of lane.querySelectorAll('[data-activity]')) {
      const index = Number(band.dataset.activity)
      const item = records.Experience[index]
      const [start, end] = item.date.match(/[0-9]{4}/g).map(Number)
      const show = start <= year && (!end || year <= end)
      band.classList.toggle('active-year', show)
      chapter.querySelector('[data-track-index="' + index + '"]').classList.toggle('kmcv-match', show)
      if (show) selected.push(item.title)
    }
    if (selected.length) {
      const names = selected.map((name, i) => '<span>' + esc(name) + (i < selected.length - 1 ? tr('、', ' · ') : '') + '</span>')
      summary.push('<p><strong>' + esc(lane.parentElement.firstElementChild.textContent) +
        '</strong><span>' + names.join('') + '</span></p>')
    }
  })
  report.hidden = !year
  report.innerHTML = year ? summary.join('') : ''
}

// Follow the chapter crossing the reading line. The mobile index is sticky
// beneath the site header and takes up part of the reading area.
function mountArchive(root) {
  const archive = root.querySelector('.kmcv')
  if (!archive) return () => {}
  const index = archive.querySelector('.kmcv-index')
  const buttons = [...index.querySelectorAll('[data-jump]')]
  const chapters = buttons.map(b => archive.querySelector('#' + b.getAttribute('aria-controls')))
  let current = -1, frame = 0, readingLine = 0
  function update() {
    frame = 0
    let next = 0
    for (let i = 1; i < chapters.length; i++) {
      if (chapters[i].getBoundingClientRect().top > readingLine) break
      next = i
    }
    if (next === current) return
    if (current >= 0) buttons[current].removeAttribute('aria-current')
    buttons[next].setAttribute('aria-current', 'location')
    current = next
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update)
  }
  function measure() {
    const top = parseFloat(getComputedStyle(index).top) || 0
    const mobileHeight = matchMedia('(max-width: 960px)').matches ? index.offsetHeight : 0
    readingLine = top + mobileHeight + Math.min(120, innerHeight * .13)
    schedule()
  }
  const observer = new ResizeObserver(measure)
  observer.observe(index)
  observer.observe(archive)
  window.addEventListener('scroll', schedule, {passive:true})
  window.addEventListener('resize', measure)
  measure()
  return () => {
    observer.disconnect()
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', measure)
    cancelAnimationFrame(frame)
  }
}
