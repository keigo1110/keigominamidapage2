const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
const root=$('main'),reduce=matchMedia('(prefers-reduced-motion:reduce)')
const rotaProfilePage=root.querySelector('.rota-profile')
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
if(explicitEnglish)for(const a of all('.bar a[data-tab]'))a.href=tabPath(a.dataset.tab)
const languageLink=$('#language')
function syncLanguageLink(){
  const tab=entries[current]?.tab || current
  languageLink.href=alternatePath(tab)+location.hash
}
languageLink.addEventListener('click',()=>{
  document.cookie='locale='+otherLocale+'; Path=/; Max-Age=31536000; SameSite=Lax'
  try{localStorage.setItem('preferredLanguage',otherLocale)}catch{}
})
const updateGlass=glassNavigation()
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
let unmountArchive=null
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
 const initialPage=historyMode==='init'&&!pick&&tab===root.dataset.portfolio
 const same=!!old?.a&&old.a===pick?.a
 const auto=historyMode==='cycle'
 if(auto){
  if(!same||id===current)return
  history.replaceState({y:scrollY},'',urlFor(id))
 }
 const oldOrb=historyMode!=='init'&&pick?.a?$('.orb.k'+pick.a.i):null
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
  // Preserve the server-rendered nodes and any images already being decoded.
  if(!initialPage){
   root.innerHTML=tab==='experience'?archivePage(records):overview(tab)
  }
  if(tab==='experience')unmountArchive=mountArchive(root)
  else {renderOverview();skyItems.push(lightIndex(tab))}
  if(tab!=='experience')installPause()
  if(tab==='home')installBirth(historyMode==='init'&&location.hash!=='#map')
  else if(tab!=='experience')play($('.sky'),[{opacity:.45},{opacity:1}],480)
 }
 if(!initialPage&&!auto&&(!same||scrollY>48||restore!==null))window.scrollTo(0,restore??returnTo?.y??0)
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
