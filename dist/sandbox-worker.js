import {Sandbox, snapshot, restore, editorPath, readText, home, handbook} from './sandbox.js'

const sessions=new Map()
let db,host,revision
const key='linux-trail-playground-v1'
function connect(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(key,1)
    req.onupgradeneeded=()=>req.result.createObjectStore('data')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  })
}
function record(data){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('data',data?'readwrite':'readonly')
    const store=tx.objectStore('data')
    const req=data?store.put(data,'home'):store.get('home')
    tx.oncomplete=()=>resolve(req.result)
    tx.onabort=()=>reject(tx.error)
  })
}
async function load(){
  if(!host){
    host=await new Sandbox().boot()
    try{db=await connect()}catch{db=null}
  }
  if(!db)return
  const saved=await record()
  if(saved&&saved.version!==revision){
    await restore(host.fs,saved.files)
    revision=saved.version
  }
}
async function save(){
  if(!db)return
  const files=await snapshot(host.fs)
  const version=crypto.randomUUID()
  try{await record({version,files});revision=version}
  catch{db.close();db=null}
}
async function handle({id,op,value,state}){
  if(op==='close'){sessions.delete(id);return {}}
  await load()
  if(op==='reset'){
    host=await new Sandbox().boot()
    sessions.clear()
    await save()
    return {}
  }
  let lab=sessions.get(id)
  if(!lab){
    lab=new Sandbox(host.fs)
    if(state){
      lab.cwd=state.cwd
      lab.env=state.env
      lab.code=state.code
    }
    sessions.set(id,lab)
  }
  if(!await lab.fs.exists(lab.cwd)){lab.cwd=home;lab.env.PWD=home}
  if(op==='init')return {handbook}
  if(op==='complete')return lab.complete(value.line,value.at)
  if(op==='edit'){
    const path=editorPath(lab,value)
    return {path,text:await readText(lab.fs,path)}
  }
  if(op==='save'){
    if(await readText(lab.fs,value.path)!==value.original)throw Error('文件已被其他会话修改。请复制草稿后重开。')
    const parent=lab.fs.resolvePath(value.path,'..')
    if(!await lab.fs.exists(parent))throw Error('目录不存在，请先创建目录。')
    await lab.fs.writeFile(value.path,value.text)
    await save()
    return {}
  }
  if(op==='run'){
    lab.history=value.history.slice(0,-1)
    const result=await lab.execute(value.line)
    await save()
    return {...result,state:{env:lab.env,cwd:lab.cwd,code:lab.code}}
  }
  throw Error('未知请求')
}
// The page sends one job at a time. Coordinate other windows before replacing a snapshot.
self.onmessage=async({data})=>{
  try{
    const run=()=>handle(data)
    const result=navigator.locks?await navigator.locks.request(key,run):await run()
    self.postMessage({result,persistent:!!db})
  }catch(error){self.postMessage({error:error.message||String(error)})}
}
