import {Terminal,FitAddon} from './vendor/xterm.js'
import {Line,clean,shortPath} from './readline.js'
import {edit} from './play-editor.js'

const $=id=>document.getElementById(id)
const settingsKey='linux-trail-terminal-style'
let prefs={theme:'night',font:innerWidth<680?14:16,cursor:'block',blink:false,scenery:true}
try{Object.assign(prefs,JSON.parse(localStorage.getItem(settingsKey)||'{}'))}catch{}
const themes={
  night:{foreground:'#e0e6f1',cursor:'#ffac75',green:'#6ce2ae',blue:'#83baff',cyan:'#78ddef',yellow:'#f7c881',red:'#ff878c',magenta:'#c5a5fc',white:'#e5ecf9',black:'#323e57'},
  aubergine:{foreground:'#fff0e7',cursor:'#ffd7bf',green:'#a9ec75',blue:'#96bbff',cyan:'#7fe5df',yellow:'#ffcc75',red:'#ff8680',magenta:'#e9a6eb',white:'#f9e7d1',black:'#573054'},
  paper:{foreground:'#253043',cursor:'#c4441a',green:'#097150',blue:'#1559ac',cyan:'#006f82',yellow:'#a34a0e',red:'#b72524',magenta:'#834798',white:'#46505f',black:'#a1a7b2'}
}
function theme(){
  return {...themes[prefs.theme],brightBlack:prefs.theme==="paper"?"#555c72":"#9baec3",background:'#00000000',selectionBackground:'#7fa2df61',cursorAccent:prefs.theme==='paper'?'#ffffff':'#141821'}
}
const sessions=[]
let current,serial=0,handbook={},toastTimer
function notice(s){
  clearTimeout(toastTimer)
  $('toast').textContent=s
  $('toast').hidden=false
  toastTimer=setTimeout(()=>$('toast').hidden=true,2500)
}
function focus(){if(!document.querySelector('dialog[open]'))current?.term.focus()}
function update(){
  if(!current)return
  const {busy,line,term,used}=current
  $('status').textContent=current.startup?'初始化中':busy?'执行中 · Ctrl+C':'就绪'
  $('status').classList.toggle('pending',busy)
  $('size').textContent=term.cols+' × '+term.rows
  $('directory').textContent=shortPath(line.cwd)
  $('pwd').title=line.cwd
  $('workspace').classList.toggle('active',used)
  current.label.textContent='Ubuntu'+(current.id>1?' '+current.id:'')+' · '+shortPath(line.cwd).split('/').at(-1).replace(/^$/,'/')
  current.label.title=language.t('会话 ')+current.id+' · '+line.cwd
  current.node.querySelector('.remove').setAttribute('aria-label','关闭会话 '+current.id)
}

// One worker owns the live filesystem. Each tab has its own shell state.
// A stopped worker can reload the last committed home and the tab environments.
let worker,running
const pending=[]
function pump(){
  if(running||!pending.length)return
  const job=running=pending.shift()
  const {tab,op,value}=job
  if(!worker){
    worker=new Worker('./sandbox-worker.js',{type:'module'})
    worker.onmessage=({data})=>{
      if(data.error){finishJob(null,data.error);return}
      $('storage').textContent=data.persistent?'家目录已保存':'仅本次会话'
      $('storage').classList.toggle('warn',!data.persistent)
      finishJob(data.result)
    }
    worker.onerror=e=>{e.preventDefault();interrupt('终端加载失败，请刷新后重试。')}
  }
  job.timer=setTimeout(()=>interrupt('运行超时。'),20000)
  worker.postMessage({id:tab.id,op,value,state:tab.state})
}
function finishJob(data,error){
  if(!running)return
  clearTimeout(running.timer)
  if(error)running.reject(new Error(error))
  else{
    if(data.state)running.tab.state=data.state
    running.resolve(data)
  }
  running=null
  pump()
}
function interrupt(reason){
  worker?.terminate()
  worker=null
  finishJob(null,reason+' 已重载模拟主机，家目录以最近一次保存为准。')
}
function request(tab,op,value){
  return new Promise((resolve,reject)=>{
    pending.push({tab,op,value,resolve,reject})
    pump()
  })
}
function cancel(tab){
  if(running?.tab===tab)interrupt('^C')
  else{
    const n=pending.findIndex(j=>j.tab===tab&&j.op==='run')
    if(n>=0)pending.splice(n,1)[0].reject(new Error('^C'))
  }
}

const esc='\x1b['
const end=esc+'0m'
const color=(n,text)=>esc+n+'m'+text+end
// The same backpack penguin as the course banner, drawn with terminal cells.
const sprite=['    kkkkk   ','   kggkkkk  ','  kkkkkkkkk ','  kkkwwkkwwk','  kkwkwkwkwk','  kkwwwwoook',' kkkwwwoooow','kbkkkwwwwwwk','kakkkkwwwwwk','kakkkkwwwwwk','kbkkkwwwwwwk',' kkkkwwwwwkk','  kkkkkkkkk ','  oooo oooo ']
function welcome(t){
  const print=text=>t.writeln(language.t(text))
  const big=t.cols>=80&&t.rows>=22
  const orange=prefs.theme==='paper'?'38;2;175;61;12':'38;2;255;147;90'
  const labels=['OS','Kernel','Shell','CPU','Memory','Disk','Home']
  const values=['Ubuntu 24.04 LTS · WSL2 模拟','6.6.87.2-microsoft-standard-WSL2','Bash · just-bash','Virtual CPU × 4','2.0 GiB / 8.0 GiB','63 GiB / 100 GiB','/home/student']
  const name=color('1;32','student')+'@'+color('1;34','linux-trail')
  const info=['',name,color(90,'─'.repeat(19)),...labels.map((l,i)=>color(orange,l.padEnd(9))+values[i]),'',[41,43,42,46,44,45,47,100].map(n=>color(n,'   ')).join('')]
  if(big){
    const ink={k:'48;2;59;71;95',g:'48;2;113;126;150',w:'48;2;255;245;220',o:'48;2;255;174;51',b:'48;2;192;72;37',a:'48;2;255;119;58'}
    sprite.forEach((s,i)=>print('  '+[...s].map(x=>ink[x]?color(ink[x],'  '):'  ').join('')+'    '+(info[i]||'')))
  }else{
    print(name)
    print(color(orange,'Ubuntu 24.04 LTS')+' · WSL2 模拟')
    if(t.rows>14)print(info.at(-1))
  }
  print('')
  if(t.cols>=66){
    print(color(36,'  Tab')+'  补全命令    '+color(36,'Ctrl+R')+'  历史搜索    '+color(36,'Ctrl+L')+'  清屏    '+color(36,'F1')+'  命令手册')
    print(color(90,'  试试 ')+color(33,'ls -la')+color(90,' 或 ')+color(33,'bash ~/scripts/status.sh')+color(90,'，家目录仅保存在当前浏览器。'))
  }else print(color(36,'Tab 补全 · 输入 help 查看命令'))
  print('')
}
// Refresh only the initial greeting. Preserve scrollback once a command has run.
window.addEventListener('trail-language',()=>{
  if(current)update()
  for(const tab of sessions){
    if(!tab.greeting||tab.used||tab.busy)continue
    tab.term.write(esc+'2J'+esc+'H'+esc+'3J')
    tab.line.row=0
    welcome(tab.term)
    tab.line.redraw()
  }
  focus()
})
function fit(tab){
  const size=tab.fit.proposeDimensions()
  if(!size||size.cols<2||size.rows<1)return
  if(size.cols===tab.term.cols&&size.rows===tab.term.rows)return
  if(!tab.busy)tab.line.erase()
  tab.fit.fit()
  if(!tab.busy)tab.line.redraw()
}
function select(tab){
  dismiss()
  current=tab
  for(const s of sessions){
    s.pane.hidden=s!==tab
    s.node.classList.toggle('selected',s===tab)
    s.node.querySelector('.switch').setAttribute('aria-pressed',s===tab)
  }
  tab.node.scrollIntoView({inline:'nearest',block:'nearest'})
  fit(tab);update();focus()
}
function icon(id){return '<svg aria-hidden="true"><use href="#'+id+'"/></svg>'}
async function newTab(){
  if(sessions.length>=8){notice('最多可同时打开 8 个终端标签');return}
  const node=document.createElement('div')
  node.className='tab'
  node.innerHTML='<button class="switch">'+icon('linux')+'<span>Ubuntu</span></button><button class="remove" title="关闭标签" aria-label="关闭标签">'+icon('cross')+'</button>'
  $('tabs').append(node)
  const pane=document.createElement('div')
  pane.className='pane'
  $('panes').append(pane)
  const term=new Terminal({
    allowTransparency:true,theme:theme(),convertEol:true,scrollback:3500,fontSize:Number(prefs.font),
    fontFamily:'"Cascadia Mono", Consolas, "Liberation Mono", monospace',lineHeight:1.25,
    cursorStyle:prefs.cursor,cursorBlink:prefs.blink,drawBoldTextInBrightColors:false,
    rightClickSelectsWord:true,scrollOnUserInput:true
  })
  const fitAddon=new FitAddon()
  term.loadAddon(fitAddon)
  term.open(pane)
  const tab={id:++serial,node,label:node.querySelector('span'),term,fit:fitAddon,pane,line:new Line(term),busy:true,used:false,startup:[]}
  sessions.push(tab)
  node.querySelector('.switch').onclick=()=>select(tab)
  node.querySelector('.remove').onclick=()=>closeTab(tab)
  term.onData(data=>input(tab,data))
  term.attachCustomKeyEventHandler(e=>{
    if(e.type!=='keydown')return true
    if(e.ctrlKey&&e.key==='c'&&term.hasSelection()){
      navigator.clipboard?.writeText(term.getSelection()).catch(()=>notice('请使用浏览器复制'))
      term.clearSelection();e.preventDefault();return false
    }
    if(e.ctrlKey&&e.shiftKey&&['V','C'].includes(e.key))return false
    if(e.key==='F1'||(e.ctrlKey&&e.key.toLowerCase()==='r')||e.altKey&&e.key.toLowerCase()==='t'){
      e.preventDefault()
      if(e.key==='F1')library(false)
      else if(e.altKey)newTab()
      else library(true)
      return false
    }
    if(e.key==='Enter'&&e.shiftKey&&!tab.busy){e.preventDefault();dismiss();tab.line.insert('\n');return false}
    return true
  })
  select(tab)
  try{
    handbook=(await request(tab,'init')).handbook
    if(tab.closed)return
    if(sessions.length===1){tab.greeting=true;welcome(term)}
  }catch(e){if(!tab.closed)term.writeln(color(31,language.t(clean(e.message))))}
  if(!tab.closed){
    const buffered=tab.startup
    tab.startup=null
    tab.busy=false
    const card=tab.id===1&&commandFromHash(location.hash)
    if(card){
      tab.line.set(card.line)
      notice('已填入手册示例 · 按 Enter 执行，Ctrl+C 取消')
    }else tab.line.redraw()
    update()
    for(const key of buffered)input(tab,key)
  }
}
function closeTab(tab){
  if(tab.busy){notice('请先按 Ctrl+C 停止当前命令');return}
  const index=sessions.indexOf(tab)
  tab.closed=true
  tab.term.dispose();tab.pane.remove();tab.node.remove()
  sessions.splice(index,1)
  request(tab,'close').catch(e=>notice(e.message))
  if(!sessions.length)newTab()
  else if(current===tab)select(sessions[Math.min(index,sessions.length-1)])
}
function output(term,text,code){
  if(!text)return
  // Only allow color/style SGR sequences. File contents cannot issue other terminal controls.
  const safe=text.split(/(\x1b\[[0-9;]*m)/g).map((s,i)=>i%2?s:clean(s)).join('')
  term.write((code?color(code,safe):safe+end)+(safe.endsWith('\n')?'':'\r\n'))
}
async function submit(tab){
  const {term,line}=tab
  const raw=line.finish(),cmd=raw.trim()
  if(!cmd){tab.greeting=false;line.redraw();return}
  if(cmd==='exit'){closeTab(tab);return}
  tab.busy=true
  tab.used=true
  update()
  try{
    const editor=cmd.match(/^(nano|vi|vim)\b\s*(.*)$/)
    if(editor){
      const file=await request(tab,'edit',editor[2])
      if(current===tab)edit(tab,editor[1],file,request)
    }else if(cmd==='neofetch'||cmd==='fastfetch')welcome(term)
    else if(cmd==='reset'||cmd==='clear'){term.write(esc+'2J'+esc+'H'+esc+'3J')}
    else{
      const r=await request(tab,'run',{line:raw,history:line.history})
      line.cwd=r.cwd
      if(r.clear)term.write(esc+'2J'+esc+'H'+esc+'3J')
      output(term,/^(help|man)(\s+[\w-]+)?$/.test(cmd)?language.t(r.stdout):r.stdout)
      output(term,r.stderr,31)
      if(r.typo)term.writeln(color(33,language.t('是否想输入 '+r.typo+'？')))
    }
  }catch(e){term.writeln(color(31,language.t(clean(e.message))))}
  finally{tab.busy=false;line.redraw();update()}
}

let completion
const menu=$('candidates')
function dismiss(){
  completion=null
  menu.hidden=true
  $('toast').hidden=true
}
function mark(index){
  const n=completion.items.length
  const i=completion.selected=(index+n)%n
  Array.from(menu.children).forEach((el,j)=>{el.classList.toggle('picked',i===j);el.setAttribute('aria-selected',i===j)})
  menu.children[i].scrollIntoView({block:'nearest'})
}
function replace(choice){
  const line=current.line
  line.set(line.text.slice(0,completion.start)+choice.value+line.text.slice(completion.end),choice.caret)
  completion.end=completion.start+choice.value.length
}
function accept(i){
  replace(completion.items[i])
  dismiss();focus()
}
function showCandidates(){
  $('toast').hidden=true
  menu.replaceChildren()
  completion.items.forEach((choice,i)=>{
    const btn=document.createElement('button')
    btn.textContent=choice.label;btn.setAttribute('role','option')
    btn.onclick=()=>accept(i)
    menu.append(btn)
  })
  const t=current.term,w=$('workspace'),area=current.pane.getBoundingClientRect()
  const y=t.buffer.active.cursorY*area.height/t.rows+area.top-w.getBoundingClientRect().top
  menu.hidden=false
  menu.style.left=Math.max(6,Math.min(w.clientWidth-menu.offsetWidth-8,area.left+t.buffer.active.cursorX*area.width/t.cols))+'px'
  menu.style.top=Math.max(4,y+menu.offsetHeight+35>w.clientHeight?y-menu.offsetHeight:y+area.height/t.rows+3)+'px'
  mark(0)
}
async function complete(tab){
  if(completion){
    if(!completion.items)completion.repeat=true
    else if(menu.hidden)showCandidates()
    else mark(completion.selected+1)
    return
  }
  const line=tab.line
  const ticket=completion={}
  try{
    const r=await request(tab,'complete',{line:line.text,at:line.at})
    if(ticket!==completion)return
    Object.assign(ticket,r)
    if(r.notice){dismiss();notice(r.notice);return}
    if(r.change)replace(r.change)
    if(!r.items.length){dismiss();return}
    if(ticket.repeat)showCandidates()
    else notice(r.total+' 个匹配项 · 再按 Tab 查看候选')
  }catch(e){if(completion===ticket){dismiss();notice(e.message)}}
}
function input(tab,data){
  if(tab!==current||document.querySelector('dialog[open]'))return
  const {line}=tab
  if(tab.startup){tab.startup.push(data);return}
  if(tab.busy){if(data==='\x03')cancel(tab);return}
  if(data==='\t'){complete(tab);return}
  if(!menu.hidden){
    if(data==='\r'){accept(completion.selected);return}
    if(['\x1b[A','\x1b[Z','\x1b[B'].includes(data)){mark(completion.selected+(data==='\x1b[B'?1:-1));return}
  }
  dismiss()
  if(data==='\r'){submit(tab);return}
  if(data==='\x03'){tab.greeting=false;line.finish(true);line.redraw();return}
  if(data==='\x04'&&!line.text){closeTab(tab);return}
  if(data==='\x12'){library(true);return}
  if(data==='\x1b')return
  if(data==='\x0c'){tab.used=true;update()}
  line.key(data)
}

const search=$('search'),list=$('list')
let matches=[],index=0,historyMode=false
function library(history){
  dismiss()
  historyMode=history
  $('libTitle').textContent=history?'命令历史':'命令手册'
  search.placeholder=history?'搜索当前标签的历史命令':'搜索命令或分类'
  search.value=''
  $('library').showModal()
  refresh()
  search.focus()
}
function highlight(i){
  if(!matches.length)return
  index=(i+matches.length)%matches.length
  Array.from(list.children).forEach((b,n)=>b.classList.toggle('picked',index===n))
  list.children[index].scrollIntoView({block:'nearest'})
}
function fill(i){
  if(!matches[i])return
  if(current.busy){notice('请等命令完成');return}
  $('library').close()
  current.line.set(matches[i][0]);focus()
}
function refresh(){
  const rows=historyMode?current.line.history.map((cmd,i)=>[cmd,'#'+(i+1)]).reverse():
    Object.entries(handbook).flatMap(([category,cmds])=>cmds.map(cmd=>[cmd,category]))
  matches=rows.filter(pair=>(pair.join(' ')+' '+language.english(pair[1])).toLowerCase().includes(search.value.toLowerCase()))
  list.replaceChildren()
  if(!matches.length)list.textContent=historyMode&&!rows.length?'本标签还没有执行过命令。':'无匹配命令'
  matches.forEach(([cmd,group],i)=>{
    const btn=document.createElement('button'),tag=document.createElement('small')
    const text=document.createElement('span')
    text.translate=false;text.textContent=cmd
    tag.textContent=group;btn.append(text,tag)
    btn.onclick=()=>fill(i)
    list.append(btn)
  })
  highlight(0)
}
search.oninput=refresh
search.onkeydown=e=>{
  if(e.isComposing||!['ArrowUp','ArrowDown','Enter'].includes(e.key))return
  e.preventDefault()
  if(e.key==='Enter')fill(index)
  else highlight(index+(e.key==='ArrowDown'?1:-1))
}
$('manual').onclick=()=>library(false)
$('historyBtn').onclick=()=>library(true)
$('add').onclick=newTab
$('settings').onclick=()=>{dismiss();$('options').showModal()}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>{b.closest('dialog').close();focus()})
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',focus))
$('reset').onclick=()=>{
  if(sessions.some(s=>s.busy)){notice('请等正在执行的命令完成');return}
  $('options').close()
  $('confirmReset').showModal()
}
$('resetNow').onclick=async()=>{
  $('resetNow').disabled=true
  try{await request(current,'reset');location.reload()}
  catch(e){$('confirmReset').close();notice(e.message);$('resetNow').disabled=false}
}
$('fullscreen').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{notice('浏览器不支持全屏，请试试 F11')}
  focus()
}
function apply(){
  document.documentElement.dataset.theme=prefs.theme
  document.documentElement.style.setProperty('--editor-size',prefs.font+'px')
  $('workspace').classList.toggle('plain',!prefs.scenery)
  $('pixels').textContent=prefs.font+' px'
  for(const s of sessions){
    s.term.options.theme=theme()
    s.term.options.fontSize=Number(prefs.font)
    s.term.options.cursorStyle=prefs.cursor
    s.term.options.cursorBlink=prefs.blink
  }
  if(current){fit(current);update()}
}
for(const key of ['theme','cursor','font','blink','scenery']){
  const field=$(key),property=field.type==='checkbox'?'checked':'value'
  field[property]=prefs[key]
  field.oninput=()=>{
    prefs[key]=field[property]
    apply()
    try{localStorage.setItem(settingsKey,JSON.stringify(prefs))}catch{}
  }
}
const keys={Tab:'\t',Break:'\x03',Clear:'\x0c',Up:'\x1b[A',Down:'\x1b[B',Left:'\x1b[D',Right:'\x1b[C',Esc:'\x1b',Enter:'\r'}
$('keys').onpointerdown=e=>e.preventDefault()
$('keys').onclick=e=>{if(e.target.dataset.key){input(current,keys[e.target.dataset.key]);focus()}}
$('panes').onpointerdown=dismiss
new ResizeObserver(()=>{if(current){dismiss();fit(current);update()}}).observe($('panes'))
apply()
newTab()
