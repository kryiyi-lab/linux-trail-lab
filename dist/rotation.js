// The original case and this follow-up have independent completion records.
const Rotation=(()=>{
  const m=RotationModel,root=$('rotation'),shell=$('terminal')
  const zh=(cn,en)=>language.locale==='en'?en:cn
  const titles=()=>[zh('定位根因','Diagnose'),zh('改轮转策略','Set policy'),zh('验证定时器','Test timer'),zh('演练告警','Test alerts'),zh('提交复盘','Report')]
  const commands=['cat /etc/logrotate.d/orders','systemctl status logrotate.timer','journalctl -u logrotate.service']
  const initial=()=>({step:0,passed:0,seen:0,config:m.old,timer:'[Timer]\nOnCalendar=\nOnCalendar=daily\nPersistent=true',threshold:99,minutes:0,drill:0,notes:['','',''],done:false})
  let active=false,r,body,output,next
  function el(tag,text,cls=''){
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
    if(!persist())$('rotSave').textContent=zh('无法保存，请先复制草稿。','Storage full. Copy your drafts.')
  }
  function invalidate(){
    r.passed=Math.min(r.passed,r.step)
    r.done=false
    if(r.step<=3)r.drill=0
    output.replaceChildren()
    save();paint()
  }
  function feedback(value,ok=false){
    output.className=ok?'rotGood':'rotBad'
    output.textContent=value
  }
  function pass(text){
    r.passed=Math.max(r.passed,r.step+1)
    r.done=r.passed===5
    save();paint();feedback(text,true)
    if(!r.done)next.focus({preventScroll:true})
  }
  function paint(){
    $('rotCount').textContent=r.passed+' / 5'
    $('rotMeter').value=r.passed
    Array.from($('rotNav').children).forEach((b,i)=>{
      b.disabled=i>r.passed
      b.setAttribute('aria-current',i===r.step?'step':'false')
      b.setAttribute('aria-label',titles()[i])
      const short=zh(['根因','策略','定时','告警','复盘'],['Cause','Policy','Timer','Alerts','Report'])
      b.replaceChildren(el('span',r.passed>i?'✓':String(i+1).padStart(2,'0')),
        el('span',titles()[i],'rotLong'),el('span',short[i],'rotShort'))
    })
    next.hidden=r.step>=r.passed
    next.textContent=r.step===4?zh('下载复盘 .md','Download report .md'):zh('下一步 · ','Next · ')+titles()[r.step+1]+' →'
  }
  function go(i){
    if(i>r.passed)return
    if(shell.contains(document.activeElement))document.activeElement.blur()
    r.step=i;save();render()
    root.scrollIntoView({block:'start'})
    $('rotHeading').focus({preventScroll:true})
  }
  function inspect(result){
    if(!active||r.step!==0||result.exitCode)return
    const text=result.stdout
    if(text.includes('/var/log/orders/access.log')&&text.includes('monthly')&&text.includes('nocompress'))r.seen|=1
    if(/OnCalendar=daily|May 11 00:00.*logrotate.timer/.test(text))r.seen|=2
    if(text.includes('logrotate.service')&&text.includes('status=0/SUCCESS'))r.seen|=4
    save();evidence()
    if(r.seen===7)feedback(zh('三份证据已收齐。根据执行结果选择根因。','All three checks are in. Choose the cause below.'),true)
  }
  function evidence(){
    Array.from($('rotChecks').children).forEach((b,i)=>{
      b.textContent=((r.seen&(1<<i))?'✓ ':'$ ')+commands[i]
    })
    $('rotEvidence').textContent=[
      zh('策略：按月轮转，未压缩，没有大小阈值。','Policy: monthly, no compression or size threshold.'),
      zh('定时器：每天检查一次。','Timer: one check per day.'),
      zh('执行结果：最近一次成功退出。','Last run: successful exit.')
    ].filter((_,i)=>r.seen&(1<<i)).join('\n')
  }
  function diagnose(){
    body.append(el('p',zh('移出 35G 旧日志后，根分区从 98% 回到 63%。为什么轮转没能拦住这次增长？点击下面的命令填入终端，按 Enter 执行。','Removing a 35G archive brought usage from 98% to 63%. Why did rotation fail to limit growth? Pick each command and press Enter.')))
    const chips=el('div',null,'rotChips');chips.id='rotChecks'
    for(const cmd of commands)chips.append(btn(cmd,()=>term.fill(cmd)))
    const proof=el('p',null,'rotProof');proof.id='rotEvidence'
    body.append(chips,shell,proof)
    evidence()
    const options=[zh('定时器已停用，重新启动就能解决','The timer is off. Restart it.'),
      zh('任务执行成功，但按月轮转，没有限制文件大小','Checks succeed, but monthly rotation has no size guard.'),
      zh('订单服务崩溃，必须重启数据库','The app crashed. Restart the database.')]
    options.forEach((label,i)=>body.append(btn(label,()=>{
      if(r.seen!==7)return feedback(zh('先执行还没有打勾的命令。','Run the unchecked commands first.'))
      if(i===1)pass(zh('判断正确。定时器决定何时检查，配置文件决定是否轮转。两者需要一起调整。','Correct. The timer decides when to check. The policy decides when to rotate.'))
      else feedback(i===0?zh('active (waiting) 表示正在等待下次触发。再看 monthly。','Active (waiting) means the timer is running. Look at monthly.'):zh('磁盘告警没有证明数据库故障。对照轮转配置和执行结果。','Disk pressure is not evidence of a database crash. Compare policy with the last run.'))
    },'rotOption')))
  }
  function editor(key,label,help,example){
    const field=el('textarea')
    field.id='rot-'+key;field.spellcheck=false;field.value=r[key]
    field.maxLength=key==='timer'?500:3000
    field.rows=key==='timer'?5:13
    const heading=el('label',label)
    heading.htmlFor=field.id
    field.oninput=()=>{r[key]=field.value;invalidate()}
    const hint=el('details',null,'rotHint')
    hint.append(el('summary',zh('拆解配置 · 查看示例','Explain directives · Show example')),el('p',help),el('pre',example))
    body.append(heading,field,hint)
  }
  function policy(){
    body.append(el('p',zh('把旧策略改为每天轮转，超过 1G 可提前轮转。留 7 份，延迟一次压缩，空文件跳过。以 0640 ops adm 新建日志。本模拟服务已确认支持 reload，轮转后通知它重新打开文件。','Rotate daily or earlier above 1G. Keep seven archives, delay compression by one cycle, skip empty files and create logs as 0640 ops adm. This simulated service supports reload to reopen logs.')))
    editor('config','/etc/logrotate.d/orders',zh('daily 和 maxsize 可以共用。size 会覆盖时间条件。rotate 7 指 7 份，频繁轮转时可能不足 7 天。生产中要确认归档留存、权限及服务重开日志的方式。','Use daily with maxsize. The size directive overrides time criteria. Seven archives may span less than seven days. Check retention, permissions and the service’s reopen mechanism before deployment.'),m.example)
    body.append(btn('logrotate -d /etc/logrotate.d/orders',()=>{
      const err=m.checkConfig(r.config)
      if(!err)return pass(zh('模拟预检通过。15G > 1G，符合提前轮转条件。-d 只做检查，没有改动文件。','Simulated dry run passed. 15G > 1G, eligible for rotation. No files changed.'))
      const help={
        path:zh('用 /var/log/orders/access.log { 开头，最后单独一行写 }。','Start with /var/log/orders/access.log { and close with }.'),
        reload:zh('检查 postrotate、systemctl reload orders.service 和 endscript 三行。','Check the postrotate, systemctl reload orders.service and endscript lines.'),
        extra:zh('有重复或本练习不支持的配置。移除旧的 monthly、nocompress，逐行对照示例。','Remove duplicate or unsupported options, including monthly and nocompress. Check the example.')
      }
      feedback(help[err]||zh('缺少或需要修正：','Missing or incorrect directive: ')+err)
    },'rotRun'))
    body.append(el('small',zh('此处按练习要求校验常用指令，不执行脚本。','This exercise checks a subset of directives. Scripts are never executed.')))
    if(r.passed>=2)feedback(zh('策略已通过预检。','Policy check passed.'),true)
  }
  const gib=n=>(n/1024).toFixed(2)+' GiB'
  function chart(hours){
    const preview=$('rotChart'),data=m.simulate(hours)
    preview.replaceChildren()
    const bars=el('div',null,'rotBars')
    for(const e of data.events){
      const bar=el('span')
      bar.style.height=(e.total/1024)+'%'
      bar.classList.toggle('rotated',e.rotated)
      bar.title='+'+e.hour+'h · '+gib(e.total)
      bars.append(bar)
    }
    preview.append(el('b',zh('根分区用量 · 24 小时','Root usage · 24 hours')),bars,el('small',zh('每柱 1 小时，绿色代表本小时发生轮转。','Each bar is an hour. Green marks rotation.')))
    const table=el('table')
    for(const values of [[zh('检查间隔','Interval'),zh('轮转','Cycles'),zh('峰值文件','Peak log'),zh('结束用量','End usage')],...[24,1].map(n=>{
      const s=m.simulate(n)
      return [n+' h',s.rotations,gib(s.peak),gib(s.events.at(-1).total)]
    })]){
      const row=table.insertRow()
      for(const value of values)row.insertCell().textContent=value
    }
    preview.append(table,el('small',zh('本次检查间隔 ','Selected interval: ')+hours+' h · /var/log/orders'),el('pre',['access.log    '+data.active+' MiB',...data.archives.map((size,i)=>'access.log.'+(i+1)+(i?'.gz':'')+'    '+size+' MiB')].join('\n')))
  }
  function timer(){
    body.append(el('p',zh('先用每天检查跑一遍，再把定时器改为每小时检查，保留错过任务后的补跑。验证 24 小时内出现 .1 和 .2.gz。','Try a daily run, then check hourly and catch up missed runs. Verify both .1 and .2.gz after 24 hours.')))
    editor('timer','/etc/systemd/system/logrotate.timer.d/override.conf',zh('先用空 OnCalendar= 清掉原日程，再设 hourly。Persistent=true 会在开机时补跑错过的任务。实际修改后需 systemctl daemon-reload，再 restart logrotate.timer 并检查 list-timers。','Reset the inherited schedule with an empty OnCalendar= before setting hourly. Persistent=true catches up missed runs. On a real host, reload systemd, restart the timer, then verify with list-timers.'),m.timer)
    const preview=el('div');preview.id='rotChart'
    body.append(el('small',zh('模拟条件：100 GiB 分区，其他文件 48 GiB，活动日志 15 GiB。每小时追加 600 MiB，压缩后占原大小的 25%。假定刚完成每日检查。','Model: 100 GiB root, 48 GiB other data, 15 GiB log, 600 MiB added hourly. Compressed archives use 25%. Start just after a daily check.')),
      btn(zh('应用定时器并模拟 24 小时','Apply timer and simulate 24h'),()=>{
        const hours=m.interval(r.timer)
        preview.replaceChildren()
        if(!hours)return feedback(zh('检查 [Timer]、空的 OnCalendar=、新周期和 Persistent=true。','Check [Timer], the empty OnCalendar= reset, new schedule and Persistent=true.'))
        chart(hours)
        if(hours===24)return feedback(zh('一天只检查一次，触发前文件已超过 29 GiB。改成 hourly 再试。','Daily checks allow the log to exceed 29 GiB. Try hourly.'))
        pass(zh('验证通过。首次处理的是积压的 15 GiB。此后每两小时累计 1200 MiB 才触发轮转。1G 是检查阈值，不能保证文件永远小于 1G。','Verified. The first rotation handles the backlog. Subsequent rotations occur every two hours at 1200 MiB. 1G is a threshold, not a hard cap.'))
      },'rotRun'),preview)
    $('rot-timer').addEventListener('input',()=>preview.replaceChildren())
    if(r.passed>=3)chart(1)
  }
  function alertLab(){
    body.append(el('p',zh('值班要求：根分区使用率超过 90% 立即告警。轮转服务连续失败 2 分钟才告警。先设置规则，再注入一次故障。','Alert immediately above 90% root usage. Page after two continuous minutes of rotation failure. Set the rules, then inject a fault.')))
    const fields=el('div',null,'rotChips'),yaml=el('pre'),preview=el('div')
    for(const [key,label,values] of [['threshold',zh('磁盘阈值 %','Disk threshold %'),[80,90,99]],['minutes',zh('失败持续分钟','Minutes failed'),[0,2,5]]]){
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
      const logs=[]
      for(let i=0;i<=r.drill;i++){
        const [usage,elapsed]=states[i],s=m.alerts(r.threshold,r.minutes,usage,elapsed)
        logs.push(['02:14','02:15','02:17','02:18'][i]+'   / '+usage+'%  '+s.disk+'   logrotate  '+s.unit)
      }
      preview.append(el('pre',logs.join('\n'),'rotEvents'))
      if(r.drill===1||r.drill===2)preview.append(el('small','logrotate.service: postrotate failed · status=1/FAILURE'))
      if(r.drill===3){
        preview.append(el('p',zh('✓ 模拟值班通知已解除。','✓ Simulated on-call notification resolved.')))
        return
      }
      const steps=[zh('注入故障 · 磁盘 98% + 轮转失败','Inject 98% usage and rotation failure'),zh('推进 2 分钟','Advance 2 minutes'),zh('修复 reload、恢复空间并重试','Fix reload, restore space and retry')]
      preview.append(btn(steps[r.drill],()=>{
        if(r.threshold!==90)return feedback(zh('用 89% 和 91% 做边界检查。规则必须只在超过 90% 时触发。','Check 89% and 91%. The rule should fire above 90%.'))
        if(r.minutes!==2)return feedback(zh('瞬时错误不应告警，连续满两分钟再触发。检查 for。','Ignore transient failures. Check the two-minute for clause.'))
        r.drill++;save();show()
        if(r.drill===3)pass(zh('两条告警都已解除。若未收到通知，还需检查 Alertmanager 路由与接收端。','Both alerts cleared. For missing notifications, check Alertmanager routing and receivers.'))
        else feedback(r.drill===1?zh('磁盘立即触发，服务告警还在等待。','The disk alert fires immediately. The unit alert is pending.'):zh('连续失败两分钟，模拟告警已发送给值班组。','Two minutes of failure triggered a simulated page.'),true)
      },'rotRun'))
    }
    body.append(fields,yaml,el('small',zh('假设 Node Exporter 已启用 systemd 采集器并暴露该服务。此处模拟规则评估，不会发送真实消息。','Assumes Node Exporter exposes the unit through its systemd collector. No real messages are sent.')),preview)
    show()
  }
  function report(){
    const data=saved[0].rotation
    const headings=zh(['影响与根因','变更与验证','告警与回退'],['Impact and cause','Changes and checks','Alerts and rollback'])
    return ['# INC-101 · db-02',...data.notes.map((text,i)=>'## '+headings[i]+'\n'+text),'## logrotate',data.config,'## systemd',data.timer,
      '## 24h · +600 MiB/h',...([24,1].map(hours=>{
        const run=m.simulate(hours)
        return hours+'h · '+run.rotations+' rotations · '+gib(run.events.at(-1).total)
      })),'## Prometheus',m.rules(data.threshold,data.minutes),'98% → 63% · PENDING → FIRING → RESOLVED'].join('\n\n')
  }
  function reviewLab(){
    body.append(el('p',zh('把结果写给接班同事。配置、模拟数据和告警规则会附在下载的 Markdown 复盘里。','Write a handoff. The downloaded Markdown report includes the configuration, simulation and alert rules.')))
    const prompts=[zh('影响与根因 · 为什么任务成功，磁盘还是满了？','Impact and cause · Why did a successful timer leave the disk full?'),
      zh('变更与验证 · 如何证明新日志被写入、旧日志被压缩？','Change and verification · How do you verify reopening and compression?'),
      zh('告警与回退 · 如果 reload 失败，如何恢复旧策略并验证？','Alerts and rollback · What if reload fails?')]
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
      pass(zh('复盘已保存。请按下方清单自行核对技术内容。','Handoff saved. Check the technical content against the checklist.'))
    },'rotRun'))
    body.append(el('small',zh('自检：核对写入的是新 inode、下一轮生成了 .gz，服务告警能触发和解除。回退时恢复原配置和定时器，重新加载并复查服务与磁盘。','Self-check: new inode receives writes, the next run creates .gz, alerts fire and clear. For rollback, restore the previous policy and timer, reload and recheck the service and disk.')))
  }
  function render(){
    if(root.contains(shell))$('details').before(shell)
    root.replaceChildren()
    const nav=el('aside'),main=el('section')
    const head=el('div',null,'rotHead')
    const count=el('strong'),meter=el('progress'),steps=el('div')
    count.id='rotCount';meter.id='rotMeter';meter.max=5;steps.id='rotNav'
    head.append(el('b','INC-101 / 02'),count)
    titles().forEach((_,i)=>steps.append(btn('',()=>go(i))))
    const home=el('a',zh('← 返回第一题','← Back to case 01'))
    home.href='#lab';home.onclick=e=>{if(id!==0){e.preventDefault();goCase(0)}}
    nav.append(head,meter,steps,el('small',zh('浏览器模拟 · 不修改真实服务器','Browser simulation · No host changes')),home)
    const h=el('h2',titles()[r.step]);h.tabIndex=-1;h.id='rotHeading'
    body=el('div');output=el('p');output.setAttribute('role','status')
    next=btn('',()=>r.step===4?textFile('INC-101.md',report()):go(r.step+1),'primary')
    next.id='rotNext'
    const status=el('small');status.id='rotSave';status.setAttribute('role','alert')
    main.append(h,body,output,next,status)
    root.append(nav,main)
    ;[diagnose,policy,timer,alertLab,reviewLab][r.step]()
    paint()
    if(r.done&&r.step===4)feedback(zh('✓ 治理复盘已完成','✓ Follow-up complete'),true)
  }
  function open(){
    if(active)return
    active=true
    r=saved[0]?.rotation||initial()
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
  window.addEventListener('trail-language',()=>{if(active)render()})
  return {open,close,entry,link,inspect,report,get active(){return active}}
})()
