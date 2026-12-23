function createTerminal(onResult,onError){
  const el=s=>document.getElementById(s)
  const root=el('terminal')
  const svg=path=>'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="'+path+'"/></svg>'
  root.innerHTML=`<div class="bar"><span class="lights"></span><b id="machine">bash</b><div>
    <button id="manual">${svg('M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20')}命令手册</button>
    <button id="clean" title="清屏 Ctrl + L">${svg('M5 6H19M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17')}清屏</button>
    <button id="wide" aria-label="展开或收起终端" title="展开或收起终端">${svg('M4 9V4H9M15 4H20V9M4 15V20H9M15 20H20V15')}</button></div></div>
    <div id="screen" tabindex="0" aria-label="终端输出"><div id="log" role="log" aria-live="polite"></div></div>
    <form id="shell"><span id="ps"></span><textarea id="line" rows="1" maxlength="4096" aria-label="Linux 命令" spellcheck="false" autocorrect="off" autocomplete="off" autocapitalize="off" placeholder="输入命令，按 Enter 执行"></textarea><button id="runBtn">执行 ↵</button></form>
    <div id="keys"><span id="result">初始化中</span><div><button data-key="Tab">Tab 补全</button><button data-key="ArrowUp" aria-label="上一条命令">↑</button><button data-key="ArrowDown" aria-label="下一条命令">↓</button><button id="historyBtn">历史</button></div></div>`
  const dialog=document.createElement('dialog')
  dialog.id='cmdBook';dialog.innerHTML='<div class="row"><h2>命令手册</h2><button aria-label="关闭">关闭 ×</button></div><input placeholder="搜索命令、用途或参数" aria-label="搜索命令"><div class="cmdList"></div><p>点选命令填入输入框。模拟服务只支持部分选项，文件和命令历史在切换练习时重置。</p>'
  document.body.append(dialog)
  dialog.querySelector('button').onclick=()=>dialog.close()
  const query=dialog.querySelector('input'),list=dialog.querySelector('.cmdList')
  const line=el('line'),screen=el('screen'),log=el('log'),result=el('result'),ps=el('ps'),go=el('runBtn')
  let worker,busy,ready,timer,history=[],pos=0,draft='',cwd,user,host,commands={},handbook=true,afterFix,caseNum,wasFixed=false,last=''
  // Completion replies arrive asynchronously. Only apply one to the exact edit it came from.
  const popup=document.createElement('div')
  popup.id='completion';popup.hidden=true
  popup.innerHTML='<div id="tabHelp" role="status"></div><div id="tabItems" role="listbox" aria-label="补全候选"></div>'
  const viewport=document.createElement('div')
  viewport.id='termViewport'
  screen.before(viewport)
  viewport.append(screen,popup)
  const help=el('tabHelp'),items=el('tabItems')
  line.setAttribute('aria-controls','tabItems')
  line.setAttribute('aria-autocomplete','list')
  line.setAttribute('aria-describedby','tabHelp')
  let seq=0,request=null,menu=null,selected=-1
  function dismiss(){
    request=null;menu=null;selected=-1
    line.removeAttribute('aria-activedescendant')
    popup.hidden=true;help.textContent='';items.replaceChildren()
  }
  function current(s){return s&&line.value===s.text&&line.selectionStart===s.at&&line.selectionEnd===s.at}
  function notice(text){
    const atBottom=screen.scrollHeight-screen.scrollTop-screen.clientHeight<4
    popup.hidden=false;help.textContent=text
    if(atBottom)screen.scrollTop=screen.scrollHeight
  }
  function insert(edit,start,end){
    line.setRangeText(edit.value,start,end,'end')
    line.setSelectionRange(edit.caret,edit.caret);resize()
  }
  function accept(i){
    if(!current(menu)){dismiss();return}
    const {start,end,items:choices}=menu
    dismiss();insert(choices[i],start,end);line.focus()
  }
  function highlight(i){
    const rows=items.children
    if(!rows.length)return
    if(selected>=0)rows[selected].setAttribute('aria-selected','false')
    selected=(i+rows.length)%rows.length
    const b=rows[selected];b.setAttribute('aria-selected','true')
    line.setAttribute('aria-activedescendant',b.id)
    if(b.offsetTop<items.scrollTop)items.scrollTop=b.offsetTop
    else if(b.offsetTop+b.offsetHeight>items.scrollTop+items.clientHeight)items.scrollTop=b.offsetTop+b.offsetHeight-items.clientHeight
  }
  function showList(){
    const atBottom=screen.scrollHeight-screen.scrollTop-screen.clientHeight<4
    const {total,items:choices}=menu
    notice((total>choices.length?'前 '+choices.length+' / '+total:total)+' 项 · ↑ ↓ 选择，Enter 填入，Esc 取消')
    choices.forEach(({label},i)=>{
      const b=document.createElement('button');b.type='button';b.id='suggest-'+i;b.textContent=label
      b.tabIndex=-1;b.setAttribute('role','option');b.setAttribute('aria-selected','false')
      b.onmousedown=e=>e.preventDefault()
      b.onclick=()=>accept(i)
      items.append(b)
    })
    items.scrollTop=0;highlight(0)
    if(atBottom)screen.scrollTop=screen.scrollHeight
  }
  function complete(){
    if(current(menu)){
      if(selected<0)showList()
      else highlight(selected+1)
      return
    }
    if(current(request)){request.again=true;return}
    dismiss()
    if(line.selectionStart!==line.selectionEnd){notice('请先把光标放到要补全的位置');return}
    request={text:line.value,at:line.selectionStart,seq:++seq}
    worker.postMessage({op:'complete',value:request})
  }
  function reply(d){
    if(!request||request.seq!==d.seq)return
    if(!current(request)){dismiss();return}
    const again=request.again
    dismiss()
    if(d.notice){notice(d.notice);return}
    let end=d.end
    if(d.change){insert(d.change,d.start,end);end=d.start+d.change.value.length}
    if(d.total>1){
      menu={...d,end,text:line.value,at:line.selectionStart}
      if(again)showList()
      else notice(d.total+' 个匹配项 · 再按 Tab 查看，或继续输入')
    }
  }
  line.addEventListener('pointerdown',dismiss)
  line.addEventListener('blur',e=>{if(!popup.contains(e.relatedTarget))dismiss()})
  line.addEventListener('compositionstart',dismiss)
  const meanings=[
  ['当前目录','文件大小与权限','进入日志目录','回家目录','两层目录树','查找日志','新建多层目录','创建文件','写入文件','读取文件','文件属性'],
  ['当前用户','身份及属组','主机名','系统版本','运行时长和负载','当前日期','分区容量','文件节点','目录大小','内存用量','进程快照','系统负载快照','处理器','块设备','发行版'],
  ['最近五条日志','忽略大小写查错误','系统日志','行数','提取并排序用户名','上次退出码','命令历史'],
  ['服务状态','服务列表','监听端口','网卡地址','路由表','本机 HTTP','全部容器','资源快照']]
  function manual(isBook){
    handbook=isBook;dialog.querySelector('h2').textContent=isBook?'命令手册':'命令历史'
    query.value='';query.oninput=()=>{
      list.replaceChildren()
      let rows=isBook?Object.entries(commands):[['本次练习',[...history].reverse()]]
      rows.forEach(([t,items],i)=>{
        let heading=false
        items.forEach((s,j)=>{
          let meaning=isBook?meanings[i][j]:''
          if(!(s+meaning+t+language.english(meaning)+language.english(t)).toLowerCase().includes(query.value.toLowerCase()))return
          if(!heading){heading=true;let h=document.createElement('h4');h.textContent=t;list.append(h)}
          let b=document.createElement('button');b.innerHTML='<code></code><span></span>';b.firstChild.textContent=s;b.lastChild.textContent=meaning
          b.onclick=()=>{dialog.close();fill(s)};list.append(b)
        })
      })
      if(!list.children.length)list.textContent=!isBook&&!history.length?'运行命令后会记录在这里。':'没有找到，试试其他关键词。'
    };query.oninput();dialog.showModal();query.focus()
  }
  function state(text,kind=''){result.textContent=text;result.className=kind}
  function prompt(){
    const h='/home/'+user
    ps.textContent=user+'@'+host+':'+(cwd===h||cwd.startsWith(h+'/')?'~'+cwd.slice(h.length):cwd)+'$'
    ps.title=ps.textContent
  }
  function append(s,cls=''){
    if(!s)return
    let p=document.createElement('pre');p.textContent=s.replace(/\x1b\[[\d;]*[a-zA-Z]/g,'').replace(/\n$/,'');p.className=cls;log.append(p)
    while(log.childElementCount>250)log.firstChild.remove()
    screen.scrollTop=screen.scrollHeight
  }
  function resize(){line.style.height='auto';line.style.height=Math.min(128,Math.max(26,line.scrollHeight))+'px'}
  function fill(s){dismiss();line.value=s;line.focus();line.setSelectionRange(s.length,s.length);resize()}
  function clean(){dismiss();log.replaceChildren();line.focus()}
  function toggle(){root.classList.toggle('large');document.body.classList.toggle('expanded',root.classList.contains('large'));el('wide').title=root.classList.contains('large')?'收起终端 Esc':'展开终端';line.focus();resize();screen.scrollTop=screen.scrollHeight}
  el('wide').onclick=toggle
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('large')&&!dialog.open)toggle()})
  screen.onclick=()=>{if(!getSelection()?.toString())line.focus()}
  el('clean').onclick=clean;el('manual').onclick=()=>manual(true);el('historyBtn').onclick=()=>manual(false)
  function unlock(){clearTimeout(timer);busy=false;go.textContent='执行 ↵';go.disabled=!ready}
  function send(op,value){
    dismiss()
    busy=true;state(op==='init'?'正在准备模拟文件系统…':'执行中…')
    go.textContent=op==='run'?'停止':'请稍候';go.disabled=op!=='run'
    timer=setTimeout(()=>{if(op==='init')failure('模块加载超时，请刷新页面重试。');else restart('运行超时')},op==='init'?20000:8000)
    worker.postMessage({op,value})
  }
  function failure(t){worker?.terminate();ready=false;unlock();state('终端未就绪','warn');append(t,'err');onError(t)}
  function restart(reason){init(caseNum,true);append(reason+'，已重置虚拟文件。','err')}
  function init(n,keep=false,stage=0){
    caseNum=n
    if(!keep){afterFix=null;wasFixed=stage>=2;log.replaceChildren();history=[];pos=0;draft='';last='';ps.textContent='';line.value='';resize()}
    worker?.terminate();clearTimeout(timer);ready=false
    worker=new Worker('./worker.js?v=inc101-3',{type:'module'})
    worker.onerror=e=>failure('无法启动模拟终端。请刷新页面重试。'+(e.message||''))
    worker.onmessage=({data:d})=>{
      if(d.op==='complete'){reply(d);return}
      unlock()
      if(d.op==='fault'){state('命令出错','warn');append(d.reason,'err');return}
      if(d.op==='init'){
        ready=true;unlock();({cwd,user,host,examples:commands}=d);prompt()
        el('machine').textContent='bash · '+host
        if(!keep){append('Linux Trail   /   '+host+'   ·   模拟主机','welcome');append('Tab 补全 · 再按 Tab 查看候选 · 输入 help 查看命令','info')}
        state('●  就绪','ok')
        if(wasFixed)send('repair')
      }else if(d.op==='repair'){
        wasFixed=true
        if(stage===3)state('✓ 工单已恢复','ok')
        else{append('✓ 变更已执行，请检查服务和指标。','welcome');state('待验收','ok')}
        afterFix?.();afterFix=null
      }else{
        if(d.clear)log.replaceChildren()
        if(d.stdout)append(d.stdout,/^(help|man)(\s+[\w-]+)?$/.test(last)?'manualText':'')
        if(d.stderr)append(d.stderr,'err')
        if(d.typo)append('你想输入的是 '+d.typo+' 吗？','info')
        cwd=d.cwd;prompt()
        let silent=!d.stdout&&!d.stderr&&!d.clear
        state(d.exitCode?'退出码 '+d.exitCode+(silent?' · 无匹配或条件不成立':''):'✓ 退出码 0'+(silent?' · 成功，无文本输出':''),d.exitCode?'warn':'ok')
        onResult(d,last)
      }
    }
    send('init',n)
  }
  function key(k){
    if(!ready||busy)return
    if(k==='Tab')complete()
    else if(current(menu)&&selected>=0)highlight(selected+(k==='ArrowUp'?-1:1))
    else{
      if(pos===history.length)draft=line.value
      pos=Math.max(0,Math.min(history.length,pos+(k==='ArrowUp'?-1:1)));fill(history[pos]??draft)
    }
  }
  root.querySelectorAll('[data-key]').forEach(b=>{
    b.onmousedown=e=>e.preventDefault()
    b.onclick=()=>{line.focus();key(b.dataset.key)}
  })
  line.oninput=()=>{dismiss();resize()}
  line.onkeydown=e=>{
    if(e.isComposing||e.keyCode===229)return
    if(e.key==='Tab'&&(e.ctrlKey||e.altKey||e.metaKey))return
    if(e.key==='Escape'&&(request||!popup.hidden)){
      e.preventDefault();e.stopPropagation();dismiss();return
    }
    if(e.key==='Enter'&&!e.shiftKey&&current(menu)&&selected>=0){
      e.preventDefault();accept(selected);return
    }
    if(e.key==='Tab'&&e.shiftKey&&current(menu)&&selected>=0){
      e.preventDefault();highlight(selected-1);return
    }
    if(e.key==='Tab'&&e.repeat){e.preventDefault();return}
    if(['ArrowLeft','ArrowRight','Home','End','Backspace','Delete'].includes(e.key)||e.ctrlKey)dismiss()
    if(e.ctrlKey&&!e.altKey&&['l','c','u','r','a','e'].includes(e.key)){
      if(e.key==='c'&&(getSelection()?.toString()||line.selectionStart!==line.selectionEnd))return
      e.preventDefault()
      if(e.key==='l')clean()
      if(e.key==='r')manual(false)
      if(e.key==='c'){if(busy)restart('操作已中止');else{append(ps.textContent+' '+line.value+'^C','cmd');fill('')}}
      if(e.key==='u')fill(line.value.slice(line.selectionStart))
      if(['a','e'].includes(e.key)){const p=e.key==='a'?0:line.value.length;line.setSelectionRange(p,p)}
    }else if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();if(!busy)el('shell').requestSubmit()}
    else if(['Tab','ArrowUp','ArrowDown'].includes(e.key)&&!e.shiftKey){e.preventDefault();key(e.key)}
  }
  el('shell').onsubmit=e=>{
    e.preventDefault();dismiss()
    if(!ready)return
    if(busy){if(!go.disabled)restart('操作已中止');return}
    const s=line.value.trim();if(!s){line.focus();return}
    history.push(s);last=s;pos=history.length;draft=''
    append(ps.textContent+' '+s,'cmd');fill('');send('run',s)
  }
  return {init,fill,repair(cb){if(!ready||busy){onError('请等待终端就绪后再选择方案。');return}afterFix=cb;send('repair')},focus:()=>line.focus(),get cwd(){return cwd},get home(){return '/home/'+user}}
}
