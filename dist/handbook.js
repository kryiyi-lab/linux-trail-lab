// Shared with the course so switching views preserves the running lab.
const FieldGuide=(()=>{
  const titles={cases:'故障速查',commands:'命令速查',interview:'面试自测',daily:'每日一练',saved:'收藏与错题'}
  const url=key=>'#handbook/'+key
  const num=i=>String(i+1).padStart(2,'0')
  const h=$('handbook')
  let lastTab='',query='',timer,noticeTimer,scroll=0
  function state(){
    return saved.study??={pins:[],days:{},miss:[],known:[],review:[]}
  }
  function toggle(list,key,add){
    const i=list.indexOf(key)
    if(add&&i<0)list.push(key)
    if(!add&&i>=0)list.splice(i,1)
  }
  function pinLabel(key){return state().pins.includes(key)?'★ 已收藏':'☆ 收藏'}
  function mark(key){
    const on=state().pins.includes(key)
    return '<button class="fg-pin" data-pin="'+key+'" aria-pressed="'+on+'">'+pinLabel(key)+'</button>'
  }
  function flip(key){
    const pins=state().pins
    toggle(pins,key,!pins.includes(key))
    persist()
    for(const btn of document.querySelectorAll('[data-pin="'+key+'"]')){
      btn.textContent=pinLabel(key)
      btn.setAttribute('aria-pressed',pins.includes(key))
    }
    if($('fgCount'))$('fgCount').textContent=pins.length
    if($('fgShelf'))shelf()
  }
  function mistakes(){
    const s=state()
    return cases.flatMap((c,i)=>{
      const a=[]
      if(saved[i]?.retry||latest(i)?.mistakes>0)a.push(['case',i])
      if(s.miss.includes(i))a.push(['quiz',i])
      if(s.review.includes(i))a.push(['interview',i])
      return a
    })
  }
  function dailyLink(){
    const day=localDay(),done=Object.hasOwn(state().days,day)
    return '<a class="dailyLink" href="#handbook/daily"><strong>'+(done?'✓ 今日已练':'每日一练')+'</strong><span>'+cases[dailyIndex(day)][0]+' →</span></a>'
  }
  function updateDaily(){
    const el=document.querySelector('#menu .dailyLink')
    if(el)el.outerHTML=dailyLink()
  }
  function message(msg){
    const el=$('fgMsg')
    if(!el)return
    clearTimeout(noticeTimer)
    el.textContent=msg
    noticeTimer=setTimeout(()=>el.textContent='',2450)
  }
  function copyButton(label='复制命令'){return '<button class="fg-copy">'+label+'</button>'}
  function sample(line){
    return '<div class="fg-code"><code>'+escapeHtml(line)+'</code>'+copyButton()+'</div>'
  }
  function escapeHtml(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
  async function copy(text,node){
    try{
      await navigator.clipboard.writeText(text)
      message('已复制到剪贴板')
    }catch{
      if(node){
        const range=document.createRange()
        range.selectNodeContents(node)
        window.getSelection().removeAllRanges()
        window.getSelection().addRange(range)
        message('已选中文本，请手动复制')
      }else window.prompt(language.t('复制下方链接'),text)
    }
  }
  function allItems(tab){
    if(tab==='commands')return commandCards.map((c,i)=>({i,key:'commands/'+c.id,title:c.id,desc:c.title,group:c.group,words:Object.values(c)}))
    return cases.map((c,i)=>({
      i,key:tab+'/'+(i+1),title:c[0],group:tracks[trackOf(i)][0],
      desc:tab==='interview'?(state().known.includes(i)?'已掌握':state().review.includes(i)?'待复习':''):num(i),
      words:[c[0],c[1],c[7],...primers[i],c[14],practiceCards[i].keywords,...c[8].flatMap(t=>t.slice(0,2))]
    }))
  }
  function search(tab,selected,locate=false){
    const list=$('fgIndex')
    const matches=allItems(tab).filter(c=>studyMatch(c.words,query))
    if(tab==='commands'&&query.trim()){
      const exact=query.trim().toLowerCase()
      matches.sort((a,b)=>Number(b.title===exact)-Number(a.title===exact))
    }
    $('fgTotal').textContent=matches.length+' 项'
    let group=''
    list.innerHTML=matches.map(item=>{
      const header=group===item.group?'':'<div class="fg-group">'+item.group+'</div>'
      group=item.group
      return header+'<a href="'+url(item.key)+'" '+(selected===item.i?'aria-current="true"':'')+'><b>'+item.title+'</b><span>'+item.desc+'</span></a>'
    }).join('')||'<p>没有找到匹配项。换一个关键词，或试试另一个分类。</p>'
    if(locate){
      const active=list.querySelector('[aria-current]')
      list.scrollTop=scroll
      if(active&&(active.offsetTop<list.scrollTop||active.offsetTop+active.offsetHeight>list.scrollTop+list.clientHeight))list.scrollTop=active.offsetTop-38
    }else list.scrollTop=0
    return matches
  }
  function showIndex(tab,raw){
    const items=allItems(tab)
    const selected=items.find(item=>item.key===tab+'/'+raw)??items[0]
    if(query&&!studyMatch(selected.words,query))query=''
    $('fgMain').innerHTML=`<div class="fg-grid">
      <aside class="fg-nav"><div class="row"><b>${titles[tab]}</b><span id="fgTotal" role="status"></span></div>
      <div class="fg-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg>
      <input id="fgFind" type="search" aria-label="搜索${titles[tab]}" placeholder="${tab==='commands'?'搜命令或用途，如 端口':'搜现象，如 502、积压'}" autocomplete="off"></div>
      <div id="fgIndex" class="${tab}"></div></aside>
      <section id="fgReader"></section></div>`
    const field=$('fgFind')
    field.value=query
    search(tab,selected.i,true)
    function preview(item){
      $('fgReader').innerHTML=item?(tab==='commands'?commandView(item.i):runbook(item.i)):
        '<p>试试搜索「'+(tab==='commands'?'日志」「内存':'磁盘」「网关')+'」或清空搜索框。</p>'
      if(!item)return
      document.title=item.title+' · '+titles[tab]+' · Linux 小径'
      if(tab==='cases')reading(item.i)
    }
    field.oninput=()=>{
      query=field.value
      const matches=search(tab,selected.i)
      if(tab==='interview')return
      const item=query.trim()?matches[0]:selected
      preview(item)
      if(!item)return
      for(const a of $('fgIndex').querySelectorAll('a')){
        if(a.hash===url(item.key))a.setAttribute('aria-current','true')
        else a.removeAttribute('aria-current')
      }
      // A browser bookmark should open the preview the reader is looking at.
      const link=new URL(location.href)
      link.hash=url(item.key)
      window.history.replaceState(null,'',link)
    }
    field.onkeydown=e=>{
      if(e.isComposing)return
      const a=$('fgIndex').querySelector('a')
      if(e.key==='Enter'&&a){e.preventDefault();a.click()}
      if(e.key==='ArrowDown'&&a){e.preventDefault();a.focus()}
    }
    const i=selected.i
    if(tab==='interview')interviewView(i)
    else preview(selected)
  }
  function head(key,kicker,title){
    return '<div class="row fg-head"><small>'+kicker+'</small><div>'+mark(key)+'<button class="fg-share" data-link="'+key+'">复制链接</button></div></div><h2>'+title+'</h2>'
  }
  function reading(i){
    if(mode.checked&&id===i&&stage!==3&&!runInfo.hints){
      runInfo.hints++
      message('已查看本题参考资料，本轮将计为跟练')
    }
  }
  function runbook(i){
    const c=cases[i]
    return head('cases/'+(i+1),'排障手册　/　'+num(i),c[0])+`
    <p class="fg-lead">${c[1]}　<strong>${c[4]} ${c[5]}</strong></p>
    <div class="fg-intro"><b>${primers[i][0]}</b><p>${primers[i][1]}</p></div>
    <div class="row fg-sub"><h3>按顺序查证</h3><span>以下命令在第 ${i+1} 题中使用</span></div>
    <ol class="fg-steps">${c[8].map(([goal,line,data,read],j)=>`<li><h4>${goal}</h4>${sample(line)}
      <p>${read}</p><details><summary>参数说明与输出样本</summary><p>${tips[i][j][1]}</p><pre>${escapeHtml(data)}</pre></details></li>`).join('')}</ol>
    <div class="fg-ok"><h3>处置与验收</h3><p>${c[13]}</p>${sample(c[12][0])}
    <details><summary>查看恢复后的样本</summary><pre>${escapeHtml(c[12][1])}</pre></details></div>
    <div class="fg-buttons"><button class="primary" data-lab="${i}">打开工单练习</button><a href="${url('interview/'+(i+1))}">练面试追问 →</a><a href="${c[16]}" target="_blank" rel="noopener">参考文档 ↗</a></div>`
  }
  function commandView(i){
    const c=commandCards[i]
    const links=cases.flatMap((item,j)=>item[8].some(([,line])=>line.split(/\s*\|\s*/).some(s=>s.split(' ')[0]===c.id))?[`<a href="${url('cases/'+(j+1))}">${item[0]} →</a>`]:[])
    return head('commands/'+c.id,'命令速查　/　'+c.group,c.title)+
      `<p class="fg-lead">自由终端示例</p>${sample(c.line)}
      <h3>拆开看</h3><p>${c.syntax}</p>
      <div class="fg-intro"><b>怎么读结果</b><p>${c.tip}</p></div>
      <div class="fg-buttons"><a class="primary" href="playground.html#cmd/${c.id}" target="_blank" rel="noopener">带到自由终端 ↗</a><span>仅填入命令，按 Enter 才执行</span></div>
      ${links.length?'<h3>关联排障场景</h3><div class="fg-related">'+links.join('')+'</div>':''}
      <p class="note">文件示例使用初始练习文件。服务和设备指标为模拟快照。</p>`
  }
  function interviewView(i){
    const c=cases[i],s=state(),entry=saved[i]??={}
    document.title=c[0]+' · 面试自测 · Linux 小径'
    $('fgReader').innerHTML=head('interview/'+(i+1),'面试自测　/　'+num(i)+'　'+c[0],c[14])+`
      <p class="fg-lead">${c[7]}</p>
      <div class="row fg-sub"><h3>我的回答</h3><button id="fgTimer">开始 60 秒计时</button></div>
      <textarea rows="4" id="fgAnswer" aria-label="我的面试回答" placeholder="你会先看什么证据？怎样验证判断？什么情况下回退？"></textarea>
      <div class="row fg-sub"><span id="fgSaved">与工单复盘共用回答，保存在当前浏览器</span></div>
      <div class="fg-buttons"><button id="fgReveal" class="primary" aria-expanded="false">对照参考回答</button><a href="${url('cases/'+(i+1))}">查看排障手册</a></div>
      <div id="fgResult" hidden><div class="fg-ok"><b>参考回答</b><p>${c[15]}</p></div>
      <h3>口述自评</h3><div class="fg-buttons"><button id="fgAgain" class="light">还没想清，加入错题本</button><button id="fgUnderstood" class="primary">已掌握，下一题 →</button></div></div>
      <p class="note" id="fgProgress" role="status"></p>`
    $('fgAnswer').value=entry.answer||''
    $('fgAnswer').oninput=e=>{
      entry.answer=e.target.value
      if(id===i&&$('answer'))$('answer').value=entry.answer
      $('fgSaved').textContent=persist()?'已保存到本机':'本机存储不可用，请备份'
    }
    const clock=$('fgTimer')
    clock.onclick=()=>{
      if(timer){stop();clock.textContent='重新计时';return}
      const end=Date.now()+60000
      clock.textContent='60 秒 · 停止'
      timer=setInterval(()=>{
        const left=Math.ceil((end-Date.now())/1000)
        clock.textContent=left>0?left+' 秒 · 停止':'时间到 · 再练一次'
        if(left<=0)stop()
      },250)
    }
    $('fgReveal').onclick=e=>{
      stop();clock.textContent='重新计时'
      $('fgResult').hidden=!$('fgResult').hidden
      if(!$('fgResult').hidden)reading(i)
      e.currentTarget.setAttribute('aria-expanded',!$('fgResult').hidden)
      e.currentTarget.textContent=$('fgResult').hidden?'对照参考回答':'收起参考回答'
      if(!$('fgResult').hidden)$('fgResult').scrollIntoView({block:'nearest'})
    }
    function summary(){
      $('fgProgress').textContent=(s.review.includes(i)?'已加入错题本。':s.known.includes(i)?'此题已掌握。':'')+'共掌握 '+s.known.length+' / '+cases.length+' 题，待复习 '+s.review.length+' 题。'
    }
    function rate(known){
      toggle(s.known,i,known);toggle(s.review,i,!known);persist();summary()
      if(known){
        const order=cases.map((_,n)=>(i+1+n)%cases.length)
        const next=order.find(n=>!s.known.includes(n))
        if(next!=null)location.hash=url('interview/'+(next+1))
        else $('fgProgress').textContent='已完成全部自测。可以从「收藏与错题」继续独立练习。'
      }
    }
    $('fgAgain').onclick=()=>rate(false)
    $('fgUnderstood').onclick=()=>rate(true)
    summary()
  }
  function stop(){
    clearInterval(timer);timer=null
  }
  function quiz(raw,daily){
    const day=localDay(),s=state()
    const i=daily?dailyIndex(day):practiceCards[Number(raw)-1]?Number(raw)-1:0
    const card=practiceCards[i]
    const offset=(day+i*2)%3
    const options=[0,1,2].map(j=>(j+offset)%3)
    const date=new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'})
    const host=$('fgMain')
    host.innerHTML=`<section class="fg-quiz">
      <div class="row fg-head"><small>${daily?date:'专项练习　/　'+num(i)}</small><strong id="fgStreak"></strong></div>
      <h2>${card.question}</h2><pre class="fg-monitor">${card.sample}</pre>
      <div class="fg-choices">${options.map((key,j)=>'<button data-option="'+key+'"><b>'+'ABC'[j]+'</b>'+card.options[key]+'</button>').join('')}</div>
      <div id="fgVerdict" role="status"></div>
      <p class="note">${daily?'按本地日期每天轮换一题，共 20 题。保留首次作答，答错可到错题本重练。':'本次练习不改变每日首答记录。'}</p></section>`
    const count=()=>$('fgStreak').textContent='连续练习 '+streak(s.days,day)+' 天'
    count()
    function verdict(choice){
      for(const b of host.querySelectorAll('[data-option]')){
        b.disabled=true
        const key=Number(b.dataset.option)
        if(key===0)b.className='correct'
        if(key===choice&&choice!==0)b.className='wrong'
        if(key===0||key===choice)b.append(key===0?'　✓':'　×')
      }
      const title=choice===0?'判断正确':s.miss.includes(i)?'判断有误，已加入错题本':'首次判断有误，已完成重练'
      $('fgVerdict').innerHTML=`<div class="fg-ok"><b>${title}</b><p>${card.why}</p></div>
        <div class="fg-buttons"><button class="primary" data-lab="${i}">动手练 · ${cases[i][0]}</button>
        <a href="${url('cases/'+(i+1))}">查手册</a>
        <a href="${url('quiz/'+((i+1)%cases.length+1))}">再来一题 →</a></div>`
    }
    if(daily&&Object.hasOwn(s.days,day))verdict(s.days[day])
    else host.querySelector('.fg-choices').onclick=e=>{
      const button=e.target.closest('button')
      if(!button||button.disabled)return
      if(daily&&day!==localDay()){quiz(null,true);return}
      const key=Number(button.dataset.option)
      if(daily)s.days[day]=key
      toggle(s.miss,i,key!==0)
      persist();updateDaily();count();verdict(key)
      $('fgVerdict').scrollIntoView({block:'nearest'})
    }
  }
  function describe(key){
    const [tab,raw]=key.split('/')
    if(tab==='commands'){
      const c=commandCards.find(x=>x.id===raw)
      return c.id+' · '+c.title
    }
    const c=cases[Number(raw)-1]
    return tab==='interview'?c[14]:c[0]
  }
  function shelf(){
    const pins=state().pins,miss=mistakes()
    $('fgMain').innerHTML=`<div class="fg-shelf" id="fgShelf">
      <section><h2>我的收藏 · ${pins.length}</h2>
      ${pins.length?pins.map(key=>'<div class="fg-entry"><a href="'+url(key)+'"><small>'+titles[key.split('/')[0]]+'</small><br>'+describe(key)+'</a>'+mark(key)+'</div>').join('')+'<button class="light" id="fgExportPins">导出收藏 Markdown</button>':'<p>点条目右上角的 ☆ 收藏，常用的命令和故障手册会出现在这里。</p><a href="#handbook/commands">去选命令 →</a>'}</section>
      <section><h2>错题本 · ${miss.length}</h2>
      ${miss.length?miss.map(([type,i])=>{
        const label=type==='case'?'工单 · '+(saved[i].retry||'判断失误'):type==='quiz'?'值班判断':'面试自评'
        const name=type==='quiz'?practiceCards[i].question:cases[i][0]
        return '<div class="fg-entry"><div><small>'+label+'</small><br>'+name+'</div>'+(type==='case'?'<button data-lab="'+i+'" data-exam="1">独立重练 →</button>':'<a href="'+url(type+'/'+(i+1))+'">重练 →</a>')+'</div>'
      }).join(''):'<p>暂时没有错题。试试用一段真实工作中常见的指标做一次判断。</p><a href="#handbook/daily">每日一练 →</a>'}
      <p class="note">工单独立通过、判断题重练正确或面试自评已掌握后，对应条目会移出错题本。</p></section></div>
      <p class="fg-foot">记录保存在本机。换电脑前可到 <a href="#stats">能力复盘</a> 备份。</p>`
    if($('fgExportPins'))$('fgExportPins').onclick=()=>download(pins)
  }
  function download(keys){
    const lines=['# Linux 小径 · 值班手册','案例和数据来自模拟环境。线上使用前请核对路径、权限与实际服务配置。']
    for(const key of keys){
      const [tab,raw]=key.split('/')
      const c=cases[Number(raw)-1]
      lines.push('## '+describe(key))
      if(tab==='commands'){
        const item=commandCards.find(x=>x.id===raw)
        lines.push('    '+item.line,item.syntax,item.tip)
      }else if(tab==='interview')lines.push(c[15])
      else{
        lines.push(c[7])
        for(const [goal,line,,meaning] of c[8])lines.push('### '+goal,'    '+line,meaning)
        lines.push('### 处置与验收',c[13],'    '+c[12][0])
      }
      const link=new URL(location.href)
      link.search=language.locale==='en'?'?lang=en':'';link.hash=url(key)
      lines.push('[在线练习]('+link.href+')')
    }
    textFile(language.t('Linux值班手册.md'),lines.map(language.t).join('\n\n'))
  }
  function render(){
    stop()
    const [,part,raw]=location.hash.split('/')
    const tab=Object.hasOwn(titles,part)||part==='quiz'?part:'cases'
    document.title=(titles[tab]||'专项练习')+' · 值班手册 · Linux 小径'
    const current=tab==='quiz'?'daily':tab
    const old=$('fgIndex')
    scroll=tab===lastTab&&old?old.scrollTop:0
    if(lastTab!==tab)query=''
    lastTab=tab
    h.innerHTML=`<div class="fg-bar">${Object.entries(titles).map(([k,v])=>'<a href="'+url(k)+'" '+(k===current?'aria-current="page"':'')+'>'+v+(k==='saved'?' <span id="fgCount">'+state().pins.length+'</span>':'')+'</a>').join('')}
      <button id="fgDownload" title="下载 20 份排障手册和 36 条命令">↓ 导出手册</button></div>
      <div id="fgMain"></div><div id="fgMsg" role="status"></div>`
    $('fgDownload').onclick=()=>download(['cases','commands'].flatMap(t=>allItems(t).map(x=>x.key)))
    if(tab==='daily'||tab==='quiz')quiz(raw,tab==='daily')
    else if(tab==='saved')shelf()
    else showIndex(tab,raw)
  }
  h.addEventListener('click',e=>{
    const b=e.target.closest('button,a')
    if(!b)return
    if(b.dataset.pin)flip(b.dataset.pin)
    if(b.dataset.link){
      const link=new URL(location.href)
      link.search=language.locale==='en'?'?lang=en':'';link.hash=url(b.dataset.link);copy(link.href)
    }
    if(b.classList.contains('fg-copy')){
      const code=b.previousElementSibling
      copy(code.textContent,code)
    }
    if(b.dataset.lab!==undefined){
      const n=Number(b.dataset.lab),exam=!!b.dataset.exam
      if((trace.length||stage)&&stage!==3&&!confirm(language.t('将切换到新的练习，当前未完成的取证会重置。继续吗？')))return
      goCase(n,exam)
    }
    if(b.closest('#fgIndex')&&b.hash===location.hash){
      e.preventDefault();render();if(innerWidth<=760)$('fgReader').scrollIntoView({block:'start'})
    }
  })
  return {render,stop,dailyLink,flip,pinLabel,mistakes}
})()
