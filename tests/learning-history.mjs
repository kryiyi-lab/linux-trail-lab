import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mountHistory,rotationShortcut} from '../dist/learning-history.js'

// Render the real history list with just the DOM operations it needs.
function historyFor(ops,basic=false){
  let box
  function element(tag){
    return {tag,children:[],scrollTop:0,append(...items){this.children.push(...items)},
      replaceChildren(...items){this.children=items},
      get childElementCount(){return this.children.length}}
  }
  globalThis.document={createElement:element,querySelector:()=>({after(el){box=el}})}
  globalThis.window={addEventListener(){}}
  globalThis.location={hash:'#lab',assign(to){this.next=to}}
  globalThis.language={locale:'zh-CN',t:value=>value}
  globalThis.Backup=basic?undefined:{}
  globalThis.cases=[['磁盘告急']]
  const member={name:'Learner',payload:{ops,lessons:[]}}
  mountHistory({member},()=>{},()=>false)
  const shortcuts=box.children.filter(child=>child.className==='rotationShortcut')
  assert.equal(shortcuts.length,1)
  return shortcuts[0]
}

test('new and returning accounts can start part 2 before a rotation record exists',()=>{
  for(const ops of [{},{0:{passed:true,answer:'existing answer'},current:0}]){
    const before=structuredClone(ops)
    const link=historyFor(ops)
    assert.match(link.children[1].textContent,/开始练习/)
    link.onclick()
    assert.equal(location.hash,'rotation')
    assert.deepEqual(ops,before)
  }
})

test('basic classroom routes to the main lab and the account entry respects progress',()=>{
  const ops={0:{rotation:{passed:2,done:false}}}
  const link=historyFor(ops,true)
  assert.match(link.children[1].textContent,/2 \/ 5/)
  link.onclick()
  assert.equal(location.next,'./#rotation')
  language.locale='en'
  let closed=false
  const completed=rotationShortcut({0:{rotation:{passed:5,done:true}}},false,()=>{closed=true})
  assert.match(completed.children[1].textContent,/Completed/)
  completed.onclick()
  assert.equal(closed,true)
  assert.equal(location.hash,'rotation')
})
