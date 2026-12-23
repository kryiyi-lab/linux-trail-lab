import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {Lab} from '../dist/engine.js'
import {destination} from '../dist/github-auth.js'
const rotation=runInNewContext(readFileSync(new URL('../dist/rotation-model.js',import.meta.url),'utf8')+'; RotationModel')
test('INC-101 keeps the pre-change policy, timer and last run inspectable after recovery',async()=>{
  const lab=await new Lab(0).init()
  await lab.repair()
  const result=async cmd=>(await lab.execute(cmd)).stdout
  assert.equal((await result('cat /etc/logrotate.d/orders')).trim(),rotation.old)
  assert.match(await result('systemctl status logrotate.timer'),/active \(waiting\)[\s\S]*OnCalendar=daily/)
  assert.match(await result('systemctl list-timers logrotate.timer'),/logrotate.timer/)
  assert.match(await result('journalctl -u logrotate.service'),/status=0\/SUCCESS/)
  assert.match(await result('df -h /'),/63%/)
  assert.equal(destination('https://example.com/lab/',{hash:'#rotation'}).hash,'#rotation')
})
test('policy validator requires a size ceiling, retention, compression and reopening',()=>{
  const {example,checkConfig}=rotation
  assert.equal(checkConfig(example),'')
  assert.equal(checkConfig(example.replace('1G','1024M')),'')
  assert.ok(checkConfig(rotation.old))
  for(const bad of ['maxsize 1G','compress','delaycompress','rotate 7','daily','create 0640 ops adm','systemctl reload orders.service']){
    assert.ok(checkConfig(example.replace(bad,'')),bad)
  }
  assert.ok(checkConfig(example.replace('daily','daily\nsize 1G')))
})
test('timer resets inherited schedules. Hourly checks allow size overshoot and delay compression',()=>{
  const {interval,timer,simulate}=rotation
  assert.equal(interval(timer),1)
  assert.equal(interval(timer.replace('OnCalendar=\n','')),0)
  assert.equal(interval(timer.replace('hourly','daily')),24)
  const hourly=simulate(1),daily=simulate(24)
  assert.equal(daily.rotations,1)
  assert.equal(daily.peak,15*1024+24*600)
  assert.equal(hourly.rotations,12)
  assert.equal(hourly.archives.length,7)
  assert.equal(hourly.archives[0],1200)
  assert.equal(hourly.archives[1],300)
  assert.equal(hourly.active,600)
  assert.ok(daily.events.at(-1).total>hourly.events.at(-1).total)
})
test('disk threshold is strict, unit alert waits two minutes and recovers',()=>{
  const {alerts,rules}=rotation
  assert.equal(alerts(90,2,90,null).disk,'OK')
  assert.equal(alerts(90,2,91,0).disk,'FIRING')
  assert.equal(alerts(90,2,98,1).unit,'PENDING')
  assert.equal(alerts(90,2,98,2).unit,'FIRING')
  assert.equal(alerts(90,2,63,null).unit,'OK')
  assert.match(rules(90,2),/mountpoint="\/"[\s\S]*> 90[\s\S]*logrotate\.service[\s\S]*for: 2m/)
})
test('follow-up credits real readings in any order, only after recovery and on success',async()=>{
  const lab=await new Lab(0).init()
  const check=async(cmd,expected)=>assert.deepEqual((await lab.execute(cmd)).rotationChecks,expected,cmd)
  const policy='cat /etc/logrotate.d/orders'
  await check(policy,[])
  await lab.repair()
  await check('echo "monthly nocompress OnCalendar=daily status=0/SUCCESS"',[])
  await check(policy+'; false',[])
  await check(policy+' | grep monthly',[])
  await check('journalctl -u logrotate.service',[2])
  await check('journalctl --unit=logrotate.service',[2])
  await check('systemctl status logrotate.service',[2])
  await check('systemctl list-timers',[1])
  await check('systemctl cat logrotate.timer',[1])
  await check(policy+' | grep -E "monthly|nocompress"',[0])
  await check(policy+'; systemctl status logrotate.timer; journalctl -u logrotate.service',[0,1,2])
  await check('pwd',[])
})
