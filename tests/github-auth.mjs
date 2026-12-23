import assert from 'node:assert/strict'
import {test} from 'node:test'
import {destination,githubLogin,sessionStore} from '../dist/github-auth.js'

const config={url:'https://example.supabase.co',publishableKey:'sb_publishable_test'}
const site='https://example.github.io/linux-trail-lab/'
function fixture(t,{enabled=true,provider='github'}={}){
  const values=new Map(),calls=[]
  const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}
  const auth={
    async signInWithOAuth(params){
      calls.push(params)
      return {data:{url:config.url+'/auth/v1/authorize?provider=github&code_challenge_method=s256',flowId:'test-flow'}}
    },
    async exchangeCodeForSession(code,options){
      calls.push({code,options})
      return {data:{session:{},user:{id:'learner',app_metadata:{provider}}}}
    },
    async signOut(opts){calls.push(opts)}
  }
  t.mock.method(globalThis,'fetch',async url=>{
    assert.equal(url,config.url+'/auth/v1/settings')
    return Response.json({external:{github:enabled}})
  })
  return {login:githubLogin(config,auth,storage),storage,calls}
}

test('both classrooms use one callback and GitHub without extra scopes',async t=>{
  const {login,calls}=fixture(t)
  for(const route of ['?case=7#lab','#handbook/interview/1','basic.html']){
    const page=new URL(site+route)
    const url=await login.begin(page,route==='basic.html')
    assert.equal(new URL(url).origin,config.url)
    assert.deepEqual(calls.at(-1),{provider:'github',options:{redirectTo:site,skipBrowserRedirect:true}})
    const {user,context}=await login.finish('sample')
    assert.equal(user.id,'learner')
    assert.deepEqual(calls.at(-1),{code:'sample',options:{flowId:'test-flow'}})
    assert.equal(destination(site,context).href,page.href)
    await assert.rejects(login.finish('sample'),/expired/)
  }
  assert.equal(destination(site,{hash:'https://elsewhere.example/',caseNumber:'all'}).href,site)
})
test('disabled GitHub never starts a redirect',async t=>{
  const {login,calls}=fixture(t,{enabled:false})
  await assert.rejects(login.begin(new URL(site),false),/disabled/)
  assert.deepEqual(calls,[])
})
test('cancelled and stale logins never exchange codes',async t=>{
  const {login,calls}=fixture(t)
  await login.begin(new URL(site),false)
  login.cancel()
  await assert.rejects(login.finish('sample'),/expired/)
  await login.begin(new URL(site),false)
  const later=Date.now()+16*60*1000
  t.mock.method(Date,'now',()=>later)
  await assert.rejects(login.finish('sample'),/expired/)
  assert.equal(calls.length,2)
})
test('a response from another provider cannot activate a learning account',async t=>{
  const {login,calls}=fixture(t,{provider:'email'})
  await login.begin(new URL(site),false)
  await assert.rejects(login.finish('sample'),/expired/)
  assert.deepEqual(calls.at(-1),{scope:'local'})
})
test('session storage keeps only Supabase credentials and leaves PKCE state intact',t=>{
  const {storage}=fixture(t)
  const adapter=sessionStore(storage,'session')
  adapter.setItem('session',JSON.stringify({access_token:'sample',provider_token:'test',provider_refresh_token:'test'}))
  assert.deepEqual(JSON.parse(storage.getItem('session')),{access_token:'sample'})
  adapter.setItem('session-code-verifier','fixture')
  assert.equal(adapter.getItem('session-code-verifier'),'fixture')
  adapter.removeItem('session')
  assert.equal(storage.getItem('session'),null)
})
test('only the Supabase session survives reopening, not the tab-specific OAuth verifier',t=>{
  const {storage:tab}=fixture(t)
  const persistent=new Map()
  const local={getItem:k=>persistent.get(k),setItem:(k,v)=>persistent.set(k,v),removeItem:k=>persistent.delete(k)}
  const first=sessionStore(tab,'session',local)
  first.setItem('session',JSON.stringify({user:{id:'a'},provider_token:'discard'}))
  first.setItem('verifier','only here')
  const second=sessionStore({getItem:()=>null},'session',local)
  assert.deepEqual(JSON.parse(second.getItem('session')),{user:{id:'a'}})
  assert.equal(second.getItem('verifier'),null)
  second.removeItem('session')
  assert.equal(first.getItem('session'),undefined)
})
