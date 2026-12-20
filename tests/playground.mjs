import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Sandbox, home, snapshot, restore, editorPath, readText} from '../dist/sandbox.js'
import {Line} from '../dist/readline.js'

for(const path of ['index.html','basic.html']){
  const html=await readFile(new URL('../dist/'+path,import.meta.url),'utf8')
  assert.match(html,/<a [^>]*href="playground.html" target="_blank" rel="noopener"/)
}

const first=await new Sandbox().boot()
const second=new Sandbox(first.fs)
async function run(tab,cmd){
  const result=await tab.execute(cmd)
  assert.equal(result.exitCode,0,cmd+' '+result.stderr)
  return result.stdout
}
assert.match(await run(first,'uname -r'),/WSL2/)
assert.equal(await run(first,'lsb_release -rs'),'24.04\n')
assert.match(await run(first,'help -a'),/nano/)
assert.match(await run(first,'bash ~/scripts/status.sh'),/2 200\s+1 201\s+2 503/)
assert.match(await run(first,'ls -l ~/scripts | grep status.sh'),/^-rwxr-xr-x/)
await run(first,'cd projects; export PROJECT=orders; echo 订单 > "项目 日志"')
assert.equal(await run(second,'cat "projects/项目 日志"'),'订单\n')
assert.equal(await run(second,'pwd; echo "project=$PROJECT"'),home+'\nproject=\n')
assert.equal(await run(first,'pwd; echo "$PROJECT"'),home+'/projects\norders\n')
assert.doesNotMatch(await run(second,'history'),/export PROJECT/)
assert.notEqual((await first.execute('systemctl stop nginx')).exitCode,0)
assert.match(await run(first,'systemctl status nginx'),/active/)

const path=editorPath(first,'"项目 日志"')
assert.equal(path,home+'/projects/项目 日志')
assert.equal(editorPath(second,'~/projects/项目\\ 日志'),path)
assert.equal(await readText(first.fs,path),'订单\n')
assert.equal(await readText(first.fs,home+'/absent'),null)
assert.throws(()=>editorPath(first,'a b'),/一个文件/)
await assert.rejects(readText(first.fs,home),/普通文件/)
await first.fs.writeFile(home+'/blob',Uint8Array.of(0,255,128,64))
await assert.rejects(readText(first.fs,home+'/blob'),/文本文件/)
await run(first,'chmod 600 "项目 日志"; ln -s "项目 日志" latest; mkdir empty; rm ~/notes.txt; touch /tmp/scratch')
assert.match(await run(first,'ls -l "项目 日志"'),/^-rw-------/)
const files=structuredClone(await snapshot(first.fs))
assert.ok(files.every(f=>f.path.startsWith(home+'/')))
const fresh=await new Sandbox().boot()
await restore(fresh.fs,files)
await restore(fresh.fs,structuredClone(await snapshot(fresh.fs)))
assert.equal(await readText(fresh.fs,path),'订单\n')
assert.equal(await run(fresh,'cat projects/latest'),'订单\n')
assert.equal((await fresh.fs.stat(path)).mode&0o777,0o600)
assert.equal((await fresh.fs.stat(home+'/projects/empty')).isDirectory,true)
assert.deepEqual([...await fresh.fs.readFileBuffer(home+'/blob')],[0,255,128,64])
assert.equal(await fresh.fs.exists(home+'/notes.txt'),false)
assert.equal(await fresh.fs.exists('/tmp/scratch'),false)

assert.deepEqual((await fresh.complete('cd Do')).items.map(x=>x.label),['Documents/','Downloads/'])
assert.equal((await fresh.complete('nano ~/scr')).change.value,'~/scripts/')
assert.equal((await fresh.complete('vim projects/项')).change.value,'projects/项目\\ 日志 ')
assert.equal((await fresh.complete('ls -lah')).change.value,'-lah ')
assert.equal((await fresh.complete('ls | grep --he')).change.value,'--help ')
assert.equal((await fresh.complete('ls > --he')).change,undefined)
assert.equal((await fresh.complete('ls -- --he')).change,undefined)
assert.equal((await fresh.complete('help -')).change.value,'-a ')

// xterm can paint between writes. An isolated erase briefly hides the prompt,
// and scrolling an already bottom-aligned viewport refreshes unrelated rows.
const writes=[],active={viewportY:4,baseY:4}
let scrolls=0
const line=new Line({
  cols:40,buffer:{active},write(s){writes.push(s)},writeln(s){writes.push(s+'\r\n')},
  scrollToBottom(){scrolls++;active.viewportY=active.baseY}
})
function singlePaint(edit){
  writes.length=0
  edit()
  assert.equal(writes.length,1,'keep the prompt and its replacement in one terminal write')
}
line.redraw()
singlePaint(()=>line.key('a'))
singlePaint(()=>line.key('\x7f'))
singlePaint(()=>line.insert('跨行输入'.repeat(5)))
singlePaint(()=>line.key('\x0c'))
assert.ok(writes[0].includes('跨行输入'))
singlePaint(()=>line.key('\x01'))
singlePaint(()=>line.key('\x0b'))
singlePaint(()=>line.finish(true))
assert.equal(scrolls,0,'typing at the bottom must not force a viewport refresh')
active.viewportY=1
line.set('draft')
assert.equal(scrolls,1,'return to the draft when looking at older output')
line.set('')
line.insert('中文')
line.key('\x01')
line.insert('echo ')
line.key('\x05')
line.insert('🍵')
line.key('\x7f')
assert.equal(line.finish(),'echo 中文')
line.insert('draft')
line.key('\x1b[A')
assert.equal(line.text,'echo 中文')
line.key('\x1b[B')
assert.equal(line.text,'draft')
line.finish(true)
assert.deepEqual(line.history,['echo 中文'])
console.log('Standalone terminal, shell isolation, persistence, editor, mode, completion and input checks passed.')
