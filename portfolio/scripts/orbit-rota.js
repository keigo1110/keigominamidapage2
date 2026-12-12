function mountRota({media, db, profile, records, navigate, entries}) {
  const root = document.getElementById('rota') || document.body.appendChild(document.createElement('aside'))
  if (root.dataset.mounted) return
  root.id = 'rota'
  root.dataset.mounted = 'true'
  const askLabel = isEn ? 'Ask ROTA' : 'ROTAに質問する'
  const historyLabel = isEn ? 'Show conversation' : '会話を表示'
  const resetLabel = isEn ? 'Clear conversation' : '会話を消去'
  root.setAttribute('aria-label', isEn ? 'ROTA, your portfolio guide' : 'ROTAの案内')
  root.innerHTML = `
    <button type="button" class="rt-launch" aria-label="${askLabel}" aria-controls="rt-panel" aria-expanded="false">
      <span class="rt-sprite" aria-hidden="true"></span><span class="rt-hint">${askLabel}</span>
    </button>
    <section id="rt-panel" role="dialog" aria-labelledby="rt-name" aria-describedby="rt-limit" hidden>
      <div class="rt-heading">
        <span class="rt-sprite" aria-hidden="true"></span>
        <div class="rt-titles"><h2 id="rt-name">ROTA</h2><div class="rt-place"></div></div>
        <a class="rt-about" href="${sitePath('rota')}${isEn?'?lang=en':''}">${isEn ? 'About ROTA' : 'ROTAについて'}</a>
        <button type="button" class="rt-history" aria-label="${historyLabel}" title="${historyLabel}" hidden><span>${isEn?'Read more':'続きを読む'}</span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 15l7-7 7 7"/></svg></button>
        <button type="button" class="rt-reset" aria-label="${resetLabel}" title="${resetLabel}" hidden><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg></button>
        <button type="button" class="rt-close" aria-label="${isEn ? 'Close ROTA' : 'ROTAを閉じる'}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5L19 19M5 19L19 5"/></svg></button>
      </div>
      <div class="rt-log" role="log" aria-label="${isEn ? 'Conversation with ROTA' : 'ROTAとの会話'}" aria-live="polite" aria-relevant="additions" tabindex="0"></div>
      <div class="rt-brief" tabindex="-1" aria-live="polite" hidden></div>
      <div class="rt-state" role="status" hidden>
        <span class="rt-dots" aria-hidden="true"><i></i><i></i><i></i></span>
        <span>${isEn?'Thinking…':'考え中…'}</span>
      </div>
      <div class="rt-choices" role="group" aria-label="${isEn ? 'Suggested questions' : '質問の候補'}"></div>
      <form autocomplete="off">
        <input type="text" maxlength="200" aria-label="${askLabel}" placeholder="${askLabel}" enterkeyhint="send" spellcheck="false">
        <button type="submit" aria-label="${isEn ? 'Send' : '送信'}" disabled><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20V4M5 11L12 4L19 11"/></svg></button>
      </form>
      <p id="rt-limit"></p>
    </section>`
  const find = s => root.querySelector(s)
  const trigger = find('.rt-launch'), panel = find('#rt-panel'), close = find('.rt-close')
  const form = find('form'), input = find('input'), send = find('button[type=submit]')
  const log = find('.rt-log'), choices = find('.rt-choices')
  // A multi-megabyte sheet can exceed a browser's CSS custom property limit.
  // Each viewport clips one frame of the shared, embedded image.
  root.querySelectorAll('.rt-sprite').forEach(view => {
    const image = new Image()
    image.alt = ''
    image.draggable = false
    const fallback = () => { view.textContent = 'ROTA' }
    image.onerror = fallback
    if (!media.rotaSheet) return fallback()
    image.src = media.rotaSheet
    view.append(image)
  })

  // A stationary viewport corner, independent of the sprite's transform.
  // The browser tracks intersections. Scrolling never scans the document
  // or measures the launcher on the main thread.
  const mobile = matchMedia('(max-width: 730px)')
  const blockers = [
    'main .data', 'main .links', 'main .story p', 'main .kmcv-row',
    'main .kmcv-comparison', 'main .kmcv-mapline', 'main .kmcv-buttons',
    'main .quick', 'main .switches', 'main .indexhead h2', 'main .orb .tag',
    'main .controlCloud', 'main .socials', 'main .zoom span', 'main .pager',
    'footer [data-up]'
  ].join(',')
  let watcher, layoutFrame = 0, release = 0
  function place() {
    layoutFrame = 0
    if (trigger.hidden) return
    watcher?.disconnect()
    clearTimeout(release)
    if (mobile.matches || !window.IntersectionObserver) {
      trigger.classList.remove('rt-tucked')
      return
    }
    const box = root.getBoundingClientRect()
    if (!box.width || !box.height) return
    const viewport = document.documentElement.clientWidth
    const margin = Math.max(viewport*.035, (viewport-1550)/2)
    const size = Math.min(box.width, Math.max(24, margin-2))
    const shift = Math.max(0, viewport-box.right-1)
    trigger.style.setProperty('--rt-tuck', 'translate3d('+shift+'px,0,0) scale('+(size/box.width)+')')
    const near = new Set()
    const firstY = Math.max(0, Math.floor(box.top-60))
    const firstX = Math.max(0, Math.floor(box.left-5))
    watcher = new IntersectionObserver((updates, source) => {
      if (source !== watcher || trigger.hidden) return
      for (const update of updates) {
        if (update.isIntersecting && update.boundingClientRect.width) near.add(update.target)
        else near.delete(update.target)
      }
      clearTimeout(release)
      if (near.size) trigger.classList.add('rt-tucked')
      // Bridge narrow gaps between adjacent rows instead of bouncing.
      else release = setTimeout(() => trigger.classList.remove('rt-tucked'), 225)
    }, {rootMargin: -firstY+'px 0px 66px '+(-firstX)+'px'})
    document.querySelectorAll(blockers).forEach(node => watcher.observe(node))
  }
  function schedule() {
    if (!layoutFrame && !trigger.hidden) layoutFrame = requestAnimationFrame(place)
  }
  window.addEventListener('resize', schedule, {passive:true})
  const main = document.querySelector('main')
  if (main) {
    new MutationObserver(changes => {
      if (!mobile.matches && changes.some(change =>
        [...change.addedNodes, ...change.removedNodes].some(node => node.nodeType === 1)
      )) schedule()
    }).observe(main, {childList:true,subtree:true})
  }
  schedule()

  /*SEARCH*/

  const limit = find('#rt-limit'), reset = find('.rt-reset')
  const expand = find('.rt-history'), brief = find('.rt-brief'), placeName = find('.rt-place'), state = find('.rt-state')
  let offered = [], turns = [], inflight = null, composing = false
  let following = false, moving = false, locked = '', nearEnd = true
  const chapters = {pub:'pub',education:'education',awards:'awards',activities:'experience'}
  const pageLabels = isEn
    ? {home:'Home',artwork:'Artwork',startup:'Startup',experience:'Experience',pub:'Publications',education:'Education',awards:'Awards',activities:'Activities',research:'Research',map:'Site map',essay:'Life’s Work',contact:'Contact'}
    : {home:'ホーム',artwork:'制作',startup:'スタートアップ',experience:'経歴',pub:'論文・学会発表',education:'学歴',awards:'受賞',activities:'活動歴',research:'研究',map:'サイトマップ',essay:'ライフワーク',contact:'連絡先'}
  const labelFor = id => short[id] || entries[id]?.w.title || pageLabels[id] || section[id]
  const known = id => typeof id==='string' && (Object.hasOwn(entries,id) || Object.hasOwn(section,id))
  const apiId = id => typeof id==='string' && (Object.hasOwn(entries,id) || Object.hasOwn(pageLabels,id))
  function currentPage(){
    const hash = current || fromURL()
    if (hash==='rota' || Object.hasOwn(entries,hash)) return hash
    const top = document.querySelector('.top').offsetHeight
    if (hash==='experience') {
      for(const [id,slug] of Object.entries(chapters)){
        const b=document.getElementById('section-'+slug)?.getBoundingClientRect()
        if (b && b.top < top+innerHeight*.25 && b.bottom > top+innerHeight*.25) return id
      }
    } else if ((!hash || hash==='home') && main.querySelector('.collection')?.getBoundingClientRect().top < top+innerHeight*.25) return 'research'
    return apiId(hash) ? hash : 'home'
  }
  function updatePlace(){
    const id = currentPage()
    if(!moving && placeName.dataset.page !== id)offered=[]
    placeName.dataset.page = id
    find('.rt-about').hidden=id==='rota'
    const title = id==='rota'?tr('プロフィール','Profile'):labelFor(id) || pageLabels.home
    placeName.textContent = title
    placeName.title = title
  }
  function measureBrief(){
    const more=brief.scrollHeight>brief.clientHeight+1
    expand.classList.toggle('rt-more',more)
    expand.setAttribute('aria-label',more?expand.querySelector('span').textContent:historyLabel)
  }
  new ResizeObserver(measureBrief).observe(brief)
  function follow(value, text=''){
    following = value
    root.classList.toggle('rt-guiding',value)
    root.classList.toggle('rt-left',!!entries[currentPage()]?.a)
    expand.hidden = !value
    reset.hidden = value || !log.querySelector('.rt-user')
    log.hidden = choices.hidden = value
    brief.hidden = !value
    brief.textContent = text
    brief.scrollTop = 0
    if(value)measureBrief()
    input.placeholder = value ? (isEn ? 'Ask a follow-up' : '続けて質問する') : askLabel
    updatePlace()
    if(!value) log.scrollTop=log.scrollHeight
    limit.hidden=false
  }
  function holdWork(){
    const id=currentPage(), area=entries[id]?.a
    if((!pausedCloud || (locked && pinnedHere)) && area?.tab==='artwork' && area.projects.length>1){
      if(!pausedCloud)setMotionPaused(true,true)
      locked=id
    }
  }
  function releaseWork(){
    if(locked===currentPage() && pinnedHere)setMotionPaused(false)
    locked=''
  }
  function describe(id){
    if (Object.hasOwn(entries,id)) return viewingNotes[id] || entries[id].w.desc || entries[id].w.title
    if (/^social\d+$/.test(id)) {
      const title=profile.socials[+id.slice(6)].title
      return isEn ? 'Select the '+title+' icon on the homepage to visit Keigo’s profile.' : 'ホームの'+title+'のアイコンから、桂吾のプロフィールを開けるよ。'
    }
    if(isEn)return {
      rota:'I’m ROTA, Keigo’s portfolio guide. Here you can find out where my name comes from and why I like things that turn.',
      home:'You’ll find Keigo’s profile, essays and social links here.',
      research:'Keigo explores how people control humanoid robots and how 3D models can keep up with a changing world.',
      artwork:'Explore 4ZIGEN, personal projects and collaborations. Try Geocussion, an instrument you play by shaping sand.',
      startup:'With wakabar, you can listen to local stories as you cycle through a city.',
      pub:'Papers and presentations appear here, newest first, with authors and venues.',
      awards:'Here are the projects that won awards, along with the names and dates of the awards.',
      education:'Here’s where Keigo has studied, from his undergraduate degree to his current lab.',
      activities:'Choose a year to see which projects and roles overlapped.',
      experience:'Browse publications, awards, education and activities.',
      essay:'Keigo writes about the way people make sense of information by editing it.',
      map:'Browse research, artwork and wakabar, or switch to the list to see all the projects.',
      contact:'Select the envelope at the top of the page to email Keigo.'
    }[id] || labelFor(id)
    return {
      rota:'僕はROTA。ここでは僕の名前の由来や、好きなものを紹介しているよ。',
      home:'桂吾のプロフィールとライフワーク、SNSをまとめているよ。',
      research:'ヒューマノイドの遠隔操作や、変化する空間の3次元再構成に取り組んでいるよ。',
      artwork:'4ZIGEN、個人制作、共同制作から選べるよ。砂を叩いて音を鳴らすGeocussionはどう？',
      startup:'wakabarは、自転車で走りながら街の物語を聴けるサービスだよ。',
      pub:'論文と学会発表を新しい順に並べているよ。著者や発表先も確認できるよ。',
      awards:'受賞した作品と、賞の名前や時期を確認できるよ。',
      education:'大学から現在までの所属をまとめているよ。',
      activities:'年を選ぶと、その年に並行していた活動がわかるよ。',
      experience:'論文・学会発表、受賞、学歴、活動歴の順に読めるよ。',
      contact:'右上の封筒から桂吾にメールを書けるよ。'
    }[id] || labelFor(id)
  }
  function highlight(target) {
    if(!target)return
    target.classList.add('rt-target')
    setTimeout(()=>target.classList.remove('rt-target'),2400)
  }
  function showTarget(id, explanation='', recordVisit=true, activity) {
    if(!known(id) || panel.hidden)return
    stopRequest()
    moving=true
    try {
      input.blur()
      if(id==='map' || id==='essay'){
        if(id==='essay')navigate('home')
        const dialog=document.querySelector(id==='map'?'#universe':'#reading')
        const button=document.querySelector(id==='map'?'#starMap':'[data-essay]')
        follow(false)
        panel.hidden=true
        dialog.addEventListener('close',()=>{
          requestAnimationFrame(()=>{
            if(!trigger.hidden)return
            panel.hidden=false
            holdWork()
            if(id==='map' && entries[currentPage()]){
              offered=[currentPage()]
              follow(true,describe(currentPage()))
            }else follow(false)
            refreshChoices()
            size()
            ;(following?expand:mobile.matches?close:input).focus({preventScroll:true})
          })
        },{once:true})
        button.click()
        return
      }
      const chapter=chapters[id],social=/^social(\d+)$/.exec(id)
      const dest=chapter?'experience':social||id==='research'?'home':id
      if(id!=='contact' && current!==dest)navigate(dest)
      holdWork()
      const sectionNode=chapter?document.getElementById('section-'+chapter):id==='research'?main.querySelector('.collection'):null
      const target=social?main.querySelectorAll('.socials a')[Number(social[1])]:id==='contact'?document.querySelector('.top a[href^="mailto:"]'):null
      const story=entries[id]?main.querySelector('.story,.unmapped'):null
      const row=id==='activities' && activity ? sectionNode?.querySelector('[data-track-index="'+records.Experience.indexOf(activity)+'"]') : null
      const anchor=row || sectionNode || (mobile.matches && story) || (social && target)
      const position=()=>{
        if(anchor?.isConnected) {
          const offset=document.querySelector('.top').offsetHeight+18+(chapter && innerWidth<=960 ? main.querySelector('.kmcv-index').offsetHeight : 0)
          const y=anchor.getBoundingClientRect().top + scrollY-offset
          window.scrollTo({top:Math.max(0,y),behavior:'instant'})
        } else if(id!=='contact')window.scrollTo({top:0,behavior:'instant'})
        updatePlace()
      }
      position()
      requestAnimationFrame(()=>{if(following && current===dest)position()})
      highlight(target || row?.querySelector('.kmcv-name') || sectionNode?.querySelector('h2') || story?.querySelector('h1'))
      const text=explanation || (row ? activity.title+(isEn ? ' · ' : '　')+activity.sub : describe(id))
      if(recordVisit) {
        offered=[id]
        message(labelFor(id)+'\n'+text,[])
        remember('assistant',labelFor(id)+'\n'+text)
      }
      follow(true,text)
      size()
      ;(matchMedia('(pointer:coarse)').matches?brief:input).focus({preventScroll:true})
    } finally { moving=false }
  }
  function remember(role,content){
    turns.push({role,content})
    if(turns.length>8)turns.shift()
  }
  function message(text,ids,user=false,activity){
    const block=document.createElement('div')
    block.className=user?'rt-user':'rt-reply'
    const copy=document.createElement('p')
    copy.textContent=text
    block.append(copy)
    for(const id of ids){
      if(!known(id))continue
      const link=document.createElement('button')
      link.type='button'
      link.textContent=section[id] || labelFor(id)
      link.dataset.target=id
      link.addEventListener('click',()=>showTarget(id,'',true,activity))
      block.append(link)
    }
    log.append(block)
    while(log.children.length>25)log.firstElementChild.remove()
    log.scrollTop=log.scrollHeight
    nearEnd=true
  }
  function setBusy(value){
    state.hidden=!value
    panel.classList.toggle('rt-thinking',value)
    for(const el of choices.querySelectorAll('button'))el.disabled=value
    send.disabled=value || !input.value.trim()
    log.setAttribute('aria-busy',String(value))
  }
  function stopRequest(){
    inflight?.abort()
    inflight=null
    setBusy(false)
  }
  function contextFor(here,dest){
    return {
      surface:'portfolio-map', currentId:here, offeredIds:offered.filter(apiId),
      ...(apiId(dest) ? {requestedId:dest} : {})
    }
  }
  async function requestChat(question,context,controller){
    const timeout=setTimeout(()=>controller.abort(),16000)
    try{
      const result=await fetch('/api/portfolio-agent/chat',{
        method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
        body:JSON.stringify({language:isEn?'en':'ja',context,messages:[...turns,{role:'user',content:question}]})
      })
      if(!result.ok)throw Error('unavailable')
      const response=await result.json()
      if(!response || typeof response.message!=='string' || !response.message.trim() ||
        !Array.isArray(response.targetIds) || response.targetIds.length>3 || !response.targetIds.every(apiId))throw Error('invalid')
      return [response.message.trim(),[...new Set(response.targetIds)]]
    }finally{clearTimeout(timeout)}
  }

  // A request to display something can move within this portfolio. An
  // ordinary question, comparison or ambiguous choice just offers buttons.
  function directTarget(question,ids,unclear) {
    if(unclear || !ids.length)return null
    if(englishInput(question))return ids.length===1 && englishNavigation(question) ? ids[0] : null
    const q=norm(question).replace(/^(?:rota|ロタ|ロータ)/,'')
    if(/ないで|しない|ほしくない|開かず|移動せず|なくていい|見せなくて|開かない|見たくない|開いてい|開いてる|表示してい|表示してる|移動した(?!い)|案内してくれた|見せてくれた|以外|比べ|比較|違い|どっち|どちら|おすすめ|削除|消して|送って/.test(q))return null
    if(!/(?:見せて|見たい|みせて|みたい(?!な|に|だ)|開いて|開きたい|ひらいて|ひらきたい|開く$|表示して|移動して|移動したい|案内して|連れて|ジャンプして|飛んで|に行きたい|へ行く|^次(?:の作品|の研究|へ)?$|^前(?:の作品|の研究|へ)?$|^(?:第)?[0-9一二三四五六七八九]+(?:番目|番|つ目|つめ|個目)$|へ戻る|に戻る|に戻って|へ戻って|^showme|^goto|^open)/.test(q))return null
    if(ids.length===1)return ids[0]
    for(const [match,id] of [[/^(?:研究|研究一覧)(?:のページ)?(?:を|へ|に|見せて)/,'research'],[/^(?:制作|作品一覧)(?:のページ)?(?:を|へ|に|見せて)/,'artwork'],[/^(?:経歴|履歴書)(?:のページ)?(?:を|へ|に|見せて)/,'experience'],[/^(?:スタートアップ|wakabar|ワカバー)(?:のページ)?を/,'startup'],[/^(?:学歴|所属)を/,'education'],[/^(?:論文|論文一覧|学会発表)を/,'pub'],[/^ライフワークを/,'essay'],[/^(?:メール|連絡先)を/,'contact']]){
      if(match.test(q) && ids.includes(id))return id
    }
    return null
  }
  let speechTimer, introTimer
  function reactToReply(greeting=false){
    clearTimeout(speechTimer)
    panel.classList.remove('rt-speaking','rt-hello')
    if(reduce.matches)return
    panel.classList.add(greeting?'rt-hello':'rt-speaking')
    speechTimer=setTimeout(()=>panel.classList.remove('rt-speaking','rt-hello'),greeting?1160:780)
  }
  function stopIntro(){
    clearTimeout(introTimer)
    panel.classList.remove('rt-intro','rt-thinking')
    state.hidden=true
  }
  function presetPause(signal){
    return new Promise(resolve=>{
      const timer=setTimeout(resolve,460)
      signal.addEventListener('abort',()=>{clearTimeout(timer);resolve()},{once:true})
    })
  }
  async function ask(raw, source='input'){
    const q=raw.trim()
    if(!q || inflight || composing)return
    stopIntro()
    panel.classList.remove('rt-hello','rt-speaking')
    const here=currentPage()
    const [localText,localIds,unclear]=answer(q,here,offered)
    let dest=directTarget(q,localIds,unclear)
    const inGuide=following
    const byButton=source==='preset'
    const viewing=dest && dest!=='map' && dest!=='essay' && !(dest==='activities' && activityFor(q))
    const localReply=viewing ? describe(dest) : localText
    if(following && !dest)follow(false)
    message(q,[],true)
    reset.hidden=false
    let text=localReply,ids=localIds
    if(byButton && !reduce.matches){
      const controller=new AbortController()
      inflight=controller
      setBusy(true)
      await presetPause(controller.signal)
      if(inflight!==controller)return
      inflight=null
      setBusy(false)
    }else if(!byButton){
      // A typed question always goes to the model, even when its text happens
      // to match a preset, an ordinal or a recognized navigation command.
      const controller=new AbortController()
      inflight=controller
      setBusy(true)
      const fallback=(isEn?'AI is unavailable right now. I searched the site instead.\n':'今はAIに接続できないので、サイト内で探したよ。\n')+localReply
      try{
        const result=await requestChat(q,contextFor(here,dest),controller)
        if(inflight!==controller)return
        text=result[0]
        // The site supplies handles for SNS links. They are not model output.
        if(!localIds.some(id=>!apiId(id)))ids=result[1]
        // Never turn an unresolved ordinal or an ambiguous local match into
        // a surprise page change. The visitor can choose the suggested link.
        if(!dest && !unclear && ids.length===1)dest=directTarget(q,ids,false)
      }catch{
        if(inflight!==controller)return
        text=fallback
      }finally{
        if(inflight===controller){inflight=null;setBusy(false)}
      }
    }
    if(panel.hidden || here!==currentPage())return
    const activity=dest==='activities'||ids.includes('activities')?activityFor(q):null
    remember('user',q)
    remember('assistant',text)
    const menu=dest?[]:ids.filter(id=>ids.length>1 || id!==here || !entries[here])
    message(text,menu,false,activity)
    if(dest)offered=[dest]
    else offered=menu.length?menu:ids
    refreshChoices()
    reactToReply()
    if(dest)showTarget(dest,text,false,activity)
    else if(inGuide && !menu.length && entries[here] && !unclear){
      const summary=text.includes('\n') && text.startsWith(entries[here].w.title)?text.split('\n').slice(1).join('\n'):text
      follow(true,summary===entries[here].w.desc?describe(here):summary)
    }
  }
  function refreshChoices(){
    const id=currentPage(),entry=entries[id]
    const questions=isEn ? (
      entry ? [entry.tab==='home'?'About this research':entry.tab==='startup'?'About this service':'About this work','Similar projects',entry.a?.projects.length>1?'Show next':'What else?']
      : id==='artwork'?['Bubble works','Personal projects','Show collaboration']
      : id==='startup'?['Show audio tours','Show safety alerts']
      : (id==='experience'||Object.hasOwn(chapters,id))?['Show papers','Show awards','Show activities']
      : ['Any recs?','Show the sand instrument','Find papers']
    ) : entry
      ? [entry.tab==='home'?'この研究について':entry.tab==='startup'?'このサービスについて':'この作品について','似たものは？',entry.a?.projects.length>1?'次を見せて':'ほかには？']
      : id==='artwork'?['泡の作品','個人制作','共同制作を見せて']
      : id==='startup'?['音声ツアーを見せて','安全支援を見せて']
      : (id==='experience'||Object.hasOwn(chapters,id))?['論文一覧を見せて','受賞歴を見せて','活動歴を見せて']
      : ['おすすめは？','砂の楽器を見せて','論文を探す']
    choices.replaceChildren()
    for(const q of questions){
      const button=document.createElement('button')
      button.type='button'
      button.textContent=q
      button.onclick=()=>ask(q,'preset')
      choices.append(button)
    }
  }
  function size(){
    const view=window.visualViewport
    if(!view || panel.hidden)return
    root.style.setProperty('--rt-height',Math.floor(view.height)+'px')
    root.style.setProperty('--rt-keyboard',Math.max(0,innerHeight-view.height-view.offsetTop)+'px')
    root.classList.toggle('rt-short',view.height<430)
    if(nearEnd)log.scrollTop=log.scrollHeight
  }
  function welcome(animate=true){
    // The greeting is local. It never enters the model context or blocks a question.
    const greet=()=>{
      stopIntro()
      if(panel.hidden || log.childElementCount)return
      message(isEn?'Hi, I’m ROTA!\nI can show you Keigo’s research and artwork. What are you curious about?':'こんにちは、ROTAだよ。\n桂吾の研究や作品を案内するよ。何を見てみたい？',[])
      reactToReply(true)
    }
    if(reduce.matches || !animate){greet();return}
    panel.classList.add('rt-intro','rt-thinking')
    state.hidden=false
    introTimer=setTimeout(greet,1000)
  }
  function show(){
    holdWork()
    panel.hidden=false
    trigger.hidden=true
    trigger.setAttribute('aria-expanded','true')
    follow(false)
    refreshChoices()
    size()
    if(!log.children.length)welcome()
    const target=matchMedia('(pointer:coarse)').matches?close:input
    target.focus({preventScroll:true})
  }
  function hide(restore=true){
    if(panel.hidden)return
    stopIntro()
    clearTimeout(speechTimer)
    panel.classList.remove('rt-speaking','rt-hello')
    stopRequest()
    panel.hidden=true
    trigger.hidden=false
    trigger.setAttribute('aria-expanded','false')
    root.classList.remove('rt-guiding','rt-left')
    releaseWork()
    schedule()
    if(restore)trigger.focus({preventScroll:true})
  }
  limit.textContent=isEn?'Only typed questions and OpenAI’s replies go to Slack.':'自由入力の質問とOpenAIの回答だけをSlackに記録します。'
  limit.title=isEn?'When you type a question, OpenAI receives it with recent messages and the IDs of the page and suggestions. Only that question and the AI’s reply are logged in Slack. Suggested questions are answered locally.':'自由入力時に直近の会話とページ・候補のIDをOpenAIに送ります。運営者のSlackに記録するのは、入力した質問とAIの回答だけです。おすすめボタンのやり取りは記録しません。'
  reset.onclick=()=>{
    stopRequest()
    offered=[]
    turns=[]
    input.value=''
    send.disabled=true
    log.replaceChildren()
    welcome(false)
    follow(false)
    input.focus({preventScroll:true})
  }
  expand.onclick=()=>{
    // A map selection or a scroll can change the guide without adding a chat turn.
    const note=brief.textContent
    const last=log.lastElementChild?.querySelector('p')?.textContent
    if(note && last!==note && !last?.endsWith('\n'+note))message(note,[])
    follow(false)
    refreshChoices()
    ;(mobile.matches?close:input).focus({preventScroll:true})
  }
  trigger.addEventListener('click',show)
  close.addEventListener('click',()=>hide())
  root.addEventListener('click',e=>e.stopPropagation())
  root.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.isComposing || composing || e.keyCode===229)return
    if(e.key==='Escape' && !panel.hidden){e.preventDefault();hide()}
  })
  document.addEventListener('pointerdown',e=>{
    if(!root.contains(e.target))hide(false)
  },true)
  root.addEventListener('focusout',e=>{
    if(!moving && !panel.hidden && e.relatedTarget && !root.contains(e.relatedTarget))hide(false)
  })
  window.addEventListener('popstate',()=>hide(false))
  let tick=0
  window.addEventListener('scroll',()=>{
    if(!panel.hidden && !tick)tick=requestAnimationFrame(()=>{
      tick=0
      if(panel.hidden)return
      const old=placeName.title
      updatePlace()
      if(old!==placeName.title){
        if(inflight)stopRequest()
        if(following)follow(true,describe(currentPage()))
        refreshChoices()
      }
    })
  },{passive:true})
  window.visualViewport?.addEventListener('resize',size)
  window.visualViewport?.addEventListener('scroll',size)
  log.addEventListener('scroll',()=>{if(!log.hidden)nearEnd=log.scrollHeight-log.scrollTop-log.clientHeight<45},{passive:true})
  input.addEventListener('compositionstart',()=>{composing=true})
  input.addEventListener('compositionend',()=>{composing=false})
  input.addEventListener('input',()=>{send.disabled=!!inflight || !input.value.trim()})
  form.addEventListener('submit',e=>{
    e.preventDefault()
    e.stopPropagation()
    if(inflight || composing || !input.value.trim())return
    const q=input.value
    input.value=''
    send.disabled=true
    if(mobile.matches || matchMedia('(pointer:coarse)').matches)input.blur()
    ask(q)
  })
}
