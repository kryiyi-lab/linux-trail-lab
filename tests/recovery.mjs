import {test} from 'node:test'
import assert from 'node:assert/strict'
import {addGuestProgress,sameProgress} from '../dist/recover-progress.js'
test('guest import fills gaps without changing existing account answers, drafts or the guest copy',()=>{
  const account={lessons:[1],lesson:1,ops:{0:{answer:'account'},current:0,code:{0:{draft:'keep'}}}}
  const guest={lessons:[0,1],lesson:2,ops:{0:{answer:'guest',passed:true},1:{answer:'new'},current:1,code:{0:{draft:'other'},1:{draft:'new'}}}}
  const merged=addGuestProgress(account,guest)
  assert.deepEqual(merged.lessons,[1,0])
  assert.deepEqual(merged.ops[0],{answer:'account',passed:true})
  assert.equal(merged.ops[1].answer,'new')
  assert.equal(merged.ops.code[0].draft,'keep')
  assert.equal(merged.ops.code[1].draft,'new')
  assert.equal(merged.ops.current,0)
  assert.equal(guest.ops[0].answer,'guest')
  assert.deepEqual(account.lessons,[1])
  assert.deepEqual(addGuestProgress(merged,guest),merged)
})
test('a lost acknowledgement is recognized only when the entire snapshot matches',()=>{
  const a={ops:{0:{answer:'hello'}},created:123,lessons:[2,0]}
  assert.ok(sameProgress(a,{created:123,lessons:[2,0],ops:{0:{answer:'hello'}}}))
  assert.ok(!sameProgress(a,{...a,ops:{0:{answer:'changed'}}}))
  assert.ok(!sameProgress(a,{...a,lessons:[0,2]}))
})
