import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const load=name=>readFileSync(new URL('../dist/'+name+'.js',import.meta.url),'utf8')
const {drills,assessDrill}=runInNewContext(load('simulator')+';({drills,assessDrill})')
for(const [i,d] of drills.entries())assert.ok(assessDrill(i,d.knobs.map(k=>k[4])).reason)
for(const [i,v] of [[0,[5,10]],[1,[5,450]],[2,[5,100,10]]])assert.equal(assessDrill(i,v).reason,'')
for(const [i,v] of [[0,[5,0]],[0,[7,5]],[0,[6,20]],[1,[4,490]],[1,[7,450]],[2,[5,50,0]],[2,[5,100,5]]])assert.ok(assessDrill(i,v).reason)
console.log('Capacity, cost and privacy constraints verified')
