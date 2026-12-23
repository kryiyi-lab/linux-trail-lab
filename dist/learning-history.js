// This follow-up is available even when an older account has no rotation record.
// Only the exercise itself may create progress.
export function rotationShortcut(ops,basic,close){
  const en=language.locale==='en'
  const progress=ops[0]?.rotation
  const button=document.createElement('button')
  button.type='button'
  button.className='rotationShortcut'
  const label=document.createElement('span')
  const part=document.createElement('small')
  part.textContent=en?'Case 1 · Part 2':'第 1 题 · 第二阶段'
  label.append(part,en?'Rotation and alerts':'日志轮转与告警')
  const action=document.createElement('span')
  if(progress?.done)action.textContent=en?'✓ Completed':'✓ 已完成'
  else if(progress)action.textContent=(en?'Resume · ':'继续 · ')+progress.passed+' / 5'
  else action.textContent=en?'Start':'开始练习'
  action.textContent+=' →'
  button.append(label,action)
  button.onclick=()=>{
    close?.()
    if(basic)location.assign('./#rotation')
    else location.hash='rotation'
  }
  return button
}

// Each line points back to the live exercise. User input is always text.
export function mountHistory(store,importGuest,hasGuest){
  const box=document.createElement('details')
  box.id='trailHistory'
  box.translate=false
  box.open=true
  const title=document.createElement('summary'),list=document.createElement('div')
  document.querySelector('#banner').after(box)
  const tr=(zh,en)=>language.locale==='en'?en:zh
  const basic=typeof Backup==='undefined'
  function node(tag,value){
    const el=document.createElement(tag)
    el.textContent=value
    return el
  }
  function row(label,state,action,answer){
    const item=document.createElement('div')
    const link=node('button',label)
    link.type='button'
    link.onclick=()=>{box.open=false;action()}
    item.append(link,node('span',state))
    if(answer)item.append(node('p',answer))
    list.append(item)
    return item
  }
  function casesFor(ops){
    return Object.keys(ops).filter(k=>/^\d+$/.test(k)&&(Object.keys(ops[k]).some(field=>field!=='rotation')||Number(k)===ops.current))
      .map(Number).sort((a,b)=>Number(b===ops.current)-Number(a===ops.current)||
        (ops[b].checkpoint?.started||ops[b].history?.at(-1)?.date||0)-(ops[a].checkpoint?.started||ops[a].history?.at(-1)?.date||0))
  }
  function render(){
    if(!store.member)return
    const {ops,lessons:done}=store.member.payload
    const ids=casesFor(ops)
    const completed=ids.filter(i=>ops[i].passed).length,partial=ids.filter(i=>ops[i].checkpoint).length
    const programs=Object.entries(ops.code||{}).filter(([,v])=>Object.keys(v).length)
    const before=list.scrollTop
    title.replaceChildren(node('strong',tr('我的练习','My practice')),
      node('span',tr('工单 '+completed+'/20 · 进行中 '+partial+' · 基础课 '+done.length+'/12 · 脚本 '+programs.length,
        'Cases '+completed+'/20 · In progress '+partial+' · Basics '+done.length+'/12 · Scripts '+programs.length)))
    box.replaceChildren(title,rotationShortcut(ops,basic),list)
    list.replaceChildren()
    if(basic){
      row(tr('查看所有练习与回答','All exercises and answers'),store.member.name,()=>location.assign('./'))
      for(const i of done)row(language.t(lessons[i][0]),tr('✓ 已完成','✓ Completed'),()=>start(i))
      return
    }
    if(hasGuest())row(tr('补入游客记录','Import guest progress'),tr('本机还有其他练习','More practice on this device'),importGuest)
    for(const i of ids){
      const item=ops[i],cp=item.checkpoint,task=cases[i]
      const state=cp?.repaired?tr('待验收','Verify change'):
        cp&&cp.trace.length===task[8].length?tr('待决策','Choose a fix'):
        cp?tr('已取证 ','Evidence ')+cp.trace.length+'/'+task[8].length:
        item.passed?tr('✓ 已通过','✓ Passed'):item.answer?tr('已作答','Answered'):item.retry?tr('待重试','Retry'):tr('继续练习','Continue')
      const open=()=>item.answer&&!item.passed&&!cp?location.hash='handbook/interview/'+(i+1):goCase(i)
      const line=row(String(i+1).padStart(2,'0')+'　'+language.t(task[0]),state,open,item.answer)
      const runs=[...(item.history||[])]
      if(cp)runs.push(cp)
      if(runs.length){
        const log=document.createElement('details')
        log.append(node('summary',tr('查看命令和证据','Commands and evidence')))
        log.ontoggle=()=>{
          if(!log.open||log.childElementCount>1)return
          for(const run of runs.reverse()){
            log.append(node('small',new Date(run.date||run.started).toLocaleDateString(language.locale)+
             tr(' · 提示 '+run.hints+' 次 · 失误 '+run.mistakes+' 次',' · Hints '+run.hints+' · Mistakes '+run.mistakes)))
            for(const ev of run.evidence)log.append(node('pre','$ '+ev.cmd+'\n'+ev.text))
          }
        }
        line.append(log)
      }
    }
    if(done.length)row(tr('基础课','Basics'),done.map(i=>'✓ '+(i+1)).join('  '),()=>location.assign('basic.html'))
    for(const [i,program] of programs)row(language.t(challenges[i].name),program.passed?tr('✓ 已通过','✓ Passed'):tr('草稿','Draft'),()=>openChallenge(Number(i)))
    for(const i of Object.keys(ops.plans||{}))row(language.t(drills[i].name),tr('✓ 推演通过','✓ Plan passed'),()=>{
      drillId=Number(i)
      if(location.hash==='#sim')simulate(drillId)
      else location.hash='sim'
    })
    const study=ops.study
    if(study&&Object.values(study).some(x=>Object.keys(x).length)){
      row(tr('值班手册 · 收藏与错题','Handbook · Saved and missed'),tr('收藏 ','Saved ')+study.pins.length+
        tr(' · 练习天数 ',' · Days ')+Object.keys(study.days).length,()=>{location.hash='handbook/saved'})
    }
    if(!list.childElementCount)list.append(node('p',tr('账号还没有练习记录。完成第一个取证步骤后，进度会出现在这里。','Your first evidence step will appear here.')))
    list.scrollTop=before
  }
  render()
  let timer
  window.addEventListener('trail-progress',()=>{clearTimeout(timer);timer=setTimeout(render,300)})
  window.addEventListener('trail-language',render)
}
