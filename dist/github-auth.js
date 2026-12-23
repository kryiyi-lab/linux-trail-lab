// Login always returns to the site root. Keep navigation in this tab, out of
// redirect_to, and reconstruct only known local routes after the exchange.
export function destination(root,context){
  const next=new URL(context.basic?'basic.html':'./',root)
  if(!context.basic){
    if(/^#(?:lab|code|stats|sim|rotation|handbook(?:\/[a-z0-9_-]+){0,2})$/i.test(context.hash))next.hash=context.hash
    if(/^[1-9]\d?$/.test(context.caseNumber))next.searchParams.set('case',context.caseNumber)
  }
  return next
}

export function githubLogin(config,auth,storage){
  const key='linux-trail:github:'+config.url
  function pending(){
    const raw=storage.getItem(key)
    storage.removeItem(key)
    if(!raw)throw Error('expired')
    const request=JSON.parse(raw)
    if(!request.started||Date.now()-request.started>15*60*1000)throw Error('expired')
    return request
  }
  return {
    async begin(page,basic){
      const settings=await fetch(config.url+'/auth/v1/settings',{
        headers:{apikey:config.publishableKey},cache:'no-store',credentials:'omit',
        signal:AbortSignal.timeout(12000)
      })
      if(!settings.ok)throw Error('unreachable')
      if(!(await settings.json()).external?.github)throw Error('disabled')
      const redirectTo=new URL('./',page).href
      const {data,error}=await auth.signInWithOAuth({
        provider:'github',options:{redirectTo,skipBrowserRedirect:true}
      })
      if(error||!data?.url)throw Error('unreachable')
      const target=new URL(data.url)
      if(target.origin!==config.url||target.pathname!=='/auth/v1/authorize'||
         target.searchParams.get('provider')!=='github'||target.searchParams.get('code_challenge_method')!=='s256'){
        throw Error('unreachable')
      }
      storage.setItem(key,JSON.stringify({basic,hash:page.hash,caseNumber:page.searchParams.get('case'),
        flowId:data.flowId,started:Date.now()}))
      return target.href
    },
    async finish(code){
      const context=pending()
      const {data,error}=await auth.exchangeCodeForSession(code,context.flowId?{flowId:context.flowId}:undefined)
      if(error||!data?.session||!data.user?.id)throw Error('expired')
      if(data.user.app_metadata?.provider!=='github'){
        await auth.signOut({scope:'local'})
        throw Error('expired')
      }
      return {user:data.user,context}
    },
    cancel(){storage.removeItem(key)}
  }
}

// Supabase returns a provider token on the first OAuth exchange. The learning
// app only needs the Supabase session and never calls the GitHub API.
export function sessionStore(storage,sessionKey,durable=storage){
  // PKCE verifier and return route stay in the initiating tab.
  const target=k=>k===sessionKey?durable:storage
  return {
    getItem:k=>target(k).getItem(k),
    removeItem:k=>target(k).removeItem(k),
    setItem(k,v){
      if(k===sessionKey){
        const session=JSON.parse(v)
        delete session.provider_token
        delete session.provider_refresh_token
        v=JSON.stringify(session)
      }
      target(k).setItem(k,v)
    }
  }
}
