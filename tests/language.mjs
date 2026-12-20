import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {test} from 'node:test'

const read=name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8')
const scripts=names=>names.map(n=>read(n+'.js')).join('\n;\n')
const ui=scripts(['english','language'])
function browser(search='',stored){
  return {document:{documentElement:{},addEventListener(){}},location:{search},URLSearchParams,
    localStorage:{getItem:()=>stored},MutationObserver:class {}}
}
test('Chinese default, remembered language and explicit shared links',()=>{
  for(const [search,stored,expected] of [['',null,'zh-CN'],['','en','en'],['?lang=zh','en','zh-CN'],['?lang=en&case=7','zh-CN','en']]){
    const language=runInNewContext(ui+';language',browser(search,stored))
    assert.equal(language.locale,expected)
    assert.equal(language.t('磁盘告急'),expected==='en'?'Disk pressure':'磁盘告急')
    assert.equal(language.t('df -h /'),'df -h /')
  }
  for(const file of ['index','basic','playground']){
    const html=read(file+'.html')
    assert.equal(html.match(/id="switchLanguage"/g)?.length,1)
    assert.match(html,/english\.js[\s\S]+language\.js/)
  }
})

test('English coverage for built-in lessons and bilingual search',()=>{
  const data=scripts(['scenarios','cases','problems','simulator','command-cards','field-data','brief','coach'])
  const {language,studyMatch,content}=runInNewContext(ui+';\n'+data+
    ';({language,studyMatch,content:{cases,productionLabs,challenges,drills,commandCards,practiceCards,primers,tips,checks}})',browser('?lang=en'))
  const missing=[]
  function check(value){
    if(typeof value==='string'&&/[一-龥]/.test(language.t(value)))missing.push(value.slice(0,70))
    if(value&&typeof value==='object')Object.values(value).forEach(check)
  }
  check(content)
  assert.deepEqual(missing,[])
  const words=Object.values(content.commandCards[0])
  for(const query of ['disk','磁盘','DF 磁盘','Disk df'])assert.ok(studyMatch(words,query),query)
  assert.equal(studyMatch(words,'no such command'),false)
})

test('switching restores the latest hint, retains input and saves the language',()=>{
  const env=browser()
  const hint={nodeType:3,data:'磁盘告急'}
  const button={setAttribute(){}}
  const field={nodeType:1,value:'echo 磁盘告急',matches:selector=>selector==='textarea,input',hasAttribute:()=>false}
  const root=env.document.documentElement
  Object.assign(root,{nodeType:1,childNodes:[hint,field],matches:()=>false,hasAttribute:()=>false})
  let load,stored
  env.document.addEventListener=(_,fn)=>{load=fn}
  env.document.getElementById=()=>button
  env.window={dispatchEvent(){},addEventListener(){}}
  env.location.href='https://example.org/#lab'
  env.URL=URL
  env.Event=Event
  env.localStorage.setItem=(_,value)=>{stored=value}
  env.MutationObserver=class {observe(){} disconnect(){}}
  runInNewContext(ui,env)
  load()
  button.onclick()
  assert.equal(hint.data,'Disk pressure')
  assert.equal(field.value,'echo 磁盘告急')
  assert.equal(stored,'en')
  button.onclick()
  assert.equal(hint.data,'磁盘告急')
  hint.data='值班手册'
  button.onclick()
  assert.equal(hint.data,'Handbook')
  button.onclick()
  assert.equal(hint.data,'值班手册')
  assert.equal(stored,'zh-CN')
})
