const $=id=>document.getElementById(id)
const box=$('editor'), input=$('content'), colon=$('colon')
let path, original, mode, tab, save, vim, pending='',writing=false
function dirty(){return input.value!==(original??'')}
function status(text){
  $('editInfo').textContent=text||(vim?
    (mode==='normal'?'普通 · i 插入　hjkl 移动　dd 删行　:w 保存　:q 退出':'插入 · Esc 返回普通模式　Ctrl+S 保存'):
    'Ctrl+O 保存　Ctrl+X 退出　Ctrl+S 保存')
  $('filename').textContent=path+(dirty()?' *':'')
}
function change(next){
  mode=next;pending=''
  input.readOnly=mode==='normal'
  colon.hidden=true
  status()
  input.focus()
}
function leave(force=false){
  if(writing)return
  if(!force&&dirty()){
    $('discard').hidden=false
    $('stay').focus()
  }else box.close()
}
async function write(quit=false){
  if(writing)return
  writing=true
  input.readOnly=true
  try{
    const text=input.value
    await save(tab,'save',{path,original,text})
    original=text
    $('discard').hidden=true
    status('已写入 '+path)
    if(quit)box.close()
  }catch(e){status(e.message)}
  finally{
    writing=false
    input.readOnly=mode==='normal'
    if(box.open)input.focus()
  }
}
export function edit(session,kind,file,request){
  tab=session;save=request;path=file.path;original=file.text
  vim=kind!=='nano'
  $('editorName').textContent=vim?'Vim · 模拟':'Nano · 模拟'
  $('discard').hidden=true
  input.value=original??''
  input.setSelectionRange(0,0)
  box.showModal()
  change(vim?'normal':'insert')
}
$('write').onclick=()=>write()
$('quit').onclick=()=>leave()
$('drop').onclick=()=>leave(true)
$('stay').onclick=()=>{$('discard').hidden=true;input.focus()}
box.oncancel=e=>{e.preventDefault();if(vim)change('normal');else leave()}
input.oninput=()=>status()
colon.onkeydown=e=>{
  if(!['Enter','Escape'].includes(e.key))return
  e.preventDefault()
  const command=colon.value.trim().replace(/^:/,'')
  change('normal')
  if(e.key==='Escape')return
  if(command==='w'||command==='wq'||command==='x')write(command!=='w')
  else if(command==='q'||command==='q!')leave(command==='q!')
  else status('支持 :w、:q、:wq、:q! 和 :x')
}
input.onkeydown=e=>{
  if(writing||e.isComposing)return
  const k=e.key
  if(e.ctrlKey||e.metaKey){
    if(['s','o'].includes(k)){e.preventDefault();write()}
    if(k==='x'&&!vim){e.preventDefault();leave()}
    return
  }
  if(k==='Escape'){e.preventDefault();if(vim)change('normal');else leave();return}
  if(mode==='insert'){
    if(k==='Tab'){
      e.preventDefault()
      input.setRangeText('    ',input.selectionStart,input.selectionEnd,'end')
      status()
    }
    return
  }
  if(k.length!==1)return
  e.preventDefault()
  const i=input.selectionStart,s=input.value,start=s.lastIndexOf('\n',i-1)+1
  const end=s.indexOf('\n',i)<0?s.length:s.indexOf('\n',i)
  const pos=n=>input.setSelectionRange(n,n)
  const last=pending
  pending=''
  if(k===':'){colon.hidden=false;colon.value=':';colon.focus();return}
  if('iIaAo'.includes(k)){
    if(k==='a')pos(Math.min(end,i+1))
    if(k==='A')pos(end)
    if(k==='I')pos(start)
    if(k==='o')input.setRangeText('\n',end,end,'end')
    change('insert');return
  }
  if(k==='h')pos(Math.max(start,i-1))
  if(k==='l')pos(Math.min(i+1,end))
  if(k==='j'&&end<s.length)pos(end+1+Math.min(i-start,s.slice(end+1).split('\n')[0].length))
  if(k==='k'&&start)pos(Math.min(start-1,s.lastIndexOf('\n',start-2)+1+i-start))
  if(k==='0')pos(start)
  if(k==='$')pos(end)
  if(k==='G')pos(s.length)
  if(k==='x'&&i<end)input.setRangeText('',i,i+1,'start')
  if(k==='g'&&last==='g')pos(0)
  else if(k==='d'&&last==='d')input.setRangeText('',start,Math.min(s.length,end+1),'start')
  else if(k==='d'||k==='g')pending=k
  status()
}
