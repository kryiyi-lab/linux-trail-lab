// Translate display text only. Keep exercise IDs, grading data, files and input values unchanged.
const language=(()=>{
  const key='linux-trail-language'
  const root=document.documentElement
  const params=new URLSearchParams(location.search)
  let lang=params.get('lang')
  if(!['en','zh','zh-CN'].includes(lang)){
    try{lang=localStorage.getItem(key)}catch{}
  }
  const han=/[\u4e00-\u9fff]/
  // Dynamic labels combine course copy with counts, dates or command names.
  // Prefer the complete phrase over any individual words inside it.
  const phrases=Object.keys(englishCopy).filter(s=>han.test(s)).sort((a,b)=>b.length-a.length)
  const pattern=new RegExp(phrases.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'gu')
  function english(s){
    if(!han.test(s))return s
    if(Object.hasOwn(englishCopy,s))return englishCopy[s]
    return s.replace(/(\d+)月(\d+)日星期([日一二三四五六])/g,(_,m,d,w)=>
      ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']['日一二三四五六'.indexOf(w)]+' '+m+'/'+d)
      .replace(/连续练习 (\d+) 天/g,(_,n)=>'Streak · '+n+(n==='1'?' day':' days'))
      .replace(/^(\d+) 项$/,(_,n)=>n+(n==='1'?' item':' items'))
      .replace(pattern,word=>englishCopy[word])
      .replace(/。|、|，|？/g,ch=>englishCopy[ch])
  }
  const t=s=>lang==='en'?english(s):s
  const original=new WeakMap()
  const attrs=['title','placeholder','aria-label','alt']
  const exclude='script,style,[translate=no],#panes,#pwd,#filename,#ps,#machine,#candidates button,#tabItems button,#tabs .switch span,#log .cmd,#log pre:not([class]),#log pre[class=""],#details pre,#deck pre,#prior pre,.fg-code code,#cmdBook code'
  // Only reuse the original when this is still our last translation. A fresh
  // render of the same node (such as a new hint) replaces the previous source.
  function sync(node,attr){
    const before=attr?node.getAttribute(attr):node.data
    if(!before)return
    const cache=original.get(node)
    const last=cache?.[attr]
    const source=last?.output===before?last.source:before
    if(!han.test(source))return
    const output=t(source)
    if(output===before)return
    if(!cache)original.set(node,{})
    original.get(node)[attr]={source,output}
    if(attr)node.setAttribute(attr,output)
    else node.data=output
  }
  function walk(node){
    if(node.nodeType===3){sync(node,'');return}
    if(node.nodeType!==1||node.matches(exclude))return
    for(const attr of attrs)if(node.hasAttribute(attr))sync(node,attr)
    if(node.matches('textarea,input'))return
    for(const child of node.childNodes)walk(child)
  }
  const observer=new MutationObserver(records=>{
    for(const record of records){
      const el=record.target.nodeType===3?record.target.parentElement:record.target
      if(!el?.isConnected||el.closest(exclude))continue
      if(record.type==='childList'){
        for(const n of record.addedNodes)if(n.isConnected)walk(n)
      }else sync(record.target,record.attributeName||'')
    }
  })
  function activate(value){
    lang=value==='en'?'en':'zh-CN'
    root.lang=lang
    const button=document.getElementById('switchLanguage')
    if(!button)return
    observer.disconnect()
    button.textContent=lang==='en'?'中文':'EN'
    button.lang=lang==='en'?'zh-CN':'en'
    button.title=lang==='en'?'切换到中文':'Switch to English'
    button.setAttribute('aria-label',button.title)
    walk(root)
    if(lang==='en')observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs})
    window.dispatchEvent(new Event('trail-language'))
  }
  root.lang=lang==='en'?'en':'zh-CN'
  document.addEventListener('DOMContentLoaded',()=>{
    const button=document.getElementById('switchLanguage')
    function clearOverride(){
      const url=new URL(location.href)
      if(!url.searchParams.has('lang'))return
      url.searchParams.delete('lang')
      history.replaceState(history.state,'',url)
    }
    button.onclick=()=>{
      activate(lang==='en'?'zh-CN':'en')
      try{localStorage.setItem(key,lang)}catch{}
      clearOverride()
    }
    if(params.has('lang'))try{localStorage.setItem(key,root.lang)}catch{}
    activate(root.lang)
    window.addEventListener('storage',event=>{
      if(event.key===key&&event.newValue!==lang){activate(event.newValue);clearOverride()}
    })
  })
  return {t,english,get locale(){return root.lang}}
})()
