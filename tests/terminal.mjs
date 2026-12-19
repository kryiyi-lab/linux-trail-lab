import {Lab} from '../dist/engine.js'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const cases=runInNewContext(readFileSync(new URL('../dist/cases.js',import.meta.url),'utf8')+'; cases')
for(const [i,c] of cases.entries()){
 const lab=await new Lab(i).init()
 for(const s of ['pwd','uname -a','free -h','ps aux | grep nginx','whoami','ls -lah','history','cat /etc/os-release']){
   const r=await lab.execute(s)
   assert.ok(r.stdout,s)
   assert.deepEqual(r.hits,[],s)
 }
 assert.equal((await lab.execute('mkdir -p /tmp/lab; cd /tmp/lab; echo OK > note')).exitCode,0)
 assert.equal((await lab.execute('cat note')).stdout,'OK\n')
 await lab.execute('cd ~')
 for(const [j,t] of c[8].entries()){
   const r=await lab.execute(t[1])
   assert.ok(r.hits.includes(j),t[1]+' '+r.stderr)
 }
 await lab.repair()
 assert.deepEqual((await lab.execute(c[12][0])).hits,['verified'])
}
const alternatives=[
 ['df -Th','du -sh /var/* | sort -hr','ls -lh /var/log/orders/*'],
 ['grep upstream /var/log/nginx/error.log','ss -tnlp | grep 8081','curl localhost:8081/health'],
 ['systemctl is-active dispatch.service','journalctl -u dispatch','systemctl show dispatch','stat /etc/dispatch/app.yml'],
 ['docker ps --all','docker inspect report','docker logs report'],
 ['head backup.sh','cat backup.log','false | true; echo $?'],
 ['head checkout.log','cut -d " " -f1 checkout.log | sort | uniq -c','grep " 500 " checkout.log | cut -d " " -f1 | sort | uniq -c']
]
for(const [i,group] of alternatives.entries()){
 const lab=await new Lab(i).init()
 for(let j=group.length-1;j>=0;j--){
   const r=await lab.execute(group[j])
   assert.ok(r.hits.includes(j),group[j]+' '+r.stderr+' '+r.stdout.slice(0,180))
 }
}
console.log('Passed all investigations, alternate commands, and recovery checks.')
