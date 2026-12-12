// The glass lives inside the active link until it can be measured.
function header(tab){
 const glass='<span class="nav-liquid-glass" aria-hidden="true"></span>'
 const navMarkup=Object.entries(navs).map(([id,label])=>
   '<a data-tab="'+id+'" href="'+sitePath(id)+'"'+(tab===id?' aria-current="page">'+glass:'>')+label+'</a>'
 ).join('')
 return `
  <a href="${sitePath('home')}" data-tab="home" class="wordmark" aria-label="${owner} ${navs.home}">${owner}</a>
  <div class="tools">
    <nav aria-label="${tr('メイン','Main')}" class="tabs">${tab==='rota'?glass:''}${navMarkup}</nav>
    <div class="extra">
      <button id="starMap" aria-label="${openMapLabel}" aria-haspopup="dialog" aria-controls="universe" aria-expanded="false" title="${mapLabel}">${starMark}</button>
      <a id="language" href="${alternatePath(tab)}" hreflang="${otherLocale}" aria-label="${tr('英語版を開く','Switch to Japanese')}" title="${tr('English','日本語')}">${otherLocale.toUpperCase()}</a>
      <a href="mailto:${email}" aria-label="${tr('南田桂吾にメールする','Email Keigo Minamida')}" title="${email}">${ic('mail')}</a>
    </div>
  </div>`
}
