// INC-101 has an independent follow-up. Share the live classroom terminal,
// controls and styling without writing into the first stage's attempt.
const Rotation=(()=>{
  const m=RotationModel,root=$('rotation'),shell=$('terminal')
  const zh=(cn,en)=>language.locale==='en'?en:cn
  const initial=()=>({step:0,passed:0,seen:0,config:m.old,timer:'[Timer]\nOnCalendar=\nOnCalendar=daily\nPersistent=true',
    threshold:99,minutes:0,drill:0,notes:['','',''],done:false,proof:[],exam:false,solo:false,hints:0,mistakes:0,simulated:false})
  // Evidence IDs are persisted. Insert the new file check before the original journal check.
  const checkOrder=[0,1,3,2]
  const seen=i=>Boolean(r.seen&(1<<i))
  let active=false,r,stages,checks,lookup,hint,body,next,taskBox
  const el=(tag,text,cls='')=>{
    const n=document.createElement(tag)
    n.className=cls
    if(text!=null)n.textContent=text
    return n
  }
  function btn(label,action,cls=''){
    const b=el('button',label,cls)
    b.type='button';b.onclick=action
    return b
  }
  function link(){
    const a=el('a',saved[0]?.rotation?.done?'✓ 已完成 · 查看治理复盘 →':'第二阶段 · 日志轮转与告警 →','rotLink')
    a.href='#rotation'
    return a
  }
  function entry(){
    $('rotEntry')?.remove()
    if(id!==0||stage===3)return
    const a=link()
    a.id='rotEntry'
    $('concept').after(a)
  }
  function save(){
    saved[0]??={}
    saved[0].rotation=r
    $('rotSave').textContent=persist()?'':zh('无法保存，请先复制草稿。','Storage full. Copy your drafts.')
  }
  function feedback(text='',ok=false){
    $('rotFeedback').textContent=ok?'':text
    $('rotCoach').textContent=ok?text:''
  }
  function mistake(message){
    r.mistakes++
    save();feedback(message)
    $('rotFeedback').scrollIntoView({block:'nearest'})
  }
  function invalidate(){
    r.passed=Math.min(r.passed,r.step)
    r.done=false
    if(r.step<=2)r.simulated=false
    if(r.step<=3)r.drill=0
    save();feedback();paint()
  }
  function pass(text){
    r.passed=Math.max(r.passed,r.step+1)
    r.done=r.passed===5
    save();paint();feedback(text,true)
    if(!r.done)next.focus({preventScroll:true})
    next.scrollIntoView({block:'nearest'})
  }
  function metric(values){
    const v=values.at(-1)
    paintMetric($('rotMetric'),zh('磁盘使用率','Disk usage'),+v.toFixed(1)+'%',values,v<90)
    $('rotMetric').querySelector('svg').setAttribute('aria-label',zh('使用率变化 ','Usage trend ')+values.map(n=>+n.toFixed(1)).join(' → '))
  }
  function paint(){
    $('rotExam').disabled=r.done
    $('rotCount').textContent=r.passed+' / 5'
    $('rotMeter').value=r.passed
    const items=$('rotMenu').querySelectorAll('details button')
    const steps=$('rotSteps').children
    for(const [i,b] of items.entries()){
      const done=i<r.passed,current=i===r.step
      for(const control of [b,steps[i]]){
        control.disabled=i>r.passed
        control.setAttribute('aria-current',current?'step':'false')
      }
      steps[i].className=current?'on':done?'pass':''
      b.className=current?'active':''
      b.firstChild.className=done?'done':''
      b.firstChild.textContent=done?'✓':String(i+1).padStart(2,'0')
    }
    $('rotProgressA').textContent=Math.min(3,r.passed)+' / 3'
    $('rotProgressB').textContent=Math.max(0,r.passed-3)+' / 2'
    next.hidden=r.step>=r.passed
    next.textContent=r.step===4?zh('下载复盘 .md','Download report .md'):zh('下一步 · ','Next · ')+stages[r.step+1].name+' →'
    $('rotScore').hidden=!(r.done&&r.step===4)
    const review=$('rotReview')
    if(review)review.hidden=!r.done
    $('rotScore').textContent=score()
  }
  function score(){
    const name=r.solo&&!r.hints&&!r.mistakes?zh('独立通过','Passed independently'):zh('完成演练','Practice complete')
    return name+zh('　·　查看示例 '+r.hints+' 次　·　判断失误 '+r.mistakes+' 次',' · Examples '+r.hints+' · Mistakes '+r.mistakes)
  }
  function go(i){
    if(i>r.passed||i===r.step)return
    if(shell.classList.contains('large'))$('wide').click()
    r.step=i;hint=0;save();render()
    root.scrollIntoView({block:'start'})
    $('rotHeading').focus({preventScroll:true})
  }
  function reset(){
    if(!confirm(zh('重新开始第二阶段？将清除本阶段的证据、配置和复盘，第一阶段记录保留。','Restart part 2? This clears its evidence, drafts and report. Part 1 stays saved.')))return
    const exam=r.exam
    r={...initial(),exam,solo:exam}
    hint=0;save();render();term.init(0,false,3)
    root.scrollIntoView({block:'start'})
  }
  function changeExam(value){
    if(!value)r.solo=false
    else if(!r.seen&&!r.passed&&!r.hints&&!r.mistakes)r.solo=true
    r.exam=value;hint=0;save();render()
  }
  function routeMenu(){
    const nav=el('aside');nav.id='rotMenu';nav.translate=false
    const head=el('div',null,'row'),count=el('small'),meter=el('progress')
    count.id='rotCount';meter.id='rotMeter';meter.max=5
    meter.setAttribute('aria-label',zh('第二阶段进度','Part 2 progress'))
    head.append(el('b',zh('实战路线','Practice path')),count)
    const home=el('a',zh('← 返回第一阶段','← Back to part 1'),'rotBack')
    home.href='#lab';home.onclick=e=>{if(id!==0){e.preventDefault();goCase(0)}}
    nav.append(head,meter,home)
    for(const [start,end,label,key] of [[0,3,zh('日志轮转','Log rotation'),'A'],[3,5,zh('监控与交接','Monitoring and handoff'),'B']]){
      const group=el('details'),summary=el('summary',label),total=el('span')
      total.id='rotProgress'+key;summary.append(total)
      group.open=true;group.append(summary)
      for(let i=start;i<end;i++){
        const b=btn('',()=>go(i))
        b.append(el('em'),stages[i].name);group.append(b)
      }
      nav.append(group)
    }
    const log=el('a',zh('能力复盘 →','Progress →'),'jump')
    log.href='#stats'
    nav.append(log,btn(zh('查看交接本','Open notebook'),records,'surprise'))
    return nav
  }
  function header(main){
    const stageInfo=stages[r.step]
    const bar=el('div',null,'row casebar'),left=el('div',null,'row'),tools=el('div',null,'row tools')
    const mobile=btn(zh('任务目录','Tasks'),()=>$('rotMenu').scrollIntoView({block:'start'}))
    mobile.id='rotMobile'
    const num=el('small','INC–101　·　02:14　·　db-02');num.id='rotNum'
    left.append(mobile,el('small',zh('第 1 题 · 第二阶段','Case 1 · Part 2')),num)
    const exam=el('input'),label=el('label')
    exam.type='checkbox';exam.checked=r.exam;exam.id='rotExam'
    exam.onchange=()=>changeExam(exam.checked)
    label.append(exam,zh('独立考核','Exam mode'))
    tools.append(label,btn(zh('↻ 重练','↻ Restart'),reset,'restart'))
    bar.append(left,tools)
    const headline=el('div',null,'row headline'),story=el('div'),h=el('h2',stageInfo.headline)
    h.id='rotHeading';h.tabIndex=-1
    story.append(h,el('p',stageInfo.story))
    const kpi=el('div');kpi.id='rotMetric'
    headline.append(story,kpi)
    const concept=el('details');concept.id='rotConcept'
    concept.append(el('summary',zh('关键概念 · ','Key concept · ')+stageInfo.concept),el('p',stageInfo.why))
    concept.hidden=r.exam&&!r.done
    const rail=el('div');rail.id='rotSteps'
    stages.forEach((s,i)=>{
      const step=btn('',()=>go(i))
      step.append(el('span',i+1+' '),s.short)
      rail.append(step)
    })
    main.append(bar,headline,concept,rail)
    metric([...series[0],63])
  }
  function fillExample(sample){
    if(!r.step){term.fill(sample);return}
    const field=$(r.step===1?'rot-config':'rot-timer')
    const original=r.step===1?m.old:initial().timer
    if(field.value&&field.value!==original&&field.value!==sample&&
       !confirm(zh('用示例替换当前草稿？','Replace your draft with the example?')))return
    if(field.value!==sample){field.value=sample;field.dispatchEvent(new Event('input'))}
    field.focus()
  }
  function guidance(data,title=data.label){
    const row=el('div',null,'row'),cue=el('div');cue.id='rotCue'
    row.append(el('b',title))
    taskBox.replaceChildren(row,cue)
    if(r.exam){
      cue.append(el('p',zh('独立考核中 · 不显示提示和示例。','Exam mode · Hints and examples are hidden.')))
      return
    }
    const levels=el('div',null,'levels')
    levels.setAttribute('aria-label',zh('分层提示','Hint levels'))
    const names=zh(['查什么','拆参数','看示例'],['What to check','Parameters','Example'])
    function change(i){
      hint=i
      cue.replaceChildren()
      Array.from(levels.children).forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)))
      if(i<0)return
      if(i===2){
        const sample=el('div',null,'sample')
        sample.append(el('code',data.sample))
        if(r.step<=2){
          const label=r.step===0?zh('填入终端','Fill terminal'):zh('填入编辑器','Fill editor')
          sample.append(btn(label,()=>fillExample(data.sample)))
        }
        cue.append(sample)
      }
      cue.append(el('p',i===0?data.goal:data.explain))
    }
    names.forEach((name,i)=>levels.append(btn(name,()=>{
      if(i===2&&hint!==2&&!r.done){r.hints++;save()}
      change(hint===i?-1:i)
    })))
    row.append(levels)
    change(hint)
  }
  function timerGuide(){
    if(r.exam&&!r.done)return
    const guide=el('details')
    guide.id='rotLocator'
    guide.append(el('summary',zh('生产现场怎么找 logrotate.timer？','How do I locate logrotate.timer on a server?')),
      el('p',zh('这台 db-02 的定时器主文件在这里。','On db-02, the main timer file is here.')),
      el('code','/lib/systemd/system/logrotate.timer'),
      el('p',zh('其他主机也可能从 /usr/lib/systemd/system/ 或 /etc/systemd/system/ 加载。以本机查询结果为准。','Other hosts may load units from /usr/lib/systemd/system/ or /etc/systemd/system/. Check each host.')))
    for(const [tip,command] of lookup){
      const row=el('div',null,'sample')
      row.append(el('code',command))
      if(!r.step)row.append(btn(zh('填入终端','Fill terminal'),()=>{
        if(!r.done){r.hints++;save()}
        guide.open=false
        fillExample(command)
      }))
      guide.append(el('p',tip),row)
    }
    guide.append(el('p',zh('主文件随软件包更新。在生产主机上，通常用 systemctl edit logrotate.timer 写入下面的本地覆盖文件。本题在第 3 步用编辑器模拟这项变更。','On a host, systemctl edit logrotate.timer keeps overrides separate from package upgrades. Step 3 simulates this edit in the file below.')),
      el('code','/etc/systemd/system/logrotate.timer.d/override.conf'))
    taskBox.append(guide)
  }
  function diagnoseTask(){
    const i=checkOrder.find(index=>!seen(index))
    // A learner who already passed diagnosis on the older course keeps that result.
    if(!r.passed&&i!==undefined){
      const count=checkOrder.filter(seen).length
      guidance(checks[i],zh('证据 ','Evidence ')+(count+1)+' / '+checks.length+'　'+checks[i].label)
      if(i===1||i===3||seen(1))timerGuide()
      return
    }
    taskBox.replaceChildren(el('b',zh('证据已集齐。为什么仍会积压大文件？','Evidence collected. Why did large logs build up?')))
    const options=[zh('定时器已停用，重新启动就能解决。','The timer is stopped. Restart it.'),
      zh('任务每天执行，但按月轮转，缺少容量阈值。','Checks run daily, but the policy is monthly with no size guard.'),
      zh('订单服务崩溃，必须重启数据库。','The app crashed. Restart the database.')]
    options.forEach((label,i)=>{
      const pick=btn('ABC'[i]+'　'+label,()=>{
        if(i!==1){
          pick.disabled=true
          return mistake(i===0?zh('active (waiting) 表示等待下一次触发。对比检查周期和配置里的周期。','Active (waiting) means scheduled. Compare the timer with the policy.'):zh('没有数据库宕机的证据。先查轮转规则是否能限制每份日志的大小。','There is no evidence of a crash. Check whether the policy bounds file size.'))
        }
        pass(zh('判断正确。任务成功退出，只说明检查完成。下一步为大文件增加提前轮转条件。','Correct. The check completed successfully. Add a size guard next.'))
        diagnoseTask()
      },'pick rotOption')
      pick.disabled=r.passed>0
      if(i===1&&r.passed)pick.classList.add('correct')
      taskBox.append(pick)
    })
    timerGuide()
  }
  function evidence(){
    const proof=$('rotDetails')
    proof.replaceChildren()
    checkOrder.forEach(i=>{
      if(!seen(i))return
      const c=checks[i]
      const savedProof=r.proof.find(item=>item.index===i)
      const item=el('details'),summary=el('summary','✓ '+c.label)
      if(savedProof){
        summary.append(' · ',el('span',savedProof.cmd))
        item.append(summary,el('pre',savedProof.text))
      }else item.append(summary)
      if(!r.exam||r.passed)item.append(el('p',c.finding))
      proof.prepend(item)
    })
  }
  function inspect(result,command){
    if(!active||r.step!==0||r.passed)return
    if(result.exitCode){
      feedback(r.exam?zh('命令执行失败。','Command failed.'):zh('检查命令拼写、单元名和配置路径。可以展开「拆参数」查看用法。','Check spelling, unit name and path. Open Parameters for help.'))
      return
    }
    const hits=result.rotationChecks||[]
    const fresh=checkOrder.filter(i=>hits.includes(i)&&!seen(i))
    if(!fresh.length){
      if(result.clear)return
      if(!r.exam&&/\bsystemctl\b/.test(command)&&command.includes('logrotate.timer')){
        if(result.stdout.includes('/lib/systemd/system/logrotate.timer')){
          return feedback(zh('主文件在 /lib/systemd/system/logrotate.timer。用 status 看下次触发，用 cat 读文件里的 OnCalendar。','Main file found at /lib/systemd/system/logrotate.timer. Check the next trigger with status and read OnCalendar with cat.'),true)
        }
        if(result.stdout.includes('DropInPaths=')||(!result.stdout&&command.includes('DropInPaths'))){
          return feedback(zh('没有加载额外的覆盖配置。继续核对主文件。','No additional drop-ins are loaded. Check the main file.'),true)
        }
      }
      feedback(hits.length?zh('这条证据已记录，请继续下一项。','Already collected. Continue with the next objective.'):
        zh('输出未覆盖所需证据。请核对上方任务。','This output does not cover the required evidence. Check the current objective.'))
      return
    }
    for(const i of fresh){
      r.seen|=1<<i
      r.proof.push({index:i,cmd:command.slice(0,500),text:result.stdout.slice(0,900)})
    }
    save();hint=0;diagnoseTask();evidence()
    const check=checks[fresh.at(-1)]
    const pathFound=fresh.at(-1)===1&&result.stdout.includes('/lib/systemd/system/logrotate.timer')
    const finding=pathFound?zh('Loaded 行给出主文件路径 /lib/systemd/system/logrotate.timer。留意下一步的文件来源是否一致。','Loaded shows /lib/systemd/system/logrotate.timer. Compare it with the source path in the next step.'):check.finding
    const complete=checkOrder.every(seen)
    feedback(complete?zh('✓ 已收齐四份证据，请在上方选择根因。','✓ Evidence complete. Choose the cause above.'):
      '✓ '+(r.exam?check.label:finding),true)
    if(complete){
      if(shell.classList.contains('large'))$('wide').click()
      const choice=taskBox.querySelector('.rotOption')
      choice.focus({preventScroll:true})
      taskBox.scrollIntoView({block:'nearest'})
    }
  }
  function pane(title,content){
    const panel=el('div',null,'rotPane'),bar=el('div',null,'rotBar')
    const lights=el('span',null,'lights')
    lights.setAttribute('aria-hidden','true')
    bar.append(lights,title)
    panel.append(bar,content)
    return panel
  }
  function editor(key,path){
    const field=el('textarea')
    field.id='rot-'+key;field.spellcheck=false;field.value=r[key]
    field.maxLength=key==='timer'?500:3000
    field.rows=key==='timer'?5:13
    const label=el('label',path)
    label.htmlFor=field.id
    field.oninput=()=>{r[key]=field.value;invalidate()}
    field.onkeydown=e=>{
      if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){
        e.preventDefault();body.querySelector('.rotRun').click()
      }
    }
    body.append(pane(label,field))
    return field
  }
  function runBar(label,action){
    const row=el('div',null,'row rotRunRow')
    row.append(btn(label,action,'rotRun primary'),el('span',zh('模拟执行 · Ctrl + Enter','Simulated run · Ctrl + Enter')))
    body.append(row)
  }
  function policy(){
    editor('config','/etc/logrotate.d/orders')
    runBar(zh('预检配置','Check policy'),()=>{
      const error=m.checkConfig(r.config)
      if(!error)return pass(zh('✓ 预检通过。15G > 1G，已满足提前轮转条件。-d 不会改动日志。','✓ Dry run passed. 15G > 1G, eligible for early rotation. No files changed.'))
      if(r.exam)return mistake(zh('预检失败。核对任务要求后重试。','Dry run failed. Review the requirements.'))
      const help={
        path:zh('用 /var/log/orders/access.log { 开头，最后单独一行写 }。','Start with /var/log/orders/access.log { and close with }.'),
        reload:zh('检查 postrotate、systemctl reload orders.service 和 endscript 三行。','Check the postrotate, systemctl reload orders.service and endscript lines.'),
        extra:zh('有重复或本练习不支持的指令。检查旧的 monthly 和 nocompress 是否已移除。','Remove duplicate or unsupported options including monthly and nocompress.')
      }
      mistake(help[error]||zh('缺少或需要修正：','Missing or incorrect directive: ')+error)
    })
    const info=el('p',null,'rotNote')
    info.append(el('code','logrotate -d /etc/logrotate.d/orders'),zh('　只校验本题涉及的配置，不执行脚本。','　Checks exercise directives only. Does not execute scripts.'))
    body.append(info)
    if(r.passed>=2)feedback(zh('✓ 已通过配置预检。','✓ Policy check passed.'),true)
  }
  const gib=n=>(n/1024).toFixed(2)+' GiB'
  function chart(hours){
    const preview=$('rotChart'),data=m.simulate(hours)
    preview.replaceChildren()
    metric([63,...data.events.map(e=>e.total/1024)])
    const bars=el('div',null,'rotBars'),caption=el('div',null,'rotCaption')
    const card=el('div',null,'rotPlot')
    const show=e=>{
      caption.textContent='+'+e.hour+' h　/  '+gib(e.total)+'　·　access.log  '+e.active+' MiB'+
        (e.rotated?zh('　✓ 已轮转','　✓ Rotated'):'')
    }
    for(const e of data.events){
      const column=btn('',()=>show(e))
      const bar=el('span')
      bar.style.height=(e.total/1024)+'%'
      column.classList.toggle('rotated',e.rotated)
      column.onfocus=column.onpointerenter=()=>show(e)
      column.setAttribute('aria-label','+'+e.hour+'h · '+gib(e.total)+(e.rotated?zh(' 已轮转',' Rotated'):''))
      column.append(bar);bars.append(column)
    }
    show(data.events.at(-1))
    const title=hours===24?zh('每日检查','Daily checks'):zh('每小时检查','Hourly checks')
    card.append(el('b',title+zh(' · 根分区用量（24 小时）',' · Root usage over 24 hours')),bars,caption,
      el('p',zh('点选柱子查看每小时的结果，绿色代表本小时发生轮转。','Select an hour. Green indicates rotation.')))
    const table=el('table')
    for(const [i,values] of [[zh('检查间隔','Interval'),zh('轮转次数','Cycles'),zh('峰值文件','Peak log'),zh('结束用量','End usage')],...[24,1].map(n=>{
      const s=m.simulate(n)
      return [n+' h',s.rotations,gib(s.peak),gib(s.events.at(-1).total)]
    })].entries()){
      const row=table.insertRow()
      if(i&&values[0]===hours+' h')row.className='selected'
      for(const value of values)row.append(el(i?'td':'th',value))
    }
    const archive=el('details',null,'rotArchive')
    archive.open=true
    archive.append(el('summary',zh('归档结果 · ','Archives · ')+'/var/log/orders'),
      el('pre',['access.log    '+data.active+' MiB',...data.archives.map((size,i)=>'access.log.'+(i+1)+(i?'.gz':'')+'    '+size+' MiB')].join('\n')))
    preview.append(card,table,archive)
    if(hours===24){
      card.append(el('p',zh('每天只检查一次，触发前日志已超过 29 GiB。请调整周期再试。','Daily checks allow the file to exceed 29 GiB. Shorten the interval and rerun.'),'rotWarning'))
    }
    if(hours===1&&r.passed===2){
      const form=el('form'),answer=el('input'),label=el('label',zh('现场判断 · 清完积压后，从空日志开始，每小时增加 600 MiB。首次超过 1 GiB 并被轮转时，文件有多大？','After the backlog clears, a new log grows by 600 MiB per hour. How large is it at the first hourly check above 1 GiB?'))
      answer.type='number';answer.required=true;answer.id='rotSize';answer.min=0
      label.htmlFor=answer.id
      const check=el('button',zh('核对结果','Check answer'),'primary')
      form.append(answer,'MiB',check)
      const quiz=el('div',null,'rotQuiz')
      quiz.append(label,form);preview.append(quiz)
      form.onsubmit=e=>{
        e.preventDefault()
        if(Number(answer.value)!==data.archives[0]){
          answer.select()
          return mistake(r.exam?zh('结果不对，请重新计算。','Incorrect. Try again.'):zh('1 GiB = 1024 MiB。先算第几个整点超过 1024，再看最新的 .1 文件。','1 GiB = 1024 MiB. Find the first whole hour above 1024. Inspect the newest .1 file.'))
        }
        quiz.remove()
        pass(zh('✓ 正确。两次写入共 1200 MiB。1G 是检查阈值，不是硬上限。新归档保留原样，上一份已压缩成 .2.gz。','✓ Correct. Two writes total 1200 MiB. 1G is a threshold, not a hard cap. The previous archive is now .2.gz.'))
      }
    }
  }
  function timer(){
    timerGuide()
    const field=editor('timer','/etc/systemd/system/logrotate.timer.d/override.conf')
    const preview=el('div');preview.id='rotChart'
    runBar(zh('应用定时器并模拟 24 小时','Apply timer and simulate 24h'),()=>{
      const hours=m.interval(r.timer)
      preview.replaceChildren()
      if(!hours)return mistake(r.exam?zh('定时器配置未通过。','Timer validation failed.'):zh('检查 [Timer]、空的 OnCalendar=、新周期和 Persistent=true。','Check [Timer], the empty OnCalendar= reset, new schedule and Persistent=true.'))
      r.simulated=true;save();chart(hours)
      if(hours===1&&r.passed>=3)feedback(zh('✓ 已通过轮转验证。','✓ Rotation verified.'),true)
      else feedback()
      preview.querySelector('.rotPlot').scrollIntoView({block:'nearest'})
    })
    body.append(el('p',zh('分区 100 GiB，其他文件 48 GiB。假设刚完成每日检查，压缩后文件占原大小的 25%。','100 GiB partition, 48 GiB of other files. Start after a daily check. Compression ratio: 25% of original size.'),'rotNote'),preview)
    field.addEventListener('input',()=>{preview.replaceChildren();metric([...series[0],63])})
    if(r.passed>=3||r.simulated){
      const hours=m.interval(r.timer)
      if(hours)chart(hours)
    }
  }
  function alertLab(){
    const fields=el('div',null,'rotFields'),yaml=el('pre'),preview=el('div')
    for(const [key,label,values] of [['threshold',zh('磁盘阈值 %','Disk threshold %'),[80,90,99]],['minutes',zh('持续失败时间（分钟）','Failure duration (min)'),[0,2,5]]]){
      const wrap=el('label',label),select=el('select')
      select.id='rot-'+key
      for(const n of values)select.add(new Option(n,n))
      select.value=r[key]
      select.onchange=()=>{r[key]=Number(select.value);invalidate();show()}
      wrap.append(select);fields.append(wrap)
    }
    function show(){
      yaml.textContent=m.rules(r.threshold,r.minutes)
      preview.replaceChildren()
      const states=[[63,null],[98,0],[98,2],[63,null]]
      metric([...series[0],...states.slice(0,r.drill+1).map(s=>s[0])])
      const logs=el('table',null,'rotEvents')
      const header=logs.insertRow()
      for(const label of [zh('模拟时间','Time'),zh('根分区','Root'), 'RootDiskHigh','LogrotateFailed'])header.append(el('th',label))
      for(let i=0;i<=r.drill;i++){
        const [usage,elapsed]=states[i],s=m.alerts(r.threshold,r.minutes,usage,elapsed)
        const row=logs.insertRow()
        row.append(el('td',['02:14','02:15','02:17','02:18'][i]),el('td',usage+'%'),el('td',s.disk,s.disk),el('td',s.unit,s.unit))
      }
      preview.append(logs)
      if(r.drill===1||r.drill===2)preview.append(el('p','logrotate.service: postrotate failed · status=1/FAILURE','rotNote'))
      if(r.drill===3){
        preview.append(el('div',zh('✓ 两条模拟告警都已解除。','✓ Both simulated alerts resolved.'),'scoreline'))
        return
      }
      const steps=[zh('注入故障 · 磁盘 98% + 轮转失败','Inject 98% usage and rotation failure'),zh('推进 2 分钟','Advance 2 minutes'),zh('修复 reload、恢复空间并重试','Fix reload, restore space and retry')]
      preview.append(btn(steps[r.drill],()=>{
        if(r.threshold!==90)return mistake(r.threshold===99?zh('98% 时不会触发告警。请对照值班要求调整阈值。','98% would not trigger your rule. Check the threshold.'):zh('使用率 85% 就会告警。请核对值班要求。','Your rule would already fire at 85%. Check the requirement.'))
        if(r.minutes!==2)return mistake(zh('瞬时错误不应告警，连续满两分钟再触发。检查 for。','Ignore transient failures. Check the two-minute for clause.'))
        r.drill++;save();show()
        if(r.drill===3)pass(zh('✓ 已恢复，服务和磁盘都回到正常状态。若未收到通知，还需检查 Alertmanager 路由和接收端。','✓ Both signals recovered. For missing notifications, check Alertmanager routing and receivers.'))
        else feedback(r.drill===1?zh('磁盘立即触发，服务告警还在等待。','The disk alert fires immediately. The service alert is pending.'):zh('连续失败两分钟，值班组收到模拟通知。','Two minutes of failure triggered a simulated page.'),true)
      },'rotRun primary'))
    }
    const rules=el('details',null,'rotArchive')
    rules.append(el('summary',zh('查看生成的 Prometheus 规则','View generated Prometheus rules')),pane('orders-storage.yml',yaml))
    body.append(fields,preview,rules,el('p',zh('仅模拟规则评估，不会发送真实消息。','Simulated evaluation only. No real messages are sent.'),'rotNote'))
    show()
  }
  function report(){
    const data=saved[0].rotation
    const headings=zh(['影响与根因','变更与验证','告警与回退'],['Impact and cause','Changes and checks','Alerts and rollback'])
    return ['# INC-101 · db-02',...data.notes.map((text,i)=>'## '+headings[i]+'\n'+text),runSummary(data)].join('\n\n')
  }
  function runSummary(data){
    const block=value=>'    '+value.replaceAll('\n','\n    ')
    const handoff=[]
    if(data.proof?.length){
      handoff.push(zh('## 现场证据','## Evidence'))
      for(const item of data.proof)handoff.push(block('$ '+item.cmd+'\n'+item.text))
    }
    return [...handoff,'## logrotate',block(data.config),'## systemd',block(data.timer),
      '## 24h · +600 MiB/h',...([24,1].map(hours=>{
        const run=m.simulate(hours)
        return hours+'h · '+run.rotations+zh(' 次轮转 · 峰值 ',' rotations · peak ')+gib(run.peak)+zh(' · 结束用量 ',' · end usage ')+gib(run.events.at(-1).total)
      })),'## Prometheus',block(m.rules(data.threshold,data.minutes)),'98% → 63% · PENDING → FIRING → RESOLVED'].join('\n\n')
  }
  function reviewLab(){
    const prompts=[zh('影响与根因 · 为什么任务成功，磁盘还是满了？','Impact and cause · Why did a successful timer leave the disk full?'),
      zh('变更与验证 · 如何证明新日志被写入、旧日志被压缩？','Change and verification · How do you verify reopening and compression?'),
      zh('告警与回退 · 如果 reload 失败，如何恢复旧策略并验证？','Alerts and rollback · What if reload fails?')]
    const proof=el('details',null,'rotArchive')
    proof.append(el('summary',zh('查看本次演练证据','Inspect your run')),el('pre',runSummary(r)))
    body.append(proof)
    if(r.done)feedback(zh('✓ 复盘已保存，可查看证据或下载本次记录。','✓ Handoff saved. Review the evidence or download this report.'),true)
    prompts.forEach((prompt,i)=>{
      const field=el('textarea'),label=el('label',prompt)
      field.rows=3;field.maxLength=1000;field.value=r.notes[i];field.id='rotNote'+i
      label.htmlFor=field.id
      field.oninput=()=>{r.notes[i]=field.value;invalidate()}
      body.append(label,field)
    })
    body.append(btn(zh('保存并完成复盘','Save and complete'),()=>{
      const notes=r.notes.map(x=>x.trim())
      if(notes.some(x=>x.length<8)||new Set(notes).size<3)return feedback(zh('请分别写出三项内容，每项至少 8 个字符。','Use three distinct responses of at least 8 characters each.'))
      pass(zh('✓ 复盘已保存。系统检查填写完整性，请对照演练证据自评。','✓ Handoff saved. The form checks completeness. Review the technical content against your evidence.'))
    },'rotRun primary'))
  }
  function interviewReview(){
    const panel=el('div')
    panel.id='rotReview'
    const fold=el('details',null,'rotArchive')
    fold.append(el('summary',zh('对照参考回答','Compare with a sample answer')),
      el('p',zh('rotate 7 只保留 7 份归档。模拟中每小时写入 600 MiB，每两小时就会超过 1 GiB，首日一共轮转 12 次。最早的 5 份当天就会被淘汰。','rotate 7 keeps seven archives. At 600 MiB per hour the log exceeds 1 GiB in two hours. With 12 rotations in the first simulated day, five archives are already gone.')),
      el('p',zh('如果审计要求保留 7 天，先根据峰值写入量估算归档份数和存储空间，再把日志送往有独立保留策略的集中存储。定期验证能否查回 7 天前的记录。','For a seven-day retention requirement, budget for peak writes and archive count, and ship logs to centralized storage with a separate retention policy. Verify that you can retrieve records from seven days ago.')))
    panel.append(el('h3',zh('面试官追问','Interview follow-up')),
      el('p',zh('配置里写了 rotate 7，能向审计同事保证随时查到 7 天前的日志吗？用你的模拟结果说明。','Does rotate 7 guarantee access to logs from seven days ago? Use the simulation to explain.')),fold)
    return panel
  }
  function notebook(parent){
    const data=saved[0]?.rotation
    if(!data)return
    const fold=el('details',null,'fold')
    fold.translate=false
    const progress=data.done?zh('已完成','Completed'):data.passed+' / 5'
    fold.append(el('summary',zh('01 · 日志轮转与告警 · ','01 · Rotation and alerts · ')+progress))
    if(data.done)fold.append(el('pre',report()))
    else fold.append(el('p',zh('继续上次练习 · ','Resume · ')+rotationContent(zh).stages[data.step].name))
    fold.append(btn(data.done?zh('查看复盘','Review handoff'):zh('继续练习','Continue'),()=>{
      if($('book').open)$('book').close()
      if(active){
        if(r.done&&r.step!==4)go(4)
        else $('rotTask').scrollIntoView({block:'start'})
      }else location.hash='rotation'
    },'primary'))
    parent.append(fold)
  }
  function help(){
    const d=el('dialog'),head=el('div',null,'row')
    d.translate=false
    const name=el('h2',zh('第二阶段练习说明','Part 2 guide'))
    name.id='rotGuideTitle'
    d.setAttribute('aria-labelledby',name.id)
    head.append(name,btn('×',()=>d.close()))
    d.append(head,el('p',zh('在终端取证，收齐后判断根因。编辑器中的内容只在模拟环境内校验。下方的进度条可返回已完成步骤。','Gather evidence in the terminal, identify the cause and validate your changes in the simulation. Use the step bar to revisit earlier tasks.')),
      el('p',zh('从第一条证据前开启独立考核，全程保持开启，不看示例、没有判断失误即可独立通过。切换步骤会保留进度，修改前面的配置需要重新验证后续步骤。','Enable exam mode before gathering evidence. Keep it on without examples or mistakes for independent credit. Editing an earlier configuration requires revalidation.')),
      el('p',zh('请勿输入真实密钥或客户数据。登录后证据命令、输出片段和草稿会同步到账号。','Never enter real credentials or customer data. Signed-in users sync evidence commands, excerpts and drafts.')))
    d.onclose=()=>d.remove()
    root.append(d);d.showModal()
  }
  function render(){
    if(root.contains(shell))$('details').before(shell)
    root.replaceChildren()
    ;({stages,checks,lookup}=rotationContent(zh))
    const main=el('section')
    root.append(routeMenu(),main)
    header(main)
    taskBox=el('div');taskBox.id='rotTask'
    body=el('div');body.className='rotWork'
    const feedbackNode=el('div'),coach=el('div'),scoreLine=el('div',null,'scoreline')
    feedbackNode.id='rotFeedback';coach.id='rotCoach';scoreLine.id='rotScore'
    for(const n of [feedbackNode,coach])n.setAttribute('role','status')
    next=btn('',()=>r.step===4?textFile('INC-101.md',report()):go(r.step+1),'primary')
    next.id='rotNext'
    const status=el('div');status.id='rotSave';status.setAttribute('role','alert')
    main.append(taskBox,body,feedbackNode,coach,scoreLine,next,status)
    if(!r.step){
      const proof=el('div');proof.id='rotDetails'
      main.append(shell,proof)
      diagnoseTask();evidence()
    }else{
      guidance(stages[r.step])
      ;[null,policy,timer,alertLab,reviewLab][r.step]()
    }
    if(r.step===4)main.append(interviewReview())
    const footer=el('div',null,'row helpbar')
    const docs=el('a',zh('查阅原文','Reference'))
    docs.href=['https://manpages.debian.org/bookworm/logrotate/logrotate.8.en.html','https://manpages.debian.org/bookworm/logrotate/logrotate.8.en.html','https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html','https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/','https://sre.google/sre-book/postmortem-culture/'][r.step]
    docs.target='_blank';docs.rel='noopener'
    footer.append(btn(zh('练习说明','Guide'),help),docs)
    main.append(footer)
    // Only the shared terminal relies on the site translation observer.
    for(const child of main.children)if(child!==shell)child.translate=false
    paint()
  }
  function open(){
    if(active)return
    active=true
    r={...initial(),...saved[0]?.rotation};hint=0
    for(const tab of ['lab','code','sim','stats','handbook'])$(tab).hidden=true
    for(const a of document.querySelectorAll('.routes a'))a.removeAttribute('aria-current')
    $('navLab').setAttribute('aria-current','page')
    stopGrade();FieldGuide.stop()
    $('badge').textContent='工单 01 · 预防复发'
    $('pageTitle').textContent='日志轮转与告警'
    $('lead').textContent='修复轮转策略，验证磁盘与服务告警。'
    document.title=language.t('日志轮转与告警')+' · Linux Trail Lab'
    root.hidden=false
    render();term.init(0,false,3);draw();requestAnimationFrame(()=>{if(active)scrollTo(0,0)})
  }
  function close(){
    if(!active)return
    active=false
    if(shell.classList.contains('large'))$('wide').click()
    if(root.contains(shell))$('details').before(shell)
    root.hidden=true
    root.replaceChildren()
    term.init(id,false,stage)
    entry()
    if(id===0&&stage===3)renderTaskLink()
  }
  function renderTaskLink(){
    task.querySelector('.rotLink')?.remove()
    task.append(link())
  }
  window.addEventListener('trail-language',()=>{
    if(!active)return
    document.title=language.t('日志轮转与告警')+' · Linux Trail Lab'
    render()
  })
  return {open,close,entry,link,inspect,report,notebook,get active(){return active}}
})()
