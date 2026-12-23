import {authFeedback} from './auth-feedback.js'
import {progressAPI} from './cloud.js'
import {createSync} from './account-sync.js'

const config=trailAccountConfig,store=LearningStore
const entry=document.getElementById('trailAccount'),dialog=document.getElementById('trailDialog')
const params=new URLSearchParams(location.search)
const onBasic=typeof Backup==='undefined'
const tr=(cn,en)=>language.locale==='en'?en:cn
const sessionKey='trail-auth-'+config.url.split('.')[0].slice(8)
const status=document.createElement('div')
status.setAttribute('role','status')
let client,api,sync,busy=false,phase='synced',view='login',email=''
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
  entry.querySelector('span').textContent=!store.member?tr('登录','Sign in'):
    warning?tr('未同步','Unsaved'):phase==='pending'?tr('同步中','Saving'):tr('账号','Account')
  entry.title=store.member?tr(...statuses[phase]):tr('登录或注册','Sign in or register')
  if(view==='member')notice(tr(...statuses[phase]),warning)
}
function lock(value){
  busy=value
  for(const el of dialog.querySelectorAll('button,input'))el.disabled=value
}
dialog.oncancel=e=>{if(busy)e.preventDefault()}
dialog.onclose=()=>{
  dialog.replaceChildren();email=''
  if(view==='reset'&&client&&!store.member)client.signOut({scope:'local'}).catch(()=>{})
}
async function perform(action){
  if(busy)return
  lock(true)
  notice(tr('处理中…','Working…'))
  try{await action()}
  catch(e){
    const message=authFeedback(e)||{
      invalid_credentials:['邮箱或密码不正确。首次使用请先注册并验证邮箱。','Incorrect email or password. First time here? Register and verify your email first.'],
      email_not_confirmed:['请先点击邮件中的验证链接。','Verify your email first.'],
      email_address_not_authorized:['当前发信服务只支持项目成员。可继续游客练习，等待站点开放邮件服务。','The email service is limited to project members. Continue as a guest for now.'],
      email_address_invalid:['暂时无法向此邮箱发信，请检查地址或继续游客练习。','Unable to send to this address. Check it or continue as a guest.'],
      user_already_exists:['请尝试登录或找回密码。','Try signing in or resetting your password.'],
      weak_password:['密码强度不足，请更换。','Choose a stronger password.'],
      over_email_send_rate_limit:['邮件发送过于频繁，请稍后再试。','Email limit reached. Please try later.'],
      over_request_rate_limit:['操作过于频繁，请稍后重试。','Too many requests. Please try later.'],
      same_password:['新密码不能与原密码相同。','Choose a different password.'],
      signup_disabled:['注册暂未开放。','Registration is currently closed.'],
      link:['链接无效或已过期，请在发起请求的浏览器重试。','Link expired or invalid. Retry in the original browser.'],
      cloud:['未能读取云端进度。请稍后重试，游客记录未更改。','Could not load cloud progress. Guest data is unchanged. Retry later.'],
      storage:['请允许浏览器使用站点存储。','Allow site storage in your browser.'],
      mismatch:['两次输入的密码不一致。','Passwords do not match.']
    }[e.code]||['操作未完成，请检查网络、邮箱和密码后重试。','Request failed. Check the connection and credentials, then retry.']
    notice(tr(...message),true)
    status.scrollIntoView({block:'nearest'})
  }finally{lock(false)}
}
function failure(code){return Object.assign(Error(code),{code})}
async function init(){
  if(client)return
  try{sessionStorage.setItem('trail-check','1');sessionStorage.removeItem('trail-check')}catch{throw failure('storage')}
  const {AuthClient}=await import('./vendor/auth.js')
  // Email links often open in a second tab. Share the PKCE verifier only.
  const area=key=>key.endsWith('-code-verifier')?localStorage:sessionStorage
  client=new AuthClient({url:config.url+'/auth/v1',headers:{apikey:config.publishableKey},
    storageKey:sessionKey,storage:{getItem:k=>area(k).getItem(k),setItem:(k,v)=>area(k).setItem(k,v),removeItem:k=>area(k).removeItem(k)},
    flowType:'pkce',detectSessionInUrl:false,persistSession:true,autoRefreshToken:true,
    fetch:(url,opts)=>fetch(url,{...opts,signal:opts?.signal||AbortSignal.timeout(18000)})})
  api=progressAPI(config,client)
  sync=createSync(store,api,update)
}
function formField(parent,label,type,name,autocomplete){
  const wrap=node('label',label),input=node('input')
  input.name=name;input.type=type;input.autocomplete=autocomplete;input.required=true
  if(type==='password'&&autocomplete==='new-password')input.minLength=8
  wrap.append(input);parent.append(wrap)
  return input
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
  else authForm(which)
  dialog.append(status)
  if(!dialog.open)dialog.showModal()
}
function authForm(which){
  const register=which==='register',forgot=which==='forgot',reset=which==='reset'
  const loginLabel=tr('登录','Sign in'),registerLabel=tr('注册','Register')
  const title=forgot?tr('找回密码','Reset password'):reset?tr('设置新密码','Choose a password'):tr('学习账号','Learning account')
  heading(title)
  const form=node('form')
  form.method='post'
  if(!forgot&&!reset){
    const tabs=node('div','','accountTabs')
    for(const [name,label] of [['login',loginLabel],['register',registerLabel]]){
      const b=button(label,()=>{email=form.elements.email.value;show(name)})
      b.setAttribute('aria-pressed',String(which===name));tabs.append(b)
    }
    dialog.append(tabs)
  }
  if(!reset)formField(form,tr('邮箱','Email'),'email','email','email').value=email
  if(!forgot)formField(form,register||reset?tr('密码（至少 8 位）','Password (8+ characters)'):tr('密码','Password'),
    'password','password',register||reset?'new-password':'current-password')
  if(register||reset)formField(form,tr('再次输入密码','Confirm password'),'password','confirm','new-password')
  if(!forgot&&!reset){
    form.append(node('p',tr('登录后，进度、演练命令、回答和脚本草稿会同步到 Supabase。自由终端文件留在本机。请勿填写真实业务数据。',
      'Supabase syncs progress, lab commands, answers and drafts. Terminal files stay local. Never enter sensitive data.')))
    const label=node('label','','check'),box=node('input')
    box.type='checkbox';box.name='copyGuest'
    label.append(box,tr('仅当云端为空时，复制本机游客记录','Copy guest progress only if the cloud is empty'))
    form.append(label)
  }
  const submit=node('button',forgot?tr('发送重置邮件','Send reset link'):reset?tr('保存新密码','Save password'):
    register?tr('创建账号','Create account'):loginLabel,'cta')
  submit.type='submit';form.append(submit)
  if(!reset&&!register)form.append(button(forgot?tr('返回登录','Back to sign in'):tr('忘记密码？','Forgot password?'),()=>{
    email=form.elements.email.value;show(forgot?'login':'forgot')
  },'minor'))
  dialog.append(form)
  if(!forgot&&!reset)dialog.append(node('p',tr('继续游客练习可直接关闭此窗口。登录与退出会重新加载页面。','Close to stay a guest. Signing in or out reloads the page.')))
  form.onsubmit=e=>{
    e.preventDefault()
    const values=new FormData(form)
    email=String(values.get('email')||'').trim()
    const password=values.get('password')
    perform(async()=>{
      if((register||reset)&&password!==values.get('confirm'))throw failure('mismatch')
      await init()
      const redirect=new URL('index.html',location.href)
      redirect.searchParams.set('account',forgot?'recover':'confirm')
      if(forgot){
        const {error}=await client.resetPasswordForEmail(email,{redirectTo:redirect.href})
        if(error)throw error
        notice(tr('如有匹配账号，请在此浏览器中打开重置邮件。','If the account exists, open the reset link in this browser.'))
        return
      }
      if(reset){
        const {error}=await client.updateUser({password})
        if(error)throw error
        await signOut()
        return
      }
      const {data,error}=register?await client.signUp({email,password,options:{emailRedirectTo:redirect.href}}):
        await client.signInWithPassword({email,password})
      if(error)throw error
      if(!data.session){
        show('login')
        notice(tr('请查看收件箱和垃圾邮件，点击验证链接后再登录。如果已验证，可直接登录。','Check your inbox and spam folder. Open the confirmation link before signing in. Already verified? Sign in now.'))
        status.scrollIntoView({block:'nearest'})
        return
      }
      await activate(data.user,values.has('copyGuest'))
    })
  }
}
function fresh(){
  return {format:'linux-trail-progress-v1',created:Date.now(),ops:{},lessons:[],lesson:0}
}
async function activate(user,copy){
  try{
    const row=await api.read(user.id)
    let payload=row?.payload??(copy?store.snapshot():fresh())
    payload=Backup.parse(JSON.stringify(payload))
    store.store({uid:user.id,email:user.email,project:config.url,payload,revision:row?.revision||0,dirty:!row&&copy})
    location.reload()
  }catch{
    await client.signOut({scope:'local'}).catch(()=>{})
    sessionStorage.removeItem(sessionKey)
    throw failure('cloud')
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
    store.clear()
    sessionStorage.removeItem(sessionKey)
    location.reload()
  }
}
function memberPanel(){
  heading(tr('我的账号','My account'))
  dialog.append(node('p',store.member.email),node('p',tr(
    '登录仅在本标签页有效。云端记录与游客进度分开保存。关闭前请确认同步完成。',
    'This tab is signed in. Cloud progress is separate from guest data. Wait for saving to finish before closing.')))
  const actions=node('div','','actions')
  actions.append(button(tr('下载备份','Download backup'),download))
  if(!onBasic)actions.append(button(tr('载入云端记录','Load cloud copy'),()=>perform(async()=>{
    if(!confirm(tr('载入云端记录会替换本页进度并重新加载。已备份需要保留的修改吗？','Replace this tab with the cloud version and reload? Back up local changes first.'))){
      update();return
    }
    if(phase==='pending'){update();return}
    const row=await api.read(store.member.uid)
    if(!row)throw failure('cloud')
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
  entry.onclick=()=>{
    if(onBasic&&!store.member){location.href='index.html?account=login';return}
    show(store.member?'member':'login')
  }
  window.addEventListener('trail-language',()=>update())
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
  update()
  const flow=params.get('account')
  if(flow){
    const url=new URL(location.href)
    for(const key of ['code','account','sb_flow_id','error','error_code','error_description'])url.searchParams.delete(key)
    if(url.hash.includes('error='))url.hash=''
    history.replaceState(history.state,'',url)
  }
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
    if(error||data?.session?.user.id!==store.member.uid){update('expired');return}
    if(store.member.dirty)sync.schedule()
    return
  }
  if(onBasic||!flow)return
  show(flow==='register'?'register':'login')
  if(flow==='recover'){
    await perform(async()=>{
      await init()
      const code=params.get('code')
      if(!code)throw failure('link')
      const {error}=await client.exchangeCodeForSession(code)
      if(error)throw failure('link')
      show('reset')
    })
  }else if(flow==='confirm'){
    if(params.has('error')||!params.has('code'))notice(tr('请确认验证链接有效，或重新登录。','Check your confirmation link or sign in again.'),true)
    else notice(tr('邮箱已确认，请登录。','Email confirmed. Sign in to continue.'))
  }
}
start().catch(()=>{if(store.member)update('offline')})
