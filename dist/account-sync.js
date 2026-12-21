// A successful response only acknowledges the exact snapshot sent. Edits made
// during a request remain pending and use the newly returned revision.
export function createSync(store,api,notify){
  let sending=null,blocked=false,timer
  function schedule(){
    if(!store.member?.dirty||blocked)return
    notify('pending')
    clearTimeout(timer)
    timer=setTimeout(flush,850)
  }
  function flush(){
    clearTimeout(timer)
    if(sending)return sending
    if(blocked||!store.member?.dirty)return Promise.resolve(!blocked)
    sending=drain().finally(()=>{sending=null})
    return sending
  }
  async function drain(){
    try{
      while(store.member?.dirty){
        const before=store.member
        const revision=await api.write(before)
        const now=store.member
        if(!now||now.uid!==before.uid)return false
        store.store({...now,revision,dirty:before.payload!==now.payload})
      }
      notify('synced')
      return true
    }catch(error){
      blocked=error.message==='conflict'
      notify(['conflict','expired','size'].includes(error.message)?error.message:'offline')
      return false
    }
  }
  return {schedule,flush}
}
