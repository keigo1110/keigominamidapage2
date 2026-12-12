// Shared by the build and in-page navigation. Keep these templates free of browser APIs.
const person=profile[locale]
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
const pageTitle=tab=>tab==='rota'?'ROTA':tab==='home'?owner:navs[tab]
const otherLocale=tr('en','ja')
const sitePath = (tab, lang=locale) => (lang==='ja'?'/ja':'')+(tab==='home'?'':'/'+tab) || '/'
const mapLabel=tr('サイトマップ','Site map')
const openMapLabel=tr('サイトマップを開く','Open site map')
const starMark='<svg viewBox="0 0 32 32" aria-hidden="true"><g transform="rotate(-30 16 16)" stroke="currentColor" stroke-width="1.45" fill="none"><ellipse cx="16" cy="16" rx="15" ry="6"/><path d="M7 11A10 10 0 1 1 6.5 18"/></g><circle cx="16" cy="16" r="3" fill="currentColor"/><circle cx="4.2" cy="18.1" r="2.2" fill="currentColor"/></svg>'
const alternatePath = tab => sitePath(tab,otherLocale)+(otherLocale==='en'?'?lang=en':'')
const social='<div class="socials" aria-label="'+tr('SNS','Social profiles')+'">'+profile.socials.map(s=>'<a href="'+s.url+'"'+ext+' aria-label="'+s.title+'" style="--brand:'+s.color+'" data-hint="'+s.title+'">'+s.svg+'</a>').join('')+'</div>'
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
const cloudSample='<canvas class="reconstruction" role="img" aria-label="'+tr('机上の空間を部分ごとに更新する模式図','Simulation of local updates to a 3D scan of a desk')+'"></canvas><span class="sim">'+tr('机上の変化を示す模式図','Simulated scene updates')+'</span>'
function market(){
 const attrs=i=>' aria-label="'+appLinks[i].name+'" href="'+appLinks[i].url+'"'+ext
 return '<div class="market"><div class="getApp"><a class="browserBadge"'+attrs(0)+'><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12H22 M12 2Q3.5 12 12 22Q20.5 12 12 2"/></svg><span><small>Web App</small><strong>'+tr('ブラウザで開く','Open in browser')+'</strong></span></a><a'+attrs(1)+'><img src="'+media.apple+'" alt="'+tr('App Storeからダウンロード','Download on the App Store')+'"></a><a'+attrs(2)+'><img class="gplay" src="'+media.google+'" alt="'+tr('Google Playで手に入れよう','Get it on Google Play')+'"></a></div><a class="company"'+attrs(3)+'><img src="'+media.wakabar+'" alt="wakabar">'+tr('会社情報','Company')+'</a></div>'
}
function sky(tab){
 const ring='<svg class="rings" aria-hidden="true" viewBox="0 0 960 510" preserveAspectRatio="none"><defs><linearGradient id="line" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#f8d999" stop-opacity=".82"/><stop offset=".06" stop-color="#d1b27d" stop-opacity=".26"/><stop offset=".8" stop-color="#d2b783" stop-opacity=".25"/><stop offset="1" stop-color="#fbdfa1" stop-opacity=".72"/></linearGradient></defs><g transform="rotate(-17 480 252)"><ellipse cx="480" cy="252" rx="480" ry="102" fill="none" stroke="url(#line)" stroke-width="1"/><circle cx="7" cy="269" r="2.1" fill="#f8db9e"/><circle cx="950" cy="231" r="1.7" fill="#f8db9e"/></g></svg>'
 return '<div class="sky'+(tab==='startup'?'':' solar')+'" role="group" aria-label="'+tr(pageName[tab]+'のテーマ',pageName[tab]+' topics')+'">'+space+'<i class="sun" aria-hidden="true"></i>'+ring+areas.filter(a=>a.tab===tab).map(a=>'<a class="orb k'+a.i+'" href="#'+a.projects[0].id+'" data-planet="'+a.i+'" aria-label="'+tr(a.name+'を開く','Open '+a.name)+'">'+'<canvas aria-hidden="true"></canvas>'+'<svg class="flag" aria-hidden="true" viewBox="0 0 60 50"><path d="M4 49 30 5H70"/><circle cx="4" cy="49" r="'+(a.i===0||a.i>=3?3.7:5)+'"/></svg><span class="tag">'+a.name+'</span></a>').join('')+'</div>'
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
let mode='grid'
function cardLinks(items){
 if(items.length<=3)return links(items)
 return links(items.slice(0,1))+'<noscript>'+links(items.slice(1))+'</noscript>'
}
function grid(ws){
 return '<div class="grid '+(mode==='list'?'list':'')+'">'+ws.map(w=>'<article class="piece" data-work="'+w.id+'">'+cover(w)+'<div class="data">'+meta(w)+'<a class="rowtitle" href="#'+w.id+'">'+esc(w.title)+'</a><p>'+esc(w.desc)+'</p></div>'+cardLinks(w.links)+'</article>').join('')+'</div>'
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
