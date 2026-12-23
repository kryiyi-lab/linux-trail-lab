import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createSync} from '../dist/account-sync.js'
import {progressAPI} from '../dist/cloud.js'

const read=file=>readFileSync(new URL('../dist/'+file,import.meta.url),'utf8')
const config={url:'https://example.supabase.co',publishableKey:'sb_publishable_example'}
function storage(){
  const values=new Map()
  return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)}
}
function setup(){
  const context={localStorage:storage(),sessionStorage:storage(),trailAccountConfig:config,window:{dispatchEvent(){}},Event,crypto}
  const open=()=>runInNewContext(read('learning-store.js')+';LearningStore',{...context})
  const store=open()
  store.guest.setItem('opsTrail','{"current":3}')
  store.store({uid:'learner',provider:'github',project:config.url,dirty:true,revision:1,payload:store.snapshot()})
  return {store,open}
}
test('member, guest and restored tab data are separate',()=>{
  const {store,open}=setup()
  store.current.setItem('opsTrail','{"current":12}')
  assert.equal(open().member.payload.ops.current,12)
  assert.equal(store.guest.getItem('opsTrail'),'{"current":3}')
  store.clear()
  assert.equal(open().current.getItem('opsTrail'),'{"current":3}')
  assert.equal(open().member,null)
})
test('typing while saving queues the new snapshot against the returned revision',async()=>{
  const {store}=setup(),sent=[],events=[]
  const api={async write(state){
    sent.push([state.revision,state.payload.ops.current])
    if(sent.length===1)store.current.setItem('opsTrail','{"current":6}')
    return state.revision+1
  }}
  const sync=createSync(store,api,e=>events.push(e))
  await Promise.all([sync.flush(),sync.flush()])
  assert.deepEqual(sent,[[1,3],[2,6]])
  assert.equal(store.member.revision,3)
  assert.equal(store.member.dirty,false)
  assert.equal(events.at(-1),'synced')
})
test('stale writes keep the unsaved copy and do not retry automatically',async()=>{
  const {store}=setup(),events=[]
  let writes=0
  const sync=createSync(store,{async write(){writes++;throw Error('conflict')}},e=>events.push(e))
  assert.equal(await sync.flush(),false)
  assert.equal(await sync.flush(),false)
  assert.equal(writes,1)
  assert.equal(store.member.dirty,true)
  assert.deepEqual(events,['conflict'])
})
test('network failure is retryable',async()=>{
  const {store}=setup(),events=[]
  const api={async write(){throw Error('offline')}}
  const sync=createSync(store,api,e=>events.push(e))
  assert.equal(await sync.flush(),false)
  api.write=async()=>2
  assert.equal(await sync.flush(),true)
  assert.deepEqual(events,['offline','synced'])
})
test('cloud client requires matching identity and checks the revision returned by PostgREST',async t=>{
  const auth={getSession:async()=>({data:{session:{user:{id:'learner'},access_token:'fixture'}}})}
  const api=progressAPI(config,auth)
  const {store}=setup()
  const calls=[]
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    calls.push({url,opts})
    return Response.json([])
  })
  await assert.rejects(api.read('other'),/expired/)
  assert.equal(calls.length,0)
  await assert.rejects(api.write(store.member),/conflict/)
  assert.match(calls[0].url,/user_id=eq.learner&revision=eq.1/)
  assert.equal(calls[0].opts.method,'PATCH')
  assert.deepEqual(Object.keys(JSON.parse(calls[0].opts.body)),['payload'])
})
test('a legacy email snapshot does not open as a GitHub account',()=>{
  const {store,open}=setup()
  store.store({...store.member,provider:'email'})
  assert.equal(open().member,null)
  assert.equal(open().current.getItem('opsTrail'),'{"current":3}')
})
test('closing the tab preserves pending work only for the original user until acknowledged',async()=>{
  const {store,open}=setup()
  store.current.setItem('opsTrail','{"current":8}')
  store.clear()
  const next=open()
  assert.equal(next.member,null)
  assert.equal(next.draft('other'),null)
  assert.equal(next.draft('learner').payload.ops.current,8)
  next.store(next.draft('learner'))
  const sync=createSync(next,{write:async()=>2},()=>{})
  assert.equal(await sync.flush(),true)
  assert.equal(next.draft('learner'),null)
  assert.equal(next.guest.getItem('opsTrail'),'{"current":3}')
})
test('an older tab acknowledging its own write cannot clear newer unsent changes',()=>{
  const {store,open}=setup()
  const second=open()
  second.current.setItem('opsTrail','{"current":6}')
  store.store({...store.member,dirty:false,revision:2})
  assert.equal(store.draft('learner').payload.ops.current,6)
})
