const $=x=>document.getElementById(x),panel=$('details')
const tracks=[
 ['Linux 与发布',0,6,'磁盘、服务、容器与灰度发布'],
 ['集群与网络',6,10,'就绪探针、磁盘队列、解析与证书链'],
 ['数据与可靠性',10,14,'查询计划、缓存、队列与错误预算'],
 ['Web 安全防护',14,18,'授权、隐私、会话与流量保护'],
 ['综合值班',18,20,'大促止损与跨团队事件处置']
]
const series=[[60,61,65,72,85,98],[1,1,4,10,46,76],[0,12,83,219,586,842],[0,1,4,5,10,17],[1,1,1,1,0,0],[0.10,0.11,0.17,0.52,1,1.19]]
const prompts=[
 ['根分区总量 100G，移出已校验的 35G 后，使用率是百分之几？',63,'当前使用量减去实际移出量。'],
 ['根据日志与发布单，网关应转发到哪个端口？',8081,'以服务实际监听且健康检查通过的端口为准。'],
 ['root 可读写，属组只读，其他人无权限。三位八进制权限是多少？',640,'读为 4，写为 2，执行为 1。'],
 ['把容器内存上限换算为 MiB。',512,'字节数除以 1024 的平方。'],
 ['两段管道的退出码依次是 1 和 0。开启 pipefail 后管道的退出码是多少？',1,'取最右侧非零退出码。'],
 ['新版错误率是多少？填百分数。',11,'新版的 5xx 数除以新版总请求数，再乘 100。']
]
for(const [i,m] of productionLabs.entries()){
  const samples=m.evidence.map(([f,data,goal,cmd,reason])=>[goal,cmd,data,reason])
  const hints=m.evidence.map(([file,data,goal,cmd,reason,needle,detail])=>[
    '从 ~/incident/'+file+' 取证。'+goal+'，先想想哪一列能排除其他原因。',
    detail||(cmd.startsWith('grep')?'grep 只保留命中关键词的行。需要多个关键词时，用 -E 和竖线表示“或”。':cmd.startsWith('sort')?'按空白分列，-k2,2 只用第二列排序，n 按数值比较，r 从大到小。':cmd.startsWith('tail')?'tail 从末尾读取，-n 3 限定最近三条。':'cat 查看完整短文件。看清每项指标的单位、时间窗口以及它属于哪个版本。'),
    reason])
  hints.push(['变更已经执行。读取 ~/incident/verify.log，检查影响范围和业务恢复情况。','用 cat 查看验收快照，也可以用 grep 筛重点。前面的文件记录的是故障现场。',m.verify[2]])
  tips.push(hints);checks.push('复核变更后的验收数据')
  prompts.push(m.gate);series.push(m.series)
  cases.push([m.name,m.headline,['11:45','12:14','14:02','15:49','16:03','20:00','10:18','17:25','09:02','18:34','13:55','11:15','20:01','21:15'][i],m.host,m.metric,m.series.at(-1)+m.unit,m.after+m.unit,m.story,samples,m.options.map(x=>x[0]),m.correct,m.options.map(x=>x[1]),['cat ~/incident/verify.log',m.verify[0]],m.lesson,m.question,m.response,m.source])
}
let saved={},id,C,stage,step,trace=[],hintIndex=0,runInfo,gatePassed=false
try{saved=JSON.parse(LearningStore.current.getItem('opsTrail')||'{}')||{}}catch{}
function persist(){
  try{LearningStore.current.setItem('opsTrail',JSON.stringify(saved));return true}
  catch{
    const status=$('fgMsg')&&!$('handbook').hidden?$('fgMsg'):$('feedback')
    status.textContent='无法保存，请导出记录。'
    return false
  }
}
function trackOf(i){return tracks.findIndex(([,a,b])=>i>=a&&i<b)}
function numDone(a=0,b=cases.length){return cases.slice(a,b).filter((_,j)=>saved[a+j]?.passed).length}
function menuDraw(){
  menu.innerHTML='<div class=row><b>实战路线</b><small>'+numDone()+' / '+cases.length+'</small></div><progress max=20 value='+numDone()+'></progress>'
  menu.insertAdjacentHTML('beforeend',FieldGuide.dailyLink())
  tracks.forEach(([name,a,b],idx)=>{
    const part=document.createElement('details')
    part.open=idx===trackOf(id)
    part.innerHTML='<summary>'+name+'<span>'+numDone(a,b)+' / '+(b-a)+'</span></summary>'
    for(let j=a;j<b;j++){
      let btn=document.createElement('button')
      btn.className=j===id?'active':''
      btn.innerHTML='<em class="'+(saved[j]?.passed?'done':'')+'">'+(saved[j]?.passed?'✓':String(j+1).padStart(2,'0'))+'</em>'+cases[j][0]
      btn.onclick=()=>goCase(j)
      part.append(btn)
    }
    menu.append(part)
  })
  menu.insertAdjacentHTML('beforeend','<a class="jump" href="#code">$_　脚本工坊 · 4 题</a><button class="surprise" onclick="randomCase()">随机抽一张考核工单</button>')
}
function goCase(j,exam=false){
  mode.checked=exam
  if(location.search.includes('case=')){
    const url=new URL(location.href);url.searchParams.delete('case');history.replaceState(null,'',url)
  }
  openCase(j,true,!exam)
  if(location.hash!=='#lab')location.hash='lab'
  else scrollTo(0,0)
}
function randomCase(){
  let choices=cases.map((_,i)=>i).filter(i=>i>=6&&!saved[i]?.independent&&i!==id)
  if(!choices.length)choices=cases.map((_,i)=>i).filter(i=>i!==id)
  goCase(choices[Math.floor(Math.random()*choices.length)],true)
}
const term=createTerminal(onCommand,t=>feedback.textContent=t)
function restartCase(){openCase(id,true,false)}
function rememberCase(){
  $('resumeCase').hidden=true
  if(saved.current===id)return
  saved.current=id
  persist()
}
function saveCheckpoint(){
  if(stage===3)return
  saved[id].checkpoint={...runInfo,trace:[...trace],evidence:[...runInfo.evidence],
    exam:mode.checked,gatePassed,repaired:stage===2}
  persist()
}
// Rebuild the exercise from validated evidence. Never execute saved commands.
function resumeCheckpoint(){
  const cp=saved[id].checkpoint
  if(!cp||!Array.isArray(cp.trace)||!Array.isArray(cp.evidence)||
    cp.trace.length!==cp.evidence.length||new Set(cp.trace).size!==cp.trace.length||
    !cp.trace.every(n=>Number.isInteger(n)&&n>=0&&n<C[8].length))return
  trace=[...cp.trace]
  mode.checked=cp.exam
  Object.assign(runInfo,{started:cp.started,hints:cp.hints,mistakes:cp.mistakes,solo:cp.solo})
  trace.forEach((n,i)=>{
    const item=cp.evidence[i],task=C[8][n]
    addEvidence(task[0],item.cmd,item.text,task[3])
  })
  step=C[8].findIndex((_,i)=>!trace.includes(i))
  if(step<0){
    gatePassed=cp.gatePassed
    stage=cp.repaired?2:1
  }
  coach.textContent='已恢复上次练习的步骤和证据。模拟终端已重新初始化。'
}
function openCase(i,remember=true,resume=true){
  id=i;C=cases[i];stage=step=0;hintIndex=0;trace=[];saved[id]??={};gatePassed=false
  runInfo={hints:0,mistakes:0,solo:mode.checked,started:Date.now(),evidence:[]}
  if(remember)rememberCase()
  $('caseNumber').textContent='第 '+(i+1)+' 题'
  num.textContent='INC–'+(101+i)+'　·　'+C[2]+'　·　'+C[3];$('title').textContent=C[1];desc.textContent=C[7];support.href=C[16]
  review.innerHTML=panel.innerHTML=coach.textContent=feedback.textContent=''
  const pin=$('casePin'),key='cases/'+(i+1)
  pin.dataset.pin=key;pin.textContent=FieldGuide.pinLabel(key)
  pin.setAttribute('aria-pressed',saved.study?.pins.includes(key)??false)
  pin.onclick=()=>FieldGuide.flip(key)
  if(resume){
    const entry=saved[id],last=entry.history?.at(-1)
    if(entry.checkpoint)resumeCheckpoint()
    else if(entry.passed&&last&&LearningStore.member){
      stage=3
      for(const e of last.evidence)addEvidence(e.label,e.cmd,e.text,'')
    }
  }
  else if(saved[id].checkpoint||saved[id].passed)saveCheckpoint()
  concept(i);menuDraw();render();term.init(i,false,stage)
}
function action(){return stage===0?C[8][step]:[checks[id],...C[12]]}
function renderMetric(){
 const values=series[id].slice()
 if(stage===3)values.push(parseFloat(C[6]))
 paintMetric(metric,C[4],C[stage===3?6:5],values,stage===3)
}
function paintMetric(target,label,value,values,healthy){
 const hi=Math.max(...values),lo=Math.min(...values)
 const pts=values.map((v,i)=>[3+124*i/(values.length-1),32-(v-lo)/(hi-lo||1)*26])
 const color=healthy?'#15775b':'#d45d29'
 target.innerHTML='<div>'+label+'</div><strong>'+value+'</strong><svg viewBox="0 0 130 39" role="img" aria-label="时间顺序的模拟采样 '+values.join('，')+'"><title>'+values.join(' → ')+'</title><path d="M3 36L'+pts.join(' L')+' L127 36Z" fill="'+color+'" opacity=".12"/><polyline fill="none" stroke="'+color+'" stroke-width="2.4" stroke-linejoin="round" points="'+pts.join(' ')+'"/><circle cx="127" cy="'+pts.at(-1)[1]+'" r="3" fill="'+color+'"/></svg>'
}
function noteMistake(kind){
  runInfo.mistakes++
  saved[id].retry=kind
  saveCheckpoint()
}
function calculate(){
 const [q,correct,explain]=prompts[id]
 task.innerHTML='<div class="row"><b>现场判断</b><small>已收集 '+trace.length+' 条证据</small></div><p></p><form id="math"><input aria-label="输入数值" type="number" step="any" required placeholder="填数字"><button class=primary>核对结果</button></form><p id="formula" role=status></p>'
 task.querySelector('p').textContent=q
 $('math').onsubmit=e=>{
   e.preventDefault()
   const x=e.currentTarget.querySelector('input')
   if(!Number.isFinite(x.valueAsNumber))return
   if(Math.abs(x.valueAsNumber-correct)>0.000001){
     noteMistake('现场判断');$('formula').textContent=mode.checked?'结果不对，重新检查统计口径。':'再算一下。'+explain
     x.select();return
   }
   gatePassed=true;saveCheckpoint();coach.textContent='✓ 计算正确。'+explain;render()
 }
}
function afterPass(){
  const entry=saved[id],mastered=runInfo.solo&&mode.checked&&!runInfo.hints&&!runInfo.mistakes
  const previous=entry.streak||0
  const streak=mastered?Math.min(3,previous+1):0
  const record={...runInfo,date:Date.now(),elapsed:Math.round((Date.now()-runInfo.started)/1000),mastered}
  if(mastered)delete entry.retry
  delete entry.checkpoint
  entry.passed=true;entry.independent=entry.independent||mastered
  entry.streak=streak;entry.history=[...(entry.history||[]),record].slice(-5)
  entry.due=Date.now()+[1,1,3,7][streak]*86400000
  persist()
}
function render(){
  Rotation.entry()
  $('concept').hidden=mode.checked&&stage!==3
  renderMetric()
  steps.innerHTML=['查证据','做决策','验恢复','写复盘'].map((v,i)=>'<span class="'+(i===stage?'on':i<stage?'pass':'')+'">'+(i+1)+'　'+v+'</span>').join('')
  if(stage===0||stage===2){
    const title=stage===0?'证据 '+(trace.length+1)+' / '+C[8].length+'　':'验收　'
    if(mode.checked){
      const blind=id>=6?'从 ~/incident 的快照中独立取证。':'结合告警，独立查看主机状态。'
      task.innerHTML='<b>独立考核 · '+(stage===0?'已取证 '+trace.length+' / '+C[8].length:'等待验收')+'</b><p id="cue"></p><p>'+(stage===0?blind: id>=6?'变更后检查 ~/incident 中新增的验收文件。':checks[id])+'</p>';return
    }
    task.innerHTML='<div class=row><b>'+title+action()[0]+'</b><div class="levels" aria-label="分层提示"></div></div><div id="cue"></div>'
    if(!mode.checked){
      const group=task.querySelector('.levels')
      ;['查什么','拆参数','看示例'].forEach((name,i)=>{
        let b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',String(hintIndex===i));b.onclick=()=>{hintIndex=hintIndex===i?-1:i;if(hintIndex===2){runInfo.hints++;saveCheckpoint()}render()};group.append(b)
      })
      const help=tips[id][stage===2?C[8].length:step]
      const cue=$('cue')
      if(hintIndex!==-1){
        const p=document.createElement('p');p.textContent=help[hintIndex];cue.append(p)
        if(hintIndex===2){
          const box=document.createElement('div');box.className='sample';box.innerHTML='<code></code><button>填入终端</button>'
          let sample=action()[1]
          if(term.cwd&&term.cwd!==term.home)sample=sample.replace(/\b(backup\.sh|backup\.log|checkout\.log|verify\.sh|check-release\.sh)\b/g,'~/$1')
          box.firstChild.textContent=sample;box.lastChild.onclick=()=>term.fill(sample);cue.prepend(box)
        }
      }
    }
  }else if(stage===1){
    if((id>=6||mode.checked)&&!gatePassed){calculate();return}
    task.innerHTML='<b>证据已集齐。你会选择哪种处理方案？</b>'+C[9].map((x,i)=>'<button class=pick onclick="choose('+i+',this)">'+('ABC'[i])+'　'+x+'</button>').join('')
  }else{
    task.innerHTML='<b id=statusline>✓ 工单已恢复　'+C[5]+' → '+C[6]+'</b>'+C[13]
    if(id===0)task.append(Rotation.link())
    if(!review.children.length){
      review.innerHTML='<h3>面试官追问</h3><p>'+C[14]+'</p><textarea id=answer rows=3 placeholder="先说说你的判断，再展开参考回答。"></textarea><small id=note>自动保存到交接本</small><details><summary>对照参考回答</summary><p>'+C[15]+'</p></details><button class=primary onclick="advance()">'+(id===cases.length-1?'查看复盘':'下一张工单')+'</button>'
      const result=saved[id].history.at(-1)
      const info=document.createElement('div');info.className='scoreline'
      info.textContent=(result.mastered?'独立通过':'完成演练')+'　·　查看示例 '+result.hints+' 次　·　判断失误 '+result.mistakes+' 次'
      review.prepend(info)
      const retry=document.createElement('button')
      retry.textContent='独立再练'
      retry.onclick=()=>goCase(id,true)
      review.append(retry)
      if([18,12,19].includes(id)){
        let link=document.createElement('button')
        link.textContent='试试容量推演'
        link.onclick=()=>{drillId=[18,12,19].indexOf(id);location.hash='sim'}
        review.append(link)
      }
      interview(id)
      $('answer').value=saved[id].answer||'';$('answer').oninput=e=>{saved[id].answer=e.target.value;persist()}
    }
  }
}
function advance(){if(id===cases.length-1)location.hash='stats';else goCase(id+1,mode.checked)}
function choose(i,b){
  if(i!==C[10]){noteMistake('处置决策');feedback.textContent='再想一下。'+C[11][i];b.disabled=true;return}
  term.repair(()=>{stage=2;saveCheckpoint();hintIndex=0;feedback.textContent='';coach.textContent='已执行变更。用相同口径复测，确认故障是否消失。';render();term.focus()})
}
function addEvidence(label,cmd,text,meaning){
  runInfo.evidence.push({label,cmd:cmd.slice(0,500),text:text.slice(0,850)})
  const d=document.createElement('details')
  d.innerHTML='<summary></summary><pre></pre><p></p>'
  const command=document.createElement('span')
  command.translate=false;command.textContent=cmd
  d.firstChild.append('✓ '+label+' · ',command)
  d.children[1].textContent=text.length>950?text.slice(0,900)+'\n… 此处仅列出部分输出':text;d.lastChild.textContent=mode.checked&&stage!==3?'':meaning
  panel.prepend(d)
}
function onCommand(d,s){
  if(Rotation.active){Rotation.inspect(d,s);return}
  rememberCase()
  feedback.textContent=''
  if(stage===0){
    const newHits=d.hits.filter(n=>!trace.includes(n))
    if(newHits.length){
      for(const i of newHits){
        trace.push(i)
        let t=C[8][i]
        addEvidence(t[0],s,d.stdout,t[3])
      }
      let t=C[8][newHits.at(-1)]
      coach.textContent=mode.checked?'✓ 已记录证据 · '+t[0]:'✓ '+t[3]
      step=C[8].findIndex((_,i)=>!trace.includes(i))
      if(step<0)stage=1
      saveCheckpoint()
      hintIndex=0;render();return
    }
  }else if(stage===2&&d.hits.includes('verified')){
    stage=3
    const note=C[12][1].split('\n').at(-1)
    coach.textContent='✓ '+note
    addEvidence('验收',s,d.stdout,note);afterPass();menuDraw();render();return
  }
  if(!mode.checked&&stage%2===0){
    const advice=nudge(d,s,action()[0])
    if(advice)feedback.textContent=advice
    else if(d.hits.length)feedback.textContent='这条证据已记录。可以继续自由排查，或查看上方的下一项任务。'
    else if(d.exitCode&&d.stdout)feedback.textContent='程序有输出，但退出码不为零。对照任务检查状态和参数。'
  }
}
mode.onchange=()=>{
  if(!mode.checked)runInfo.solo=false
  if(mode.checked&&stage===0&&!trace.length&&!runInfo.hints)runInfo.solo=true
  if(saved[id].checkpoint)saveCheckpoint()
  hintIndex=0;coach.textContent=feedback.textContent='';render()
}
