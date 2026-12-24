import {commandGuide} from '../scripts/command-guide.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {Sandbox} from '../dist/sandbox.js'
const source=n=>readFileSync(new URL('../dist/'+n+'.js',import.meta.url),'utf8')
const env={}
const {cards,commands,lookup,localDay,dailyIndex,studyMatch,streak,Backup}=runInNewContext(
  ['scenarios','cases','problems','simulator','command-cards','field-data','backup'].map(source).join('\n;\n')+
  ';for(const c of productionLabs)cases.push([c.name]);({cards:practiceCards,commands:commandCards,lookup:commandFromHash,localDay,dailyIndex,studyMatch,streak,Backup})',env)

assert.equal(cards.length,20)
assert.ok(cards.every(c=>c.question&&c.sample&&c.why&&c.options.length===3&&new Set(c.options).size===3))
assert.equal(new Set(cards.map(c=>c.question)).size,20)
assert.equal(new Set(cards.map((_,i)=>dailyIndex(20900+i))).size,20)
assert.equal(localDay(new Date(2026,5,2,0,1))-localDay(new Date(2026,5,1,23,59)),1)
assert.equal(streak({'99':0,'100':1},100),2)
assert.equal(streak({'99':0,'100':1},101),2)
assert.equal(streak({'99':0,'100':1},102),0)
assert.ok(studyMatch([cards[3].keywords],'Docker  OOM'))
assert.ok(studyMatch(['网关 502'],'５０２'))
assert.ok(!studyMatch(['网关 502'],'502 SQL'))
assert.equal(new Set(commands.map(c=>c.id)).size,36)
assert.equal(lookup('#cmd/awk;pwd'),null)
assert.ok(!lookup('#cmd/unknown'))
for(const c of commands){
  assert.equal(lookup('#cmd/'+c.id),c)
  assert.ok(c.syntax&&c.tip&&c.title)
  const lab=await new Sandbox().boot()
  const result=await lab.execute(c.line)
  assert.equal(result.exitCode,0,c.line+' '+result.stderr)
  assert.ok(result.stdout.trim(),c.id)
  if(c.id==='find')assert.match(result.stdout,/nginx\/error.log/)
  if(c.id==='awk')assert.match(result.stdout,/2 503/)
  if(c.id==='pipefail')assert.equal(result.stdout,'1\n')
}

const data={format:'linux-trail-progress-v1',created:Date.now(),lessons:[0,6],lesson:7,
 ops:{current:1,0:{passed:true,answer:'我的复盘',history:[{date:123,hints:1,mistakes:0,evidence:[{label:'日志',cmd:'cat',text:'sample'}]}]},
 code:{0:{passed:true,best:'echo ok',draft:'echo ok'}},plans:{0:[5,10]},
 study:{pins:['commands/awk','cases/1','interview/20'],days:{20000:0},review:[1],miss:[2],known:[4]}}}
const json=JSON.stringify(data)
assert.equal(JSON.stringify(Backup.parse(json)),json)
for(const bad of ['{}','not json',json.replace('commands/awk','commands/unknown'),json.replace('cases/1','cases/21'),
  json.replace('interview/20','<script>'),json.replace('20000','yesterday'),json.replace('[5,10]','[1,10]'),
  json.replace('"current":1','"current":-1'),json.replace('"current":1','"__proto__":{}'),
  json.replace('"lesson":7','"lesson":12'),json.replace('"hints":1','"hints":false'),json.replace('"answer":"我的复盘"','"answer":[]')]){
  assert.throws(()=>Backup.parse(bad))
}
const store={linuxPath:'[0]',opsTrail:'{"current":5}',unrelated:'keep'}
const api={getItem:k=>store[k]??null,setItem:(k,v)=>{if(k==='opsTrail')throw Error('quota');store[k]=v},removeItem:k=>delete store[k]}
assert.throws(()=>Backup.write(api,data),/quota/)
assert.deepEqual(store,{linuxPath:'[0]',opsTrail:'{"current":5}',unrelated:'keep'})
Backup.write({...api,setItem:(k,v)=>store[k]=v},data)
assert.deepEqual(JSON.parse(store.opsTrail),data.ops)
assert.equal(store.linuxPath,'[0,6]')
assert.equal(store.linuxIdx,'7')
assert.equal(store.unrelated,'keep')
console.log('Checked all 36 commands, 20 daily questions, calendar rotation, search, backup validation and rollback.')
assert.equal(readFileSync(new URL('../docs/commands.md',import.meta.url),'utf8'),commandGuide(),
  'Regenerate the GitHub reference with node scripts/command-guide.mjs')
const interrupted=structuredClone(data)
interrupted.ops[1]={checkpoint:{trace:[0],evidence:data.ops[0].history[0].evidence,hints:0,mistakes:0,
  started:123,solo:false,exam:false,gatePassed:false,repaired:false}}
assert.equal(Backup.parse(JSON.stringify(interrupted)).ops[1].checkpoint.trace[0],0)
interrupted.ops[1].checkpoint.trace=['invalid']
assert.throws(()=>Backup.parse(JSON.stringify(interrupted)))
const followUp=structuredClone(data)
followUp.ops[0].rotation={step:1,passed:1,seen:7,config:'daily',timer:'',threshold:90,minutes:2,drill:0,notes:['','',''],done:false}
assert.equal(Backup.parse(JSON.stringify(followUp)).ops[0].rotation.config,'daily')
followUp.ops[0].rotation.step=8
assert.throws(()=>Backup.parse(JSON.stringify(followUp)))
const lab=followUp.ops[0].rotation
Object.assign(lab,{step:2,passed:2,exam:true,solo:true,hints:0,mistakes:1,simulated:true,
  proof:[{index:2,cmd:'journalctl -u logrotate.service',text:'status=0/SUCCESS'}]})
assert.deepEqual(JSON.parse(JSON.stringify(Backup.parse(JSON.stringify(followUp)))).ops[0].rotation,lab)
lab.seen=15
lab.proof=[0,1,3,2].map(index=>({...lab.proof[0],index}))
assert.equal(Backup.parse(JSON.stringify(followUp)).ops[0].rotation.proof.length,4)
for(const field of [{seen:16},{exam:'yes'},{mistakes:-1},{simulated:0},{proof:Array(5).fill(lab.proof[0])},
  {proof:[{...lab.proof[0],index:4}]},{proof:[{...lab.proof[0],text:'x'.repeat(901)}]}]){
  const invalid=structuredClone(followUp)
  Object.assign(invalid.ops[0].rotation,field)
  assert.throws(()=>Backup.parse(JSON.stringify(invalid)))
}
