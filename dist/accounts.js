import {mountHistory,rotationShortcut} from './learning-history.js?v=inc101-2'
import {addGuestProgress,sameProgress} from './recover-progress.js'
import {destination,githubLogin,sessionStore} from './github-auth.js'
import {progressAPI} from './cloud.js'
import {createSync} from './account-sync.js'

const config=trailAccountConfig,store=LearningStore
const entry=document.getElementById('trailAccount'),dialog=document.getElementById('trailDialog')
const onBasic=typeof Backup==='undefined'
const tr=(cn,en)=>language.locale==='en'?en:cn
const sessionKey=store.sessionKey
const status=document.createElement('div')
status.setAttribute('role','status')
let client,api,sync,github,busy=false,phase='synced',view='login'
function node(tag,text,css=''){
  const el=document.createElement(tag)
  el.className=css
  if(text)el.textContent=text
  return el
}
function button(label,handler,css=''){
  const b=node('button',label,css)
  b.type='button'
  b.onclick=handler
  return b
}
function notice(text,issue=false){
  status.textContent=text
  status.className='accountStatus'+(issue?' error':'')
}
const statuses={
  pending:['等待同步，请先别关闭页面。','Saving. Keep this tab open.'],
  synced:['本标签页的修改已同步。','Changes in this tab are saved.'],
  expired:['登录已过期，请下载备份，再退出并重新登录。','Session expired. Download a backup, sign out and sign in again.'],
  conflict:['另一台设备已更新云端进度。请先下载本页备份，再载入云端记录。','Another device saved progress first. Download this tab’s backup before loading the cloud version.'],
  size:['进度超出同步大小限制，请先下载备份。','Progress exceeds the sync limit. Download a backup first.'],
  offline:['尚未同步。请检查网络后重试，或下载备份。','Not saved online. Retry when connected or download a backup.']
}
function update(state=phase){
  phase=state
  const warning=!['pending','synced'].includes(phase)
  entry.classList.toggle('warn',!!store.member&&warning)
  entry.querySelector('span').textContent=!store.member?tr('GitHub 登录','GitHub sign in'):
    warning?tr('未同步','Unsaved'):phase==='pending'?tr('同步中','Saving'):tr('账号','Account')
  entry.title=store.member?tr(...statuses[phase]):tr('使用 GitHub 登录并同步学习进度','Sign in with GitHub to sync progress')
  if(view==='member')notice(store.member?.tabOnly&&phase!=='synced'?
    tr('本机存储空间不足，请先不要关页，下载备份。','Storage is full. Back up before closing this tab.'):tr(...statuses[phase]),warning)
}
function lock(value){
  busy=value;entry.disabled=value
  for(const el of dialog.querySelectorAll('button'))el.disabled=value
}
dialog.oncancel=e=>{if(busy)e.preventDefault()}
dialog.onclose=()=>dialog.replaceChildren()
async function perform(action){
  if(busy)return
  lock(true)
  notice(tr('正在连接…','Connecting…'))
  try{await action()}
  catch(e){
    const messages={
      disabled:['本站的 GitHub 登录尚未启用。你可以先用游客模式练习。','GitHub sign-in is not enabled yet. Practice as a guest for now.'],
      denied:['GitHub 授权已取消或未完成。游客进度已保留。','GitHub authorization was cancelled or incomplete. Guest progress is safe.'],
      expired:['登录请求已失效，请在当前标签页重新使用 GitHub 登录。','Sign-in expired. Start again with GitHub in this tab.'],
      cloud:['无法加载云端进度，游客记录已保留。请稍后重试。','Could not load cloud progress. Guest records are safe. Try again later.'],
      storage:['请允许浏览器使用站点存储。','Allow site storage in your browser.']
    }
    const message=Object.hasOwn(messages,e.message)?messages[e.message]:
      ['无法连接账号服务，请检查网络后重试。','Could not reach the account service. Check your connection and retry.']
    if(!dialog.open)show('login')
    if(e.message==='cloud'&&localStorage.getItem(sessionKey)&&!store.member){
      dialog.querySelector('.github').replaceWith(button(tr('重试恢复进度','Retry restoring progress'),()=>location.reload(),'cta'))
    }
    notice(tr(...message),true)
  }finally{lock(false)}
}
async function init(){
  if(client)return
  try{sessionStorage.setItem('trail-check','1');sessionStorage.removeItem('trail-check')}catch{throw Error('storage')}
  // Upgrade the previous tab-only session once, without reviving it after logout.
  const storage=sessionStore(sessionStorage,sessionKey,localStorage)
  const old=sessionStorage.getItem(sessionKey)
  if(old&&store.member&&!storage.getItem(sessionKey))storage.setItem(sessionKey,old)
  sessionStorage.removeItem(sessionKey)
  const {AuthClient}=await import('./vendor/auth.js')
  client=new AuthClient({url:config.url+'/auth/v1',headers:{apikey:config.publishableKey},
    storageKey:sessionKey,storage,
    flowType:'pkce',detectSessionInUrl:false,persistSession:true,autoRefreshToken:true,
    fetch:(url,opts)=>fetch(url,{...opts,signal:opts?.signal||AbortSignal.timeout(18000)})})
  api=progressAPI(config,client)
  github=githubLogin(config,client,sessionStorage)
  sync=createSync(store,api,update)
}
function heading(title){
  const close=button('×',()=>dialog.close(),'close')
  close.setAttribute('aria-label',tr('关闭','Close'))
  const h=node('h2',title)
  h.id='accountHeading'
  dialog.replaceChildren(close,node('div','>_  Linux Trail Lab','brand'),h)
  notice('')
}
function show(which){
  view=which
  if(which==='member')memberPanel()
  else{
    heading(tr('同步学习进度','Sync your progress'))
    dialog.append(node('p',tr(
      '此浏览器会记住登录，共享设备上请用完退出。首次授权会自动创建学习账号。登录后，做题进度、演练命令、回答和脚本草稿会同步到云端。自由终端文件仍保存在本机。',
      'This browser remembers you. Sign out on shared devices. Your first sign-in creates a learning account. Progress, lab commands, answers and drafts sync to the cloud. Terminal files stay on this device.')),
      button(tr('使用 GitHub 登录','Sign in with GitHub'),begin,'cta github'),
      button(tr('继续游客练习','Continue as guest'),()=>dialog.close(),'minor'))
  }
  dialog.append(status)
  if(!dialog.open)dialog.showModal()
}
function begin(){
  return perform(async()=>{
    await init()
    const url=await github.begin(new URL(location.href),onBasic)
    location.assign(url)
  })
}
function fresh(){
  return {format:'linux-trail-progress-v1',created:Date.now(),ops:{},lessons:[],lesson:0}
}
function guestCopy(){
  // Never upload guest work without an explicit choice on this device.
  let snapshot
  try{snapshot=Backup.parse(JSON.stringify(store.snapshot()))}catch{return null}
  const {ops,lessons,lesson}=snapshot
  const study=ops.study
  const progress=lessons.length||lesson||ops.current||Object.values(ops).some(x=>x?.passed||x?.answer||x?.retry||x?.checkpoint||x?.rotation)||
    Object.keys(ops.code||{}).length||Object.keys(ops.plans||{}).length||
    (study&&Object.values(study).some(list=>Object.keys(list).length))
  if(!progress)return null
  return confirm(tr(
    '新账号还没有云端记录。要把本机游客的学习记录、命令、回答和草稿复制到此账号吗？取消会从空白账号开始，本机记录会保留。',
    'This account has no saved progress. Copy guest progress, commands, answers and drafts to it? Cancel to start fresh. Your local records will stay here.'
  ))?snapshot:null
}
async function activate({user,context},returning=false){
  try{
    let pending=store.draft(user.id)
    const row=await api.read(user.id)
    if(pending&&sameProgress(pending.payload,row?.payload)){
      store.discard(pending)
      pending=null
    }
    const copy=row||pending||returning?null:guestCopy()
    const payload=Backup.parse(JSON.stringify(pending?.payload??row?.payload??copy??fresh()))
    const name=user.user_metadata?.user_name||user.user_metadata?.preferred_username
    store.store({uid:user.id,provider:'github',name:typeof name==='string'?'@'+name:'GitHub',
      project:config.url,payload,revision:pending?.revision??row?.revision??0,dirty:!!(pending||copy)})
    history.replaceState(null,'',destination(location.href,context))
    location.reload()
  }catch{
    // Keep the session and the recovery copy for the next online attempt.
    throw Error('cloud')
  }
}
function download(){
  const a=node('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(store.member.payload)],{type:'application/json'}))
  a.download='linux-trail-progress-'+Date.now()+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function signOut(){
  try{await client?.signOut({scope:'local'})}finally{
    store.discard(store.member)
    store.clear()
    localStorage.removeItem(sessionKey)
    sessionStorage.removeItem(sessionKey)
    location.reload()
  }
}
function extraGuest(){
  try{
    const guest=Backup.parse(JSON.stringify(store.snapshot()))
    const current=store.member.payload
    return !sameProgress(current,addGuestProgress(current,guest))
  }catch{return false}
}
async function recoverGuest(){
  if(!sync||!await sync.flush()){show('member');return}
  const member=store.member
  const guest=Backup.parse(JSON.stringify(store.snapshot()))
  const merged=Backup.parse(JSON.stringify(addGuestProgress(member.payload,guest)))
  if(sameProgress(member.payload,merged)){
    if(!dialog.open)show('member')
    notice(tr('本浏览器没有可补入的新游客记录。请在原来练习的浏览器中查看。','No additional guest progress here. Check the browser you used to practice.'))
    return
  }
  const message=tr('将本浏览器的游客练习、证据、回答和脚本补入当前账号并同步？已有回答和草稿优先，游客原件保留。',
    'Add guest progress, evidence, answers and scripts from this browser to this account and sync? Existing answers and drafts take priority. Guest originals stay here.')
  if(!confirm(message)){update();return}
  merged.created=Date.now()
  store.store({...member,payload:merged,dirty:true})
  await sync.flush()
  // Reload from the tab copy even if the network is down.
  location.reload()
}
function memberPanel(){
  heading(tr('我的账号','My account'))
  dialog.append(node('p',store.member.name),rotationShortcut(store.member.payload.ops,onBasic,()=>dialog.close()),node('p',tr(
    '此浏览器会记住登录。云端记录与游客记录分开保存。使用共享设备后请退出登录。',
    'This browser remembers your sign-in. Guest progress stays separate. Sign out after using a shared device.')))
  const actions=node('div','','actions')
  actions.append(button(tr('下载备份','Download backup'),download))
  if(!onBasic)actions.append(button(tr('补入游客记录','Import guest progress'),()=>perform(recoverGuest)))
  if(!onBasic)actions.append(button(tr('载入云端记录','Load cloud copy'),()=>perform(async()=>{
    if(!confirm(tr('载入云端记录会替换本页进度并重新加载。已备份需要保留的修改吗？','Replace this tab with the cloud version and reload? Back up local changes first.'))){
      update();return
    }
    if(phase==='pending'){update();return}
    const row=await api.read(store.member.uid)
    if(!row)throw Error('cloud')
    const payload=Backup.parse(JSON.stringify(row.payload))
    store.store({...store.member,payload,revision:row.revision,dirty:false})
    location.reload()
  })))
  dialog.append(actions,button(tr('立即同步','Sync now'),()=>perform(async()=>{
    if(sync&&phase!=='expired')await sync.flush()
    update()
  }),'cta'),button(tr('退出登录','Sign out'),()=>perform(async()=>{
    if(store.member.dirty&&(!sync||!await sync.flush())&&!confirm(tr('本页仍有未同步的修改，退出将丢失这些修改。确定退出吗？',
      'Unsaved changes in this tab will be lost. Sign out anyway?'))){update();return}
    await signOut()
  }),'minor'))
  update()
}
async function start(){
  if(location.origin!==config.origin&&!['127.0.0.1','localhost'].includes(location.hostname))return
  if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.url)||!config.publishableKey.startsWith('sb_publishable_'))return
  entry.hidden=false
  entry.onclick=()=>store.member?show('member'):begin()
  window.addEventListener('trail-language',()=>update())
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
  update()
  const url=new URL(location.href)
  const flow=url.searchParams.get('account')
  const code=url.searchParams.get('code')
  const denied=url.searchParams.has('error')||/^#error(?:_code)?=/.test(url.hash)
  if(flow||code||denied){
    for(const key of ['code','account','sb_flow_id','error','error_code','error_description'])url.searchParams.delete(key)
    if(denied||url.hash==='#_=_')url.hash=''
    history.replaceState(history.state,'',url)
  }
  // Another tab may sign out or change accounts. Never keep showing that
  // account's learning copy once the shared session is gone.
  window.addEventListener('storage',e=>{
    if(e.key!==sessionKey||!store.member)return
    if(JSON.parse(e.newValue)?.user?.id===store.member.uid)return
    store.clear()
    location.reload()
  })
  if(store.member){
    await init()
    if(store.member.dirty)update('pending')
    window.addEventListener('trail-progress',sync.schedule)
    store.flush=sync.flush
    window.addEventListener('online',sync.flush)
    document.addEventListener('visibilitychange',()=>{if(document.hidden)sync.flush()})
    window.addEventListener('beforeunload',e=>{
      if(store.member?.dirty){sync.flush();e.preventDefault();e.returnValue=true}
    })
    client.onAuthStateChange(event=>{if(event==='SIGNED_OUT'&&store.member)update('expired')})
    const {data,error}=await client.getSession()
    if(error||data?.session?.user.id!==store.member.uid){
      if(!store.member.dirty){store.clear();location.reload();return}
      update('expired');return
    }
    if(store.member.dirty)sync.schedule()
    mountHistory(store,()=>perform(recoverGuest),extraGuest)
    return
  }
  if(!onBasic&&(code||denied)){
    show('login')
    await perform(async()=>{
      await init()
      if(denied){github.cancel();throw Error('denied')}
      await activate(await github.finish(code))
    })
  }else if(localStorage.getItem(sessionKey)){
    // Only the main classroom has the complete progress validator.
    if(onBasic){location.replace(new URL('./?account=resume-basic',url));return}
    entry.querySelector('span').textContent=tr('恢复中…','Loading…')
    const main=document.querySelector('main')
    main.inert=true
    main.classList.add('restoring')
    await perform(async()=>{
      await init()
      const {data,error}=await client.getSession()
      const user=data?.session?.user
      if(error||!user?.id||user.app_metadata?.provider!=='github')throw Error('expired')
      const context={basic:flow==='resume-basic',hash:url.hash,caseNumber:url.searchParams.get('case')}
      await activate({user,context},true)
    })
    main.classList.remove('restoring')
    main.inert=false
    update()
  }else if(flow)show('login')
}
start().catch(()=>{if(store.member)update('offline')}).finally(()=>store.allowGuest())
