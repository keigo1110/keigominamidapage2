const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
const root=$('main'),reduce=matchMedia('(prefers-reduced-motion:reduce)'),person=profile[locale]
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const two=n=>String(n).padStart(2,'0')
const glyphs={
 right:'M3 12h18M14 5l7 7-7 7',left:'M21 12H3M10 5l-7 7 7 7',
 close:'M5 5l14 14M5 19 19 5',up:'M12 21V3M5 10l7-7 7 7',
 mail:'M2 4.5h20v15H2zM2 5l10 8 10-8',next:'M9 5l7 7-7 7',before:'M15 5l-7 7 7 7',
 list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',zoom:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6'
}
const ic=name=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[name]+'"/></svg>'
const ext=' target="_blank" rel="noopener noreferrer"'
const line=(u,txt,style='')=>'<a class="linkline '+style+'" href="'+esc(u)+'"'+(u.startsWith('http')?ext:'')+'>'+esc(txt)+(u.startsWith('#')?ic('right'):'')+'</a>'
const go=(url,txt,css='')=>'<a class="'+css+'" href="'+url+'"'+ext+'>'+txt+'</a>'
const links=ls=>'<div class="links">'+ls.map(l=>line(l.url,l.name.replace('プロジェクトサイトを見る','作品サイト'))).join('')+'</div>'
const navs=isEn?{home:'Home',artwork:'Artwork',startup:'Startup',experience:'Experience'}:{home:'ホーム',artwork:'制作',startup:'スタートアップ',experience:'経歴'}
const email='mkeigo1110@gmail.com'
const owner=tr('南田桂吾','Keigo Minamida')
const rotaProfilePage=root.querySelector('.rota-profile')
const pageTitle=tab=>tab==='rota'?'ROTA':tab==='home'?owner:navs[tab]
const otherLocale=tr('en','ja')
const sitePath = (tab, lang=locale) => (lang==='ja'?'/ja':'')+(tab==='home'?'':'/'+tab) || '/'
// Keep explicit English links usable on Japanese browsers without cookies.
const explicitEnglish = isEn && new URLSearchParams(location.search).get('lang')==='en'
const tabPath = tab => sitePath(tab)+(explicitEnglish?'?lang=en':'')
const fromURL = () => {
  const hash = location.hash.slice(1)
  if (Object.hasOwn(navs,hash) || Object.hasOwn(entries,hash)) return hash
  const tab = location.pathname.split('/')[isEn?1:2]
  if(tab==='rota' && rotaProfilePage)return tab
  return tab && Object.hasOwn(navs,tab) ? tab : 'home'
}
const urlFor = id => {
  const tab=entries[id]?.tab || id
  return tabPath(tab)+(tab===id ? '' : '#'+id)
}
function focusSharedSection(){
  const selector = {
    projects:'.collection', otherProjects:'a[href="#oProject8"]',
    publications:'#section-pub', awards:'#section-awards', education:'#section-education',
    experience:'#section-experience', 'wakabar-safety':'a[href="#safety"]'
  }[location.hash.slice(1)]
  if(typeof selector==='string')root.querySelector(selector)?.scrollIntoView({block:'start',behavior:'instant'})
}
const pageSummary=$('[data-descriptions]')
const descriptions=JSON.parse(pageSummary?.dataset.descriptions || '{}')
function updateCanonical(tab){
  const path=sitePath(tab)
  if(pageSummary && descriptions[tab]){
    pageSummary.textContent=descriptions[tab]
    for(const meta of all('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]'))meta.content=descriptions[tab]
  }
  for(const meta of all('meta[property="og:title"],meta[name="twitter:title"]'))meta.content=pageTitle(tab)
  const original=$('link[rel="canonical"]')
  if(!original)return
  const origin=new URL(original.href).origin
  original.href=origin+path
  for(const el of all('link[rel="alternate"][hreflang]'))el.href=origin+sitePath(tab,el.hreflang)
  const og=$('meta[property="og:url"]')
  if(og)og.content=origin+path
}
const navMarkup=Object.entries(navs).map(([id,t])=>'<a data-tab="'+id+'" href="'+tabPath(id)+'">'+t+'</a>').join('')
const mapLabel=tr('サイトマップ','Site map')
const openMapLabel=tr('サイトマップを開く','Open site map')
$('.bar').innerHTML=`
  <a href="${tabPath('home')}" data-tab="home" class="wordmark" aria-label="${owner} ${navs.home}">${owner}</a>
  <div class="tools">
    <nav aria-label="${tr('メイン','Main')}" class="tabs"><span class="nav-liquid-glass" aria-hidden="true"></span>${navMarkup}</nav>
    <div class="extra">
      <button id="starMap" aria-label="${openMapLabel}" aria-haspopup="dialog" aria-controls="universe" aria-expanded="false" title="${mapLabel}">${starMark}</button>
      <a id="language" hreflang="${otherLocale}" aria-label="${tr('英語版を開く','Switch to Japanese')}" title="${tr('English','日本語')}">${otherLocale.toUpperCase()}</a>
      <a href="mailto:${email}" aria-label="${tr('南田桂吾にメールする','Email Keigo Minamida')}" title="${email}">${ic('mail')}</a>
    </div>
  </div>`
const languageLink=$('#language')
function syncLanguageLink(){
  const tab=entries[current]?.tab || current
  languageLink.href=sitePath(tab,otherLocale)+(otherLocale==='en'?'?lang=en':'')+location.hash
}
languageLink.addEventListener('click',()=>{
  document.cookie='locale='+otherLocale+'; Path=/; Max-Age=31536000; SameSite=Lax'
  try{localStorage.setItem('preferredLanguage',otherLocale)}catch{}
})
const updateGlass=glassNavigation()
const social='<div class="socials" aria-label="'+tr('SNS','Social profiles')+'">'+profile.socials.map(s=>'<a href="'+s.url+'"'+ext+' aria-label="'+s.title+'" style="--brand:'+s.color+'" data-hint="'+s.title+'">'+s.svg+'</a>').join('')+'</div>'
$('.bottom').innerHTML='<p>© 2026 Keigo Minamida</p><p>Created on the shoulders of history.</p>'
const r=db.research,t=db.team,p=db.personal
const webLabel=tr('Web版','Web app')
const tourLabel=tr('ツアーを探す','Find a tour')
const safetyLabel=tr('安全への取り組み','Cycling safety')
const tour={id:'tours',venue:'wakabar',title:tr('音声でめぐるセルフツアー','Self-guided audio tours'),desc:tr('自転車でガイド地点に近づくと、その場所の物語が音声で届きます。コースを選び、気になる場所で立ち止まりながら、自分のペースで街をめぐれます。','As you cycle past each stop, a story about the place begins to play. Pick a route and explore at your own pace, stopping wherever you like.'),links:[{name:tourLabel,url:'https://wakabar.net/wakabar-tours'},{name:webLabel,url:'https://wakabar.net/'}]}
const safety={id:'safety',venue:'wakabar',title:tr('自転車の安全支援','Cycling safety'),desc:tr('危険な地点に近づくと、進行方向に応じて音声でお知らせします。ツアーの解説中は安全のための通知を優先し、通知が終わると解説を再開します。','As you approach a hazard, wakabar checks your direction of travel and plays a warning. The audio tour pauses for the alert and resumes when it ends.'),links:[{name:tr('音声警告のデモ','Hear a sample alert'),url:'https://www.youtube.com/watch?v=C9rNbZwhLqE'},{name:safetyLabel,url:'https://www.wakabar-cycle.com/'}]}
const appLinks=[{name:webLabel,url:'https://wakabar.net/'},{name:'App Store',url:'https://apps.apple.com/jp/app/wakabar/id6759553729'},{name:'Google Play',url:'https://play.google.com/store/apps/details?id=net.wakabar.app'},{name:tr('会社情報','Company'),url:'https://www.wakabar-cycle.com/'}]
const areas=[
 [tr('ヒューマノイド','Humanoids'),'home',[r[1],r[0]],[[.12,.32],[-.36,-.21]]],
 [tr('3次元再構成','3D Reconstruction'),'home',[r[4],r[2]],[[-.466,.064],[.404,-.231]]],
 [tr('ドローンジャンプ','Drone Jump'),'home',[r[3]],[[.302,.04]]],
 ['4ZIGEN','artwork',[t[0],t[7],t[6],t[2],t[5],t[3],t[1],t[4]],[]],
 [tr('個人制作','Personal'),'artwork',[p[7],p[6],p[5],p[3],p[4],p[2],p[1],p[0]],[]],
 ['wakabar','startup',[tour,safety],[[-.40,-.024],[.451,.35]]],
 [tr('共同制作','Collaborations'),'artwork',[t[8]],[[.36,.29]]]
].map(([name,tab,projects,points],i)=>({name,tab,projects,points,i}))
const pageName={home:tr('研究','Research'),artwork:navs.artwork,startup:navs.startup}
const entries=Object.fromEntries(areas.flatMap(a=>a.projects.map((w,i)=>[w.id,{w,i,a,tab:a.tab}])))
for(const w of [r[5],r[6]])entries[w.id]={w,tab:'home'}
const covers={[r[1].id]:'g1',[r[0].id]:'operator',[r[3].id]:'jump',tours:'cycle',safety:'hazard'}
const previewTitle=w=>((isEn?{
 [r[0].id]:'Human or AI?', [r[1].id]:'Field of view and reach', [r[4].id]:'3D from a single camera',
 tours:'Audio tours',safety:'Cycling safety'
}:{[r[0].id]:'人とAIの操作を見分けられるか',[r[1].id]:'視野と手の届く範囲',[r[4].id]:'単眼カメラで空間を再構成',tours:'音声ツアー',safety:'自転車の安全支援'})[w.id]||w.title)
const captions=isEn?{
 [r[2].id]:'As an object moves across the desk, the points update at both its old and new positions. This simulation illustrates how the scene changes over time.',
 tours:'An audio tour in wakabar',safety:'The wakabar map'
}:{[r[2].id]:'机の上の物が移ると、移動先と元の場所で点の集まりを描き直します。逐次更新を説明するための模式図です。',tours:'ツアーの画面イメージ',safety:'wakabarのマップ画面'}
const imageKey=(w,full=false)=>full?(w===tour?'tour':w===safety?'hazard':w.id):(covers[w.id]||w.id)
const photos=new Set(['cycle','g1','jump','operator',...t.slice(0,8).map(x=>x.id),p[1].id])
const figureKey=w=>w===tour?'tour':imageKey(w)
function photo(key,alt=''){
 const [width,height]=sizes[key]
 return '<img style="--ratio:'+(width/height)+';--native:'+width+'px" class="'+(photos.has(key)?'still-photo':'plate')+'" width="'+width+'" height="'+height+'" alt="'+esc(alt)+'" src="'+media[key]+'">'
}
const cover=w=>'<div class="pic">'+(w===r[2]?cloudSample:photo(imageKey(w),w===tour?tr('自転車で川沿いの道を走る様子','Cycling along the river'):captions[w.id]))+'</div>'
const meta=w=>'<div class="meta"><span>'+esc(w.venue)+'</span>'+(w.date?'<span>'+esc(w.date)+'</span>':'')+'</div>'
const space='<canvas class="spacecloth" aria-hidden="true"></canvas>'
function paintSky(){
 const c=$('.spacecloth');if(!c)return
 const ratio=Math.min(2,devicePixelRatio),w=c.clientWidth,h=c.clientHeight
 if(!w||!h)return
 c.width=w*ratio;c.height=h*ratio
 const ctx=c.getContext('2d');ctx.scale(ratio,ratio)
 paintDust(ctx,w,h)
 let seed=1110;const ran=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let i=0;i<Math.min(500,w*h/1000);i++){
  const x=ran()*w,y=ran()*h,rad=.24+Math.pow(ran(),6)*.78
  ctx.fillStyle=i%9===0?'#f9dba0':'#f7fbff'
  ctx.globalAlpha=.14+.58*ran()
  if(rad>.9){ctx.shadowColor='#dfeeff';ctx.shadowBlur=6}
  ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0
 }
}
window.addEventListener('resize',paintSky)
function sky(tab){
 const ring='<svg class="rings" aria-hidden="true" viewBox="0 0 960 510" preserveAspectRatio="none"><defs><linearGradient id="line" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#f8d999" stop-opacity=".82"/><stop offset=".06" stop-color="#d1b27d" stop-opacity=".26"/><stop offset=".8" stop-color="#d2b783" stop-opacity=".25"/><stop offset="1" stop-color="#fbdfa1" stop-opacity=".72"/></linearGradient></defs><g transform="rotate(-17 480 252)"><ellipse cx="480" cy="252" rx="480" ry="102" fill="none" stroke="url(#line)" stroke-width="1"/><circle cx="7" cy="269" r="2.1" fill="#f8db9e"/><circle cx="950" cy="231" r="1.7" fill="#f8db9e"/></g></svg>'
 return '<div class="sky" role="group" aria-label="'+tr(pageName[tab]+'のテーマ',pageName[tab]+' topics')+'">'+space+ring+areas.filter(a=>a.tab===tab).map(a=>'<a class="orb k'+a.i+'" href="#'+a.projects[0].id+'" data-planet="'+a.i+'" aria-label="'+tr(a.name+'を開く','Open '+a.name)+'">'+'<canvas aria-hidden="true"></canvas>'+'<svg class="flag" aria-hidden="true" viewBox="0 0 60 50"><path d="M4 49 30 5H70"/><circle cx="4" cy="49" r="'+(a.i===0||a.i>=3?3.7:5)+'"/></svg><span class="tag">'+a.name+'</span></a>').join('')+'</div>'
}
const intro=isEn?{
 home:`<div class="lead">
   <div class="me"><img alt="" src="${media.face}"><h1>Keigo <br>Minamida</h1></div>
   <div class="school">${go('https://www.iii.u-tokyo.ac.jp/','The University of Tokyo')}<br>${go('https://ishiguro-lab.org/','Ishiguro Laboratory')}<span>First-year PhD student</span></div>
   <p class="thesis">${esc(person.statement.split('\n')[2])}</p>
   <button class="linkline gold" data-essay>Read my statement<i class="beacon" aria-hidden="true"></i></button>${social}
 </div>`,
 artwork:`<div class="lead art"><h1 class="featuretitle">Artwork</h1>
   <p class="statement">An instrument made of sand, a tool for tracing the origins of words, and a book of 405 papers from Rekimoto Lab.</p>
   <div class="smalllinks">${line('#artwork1','4ZIGEN','gold')}${line('#oProject8','Personal','gold')}${line('#artwork9','Collaborations','gold')}</div></div>`,
 startup:`<div class="lead start">
   <div class="brandline"><img src="${media.wakabar}" alt="">wakabar <span>Engineer</span></div>
   <h1 class="featuretitle">Hear the city<br>as you ride.</h1>
   <p class="statement">Listen to stories about the places you pass by bike. Audio alerts warn you of hazards ahead.</p>
   <div class="smalllinks">${line(tour.links[0].url,tourLabel,'gold')}${line('#safety',safetyLabel)}</div></div>`
}:{
 home:'<div class="lead"><div class="me"><img alt="南田桂吾" src="'+media.face+'"><h1 aria-label="南田桂吾">Keigo <br>Minamida</h1></div><div class="school">'+go('https://www.iii.u-tokyo.ac.jp/','東京大学大学院 学際情報学府')+'<br>'+go('https://ishiguro-lab.org/','石黒研究室')+'<span>博士1年</span></div><p class="thesis">'+esc(person.statement.match(/私のライフテーマは[^。]+。/)[0])+'</p><button class="linkline gold" data-essay>ライフワークを読む<i class="beacon" aria-hidden="true"></i></button>'+social+'</div>',
 artwork:'<div class="lead art"><h1 class="featuretitle">制作</h1><div class="school">Creative Work</div><p class="statement"><span>砂を叩いて音を鳴らす楽器、</span><span>言葉の由来をたどる道具、</span><span>暦本研究室の論文405本を収めた一冊。</span></p><div class="smalllinks">'+line('#artwork1','4ZIGEN','gold')+line('#oProject8','個人制作','gold')+line('#artwork9','共同制作','gold')+'</div></div>',
 startup:'<div class="lead start"><div class="brandline"><img src="'+media.wakabar+'" alt="">wakabar <span>エンジニア</span></div><h1 class="featuretitle">その土地の<br>新しい発見を。</h1><p class="statement">自転車で街をめぐると、通り過ぎる場所の物語が聞こえる。<span><span class="phrase">危険な地点では、</span>音声で注意を促します。</span></p><div class="smalllinks">'+line(tour.links[0].url,'ツアーを探す','gold')+line('#safety','安全への取り組み')+'</div></div>'
}
let mode='grid',unmountArchive=null
function grid(ws){
 return '<div class="grid '+(mode==='list'?'list':'')+'">'+ws.map(w=>'<article class="piece" data-work="'+w.id+'">'+cover(w)+'<div class="data">'+meta(w)+'<a class="rowtitle" href="#'+w.id+'">'+esc(w.title)+'</a><p>'+esc(w.desc)+'</p></div>'+links(w.links.length>3?w.links.slice(0,1):w.links)+'</article>').join('')+'</div>'
}
function overview(tab){
 const head=isEn?{home:['Research',''],artwork:['Team projects','4ZIGEN'],startup:['Services','wakabar']}[tab]:{home:['研究','Research'],artwork:['チーム制作','4ZIGEN'],startup:['サービス','wakabar']}[tab]
 const base='<section class="hero">'+intro[tab]+sky(tab)+'</section><section class="collection"><div class="indexhead"><h2>'+head[0]+'<span>'+head[1]+'</span></h2><div class="switches" role="group" aria-label="'+tr('表示形式','View')+'">'+['list','grid'].map(k=>'<button aria-label="'+(k==='list'?tr('リスト表示','List view'):tr('グリッド表示','Grid view'))+'" aria-pressed="'+(mode===k)+'" data-mode="'+k+'">'+ic(k)+'</button>').join('')+'</div></div>'
 let index=''
 if(tab==='home')index=grid([r[1],r[0],r[2],r[3],r[4],r[5],r[6]])+'<div class="quick">'+line('#experience',tr('論文・学会発表をすべて見る','All publications'),'gold')+'</div>'
 if(tab==='artwork')index=grid(areas[3].projects)+'<div class="block-heading">'+tr('<h3>個人制作</h3><span>Personal</span>','<h3>Personal projects</h3>')+'</div>'+grid(areas[4].projects)+'<div class="block-heading"><h3>'+areas[6].name+'</h3><span>'+tr('暦本研究室','Rekimoto Lab')+'</span></div>'+grid([t[8]])+'<div class="quick">'+line('https://4zigenhp.vercel.app/',tr('4ZIGEN 公式サイト','4ZIGEN website'))+'</div>'
 if(tab==='startup'){
  const services=[tour,safety]
  const columns=services.map(w=>{
   const [width,height]=sizes[imageKey(w)]
   return 'minmax(0,'+(width/height)+'fr)'
  }).join(' ')
  index='<div class="services" style="--columns:'+columns+'">'+grid(services)+'</div><div class="block-heading"><h3>'+tr('wakabarを使う','Get wakabar')+'</h3></div>'+market()
 }
 return base+index+'</section>'
}
let current='',globe=null,drag=null,skip=0,delay=0,photoWork=null,origin=null
const play=(el,frames,ms=460)=>{if(el&&!reduce.matches)el.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.79,.2,1)'})}
const closeButton='<button class="close" aria-label="'+tr('閉じる','Close')+'" data-close>'+ic('close')+'</button>'
function prose(){
 const d=$('#reading')
 const split=person.statement.replace('そして、この','\nそして、この').replace('私のライフテーマは','\n私のライフテーマは').replace('HCI（','\nHCI（')
 d.innerHTML='<div class="papers-head"><h2 id="essay">'+person.statementTab1+'</h2>'+closeButton+'</div><article class="prose">'+split.split('\n').map(x=>'<p>'+esc(x).replace(/が不可欠である。|「ソフトウェアとしての編集化」にある。|として現代に接続する。/g,'<span class="phrase">$&</span>')+'</p>').join('')+'<p class="interests">'+[1,2,3,4].map(i=>'<span>'+esc(person['interest'+i])+'</span>').join('')+'</p><details><summary>'+person.statementTab2+'</summary><p>'+esc(person.statement2).replaceAll('\n','<br>')+'</p></details></article>'
 d.showModal();d.scrollTop=0
}
$('#light').addEventListener('close',()=>{zoomView?.destroy();zoomView=null})
function zoom(){
 const w=photoWork,d=$('#light')
 const key=figureKey(w),second=imageKey(w,true)
 const hasDocument=w!==r[2]&&second!==key
 const swap=hasDocument?'<button type="button" class="swap" aria-controls="fullImage">'+tr('研究資料を見る','View research material')+'</button>':''
 d.innerHTML='<div class="papers-head"><h2 id="photoTitle">'+esc(w.title)+'</h2>'+closeButton+'</div><div id="fullImage">'+(w===r[2]?cloudSample:photo(key,captions[w.id]||w.title))+'</div>'+swap+(captions[w.id]?'<p class="zoomtext">'+captions[w.id]+'</p>':'')
 if(hasDocument){
  const toggle=d.querySelector('.swap')
  let documentOpen=false
  toggle.onclick=()=>{
   documentOpen=!documentOpen
   d.querySelector('#fullImage').innerHTML=photo(documentOpen?second:key,w.title)
   toggle.textContent=documentOpen?tr('実験写真に戻る','Back to photo'):tr('研究資料を見る','View research material')
  }
 }
 d.showModal();d.scrollTop=0
 if(w===r[2])zoomView=createCloud(d.querySelector('.reconstruction'),undefined,true)
}
function detail(w){
 photoWork=w
 return meta(w)+'<h1 class="'+(w.title.length>36?'long':'')+'">'+(w===t[8]&&!isEn?'<span>暦本研究室</span> <span>研究収録</span> <span>2007–2026</span>':esc(w.title))+'</h1><p>'+esc(w.desc)+'</p><button type="button" class="visual zoom" data-zoom aria-label="'+tr('画像を拡大','Enlarge image')+'" aria-haspopup="dialog">'+(w===r[2]?'<span class="scene">'+cloudSample+'</span>':photo(figureKey(w),captions[w.id]||w.title))+'<span class="enlarge">'+ic('zoom')+'</span></button>'+filmLink(w)+links(w.links)
}
const backLine=(tab,label)=>'<div class="crumb"><a href="#'+tab+'" data-back>'+ic('left')+tr(pageName[tab]+'に戻る','Back to '+pageName[tab])+'</a>'+(label?'<span>'+label+'</span>':'')+'</div>'
function locations(a){return '<div class="destinations" aria-label="'+tr(a.name+'のプロジェクト',a.name+' projects')+'">'+a.projects.map((w,j)=>'<a class="destination" href="#'+w.id+'" data-loc="'+j+'"><span class="num">'+two(j+1)+'</span><span>'+esc(w.title)+'</span>'+ic('right')+'</a>').join('')+'</div>'}
function adjacent(tab,a){
 return '<div class="quick">'+areas.filter(b=>b.tab===tab&&a!==b).map(b=>line('#'+b.projects[0].id,b.name)).join('')+line('#'+tab,tr(pageName[tab]+'に戻る','Back to '+pageName[tab]),'gold')+'</div>'
}
function newWorld({a,w,tab}){
 if(!a){root.innerHTML=backLine(tab)+'<article class="unmapped">'+detail(w)+'</article>'+adjacent(tab);return}
 const multi=a.projects.length>1
 const itemName=isEn?(tab==='startup'?'service':'project'):{home:'研究',artwork:'作品',startup:'サービス'}[tab]
 root.innerHTML=backLine(tab,a.name)+'<div class="land"><div class="planetView">'+space+'<div class="globe '+(a.projects.length>3?'dense':'')+'" role="group" aria-label="'+a.name+'"><canvas aria-hidden="true"></canvas>'+a.projects.map((work,j)=>'<button class="pin" data-loc="'+j+'" aria-label="'+two(j+1)+' '+esc(work.title)+'" data-hint="'+esc(previewTitle(work))+'"><b>'+two(j+1)+'</b></button>').join('')+'</div>'+(multi?'<div class="pager"><button data-step="-1" aria-label="'+tr('前の'+itemName,'Previous '+itemName)+'">'+ic('before')+'</button><span></span><button data-step="1" aria-label="'+tr('次の'+itemName,'Next '+itemName)+'">'+ic('next')+'</button></div><button class="nextplace" data-step="1"></button>':'')+'</div><article aria-live="polite" aria-atomic="true" class="story"></article></div>'+(multi?locations(a):'')+(tab==='startup'?'<div class="block-heading"><h3>'+tr('wakabarを使う','Get wakabar')+'</h3></div>'+market():adjacent(tab,a))
 if(a.i===6||a.projects.length>3){
  const help=document.createElement('div')
  help.className='move-globe'
  const touch=matchMedia('(pointer:coarse)').matches
  help.dataset.gesture=touch?tr('スワイプで回転','Swipe to rotate'):tr('ドラッグで回転','Drag to rotate')
  help.dataset.action=touch?tr('タップ','Tap'):tr('クリック','Click')
  help.textContent=help.dataset.gesture
  if($('.pager'))$('.pager').before(help)
  else $('.planetView').append(help)
 }
 const pins=all('.pin');pins.forEach(b=>b.hidden=true)
 globe=world($('.globe canvas'),a,coords=>coords.forEach(([u,v,visible=true],k)=>{
   pins[k].hidden=!visible
   pins[k].style.left=u*100+'%';pins[k].style.top=v*100+'%'
 }))
 installPause()
}
function focusWork({a,i,w},from,auto){
 const story=$('.story')
 illustration?.destroy();illustration=null
 story.setAttribute('aria-live',auto?'off':'polite')
 story.innerHTML=detail(w)
 if(w===r[2])illustration=createCloud($('.story .reconstruction'),undefined,true)
 if($('.pager span'))$('.pager span').textContent=two(i+1)+' / '+two(a.projects.length)
 all('[data-loc]').forEach(el=>{if(Number(el.dataset.loc)===i)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current');if(el.classList.contains('pin'))el.dataset.hint=Number(el.dataset.loc)===i?tr('画像を拡大','Enlarge image'):previewTitle(a.projects[+el.dataset.loc])})
 if($('.nextplace')){
  const j=(i+1)%a.projects.length
  $('.nextplace').setAttribute('aria-label',tr('次へ　','Next ')+two(j+1)+'　'+previewTitle(a.projects[j]))
  $('.nextplace').innerHTML='<span>'+two(j+1)+'</span>　'+esc(previewTitle(a.projects[j]))+' '+ic('right')
 }
 finishDetail($('.planetView'),i)
 const sphere=$('.globe')
 if(from&&!reduce.matches){
  const to=sphere.getBoundingClientRect(),x=from.x+from.width/2-to.x-to.width/2,y=from.y+from.height/2-to.y-to.height/2
  play(sphere,[{transform:'translate('+x+'px,'+y+'px) scale('+from.width/to.width+')'},{transform:'translate(0,0) scale(1)'}],540)
 }
 play(story,[{opacity:.12,transform:'translateY(7px)'},{opacity:1,transform:'none'}],415)
 if(!from||reduce.matches)globe.to(i)
 else delay=setTimeout(()=>globe?.to(i),235)
}
function navigate(id,historyMode='push',restore=null){
 if(!Object.hasOwn(navs,id)&&!Object.hasOwn(entries,id)&&!(id==='rota'&&rotaProfilePage))id='home'
 const old=entries[current],pick=entries[id],tab=pick?.tab||id
 const same=!!old?.a&&old.a===pick?.a
 const auto=historyMode==='cycle'
 if(auto){
  if(!same||id===current)return
  history.replaceState({y:scrollY},'',urlFor(id))
 }
 const oldOrb=pick?.a?$('.orb.k'+pick.a.i):null
 const from=oldOrb&&scrollY<120?oldOrb.getBoundingClientRect():null
 const returnTo=old&&origin?.tab===id&&origin.saved?origin:null
 if(!old&&pick)origin={tab:current,saved:scrollY>120,y:scrollY,focus:document.activeElement?.getAttribute('href')}
 if(historyMode==='push'&&id!==current){
  history.replaceState({y:scrollY},'')
  history.pushState({y:0},'',urlFor(id))
 }
 clearTimeout(delay)
 if(!same){unmountArchive?.();unmountArchive=null;globe?.destroy();globe=null;cleanSky()
   if(pinnedHere)setMotionPaused(false)
   if((pick?.a?.i===1||id==='home')&&!(current==='home'&&pick?.a?.i===1||old?.a?.i===1&&id==='home'))restartCloud()
 }
 current=id
 if(pick)lastVisited[tab]=id
 root.dataset.zone=tab
 const title=pick?pick.w.title:tab==='home'?'':pageTitle(tab)
 document.title=(title?title+(pick?' — ':' | '):'')+owner
 updateCanonical(tab)
 all('.tabs a').forEach(l=>l.dataset.tab===tab?l.setAttribute('aria-current','page'):l.removeAttribute('aria-current'))
 updateGlass()
 syncLanguageLink()
 if(pick){
  if(!same)newWorld(pick)
 }else if(tab==='rota'){
  if(!rotaProfilePage.isConnected)root.replaceChildren(rotaProfilePage)
 }else{
  root.innerHTML=tab==='experience'?archivePage(records):overview(tab)
  if(tab==='experience')unmountArchive=mountArchive(root)
  else {renderOverview();skyItems.push(lightIndex(tab))}
  if(tab!=='experience')installPause()
  if(tab==='home')installBirth(historyMode==='init'&&location.hash!=='#map')
  else if(tab!=='experience')play($('.sky'),[{opacity:.45},{opacity:1}],480)
 }
 if(!auto&&(!same||scrollY>48||restore!==null))window.scrollTo(0,restore??returnTo?.y??0)
 if(pick?.a)focusWork(pick,from,auto)
 if(!same){paintSky()
  if(historyMode!=='init'){
   const dest=returnTo?.focus?all('.rowtitle').find(el=>el.hash===returnTo.focus):null
   ;(dest||root).focus({preventScroll:true})
  }
 }
 if(!pick)origin=null
}
function step(n){
 const a=entries[current]?.a;if(!a||a.projects.length<2)return
 const count=a.projects.length
 navigate(a.projects[(entries[current].i+n+count)%count].id)
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a,dialog')
 if(!el||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 if(el.matches('.skip')){e.preventDefault();root.focus();return}
 if(el.tagName==='DIALOG'){
  if(e.target===el){const b=el.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)el.close()}
  return
 }
 const x=el.dataset
 if(el.matches('a[data-tab]')){e.preventDefault();navigate(x.tab);return}
 if('close'in x){el.closest('dialog').close();return}
 if('essay'in x){prose();return}
 if('film'in x){openFilm(x.film);return}
 if('zoom'in x){zoom();return}
 if(el.classList.contains('destination')&&el.hash==='#'+current){e.preventDefault();zoom();return}
 if('step'in x){step(+x.step);return}
 if('loc'in x&&el.classList.contains('pin')){if(!e.detail||performance.now()>skip){if(entries[current].i===+x.loc)zoom();else navigate(entries[current].a.projects[+x.loc].id)}return}
 if('mode'in x){
  if(mode===x.mode)return
  mode=x.mode
  all('.grid').forEach(g=>g.classList.toggle('list',mode==='list'))
  all('[data-mode]').forEach(btn=>btn.setAttribute('aria-pressed',String(mode===btn.dataset.mode)))
  settleIndex()
  return
 }

 if('year'in x){compareYear(el);return}
 if('jump'in x){
  const section=document.getElementById('section-'+x.jump)
  section.focus({preventScroll:true});section.scrollIntoView({behavior:reduce.matches?'instant':'smooth',block:'start'});return
 }
 if(el.tagName==='A'&&el.getAttribute('href').startsWith('#')&&el.hash!=='#content'){
  e.preventDefault();navigate(el.hash.slice(1));return
 }
})
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||$('dialog[open]')||e.target.closest('input,textarea,[contenteditable],#rota'))return
 if(!entries[current])return
 if(e.key==='Escape')navigate(entries[current].tab)
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
})
document.addEventListener('pointerdown',e=>{
 if(e.target.closest('.globe:not(.dense):not(.archiveBook)')&&e.isPrimary&&e.button===0)drag={x:e.clientX,y:e.clientY,id:e.pointerId}
})
window.addEventListener('pointerup',e=>{
 if(!drag||e.pointerId!==drag.id)return
 const x=e.clientX-drag.x,y=e.clientY-drag.y
 drag=null
 if(Math.abs(x)>34&&Math.abs(x)>1.3*Math.abs(y)){skip=performance.now()+300;step(x<0?1:-1)}
})
window.addEventListener('pointercancel',()=>drag=null)
history.scrollRestoration='manual'
window.addEventListener('popstate',e=>{
 if(location.hash==='#map'){showUniverse('pop');return}
 const fromMap=$('#universe').open
 all('dialog[open]').forEach(d=>d.id==='universe'?closeUniverse():d.close())
 if(fromMap&&current===fromURL())return
 navigate(fromURL(),'pop',e.state?.y||0)
 if(!e.state?.y)focusSharedSection()
})
navigate(fromURL(),'init')
focusSharedSection()
mountRota({media,db,profile,records,navigate,entries})


installDock()
$('#starMap').onclick=()=>{if(!mapOpen())showUniverse('push')}
if(location.hash==='#map')showUniverse('init')
