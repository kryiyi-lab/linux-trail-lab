import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const script=readFileSync(new URL('../dist/progress.js',import.meta.url),'utf8')
function visit(search,current,hash='#lab',signedIn=false){
  const cases=Array.from({length:20},(_,i)=>['工单'+(i+1)])
  const resume={hidden:true}
  const saved={current}
  let active
  runInNewContext(script,{
    window:{},document:{},LearningStore:{member:signedIn},location:{search,hash},URLSearchParams,cases,saved,
    $:key=>key==='resumeCase'?resume:{setAttribute(){},removeAttribute(){}},
    openCase(i,remember=true){active=i;if(remember)saved.current=i},
    goCase(i){active=i},
    stopGrade(){},draw(){},scrollTo(){}
  })
  return {get active(){return active},saved,resume}
}

assert.equal(visit('',undefined,'').active,0)
assert.equal(visit('',6,'#lab',true).active,6)
assert.equal(visit('?case=2',6,'#lab',true).active,1)
const returning=visit('',6)
assert.equal(returning.active,0)
assert.equal(returning.saved.current,6)
assert.equal(returning.resume.hidden,false)
assert.match(returning.resume.textContent,/第 7 题/)
returning.resume.onclick()
assert.equal(returning.active,6)
for(const previous of [undefined,0,-1,20,'6',null]){
  assert.equal(visit('',previous).resume.hidden,true)
}
for(const query of ['?case=0','?case=21','?case=2.5','?case=foo']){
  assert.equal(visit(query,6).active,0)
}
for(const n of [1,7,20]){
  const direct=visit('?case='+n,12)
  assert.equal(direct.active,n-1)
  assert.equal(direct.resume.hidden,true)
}
