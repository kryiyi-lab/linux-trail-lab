import {Lab} from '../dist/engine.js'
import assert from 'node:assert/strict'
for(const [n,m] of globalThis.productionLabs.entries()){
 let l=await new Lab(6+n).init()
 assert.deepEqual((await l.execute("echo '"+m.evidence[0][5]+"'")).hits,[])
 assert.deepEqual((await l.execute('cat ~/incident/verify.log')).hits,[])
 await l.execute('cd /tmp')
 for(let [i,[file,,title,cmd]] of m.evidence.entries()){
   let r=await l.execute(cmd)
   assert.ok(r.hits.includes(i),title+' '+r.stdout+' '+r.stderr)
   assert.ok((await l.execute('cat ~/incident/'+file)).hits.includes(i))
 }
 await l.repair()
 assert.deepEqual((await l.execute('cat ~/incident/verify.log')).hits,['verified'])
 assert.ok(m.options[m.correct][1]==='')
 assert.equal(m.options.length,3)
 console.log(n+7,m.name)
}
