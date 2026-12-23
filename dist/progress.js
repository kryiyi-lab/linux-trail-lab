function latest(i){return saved[i]?.history?.at(-1)}
function evidenceBlock(parent,i){
  const entry=saved[i]||{},last=latest(i)
  let details=document.createElement('details');details.className='fold'
  let heading=document.createElement('summary')
  heading.textContent=cases[i][0]+' · '+(last?.mastered?'独立通过':entry.passed?'已演练':'待练习')
  details.append(heading)
  const para=(text,tag='p')=>{let node=document.createElement(tag);node.textContent=text;details.append(node);return node}
  para(cases[i][1])
  if(entry.passed){
    if(last){
      para('上次演练 '+new Date(last.date).toLocaleDateString('zh-CN')+' · 查看示例 '+last.hints+' 次 · 判断失误 '+last.mistakes+' 次')
      for(const e of last.evidence){para(e.label);para('$ '+e.cmd+'\n'+e.text,'pre')}
    }
    para(cases[i][13]);para(cases[i][14]);const answer=para('我的回答　')
    const value=document.createElement('span')
    if(entry.answer)value.translate=false
    value.textContent=entry.answer||'尚未填写'
    answer.append(value)
  }
  let b=document.createElement('button');b.className='primary';b.textContent=entry.passed?'独立重练':'开始演练';b.onclick=()=>{book.close();goCase(i,entry.passed)}
  details.append(b);parent.append(details)
}
function records(){
  deck.replaceChildren()
  const p=document.createElement('p');p.textContent='导出包含演练命令、输出片段与回答，分享前请检查内容。';deck.append(p)
  for(let i=0;i<cases.length;i++){
    evidenceBlock(deck,i)
    if(i===0)Rotation.notebook(deck)
  }
  book.showModal()
}
function saveNotes(){
 const rows=['# Linux 小径 · 模拟演练记录','以下为合成数据练习，所有主机、变更和监控均为模拟。']
 cases.forEach((x,i)=>{
   let e=saved[i],r=latest(i)
   if(!e?.passed)return
   rows.push('## '+x[0]+' · '+x[1],x[7])
   if(r){
     rows.push((r.mastered?'独立通过':'跟练')+'，查看示例 '+r.hints+' 次，判断失误 '+r.mistakes+' 次')
     for(const ev of r.evidence)rows.push('### '+ev.label,('    $ '+ev.cmd+'\n'+ev.text).replaceAll('\n','\n    '))
   }
   rows.push('### 处置与预防',x[13],'### 面试问题',x[14],(e.answer||'待补充').split('\n').map(l=>'    '+l).join('\n'),'资料 '+x[16])
 })
 challenges.forEach((c,i)=>{let e=saved.code?.[i];if(e?.passed)rows.push('## 脚本 · '+c.name,c.brief,'    '+e.best.replaceAll('\n','\n    '))})
 drills.forEach((d,i)=>{const p=saved.plans?.[i];if(p)rows.push('## 推演 · '+d.name,d.target,d.knobs.map(([n,,,,,u],k)=>n+' '+p[k]+u).join('，'),d.model(p).map(([n,v,m,u])=>n+' '+v+' / '+m+u).join('，'))})
 if(saved[0]?.rotation?.done)rows.push('    '+Rotation.report().replaceAll('\n','\n    '))
 textFile(language.t('Linux值班演练.md'),rows.map(row=>row.startsWith('    ')?row:language.t(row)).join('\n\n'))
}
function dashboard(){
 const ids=cases.map((_,i)=>i)
 const due=ids.filter(i=>saved[i]?.passed&&(!saved[i].due||Date.now()>=saved[i].due))
 const weak=ids.filter(i=>saved[i]?.passed&&!latest(i)?.mastered).sort((a,b)=>(latest(b)?.mistakes||0)-(latest(a)?.mistakes||0))
 const next=due[0]??weak[0]??ids.find(i=>!saved[i]?.passed)??18
 const mastered=ids.filter(i=>saved[i]?.independent).length,programs=challenges.filter((_,i)=>saved.code?.[i]?.passed).length
 const report=$('stats')
 report.innerHTML=`<div class="scorecards">${[['已完成工单',numDone()+' / 20'],['曾独立通过',mastered+' / 20'],['脚本测试全过',programs+' / 4'],['到期复习',due.length+' 项']].map(([t,n])=>'<div>'+t+'<b>'+n+'</b></div>').join('')}</div>
 <div class="reportGrid"><section><div class=row><h2>我的训练进度</h2><button class="light" onclick="saveNotes()">导出记录</button></div>
 ${tracks.map(([name,a,b,desc])=>`<div class="skill"><div class=row><b>${name}</b><span>已练 ${numDone(a,b)} / ${b-a} · 独立 ${ids.slice(a,b).filter(i=>saved[i]?.independent).length}</span></div><progress max="${b-a}" value="${numDone(a,b)}"></progress><p>${desc}</p></div>`).join('')}
 <p class=note>独立通过需要在取证前开启考核，不看命令示例，并且计算与决策首次作答正确。仅记录本站练习表现。</p></section>
 <div><section><small>下一次练习</small><h2>${cases[next][0]}</h2><p>${due.length?'到了复习时间。试着不看提示，用另一组命令取证。':weak.length?'上次还未独立通过，先回忆关键指标，再动手。':numDone()===20?'完成全路线后，随机抽题巩固判断。':'先完成这张工单，再把重复排查写成脚本。'}</p><button class=primary onclick="goCase(${next},${Boolean(saved[next]?.passed)})">${saved[next]?.passed?'独立重练':'开始练习'}</button>
 <button onclick="randomCase()">随机考核</button><p class=note>跟练后隔 1 天复习。连续独立通过后，复习间隔依次为 1、3、7 天。</p></section>
 <section class="codingStats"><h3>编程实验</h3>${challenges.map((c,i)=>`<button onclick="openChallenge(${i})">${c.name}<span>${saved.code?.[i]?.passed?'✓ 5 / 5':'待提交'}</span></button>`).join('')}<h3>容量推演</h3>${drills.map((d,i)=>`<button onclick="drillId=${i};location.hash='sim'">${d.name}<span>${saved.plans?.[i]?'✓ 已通过':'待推演'}</span></button>`).join('')}</section></div></div>
 <section class="fg-backup"><div><h2>我的学习记录</h2><p><a href="#handbook/saved">收藏 ${saved.study.pins.length} 项 · 错题 ${FieldGuide.mistakes().length} 项 →</a></p></div><div class="fg-buttons"><button class="light" id="fgBackup">备份进度</button><button class="light" id="fgRestore">导入备份</button></div><p class="note">备份包含课程进度、演练命令与输出、脚本草稿、面试回答与手册记录，不含自由终端文件。请妥善保管。</p><p id="fgImportStatus" role="status"></p></section>
 <section class="historyPanel"><h2>复盘与面试</h2><p>用自己的话说明影响、证据、处置和回退条件。选择下方的工单查看上一次通过记录。</p><div id="prior"></div></section>`
 Backup.mount()
 const follow=document.createElement('a')
 follow.className='rotLink'
 follow.href='#rotation'
 follow.textContent='工单 01 · 日志轮转与告警 →'
 report.prepend(follow)
 const done=ids.filter(i=>saved[i]?.passed).sort((a,b)=>(latest(b)?.date||0)-(latest(a)?.date||0))
 if(!done.length&&!saved[0]?.rotation)$('prior').textContent='完成第一张工单后，这里会出现你的实际命令和验收记录。'
 Rotation.notebook($('prior'))
 for(const i of done)evidenceBlock($('prior'),i)
}
function openChallenge(i){challengeId=i;if(location.hash==='#code')workshop(i);else location.hash='code'}
function route(){
 if(typeof Rotation!=='undefined'){
   if(location.hash==='#rotation'){Rotation.open();return}
   Rotation.close()
 }
 const tab=/^#handbook(?:\/|$)/.test(location.hash)?'handbook':location.hash==='#sim'?'sim':location.hash==='#code'?'code':location.hash==='#stats'?'stats':'lab'
 for(const section of ['lab','code','sim','handbook','stats']){
   $(section).hidden=section!==tab
   const link=$('nav'+section[0].toUpperCase()+section.slice(1))
   if(section===tab)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')
 }
 const titles={handbook:['FIELD GUIDE　 /　 运维开发','值班手册','按现象找命令，读懂输出，再到模拟现场验证。'],sim:['SRE　 /　 容量与风险','容量推演','调整资源与流量，让业务目标和安全边界同时成立。'],lab:['ON CALL　 /　 生产实战','运维开发与 Web 安全','20 张值班工单 · 查证据，做决策，验恢复。'],code:['AUTOMATION　 /　 自动化','脚本工坊','把手动排查写成能反复运行的 Bash 脚本。'],stats:['REVIEW　 /　 训练记录','能力复盘','看看哪些场景已经能独立处理。']}
 ;['badge','pageTitle','lead'].forEach((x,i)=>$(x).textContent=titles[tab][i])
 document.title=tab==='lab'?'Linux 小径 · 运维开发与 Web 安全':titles[tab][1]+' · Linux 小径'
 if(tab==='code')workshop(challengeId);else stopGrade()
 if(tab==='sim')simulate(drillId)
 if(tab==='stats')dashboard()
 if(tab==='handbook')FieldGuide.render()
 else if(typeof FieldGuide!=='undefined')FieldGuide.stop()
 draw();scrollTo(0,0)
}
window.onhashchange=route
function startLab(){
  const raw=new URLSearchParams(location.search).get('case')
  const requested=Number(raw)-1
  if(/^[1-9]\d*$/.test(raw)&&cases[requested]){
    openCase(requested)
    return
  }
  if(typeof LearningStore!=='undefined'&&LearningStore.member){
    const current=saved.current
    const recent=cases.map((_,i)=>i).filter(i=>saved[i]?.checkpoint||saved[i]?.passed)
      .sort((a,b)=>(saved[b].checkpoint?.started||latest(b)?.date||0)-(saved[a].checkpoint?.started||latest(a)?.date||0))
    openCase(Number.isInteger(current)&&cases[current]?current:recent[0]??0,false)
    return
  }
  // Landing on the first case must not overwrite the last exercise.
  openCase(0,false)
  const last=saved.current
  if(!Number.isInteger(last)||last<=0||!cases[last])return
  const button=$('resumeCase')
  button.textContent='返回上次工单 · 第 '+(last+1)+' 题 · '+cases[last][0]+' →'
  button.onclick=()=>goCase(last)
  button.hidden=false
}
startLab()
route()
