// Tokenize only the simple command around the caret. Never execute or expand input.
const stop = ch => /[\s|&;<>]/.test(ch)
function context(text, at) {
  let words=[], start=0, token='', quote='', escape=false, redir=false
  for (let i=0;i<at;i++) {
    const ch=text[i]
    if(escape){token+=ch;escape=false;continue}
    if(ch==='\\' && quote!=="'"){escape=true;continue}
    if(quote){if(ch===quote)quote='';else token+=ch;continue}
    if(ch==="'"||ch==='"'){quote=ch;continue}
    if(!stop(ch)){token+=ch;continue}
    if(i>start){
      if(!redir)words.push(token)
      redir=false
    }
    if('|;&\n'.includes(ch)){words=[];redir=false}
    if('<>'.includes(ch))redir=true
    token='';start=i+1
  }
  // Include the rest of this path segment only. Preserve later arguments and subpaths.
  let end=at, rightQuote=quote
  for(;end<text.length;end++){
    let ch=text[end]
    if(ch==='/'||(!rightQuote&&stop(ch)))break
    if(ch==='\\'&&rightQuote!=="'"){end++;continue}
    if(ch===rightQuote)rightQuote=''
    else if(!rightQuote&&['"',"'"].includes(ch))rightQuote=ch
  }
  const opening=/^['"]/.test(text.slice(start,at))?text[start]:''
  return {start,end,token,words,redir,opening,subpath:text[end]==='/',rest:text.slice(end)}
}
function shellWord(value,quote) {
  if(quote==="'")return "'"+value.replaceAll("'","'\\''")+"'"
  if(quote==='"')return '"'+value.replace(/["\\$`]/g,'\\$&')+'"'
  return value.replace(/[\s\\'"$;&|()<>*?!#`{}[\]]/g,'\\$&')
}
export async function suggest(lab, commands, text, at=text.length, flags={}) {
  const {start,end,token,words,redir,opening,subpath,rest}=context(text,at)
  const command=!words.length&&!redir&&!token.includes('/')
  const onlyDirs=subpath||(!redir&&words[0]==='cd')
  const base=token.slice(token.lastIndexOf('/')+1)
  const prefix=token.slice(0,token.length-base.length)
  let options=[]
  let choices
  if(!redir&&!prefix){
    const [program,sub]=words
    if(['man','help','type','which'].includes(program))choices=commands
    if(program==='systemctl'){
      if(words.length===1)choices=['is-active','is-enabled','list-units','show','status']
      else if(['is-active','is-enabled','show','status'].includes(sub))choices=['dispatch','nginx','pay-api']
      if(lab.id===0){
        if(words.length===1)choices.push('cat','list-timers','list-unit-files')
        else if(sub==='show'&&['-p','-P','--property'].includes(words.at(-1)))choices=['ActiveState','DropInPaths','FragmentPath','Triggers','UnitFileState']
        else if(sub==='cat')choices=['logrotate.service','logrotate.timer']
        else if(sub==='list-timers')choices=['logrotate.timer']
        else if(choices){
          choices.push('logrotate.timer')
          if(sub==='status')choices.push('logrotate.service')
        }
      }
    }
    if(program==='kubectl'){
      if(words.length===1)choices=['get','describe']
      else if(words.length===2)choices=sub==='get'?['pods','events']:['pod']
      else if(sub==='describe')choices=['orders-c','orders-d']
    }
    if(program==='docker'){
      if(words.length===1)choices=['images','inspect','logs','ps','stats']
      else if(['inspect','logs','stats'].includes(sub)&&!token.startsWith('-'))choices=['report']
    }
    if(token.startsWith('-')&&!words.includes('--')&&Object.hasOwn(flags,program))choices=flags[program]
    if(program==='journalctl'&&words.at(-1)==='-u')choices=lab.id===0?['dispatch','nginx','logrotate.service']:['dispatch','nginx']
  }
  if(choices){
    options=choices.filter(x=>x.startsWith(token))
  }else if(command){
    if(!token)return {notice:'先输入命令开头，例如 sys，再按 Tab'}
    const aliases=Object.keys(lab.env).filter(k=>k.startsWith('BASH_ALIAS_')).map(k=>k.slice(11))
    options=[...new Set([...commands,...aliases])].filter(x=>x.startsWith(token)).sort()
  }else if((!prefix&&token==='~')||base==='..'||(onlyDirs&&base==='.')){
    options=[token+'/']
  }else{
    const folder=prefix.startsWith('~/')?lab.home+prefix.slice(1):prefix||'.'
    const path=lab.fs.resolvePath(lab.cwd,folder)
    try{
      let names=(await lab.fs.readdir(path)).filter(x=>x.startsWith(base)&&(!x.startsWith('.')||base.startsWith('.'))).sort()
      for(const name of names){
        try{
          const dir=(await lab.fs.stat(lab.fs.resolvePath(path,name))).isDirectory
          if(!onlyDirs||dir)options.push(prefix+name+(dir?'/':''))
        }catch{} // Ignore broken links without losing valid siblings.
      }
    }catch{return {notice:'找不到该目录，请检查路径和大小写'}}
  }
  if(!options.length)return {notice:choices?'没有匹配的命令或参数':command?'没有匹配的命令，输入 help 查看列表':onlyDirs?'没有匹配的子目录，试试 ls -a':'没有匹配的路径，请检查大小写'}
  let common=options[0]
  for(const option of options){
    let i=0
    while(i<common.length && common[i]===option[i])i++
    common=common.slice(0,i)
  }
  function edit(v,final){
    let dir=v.endsWith('/')
    if(subpath&&dir)v=v.slice(0,-1)
    let value=shellWord(v,opening)
    // Keep the caret inside a quoted directory for the next component.
    let caret=value.length-(opening&&(dir||!final)?1:0)
    if(final&&!dir&&!rest){value+=' ';caret++}
    if(final&&dir&&subpath&&!opening)caret++
    return {value,caret:start+caret}
  }
  const change=options.length===1?edit(common,true):
    base.length&&common.length>token.length&&at===end?edit(common,false):null
  const items=options.length>1?options.slice(0,100).map(v=>({label:v.slice(prefix.length),...edit(v,true)})):[]
  return {start,end,change,items,total:options.length}
}
