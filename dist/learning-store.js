// Guest data keeps its old keys. A signed-in tab stores one separate, temporary
// snapshot. Only a successful account load may switch the active course store.
const LearningStore=(()=>{
  const accountKey='linux-trail:member:v1'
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
  let member=load()
  function store(state){
    sessionStorage.setItem(accountKey,JSON.stringify(state))
    member=state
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
  return {guest,snapshot,store,clear,get member(){return member},get current(){return member?account:guest}}
})()
