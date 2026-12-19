import {grade} from '../dist/grade.js'
import assert from 'node:assert/strict'
for(const [i,c] of challenges.entries()){
 let results=await grade(i,c.solution)
 console.log(c.name,results.filter(r=>!r.ok))
 assert.equal(results.filter(r=>r.ok).length,5)
 assert.ok((await grade(i,c.starter)).some(r=>!r.ok))
 assert.ok((await grade(i,'echo HOLD')).some(r=>!r.ok))
}
