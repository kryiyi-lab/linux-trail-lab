// Guest data keeps its old keys. A signed-in tab stores one separate, temporary
// snapshot. Only a successful account load may switch the active course store.
const LearningStore=(()=>{
  const accountKey='linux-trail:member:v1'
  const sessionKey='trail-auth-'+trailAccountConfig.url.split('.')[0].slice(8)
  const guest={
    getItem:k=>localStorage.getItem(k),
    setItem:(k,v)=>localStorage.setItem(k,v),
    removeItem:k=>localStorage.removeItem(k)
  }
  const fields={opsTrail:'ops',linuxPath:'lessons',linuxIdx:'lesson'}
  function snapshot(storage=guest){
    return {format:'linux-trail-progress-v1',created:Date.now(),
      ops:JSON.parse(storage.getItem('opsTrail')||'{}'),
      lessons:JSON.parse(storage.getItem('linuxPath')||'[]'),
      lesson:Number(storage.getItem('linuxIdx'))||0}
  }
  function load(){
    try{
      const state=JSON.parse(sessionStorage.getItem(accountKey))
      if(state?.provider==='github' && state.project===trailAccountConfig.url && state?.uid && state.payload && trailAccountConfig.url)return state
    }catch{}
    return null
  }
  // A tab can disappear before the debounced write has even started. Journal
  // only unsent work, and only recover it for the matching signed-in user.
  const draftKey=uid=>'linux-trail:pending:'+trailAccountConfig.url+':'+uid
  function draft(uid){
    const saved=JSON.parse(localStorage.getItem(draftKey(uid)))
    if(saved?.uid===uid&&saved.project===trailAccountConfig.url&&saved.dirty)return saved
    return null
  }
  function discard(state){
    if(!state?.changeId)return
    const key=draftKey(state.uid)
    if(draft(state.uid)?.changeId===state.changeId)localStorage.removeItem(key)
  }
  let member=load()
  // A deep link can start a case before the async account restore runs.
  // Do not write that navigation into the separate guest snapshot.
  let restoring=false
  try{restoring=!member&&!!localStorage.getItem(sessionKey)}catch{}
  const waiting={...guest,setItem(){}}
  function store(state){
    const previous=member
    if(state.dirty)state={...state,changeId:crypto.randomUUID()}
    const json=JSON.stringify(state)
    sessionStorage.setItem(accountKey,json)
    member=state
    try{
      if(state.dirty)localStorage.setItem(draftKey(state.uid),json)
      else discard(previous)
    }catch{
      // Keep the tab copy when the browser cannot retain a second copy.
      if(state.dirty)state.tabOnly=true
    }
  }
  function clear(){
    sessionStorage.removeItem(accountKey)
    member=null
  }
  const account={
    getItem:key=>JSON.stringify(member.payload[fields[key]]),
    setItem(key,value){
      if(!Object.hasOwn(fields,key))throw Error('Unknown course key')
      if(this.getItem(key)===String(value))return
      const payload={...member.payload,created:Date.now(),[fields[key]]:JSON.parse(value)}
      store({...member,payload,dirty:true})
      window.dispatchEvent(new Event('trail-progress'))
    }
  }
  return {guest,snapshot,store,clear,draft,discard,sessionKey,
    allowGuest(){restoring=false},
    get member(){return member},
    get current(){return member?account:restoring?waiting:guest}}
})()
