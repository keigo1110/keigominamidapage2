  const norm = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[^\p{Letter}\p{Number}]/gu, '')
  const projects = Object.values(entries).map(entry => entry.w)
  const aliases = {
    'warping-the-workspace': ['warping','workspace','手の届く','手を伸ばす','視野','リーチ','空間を歪める'],
    'agency-perception': ['agency','エージェンシー','人とai','人間とai','人間かai','人かai','見分け'],
    'scope-gs': ['scope','動的環境','逐次更新','オンライン更新'],
    'incremental-gaussian-splatting': ['incremental','単眼','siggraph'],
    'augmented-leap': ['leap','ジャンプ','跳躍','ドローン','drone','推力','重力'],
    recertif: ['作業状況'], fstl: ['fstl','枝刈り'],
    artwork1: ['砂','楽器','ジオカッション'], artwork2: ['キャパシタ','エネルギー'],
    artwork3: ['cotton','わたの作品','プラスチックのわた','綿'], artwork4: ['液体','メタモルフォーゼ'],
    artwork5: ['プカプカ','ドスン'], artwork6: ['香り','におい'], artwork7: ['機械生物','原生'],
    artwork8: ['シャボン','bubbles','波打ち際'], artwork9: ['共同制作','研究集録','研究収録','405論文','論文集'],
    oProject1: ['入退室','学生証'], oProject2: ['turtlebot','身体操作'],
    oProject3: ['lidar','ライダー','rviz'], oProject4: ['excel','エクセル'],
    oProject5: ['4zigenのサイト','4zigenのhp','4zigenのホームページ'],
    oProject6: ['暦本研の年表','研究年表','年表の地図'], oProject7: ['語源','辞書','翻訳','類語','lexi'],
    oProject8: ['会議','議論','ディスカッション'], tours: ['ツアー','観光','街の声','ガイド音声','音声ガイド'],
    safety: ['安全支援','危険','音声警告','事故','自転車の安全']
  }
  const short = {'agency-perception':isEn?'Human or AI control?':'人とAIの遠隔操作を見分ける研究', 'fstl':'FSTL'}
  const index = projects.map(w => ({w, terms:[w.title, ...(aliases[w.id] || [])].map(norm).filter(Boolean)}))
  const section = isEn ? {
    map:'Open site map', home:'Home', artwork:'Artwork', startup:'wakabar', experience:'Experience',
    pub:'Publications', education:'Education', awards:'Awards', activities:'Activities',
    essay:'Read Life’s Work', contact:'Contact Keigo', research:'Research'
  } : {
    map:'サイトマップを開く', home:'ホームを見る', artwork:'制作を見る', startup:'wakabarを見る', experience:'経歴を見る',
    pub:'論文・学会発表を見る', education:'学歴を見る', awards:'受賞を見る', activities:'活動歴を見る',
    essay:'ライフワークを読む', contact:'連絡先を見る', research:'研究一覧を見る'
  }
  function projectReply(w) {
    const meta = [w.venue,w.date].filter(Boolean).join(' · ')
    const heading = meta ? w.title + (isEn ? ' (' + meta + ')' : '（' + meta + '）') : w.title
    const description = isEn && /^I\b/.test(w.desc) ? viewingNotes[w.id] : w.desc
    return [heading + (description ? '\n' + description : ''), [w.id]]
  }
  const first = ['warping-the-workspace','artwork1','tours']
  // Only IDs registered by the page can become reply buttons. In particular,
  // never use a link, project key or navigation target supplied as free text.
  const rotaNetworks = profile.socials.map(({title}, i) => {
    const id = 'social' + i
    section[id] = isEn ? 'Find Keigo on ' + title : title + 'を見る'
    return {id, title, key:norm(title)}
  })
  const rotaPapers = new Map()
  for (const w of projects) {
    // Presentation titles can differ from the shorter titles on the cards.
    const paper = records.Publications.find(p => p.url && w.links?.some(l => l.url === p.url))
    if (paper) rotaPapers.set(w.id, paper)
  }
  const rotaRelated = [
    ['artwork8','artwork4'], ['oProject4','oProject6'], ['oProject6','artwork9'],
    ['oProject7','oProject8'], ['oProject2','warping-the-workspace','agency-perception','recertif'],
    ['oProject3','incremental-gaussian-splatting','scope-gs'], ['artwork2','artwork7'],
    ['artwork1','artwork3'], ['artwork5','artwork6'], ['artwork1','oProject5']
  ]
  function activityFor(question) {
    const q=norm(question)
    if (/活動歴|活動一覧/.test(q) && !/の活動歴|での活動歴/.test(q)) return undefined
    return records.Experience.find(row=>q.includes(norm(row.title))
      || (row.links?.some(link=>link.url.includes('ichiro_tsuda')) && /津田一郎|連想記憶|少年の憂鬱|tsuda|associativememory|boysmelancholy|illustration(?:editorial)?desk/.test(q))
      || (row.title==='Sony CSL' && /sony|ソニーcsl/.test(q)))
  }
  function adjacentProject(work, backwards) {
    const siblings = entries[work.id].a?.projects || []
    if (siblings.length < 2) return null
    const at = siblings.findIndex(w => w.id === work.id)
    return siblings[(at + (backwards ? -1 : 1) + siblings.length) % siblings.length]
  }
  function relatedIds(seeds, prior, similar, topic) {
    const skip = new Set([...seeds, ...prior].map(w => w.id))
    const neighbors = new Set()
    const add = id => { if (Object.hasOwn(entries,id) && !skip.has(id) && (!topic || entries[id].tab === topic)) neighbors.add(id) }
    if (similar) for (const w of seeds) {
      for (const group of rotaRelated) if (group.includes(w.id)) group.forEach(add)
    }
    if (!neighbors.size) for (const w of seeds) {
      entries[w.id].a?.projects.forEach(item => add(item.id))
    }
    if (!neighbors.size && seeds.length) {
      const tabs = new Set(seeds.map(w=>entries[w.id].tab))
      projects.filter(w=>tabs.has(entries[w.id].tab)).forEach(w=>add(w.id))
    }
    return [...neighbors].slice(0,4)
  }
  // Keep navigation local. A question can name a work without asking the
  // browser to open it. Match complete English words (not X in "Excel").
  const words = text => String(text).normalize('NFKC').toLowerCase().replace(/[’']/g,'')
    .replace(/[^\p{Letter}\p{Number}]+/gu,' ').trim()
  const phrase = text => words(text).replace(/^rota /,'').replace(/^please /,'').replace(/ please$/,'')
  const englishInput = text => !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)
    && (isEn || /\b(show|open|go to|take me|next|previous|first|second|third|fourth|what|where|when|how|who)\b/i.test(text))
  const command = /^(?:(?:(?:can|could|would) you|id like to|i want to) )?(?:please )?(?:show(?: me)?|open|take me to|bring me to|go (?:back )?to|jump to|navigate to|visit|view|see|let me see) /
  const ordinal = /^(?:the )?(?:number |option )?(first|second|third|fourth|last|[1-9](?:st|nd|rd|th)?)(?: one| option| project| work| recommendation| suggestion)?$/
  const adjacent = /^(?:the )?(next|previous|prev)(?: one| project| work| study| item)?$/
  function englishNavigation(text) {
    const q = phrase(text)
    // A conjunction may be part of a title ("Human and AI Agency").
    if (command.test(q) && projects.some(w=>words(w.title)===q.replace(command,''))) return true
    if (/\b(no|not|never|dont|without|instead|except|avoid|versus|vs|and|or|between|compare|difference|different|recommend|why|what|whether|how|if|source|send|delete|remove)\b/.test(q)) return false
    return command.test(q) || adjacent.test(q) || ordinal.test(q)
  }
  const englishAliases = {
    'warping-the-workspace': ['warping','workspace','robot reach','field of view','global zoom'],
    'agency-perception': ['agency perception','human or ai','ai control'],
    'scope-gs': ['scope','dynamic scene','view dependent'],
    'incremental-gaussian-splatting': ['incremental','monocular','single camera','siggraph'],
    'augmented-leap': ['leap','drone','drone jump','jumping','wearable drone'],
    recertif: ['robot status'], fstl: ['fstl','pruning'],
    artwork1: ['sand','sandbox','sand instrument'], artwork2: ['supercapacitor','capacitor'],
    artwork3: ['cotton','plastic fiber'], artwork4: ['foam','liquid'],
    artwork6: ['scent','aroma','nozoko'], artwork7: ['mechanical creatures'],
    artwork8: ['soap bubbles'], artwork9: ['collaboration','collaborations','collaborative work','research archive','405 papers'],
    oProject1: ['check in','student id'], oProject2: ['turtlebot','turtlebot3'],
    oProject3: ['lidar','rviz'], oProject4: ['excel','spreadsheet'],
    oProject5: ['4zigen website'], oProject6: ['lab timeline','research chronicle'],
    oProject7: ['etymology','dictionary','synonyms','word origins'], oProject8: ['meeting','meetings','discussion'],
    tours: ['tour','tours','audio guide','audio guides'], safety: ['safety','alerts','hazards','hazard alerts']
  }
  const englishIndex = projects.map(w=>({
    w, terms:[w.title,rotaPapers.get(w.id)?.title,...(englishAliases[w.id] || [])].filter(Boolean).map(words)
  }))
  function englishAnswer(text,currentId,here,offered,prior) {
    const q = phrase(text).replace(command,'').replace(/^(?:the |his |keigos |keigo minamidas )/,'')
    const contains = term => (' '+q+' ').includes(' '+term+' ')
    const choose = (copy,ids=['research','artwork','startup']) => [copy,ids,true]
    const which = () => choose('Which one do you mean? Try a title or a number.',offered.length?offered:undefined)
    const refer = id => entries[id] ? projectReply(entries[id].w) : [describe(id),[id]]
    const selected = ordinal.exec(q)?.[1]
    if (selected) {
      const n = {first:1,second:2,third:3,fourth:4,last:offered.length}[selected] ?? parseInt(selected,10)
      return offered[n-1] ? refer(offered[n-1]) : which()
    }
    const step = adjacent.exec(q)?.[1]
    if (step) {
      const base = here || (prior.length===1 && prior[0])
      if (!base) return which()
      const next = adjacentProject(base,step!=='next')
      return next ? projectReply(next) : ['That’s the only project in this group. Try another topic in the site map.', ['map'],true]
    }
    if (/\b(privacy|openai|slack|logged|logging|stored|saved|data sharing)\b/.test(q)) {
      return ['When you type, OpenAI receives your question, recent messages and the page and choice IDs. Only that question and the AI’s reply go to Slack. Suggested questions are answered locally.',[]]
    }
    if (/^(?:rota|who are you|what is rota|who is rota|what can you do|help)$/.test(q)) {
      return ['I’m ROTA, Keigo’s portfolio guide. Ask about a project, or say “show me” and its name to go there.', ['map','research','artwork']]
    }
    if (/^(?:hi|hey|hello)(?: rota)?$/.test(q)) return ['Hi, I’m ROTA. Where would you like to start?', ['research','artwork','startup']]
    if (/^(?:thanks|thank you)$/.test(q)) return ['You’re welcome!',[]]
    if (/\b(any recs|recommendations?|recommend|where to start|where should i start)\b/.test(q)) {
      return ['How far can you reach through a robot? What does sand sound like? What can you hear on a bike ride? Pick one to explore.',first]
    }
    const network = rotaNetworks.find(({key})=>key==='note' ? /^(?:note|note profile|note account)$/.test(q) :
      contains(key) || (key==='x' && contains('twitter')))
    if (network) return ['Keigo’s '+network.title+' profile is linked on the homepage.',[network.id]]
    const sectionId = [
      ['map',/\b(?:site ?map|site overview)\b/], ['contact',/\b(?:contact|email|e mail|mail)\b/],
      ['home',/^(?:home|homepage|profile|social links|social media)$/], ['artwork',/^(?:artwork|artworks|works|art|projects)$/],
      ['startup',/^(?:startup|wakabar)$/], ['experience',/^(?:experience|resume|cv|career)$/],
      ['research',/^(?:research|research projects|research list)$/], ['pub',/^(?:papers?|publications?|presentations?)$/],
      ['awards',/^(?:awards?|honors)$/], ['activities',/^(?:activities|activity history|work experience)$/],
      ['education',/^(?:education|academic background)$/], ['essay',/\b(?:lifes? work|essay|editing as software|ars combinatoria)\b/]
    ].find(([,pattern])=>pattern.test(q.replace(/^list of | (?:page|list)$/g,'')))?.[0]
    if (sectionId) return refer(sectionId)
    const matches = englishIndex.filter(item=>item.terms.some(contains)).map(item=>item.w)
    const similar = /\b(?:similar|related|projects? like|works? like|something like)\b/.test(q)
    const other = /^(?:what else|anything else|(?:other|more) (?:projects|works?))$/.test(q)
    if (similar || other) {
      const seeds = matches.length ? matches : here ? [here] : prior
      const ids = relatedIds(seeds,prior,similar)
      return ids.length ? ['You might also like these.',ids,true] : choose('Try another part of the portfolio.')
    }
    if (/\b(?:compare|versus|vs|difference|different)\b/.test(q)) {
      const pair = matches.length ? matches : /\bbubbles?\b/.test(q) ? [entries.artwork8.w,entries.artwork4.w] : prior
      return pair.length===2 ? [pair.map(w=>w.title+'\n'+w.desc).join('\n\n'),pair.map(w=>w.id),true] : which()
    }
    if (matches.length>1) return choose('Which project would you like to see?',matches.slice(0,4).map(w=>w.id))
    const target = matches[0] || (/\b(?:this|current)\b/.test(q) ? here :
      /^(?:it|that|tell me more|more|when|who wrote|what year|where was)\b/.test(q) ? (offered.length===1 ? prior[0] : !offered.length && here) : null)
    if (target) {
      const paper = rotaPapers.get(target.id)
      if (paper && /\b(paper|authors?|who wrote|published|publication|presented|venue|conference)\b/.test(q)) {
        return [[paper.title,paper.sub,paper.date].join('\n'),[target.id,'pub']]
      }
      if (/\b(?:what year|when|date)\b/.test(q)) return [target.date ? target.title+' · '+target.date : 'This project has no date listed.',[target.id]]
      if (/\b(?:notice|look for|watch for|more)\b/.test(q)) return [describe(target.id),[target.id]]
      return projectReply(target)
    }
    if (/\b(?:this page|current page)\b/.test(q)) return currentId==='rota' ? [describe(currentId),[]] : refer(currentId)
    if (/\b(?:bubbles?|bubble works)\b/.test(q)) return choose('Edge of Bubbles moves like waves. In Metransfer, liquid turns to foam and back. Which would you like to see?', ['artwork8','artwork4'])
    if (/\b(?:personal projects|personal work|solo projects|tools)\b/.test(q)) return ['kAIgi finds evidence during a discussion. LexiAtlas traces the origins of words.', ['oProject8','oProject7','artwork']]
    if (/\b(?:papers?|publications?|presentations?|arxiv|uist|jsai)\b/.test(q)) {
      const filter = q.match(/\b(?:20\d\d|arxiv|uist|jsai)\b/g) || []
      if (!filter.length) return ['There are '+records.Publications.length+' papers and presentations in Experience. You can also look up a title or year.', ['pub','research']]
      const ids = [...rotaPapers].filter(([,p])=>filter.every(term=>words([p.date,p.sub,...(p.links || []).map(l=>l.name)].join(' ')).includes(term))).map(([id])=>id)
      return ids.length ? ['Here are the matching papers.',ids.slice(0,4)] : choose('I couldn’t find a match. Browse all publications?', ['pub'])
    }
    if (/\b(?:activities|roles?|sony|tsuda|illustration|associative memory|editorial|exhibition|robot club|born|work experience)\b/.test(q)) {
      const row = activityFor(q)
      return [row ? row.title+' · '+row.date+'\n'+row.sub : describe('activities'),['activities']]
    }
    if (/\b(?:education|university|study|phd|doctoral|degree|school)\b/.test(q)) return refer('education')
    if (/\b(?:awards?|gugen)\b/.test(q)) return refer('awards')
    if (/\b(?:humanoids?|teleoperation|robots?|unitree|g1)\b/.test(q)) return choose('One study explores how far the operator can reach. The other asks if you can tell who controls the robot.', ['warping-the-workspace','agency-perception'])
    if (/\b(?:3d|reconstruction|gaussian|splatting)\b/.test(q)) return choose('One project rebuilds a space using one camera. The other updates a scene as objects move.', ['incremental-gaussian-splatting','scope-gs'])
    if (/\b(?:wakabar|cycling|bicycle|bike|startup)\b/.test(q)) return ['wakabar offers audio tours and safety alerts for cyclists.', ['tours','safety','startup']]
    if (/\b(?:4zigen|artworks?|installations?)\b/.test(q)) return ['Try a sand instrument or a colony of tiny mechanical creatures that respond to touch.', ['artwork1','artwork7','artwork']]
    if (/\b(?:research|hci|human augmentation)\b/.test(q)) return ['Keigo studies humanoid teleoperation, 3D reconstruction and jumping with a wearable drone.', ['warping-the-workspace','scope-gs','augmented-leap']]
    if (/\b(?:keigo|minamida|profile)\b/.test(q)) return ['Keigo Minamida studies human–computer interaction at the University of Tokyo. He also makes art with 4ZIGEN and develops wakabar.', ['home','essay','experience']]
    return choose('I couldn’t find that here. Try a project name or a word like “sand”, “robot” or “cycling”.')
  }
  function answer(text, currentId, offeredIds = []) {
    const valid = id => typeof id === 'string' && (Object.hasOwn(entries,id) || Object.hasOwn(section,id))
    const offered = Array.isArray(offeredIds) ? offeredIds.filter(valid) : []
    const here = valid(currentId) ? entries[currentId]?.w : null
    const prior = offered.map(id => entries[id]?.w).filter(Boolean)
    if (englishInput(text)) return englishAnswer(text,currentId,here,offered,prior)
    const route = ['research','artwork','startup']
    const unclear = (prompt, ids = route) => [prompt, ids, true]
    const label = w => short[w.id] || w.title
    const raw = norm(text)
    const q = raw.replace(/^(?:rota|ロータ|ロタ)(?=.+)/,'')
      .replace(/(?:について(?:教えて)?|って何|を教えて|とは|は|を探す|を探して|を見たい|を開いて|を見せて)$/u,'')
    const chosen = q && index.find(({w}) => norm(w.title) === q || norm(rotaPapers.get(w.id)?.title) === q)
    if (chosen) return projectReply(chosen.w)
    if (/送信|送られ|保存|履歴を消|プライバシー|privacy|外部に|外部通信|データの扱い|どこに送|openai|slack|スラック/.test(raw)) {
      return ['自由入力にはOpenAIのAIが答えるよ。そのとき直近の会話とページ・候補のIDも送るよ。運営者のSlackに記録するのは、入力した質問とAIの回答だけだよ。おすすめボタンのやり取りは記録しないよ。', []]
    }
    if (/^(?:rota|ロータ|ロタ)(?:って|とは|のこと|は|の名前|の由来|について)?(?:誰|何|何者|教えて|どんな子|どんな人|どういう意味)?$|^(?:君|あなた)は誰|計算機魔法/.test(raw)) {
      return ['僕はROTA。桂吾がつくった計算機魔法使いだよ。名前はラテン語の rotare（回るもの）から。気になる作品まで案内するよ。', first.slice(0,2)]
    }
    if (/^(?:君|あなた|このチャット|ここ)?(?:は|で)?(?:何ができる|何が出来る|なにができる|の使い方|できること|使い方)(?:の|か|のか|のかな|のですか)?$/.test(q)) {
      return ['作品名やキーワードで探したり、今のページについて答えたりできるよ。候補を出した後は「2番目」「ほかには？」でも聞いてみて。', ['map','research','artwork']]
    }
    if (!q) return unclear('作品名や、探したいことを短い言葉で教えてね。')
    if (/^(?:こんにちは|こんばんは|やあ|はじめまして|よろしく|hello|hi)$/.test(raw.replace(/^rota/,''))) {
      return ['こんにちは、ROTAだよ。桂吾の研究や作品を案内するよ。どこから見てみる？', route]
    }
    if (/^(?:ありがとう|ありがと|助かった|thanks)(?:ございます|ございました)?$/.test(q)) return ['どういたしまして。また気になるものがあったら聞いてね。', []]
    const network = rotaNetworks.find(({key}) => key === 'x'
      ? /^(?:桂吾|南田桂吾|keigo)?(?:さん)?の?x(?:の?アカウント|を見せて|を知りたい|を開く|のリンク|はどこ)?$|twitter|ツイッター/.test(q)
      : q.includes(key) || (key === 'instagram' && q.includes('インスタ')) || (key === 'tiktok' && q.includes('ティックトック')) || (key === 'github' && q.includes('ギットハブ')))
    if (network) return ['桂吾の' + network.title + 'はこちらから見られるよ。', [network.id]]
    if (/連絡|メール|問合|問い合わせ|sns|contact|mail|ソーシャル/.test(q)) {
      if (/sns|ソーシャル/.test(q)) return ['ホームに' + rotaNetworks.map(n=>n.title).join('、') + 'のリンクがあるよ。サービス名でも探せるよ。', ['home']]
      return ['メールはページ上部の封筒のマークから送れるよ。SNSへのリンクはホームにあるよ。', ['contact','home']]
    }
    if (/サイトマップ|全体図|全体を見る|サイトの案内|サイトの使い方|操作方法|星図|銀河|惑星/.test(q)) {
      return ['サイトマップから研究、制作、スタートアップをまとめて見られるよ。右下の「一覧」からタイトルでも探せるよ。', ['map']]
    }

    // Match the order of the visible buttons, including section shortcuts.
    const numbered = q.replace(/^ひとつ/,'一つ').replace(/^ふたつ/,'二つ')
      .replace(/^いちばんめ/,'一番目').replace(/^にばんめ/,'二番目').replace(/^さんばんめ/,'三番目')
    const ordinal = numbered.match(/^(?:さっきの|その|上から|候補の|第)?([0-9]+|[一二三四五六七八九])(?:番[目め]?|[つ個件本点][目め])?(?:$|の|を|が|で|に|見|教|開|お願い|詳)/)
    const position = ordinal && ordinal[1].length <= 2
      ? (Number(ordinal[1]) || '一二三四五六七八九'.indexOf(ordinal[1])+1)
      : /^(最初|一番上|前者)(の|を|$)/.test(q) ? 1 : /^(最後|一番下|後者)(の|を|$)/.test(q) ? offered.length : null
    const refer = id => entries[id]?.w ? projectReply(entries[id].w) : ['「' + section[id] + '」を押してね。', [id]]
    const which = () => unclear('どれについて知りたい？　候補の番号か名前で教えてね。', offered.length ? offered : route)
    const direct = [
      ['home',/^(?:ホーム|トップ|トップページ|home)$/], ['research',/^(?:研究一覧|研究の一覧|研究ページ)$/],
      ['artwork',/^(?:制作一覧|作品一覧|制作の一覧|制作ページ)$/], ['startup',/^スタートアップ一覧$/],
      ['pub',/^(?:論文一覧|論文の一覧|学会発表の一覧)$/], ['experience',/^経歴ページ$/]
    ].find(([,pattern])=>pattern.test(q.replace(/へ戻る|に戻る|へ戻って|に戻って|(?:へ|に)移動(?:して|したい)?$|へ$|を開く$/,'')))
    if (direct) return refer(direct[0])
    let target
    if (position !== null) {
      const id = offered[position-1]
      if (!id) return which()
      if (!entries[id]) return refer(id)
      target = entries[id].w
    }
    const paperRequest = /論文|発表|学会|著者|共著|arxiv|doi|pdf|paper|publication|掲載誌|発表先/.test(q)
    const dateRequest = /何年|いつ|発表年|制作年|公開年|発表日|制作日|時期|年度/.test(q)
    const similar = /似て|似た|類似|関連する|関連の|関連作品|関連研究|近い作品|同じテーマ/.test(q)
    const others = /ほか|他に|他の|別の|もうひとつ|もう一つ|もっと見/.test(q)
    const backwards = /(?:^|その|の)前(?:の|へ|に|を|$)|一つ前|ひとつ前|戻って/.test(q)
    const adjacent = backwards || /(?:^|その|の)次(?:の|へ|に|を|$)|一つ次|ひとつ次/.test(q)
    const thisPage = /この(?:作品|研究|論文|アプリ|サービス|プロジェクト|ページ|制作|ツール|地点)|(?:今|いま|現在)(?:の|見て|開いて|開いた|表示)|見ている作品|^(?:見どころ|どこに注目|何が面白|どこが面白)/.test(q)
    const thatOne = /^(?:その|それ|そこ|あれ|さっき|先ほど|今話した|前に出た|同じもの|これ)/.test(q)
    const more = /^(?:もっと|もう少し|さらに)?(?:詳し|くわし|知りたい|続き|詳細|見せて|教えて|見たい|開いて|どんなもの|どんな内容|どういうもの|どう使う|何ができ)/.test(q)
    const links = /リンク|サイトを|公式サイト|url|デモ|動画|映像|資料|スライド/.test(q)
    const year = q.match(/(?:19|20)[0-9]{2}/)?.[0]
    const named = index.filter(x => x.terms.some(term => q.includes(term)))
    const full = named.filter(x => q.includes(norm(x.w.title)))
    const hits = (full.length ? full : named).map(x => x.w)
    if (!target && hits.length === 1) target = hits[0]
    const options = (works, prompt) => [prompt, works.slice(0,4).map(w=>w.id)]
    if (/違い|どう違う|何が違う|比較|比べて/.test(q)) {
      const pair = hits.length ? hits : /泡|あわ/.test(q) ? [entries.artwork8.w,entries.artwork4.w] : prior
      if (pair.length === 2) return options(pair, pair.map(w=>label(w) + '\n' + w.desc).join('\n\n'))
      if (!hits.length) return unclear('どの二つを比べたい？　名前を二つ教えてね。', offered.length ? offered : route)
    }
    const onPage = thisPage || (adjacent && !thatOne)
    const metadata = /^(?:著者|共著者|誰と|だれと|どこで発表|発表先|タイトル|どの学会|論文のリンク|開催地|会場)/.test(q)
    const followUp = /^(?:何年|いつ|発表年|制作年|公開年|発表日|制作日|時期|年度|リンク|サイトを|公式サイト|url|デモ|動画|映像|資料|スライド)/.test(q)
    if (!target && !hits.length && (thisPage || thatOne || adjacent || more || similar || followUp || metadata)) {
      if (thisPage && currentId==='rota' && /ページ/.test(q)) return [describe(currentId),[]]
      if (thisPage && !here && valid(currentId) && /ページ/.test(q)) return [describe(currentId),[currentId]]
      if (!onPage && prior.length > 1 && (thatOne || more || dateRequest || links || metadata)) return which()
      target = onPage && here ? here : prior.length === 1 ? prior[0] : here
    }
    if (target && adjacent) {
      const next = adjacentProject(target,backwards)
      if (!next) return ['このテーマで紹介しているのは「' + label(target) + '」の1件だよ。別のテーマはサイトマップから探せるよ。', []]
      return projectReply(next)
    }
    if (!target && adjacent) return which()
    if (similar || others) {
      const topic = /研究|論文/.test(q) ? 'home' : /作品|制作/.test(q) ? 'artwork' : /サービス/.test(q) ? 'startup' : null
      const seeds = (target ? [target] : prior.length ? prior : here ? [here] : []).filter(w=>!topic || entries[w.id].tab === topic)
      const neighbors = relatedIds(seeds,prior,similar,topic)
      if (neighbors.length) return ['こちらも見てみる？', neighbors]
      if (!seeds.length && offered.length && !topic) {
        const alternatives = [...route,'experience','map'].filter(id=>!offered.includes(id))
        return ['別の切り口からも探せるよ。', alternatives.slice(0,4)]
      }
      if (similar || !/作品|制作|研究|論文/.test(q)) return which()
    }
    if (target) {
      const paper = rotaPapers.get(target.id)
      const date = target.date?.replace(/^(\d{4})\.(\d\d)$/,(_,y,m)=>y+'年'+Number(m)+'月').replace(/^(\d{4})$/,'$1年')
      if (dateRequest && !date) return ['「' + label(target) + '」の年は、このサイトには載っていないよ。', [target.id]]
      if (paper && (paperRequest || dateRequest || metadata)) {
        const [authors,venue] = paper.sub.split('\n')
        const info = /著者|共著|誰と|だれと/.test(q) ? '\n著者　' + authors : ''
        return [paper.title + '\n' + date + '　' + (venue || target.venue) + info, [target.id,'pub']]
      }
      if (dateRequest) return ['「' + label(target) + '」は' + date + 'の作品だよ。', [target.id]]
      if (/見どころ|みどころ|どこに注目|面白|おもしろ|注目する/.test(q) && viewingNotes[target.id]) return [viewingNotes[target.id],[target.id]]
      if (links && target.links?.length) {
        const labels = target.links.map(l=>l.name.replace('プロジェクトサイトを見る','作品サイト').replace(/を見る$/,'')).slice(0,3)
        return ['「' + label(target) + '」のページに「' + labels.join('」「') + '」へのリンクがあるよ。', [target.id]]
      }
      return projectReply(target)
    }
    if (hits.length > 1) return unclear('いくつか候補があるよ。どれについて知りたい？', hits.slice(0,4).map(w=>w.id))
    if (thatOne || more || thisPage) {
      if (!thisPage && offered.length === 1) return refer(offered[0])
      if (thisPage && Object.hasOwn(section,currentId)) return refer(currentId)
      return which()
    }

    if (/受賞|賞を|受けた賞|ほしいね賞|大賞|gugen|award/.test(q)) {
      const relevant = records.Awards.filter(item => (!year || item.date.startsWith(year)) &&
        (!/4zigen/.test(q) || norm(item.title).includes('4zigen')))
      const item = relevant.find(a=>q.includes(norm(a.title)) || q.includes(norm(a.sub))) || relevant[0]
      return item ? [item.date + '　' + item.sub + '\n' + item.title, ['awards']]
        : unclear('その条件の受賞は確認できなかったよ。受賞歴を見てみる？', ['awards'])
    }
    if (/活動|職歴|仕事|役割|sony|ソニーcsl|csl|イシス|編集学校|センセン隊|図版|津田一郎|連想記憶|少年の憂鬱|大学制作展|ロボット研究会/.test(q)) {
      const item = activityFor(q) || records.Experience.find(x=>norm(x.title).includes(q))
      if (item?.title==='図版編集部') return ['図版編集部では、津田一郎さんの連載の図版構成を担当しているよ。活動歴から各回の記事を読めるよ。', ['activities']]
      return [item ? item.title + '　' + item.date + '\n' + item.sub :
        'Sony CSLでの研究や、4ZIGENでの制作、イシス編集学校での活動を紹介しているよ。', ['activities']]
    }
    if (/所属|大学|学校|学歴|研究室|博士|指導教員|研究科|学部|修士|education/.test(q)) {
      const school = records.Education.find(x=>q.includes(norm(x.title)) && x.title !== '東京大学大学院')
        || records.Education[/近畿|近大|学部|大坪/.test(q) ? 2 : /修士|暦本/.test(q) ? 1 : 0]
      return [school ? school.date + '　' + school.title + '\n' + school.sub : '学歴はここから確認できるよ。', ['education','home']]
    }
    if (/経歴|履歴|cv|career/.test(q)) return ['論文・学会発表、受賞、学歴、活動歴をまとめたよ。どこから見る？', ['experience','pub','education','activities']]
    if (/誕生日|生まれ|出身地|生年月日/.test(q)) {
      const birth = records.Experience.find(row=>row.title === '生誕')
      if (birth) return [birth.date + '　' + birth.sub, ['activities']]
    }
    if ((followUp || metadata) && !year && !/研究|制作|作品|論文|活動/.test(q)) return which()
    if (paperRequest || /uist|jsai/.test(q) || ((year || /最新|最近|新しい|直近/.test(q)) && /研究/.test(q))) {
      const papers = records.Publications.map(p => projects.find(w=>rotaPapers.get(w.id) === p)).filter(Boolean)
      const matches = papers.filter(w => (!year || w.date.startsWith(year)) &&
        (!/uist|ヒューマノイド|遠隔操作/.test(q) || /UIST/.test(w.venue)) &&
        (!/3d|3次元|再構成|gaussian/.test(q) || entries[w.id].a?.i === 1) &&
        (!/jsai/.test(q) || /JSAI/.test(w.venue)) &&
        (!/arxiv/.test(q) || w.links.some(l=>norm(l.name)==='arxiv')))
      if (!matches.length) return unclear('その条件に合う発表は見つからなかったよ。論文一覧を見てみる？', ['pub'])
      if (year || matches.length !== papers.length || /最新|最近|新しい|直近/.test(q)) {
        const rows = /最新|最近|新しい|直近/.test(q) ? matches.filter(w=>w.date === matches[0].date) : matches
        return options(rows, rows.length + '件の発表があるよ。\n' + rows.map(w=>w.date + '　' + label(w)).join('\n'))
      }
      return ['経歴に論文と学会発表が' + records.Publications.length + '件あるよ。研究名や発表年でも探せるよ。', ['pub','research']]
    }
    if (/おすすめ|オススメ|お勧め|はじめて|初めて|どこから|まずは|recommend/.test(q) && !/研究|制作|作品|4zigen|wakabar|スタートアップ/.test(q)) {
      return ['ロボットの手がどこまで届くかを考えた研究、砂でつくる楽器、自転車で街をめぐる音声ツアー。どれから見てみる？', first]
    }
    if (/ヒューマノイド|ロボット|遠隔操作|テレオペ|humanoid|robot|teleoperation|unitreeg1|g1/.test(q)) {
      return ['ロボットの手が届く範囲をどう変えるか。操作しているのが人かAIかを見分けられるか。遠隔操作を二つの角度から調べているよ。', ['warping-the-workspace','agency-perception','pub']]
    }
    if (/3d|3次元|三次元|再構成|再構築|点群|gaussian|ガウシアン|splatting/.test(q)) {
      return ['現実の空間の変化を、どう3次元モデルに反映するか。カメラ1台で空間を再構成する研究と、見る位置に応じて更新する研究があるよ。', ['incremental-gaussian-splatting','scope-gs']]
    }
    if (/wakabar|ワカバー|わかばー|自転車|スタートアップ|起業|startup|サイクリング|安全/.test(q)) {
      return ['wakabarは自転車で街をめぐる人のためのサービスだよ。街の物語を聴ける音声ツアーと、危険な場所に近づくと知らせる機能があるよ。', ['tours','safety','startup']]
    }
    if (/泡|^あわ/.test(q)) return ['泡を使った作品は二つあるよ。波打ち際のように揺れる泡と、液体と泡の間を行き来する立体。どちらを見てみる？', ['artwork8','artwork4']]
    if (/年表/.test(q)) return ['Excelから年表をつくるミニクロと、地図のように拡大してたどれる暦本研の研究年表があるよ。', ['oProject4','oProject6']]
    if (/個人制作|アプリ|ツール|ソフトウェアの作品|道具/.test(q)) return ['議論の途中で資料を探すkAIgiや、言葉から語源をたどるLexiAtlasがあるよ。', ['oProject8','oProject7','artwork']]
    if (/4zigen|四次元|ヨジゲン|制作|作品|アート|展示|インスタレーション|artwork/.test(q)) {
      const works = entries.artwork1.a.projects.filter(w=>!year || w.date.startsWith(year))
      if (year) {
        const dated = [...works,...projects.filter(w=>w.id==='artwork9' && !/4zigen/.test(q) && w.date.startsWith(year))]
        return dated.length ? options(dated, year + '年と記載された作品は' + dated.length + '件あるよ。' + (dated.length>4 ? 'まず4件を紹介するね。' : ''))
          : unclear('その年の作品は見つからなかったよ。制作一覧を見てみる？', ['artwork'])
      }
      return ['4ZIGENでは、砂を叩いて演奏する楽器や、触れると動き出す小さな機械の生き物をつくっているよ。制作のページには個人でつくった道具もあるよ。', ['artwork1','artwork7','artwork']]
    }
    if (/^ai$|人工知能/.test(q)) return ['ロボットを動かしているのが人かAIか見分けられるかを調べた研究と、AIが議論を手伝うkAIgiがあるよ。', ['agency-perception','oProject8']]
    if (/ライフ|編集|読み書き|好奇心|関心|興味|arscombinatoria|情報文化技術/.test(q)) {
      const interests = [1,2,3,4].map(n=>profile.ja['interest'+n]).filter(Boolean)
      if (interests.length && /好奇心|関心|興味/.test(q)) return ['桂吾が挙げているのはこの四つだよ。\n'+interests.join('、'), ['essay']]
      return ['桂吾のライフテーマは「ソフトウェアとしての編集化」。人が情報を自由に読み直したり、組み替えたりできる道具を探っているよ。', ['essay','oProject7']]
    }
    if (/研究|専門|hci|人間拡張|research/.test(q)) {
      return ['ヒューマノイドの遠隔操作、3次元空間の再構成、身につけたドローンで跳躍を助ける研究があるよ。', ['warping-the-workspace','scope-gs','augmented-leap','research']]
    }
    if (/南田|桂吾|けいご|keigo|minamida|プロフィール|自己紹介|どんな人|何者|何をして|誰のサイト/.test(q)) {
      const pages = /(?:プロフィール|自己紹介)(?:を見せて|を見たい|を開|に移動)/.test(raw) ? ['home'] : ['home','essay','experience']
      return ['南田桂吾さんは東京大学大学院の石黒研究室でHCIを研究しているよ。4ZIGENでの制作や、wakabarの開発にも取り組んでいるんだ。', pages]
    }
    if (/^(地図|マップ|星|一覧|全体|メニュー|案内|どこを押す|ナビ)$/.test(q)) return ['サイトマップから研究や作品を選べるよ。', ['map']]
    const found = projects.filter(w => q.length >= 2 && [w.title,w.desc,w.venue].some(t=>norm(t).includes(q)))
    if (found.length === 1) return projectReply(found[0])
    if (found.length > 1) return options(found,'この言葉に関係するものが見つかったよ。')
    return unclear('その言葉では見つけられなかったよ。「砂」「遠隔操作」「自転車」みたいに短い言葉か、作品名で聞いてみて。')
  }
