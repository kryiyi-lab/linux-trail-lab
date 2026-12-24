import './scenarios.js'
import {suggest} from './completion.js?v=inc101-5'
import { Bash, defineCommand, getCommandNames } from './vendor/just-bash.js'

const success=(s='',exitCode=0)=>({stdout:s && !s.endsWith('\n')?s+'\n':s,stderr:'',exitCode})
const failure=(s,n=1)=>({stdout:'',stderr:s+'\n',exitCode:n})
const has=(args,letter)=>args.some(x=>/^-[^-]/.test(x)&&x.includes(letter))
const arg=(args,key)=>args[args.indexOf(key)+1]
const names=args=>args.filter(a=>!a.startsWith('-'))
const full=(cwd,x)=>{let stack=[];for(const t of (x.startsWith('/')?x:cwd+'/'+x).split('/')){if(t==='..')stack.pop();else if(t&&t!=='.')stack.push(t)}return '/'+stack.join('/')}
const timerFile='/lib/systemd/system/logrotate.timer'
const serviceFile='/lib/systemd/system/logrotate.service'
// Read systemd's loaded snapshot separately from the unit files on disk.
function timerProperties(args){
  const props={Id:'logrotate.timer',LoadState:'loaded',ActiveState:'active',SubState:'waiting',
    FragmentPath:timerFile,DropInPaths:'',UnitFileState:'enabled',Triggers:'logrotate.service',
    NextElapseUSecRealtime:'May 11 00:00'}
  const selected=[]
  for(let i=0;i<args.length;i++){
    const key=args[i]
    if(['-p','-P','--property'].includes(key))selected.push(...(args[++i]||'').split(','))
    else if(key.startsWith('--property='))selected.push(...key.slice(11).split(','))
    else if(/^-[pP].+/.test(key))selected.push(...key.slice(2).split(','))
  }
  const raw=args.includes('--value')||args.some(a=>a.startsWith('-P'))
  return Object.entries(props).filter(([key])=>!selected.length||selected.includes(key))
    .map(([key,value])=>raw?value:key+'='+value).join('\n')
}
const units=['db-02','web-01','job-03','batch-01','backup-01','release-01']
const examples={
  '文件和目录': ['pwd','ls -lah','cd /var/log','cd ~','tree -L 2 /var','find /var -name "*.log"','mkdir -p /tmp/lab','touch /tmp/note.txt','echo hello > /tmp/note.txt','cat /tmp/note.txt','stat /etc/hosts'],
  '主机与资源':['whoami','id','hostname','uname -a','uptime','date','df -h','df -i','du -sh /var/*','free -h','ps aux | head','top','lscpu','lsblk','cat /etc/os-release'],
  '日志与管道':['tail -n 5 /var/log/syslog','grep -in error /var/log/syslog','journalctl -n 5','wc -l /var/log/syslog','cat /etc/passwd | cut -d: -f1 | sort','echo $?','history'],
  '服务与网络':['systemctl status nginx','systemctl list-units','ss -lntp','ip addr','ip route','curl -i http://localhost','docker ps -a','docker stats --no-stream']
}
const recipes={
  df:'df -h [路径]  查看文件系统容量，-i 查看 inode 使用率。',
  du:'du -xh --max-depth=1 /var  统计目录用量。-s 只输出合计，-h 自动换算单位。',
  ls:'ls -lah [路径]  详细列出文件，-a 包含隐藏项，-S 按大小排序，-t 按时间排序。',
  grep:'grep -in 关键词 文件  忽略大小写并显示行号。也能接收管道输入。',
  awk:"awk '{print $1}' 文件  按空白切列，打印每行的第一列。",
  sort:'sort -hr  按人类可读的大小降序排列，-n 用于普通数字。',
  uniq:'sort 文件 | uniq -c  先排序，再统计相邻相同行的数量。',
  journalctl:'journalctl -u 服务 -b -n 10  查看服务本次启动的最后十条日志。',
  systemctl:'systemctl status 服务  查看状态。is-active 查询是否运行，show 查看属性。',
  ss:'ss -lntp  查看监听中的 TCP 端口和进程。',
  curl:'curl -i URL  返回状态行、响应头和正文。只连接课程内的模拟地址。',
  docker:'docker ps -a  列出全部容器。支持 inspect、logs 和 stats。',
  cd:'cd 路径  切换目录。~ 表示家目录，.. 表示父目录，- 回到上一个目录。',
  tail:'tail -n 5 文件  取最后五行。模拟日志是静态快照，不会持续刷新。',
  head:'head -n 5 文件  读取前五行。',
  bash:'bash 文件  在子 Shell 中执行脚本。set -o pipefail 让管道传播失败状态。'
}
const extra='kubectl iostat who w users groups arch vmstat hostnamectl id uname uptime free top htop ps pgrep lscpu nproc lsblk df ip ifconfig ping ss netstat curl systemctl journalctl docker nginx lsof groups history hostname whoami ll man less more sudo'.split(' ')
const available=[...new Set([...getCommandNames(),...extra,'cd','export','alias','set','source','type','test','exit'])].sort()
const backup='#!/usr/bin/env bash\npg_dump shop | gzip > shop.sql.gz\necho OK\n'
const dbLog='/var/log/orders',yaml='/etc/dispatch/app.yml'
function generate(recovered){
  let rows=[]
  for(let i=0;i<10000;i++){
    let v2=!recovered&&i%10===1, error=v2?i<1100:recovered?i%1000===0:i%1000===3&&i<9000
    rows.push((v2?'v2':'v1')+' '+(error?'500':'200')+' '+(error?892:i===0?42:i===2?53:30+i%64))
  }
  return rows.join('\n')+'\n'
}
export class Lab {
  constructor(id,{fs,host}={}){
    this.mission=globalThis.productionLabs[id-6]
    this.id=id;this.basic=id<0;this.user=this.basic?'student':'ops';this.host=host||this.mission?.host||units[id]||'linux'
    this.home='/home/'+this.user;this.cwd=id===-4?this.home+'/Documents':this.home
    this.fixed=false;this.history=[];this.code=0
    const h=this.home, u=this.user
    this.env={USER:u,LOGNAME:u,HOME:h,SHELL:'/bin/bash',HOSTNAME:this.host,LANG:'C.UTF-8',TERM:'xterm-256color'}
    const files={
      '/etc/os-release':'NAME="Ubuntu"\nVERSION="22.04.5 LTS (Jammy Jellyfish)"\nID=ubuntu\n',
      '/etc/hostname':this.host+'\n','/etc/hosts':'127.0.0.1 localhost\n127.0.1.1 '+this.host+'\n',
      '/etc/passwd':'root:x:0:0:root:/root:/bin/bash\n'+u+':x:1000:1000::'+h+':/bin/bash\ndispatch:x:998:998::/srv/dispatch:/usr/sbin/nologin\n',
      '/etc/resolv.conf':'nameserver 127.0.0.53\n',
      '/proc/meminfo':'MemTotal:        8388608 kB\nMemFree:         5242880 kB\nMemAvailable:    6291456 kB\n',
      '/proc/cpuinfo':Array.from({length:4},(_,i)=>'processor : '+i+'\nmodel name : Virtual CPU\ncpu cores : 4\n').join('\n'),
      '/var/log/syslog':'May 10 00:00 systemd[1]: Started logrotate.service\nMay 10 01:02 backup: completed\nMay 10 01:03 agent: health check OK\n',
      '/var/log/nginx/error.log':id===1?'09:03 nginx started\n09:04 connect() failed (111: Connection refused)\nupstream: http://127.0.0.1:8080/pay\n':'nginx started\n',
      '/var/log/nginx/access.log':'127.0.0.1 GET / 200\n127.0.0.1 GET /pay/health '+(id===1?'502':'200')+'\n',
      '/etc/nginx/nginx.conf':'events {}\nhttp { server { listen 80; location /pay/ { proxy_pass http://127.0.0.1:'+(id===1?8080:8081)+'/; } } }\n',
      [dbLog+'/access.log']:'10:00 POST /orders 200\n10:01 POST /orders 201\n',
      [yaml]:'queue: orders\nworkers: 4\n',
      [h+'/.bashrc']:"alias ll='ls -alF'\n",
      [h+'/notes.txt']:'Learn Linux\nPractice Bash\nReview Linux\n',
      [h+'/Documents/guide.txt']:'Welcome to Linux!\n'
    }
    if(id===0) files[dbLog+'/access.log.1']='May 01 POST /orders 201\n'
    if(id===0)Object.assign(files,{
      '/etc/logrotate.d/orders':'/var/log/orders/access.log {\n    monthly\n    rotate 12\n    nocompress\n    missingok\n    notifempty\n}\n',
      '/etc/logrotate.conf':'include /etc/logrotate.d\n',
      [timerFile]:'[Unit]\nDescription=Daily rotation of log files\n\n[Timer]\nOnCalendar=daily\nPersistent=true\n\n[Install]\nWantedBy=timers.target\n',
      [serviceFile]:'[Unit]\nDescription=Rotate log files\n\n[Service]\nType=oneshot\nExecStart=/usr/sbin/logrotate /etc/logrotate.conf\n'
    })
    if(id===4) Object.assign(files,{[h+'/backup.sh']:backup,[h+'/backup.log']:'pg_dump: connection failed\nOK\n',[h+'/verify.sh']:'#!/bin/bash\necho "校验未通过：失败时脚本仍返回成功"\nexit 1\n'})
    if(id===5) Object.assign(files,{[h+'/checkout.log']:generate(false),[h+'/check-release.sh']:'#!/bin/bash\necho "v2 仍在接收流量，错误率超标"\nexit 1\n'})
    if(this.mission){
      for (const [file,data] of this.mission.evidence) files[h+'/incident/'+file]=data+'\n'
      files[h+'/incident/README']='当前工单的模拟观测快照。用 ls 与 cat 或管道分析。变更完成后在此查看 verify.log。\n'
      files['/var/log/syslog']+='monitor: '+this.mission.metric+' '+this.mission.series.at(-1)+this.mission.unit+'\n'
    }
    const incident=['disk warning: / 98%','nginx error: upstream connection refused','dispatch error: permission denied','report error: exited 137','pg_dump error: connection failed','release warning: v2 errors'][id]
    if(incident) files['/var/log/syslog']+='May 10  '+this.host+' '+incident+'\n'
    if(id===7)files['/proc/cpuinfo']=files['/proc/cpuinfo']+files['/proc/cpuinfo'].replace(/processor : (\d)/g,(_,n)=>'processor : '+(+n+4))
    this.bash=new Bash({cwd:this.cwd,env:this.env,...(fs?{fs}:{files}),processInfo:{uid:1000,gid:1000},executionLimits:{maxCommandCount:4000,maxLoopIterations:25000,maxFileSystemBytes:8388608,maxOutputSize:1500000,maxSourceBytes:65536,maxCallDepth:25}})
    this.fs=this.bash.fs
    // Keep find native. Wrapping it in defineCommand loses its output scope.
    for(const k of new Set([...extra,'ls','du','stat','gzip','clear','cat','head','tail','grep','egrep','fgrep','awk','sort','uniq','wc','cp','mv','touch','mkdir','bash','sh','sed','cut','sort','rg','nl','pwd','date'])){
      const base=this.bash.commands.get(k)
      if(k==='du')this.originalDu=base
      if(k==='ls')this.originalLs=base
      this.bash.registerCommand(defineCommand(k,async(args,ctx)=>{
        let r=await this.command(k,args,ctx)
        if(r==null&&base)r=await base.execute(k==='tail'?args.filter(x=>x!=='-f'&&x!=='-F'):args,ctx)
        if(!r)r=failure(k+': 此模拟主机没有实现这组选项。输入 man '+k+' 查看用法。',2)
        if(k==='ls'||k==='stat')r.stdout=r.stdout.replace(/\buser user\b/g,this.user+' '+this.user)
        this.calls.push({k,args,cwd:ctx.cwd,code:r.exitCode})
        return r
      }))
    }
  }
  async init(){
    for(const dir of ['/opt','/srv','/run','/var/lib','/var/cache','/tmp',this.home+'/Downloads','/root','/mnt','/sbin','/boot','/usr/local/bin','/etc/systemd/system'])await this.fs.mkdir(dir,{recursive:true})
    return this
  }
  async repair(){
    this.fixed=true
    const put=(p,s)=>this.bash.writeFile(p,s)
    if(this.mission){
      await put(this.home+'/incident/verify.log',this.mission.verify[0]+'\n')
      if(this.id===6){
        await put(this.home+'/incident/pods.txt',this.mission.evidence[0][1].replaceAll('0/1','1/1')+'\n')
        await put(this.home+'/incident/events.log','orders-c  Normal Ready /ready HTTP 200\n')
      }
      if(this.id===7){
        await put(this.home+'/incident/vmstat.txt','r b us sy id wa\n2 1 10 3 83 4\n')
        await put(this.home+'/incident/disk.txt','Device r_await w_await aqu-sz %util\nvda 3.1 6 1 28\nvdb 2.1 4 1 20\n')
      }
    }
    if(this.id===0&&await this.fs.exists(dbLog+'/access.log.1'))await this.fs.rm(dbLog+'/access.log.1')
    if(this.id===1)await put('/var/log/nginx/access.log','127.0.0.1 GET /pay/health 502\n127.0.0.1 GET /pay/health 200\n')
    if(this.id===1)await put('/etc/nginx/nginx.conf','events {}\nhttp { server { listen 80; location /pay/ { proxy_pass http://127.0.0.1:8081/; } } }\n')
    if(this.id===4){
      await put(this.home+'/backup.sh','#!/bin/bash\nset -o pipefail\ntmp=$(mktemp ./backup.XXXXXX) || exit 1\npg_dump shop | gzip > "$tmp" || exit 1\n# 演练示意：隔离恢复通过后再替换旧备份\n')
      await put(this.home+'/verify.sh','#!/bin/bash\necho "注入连接失败 → exit 1，旧备份保留"\necho "正常备份 → 隔离库恢复成功，订单行数匹配"\n')
    }
    if(this.id===5){
      await put(this.home+'/checkout.log',generate(true))
      await put(this.home+'/check-release.sh','#!/bin/bash\necho "5 min · v1 10000 requests / 10 errors"\necho "v2 traffic 0% · 合成结账成功"\n')
    }
  }
  async command(k,a,ctx){
    const bad=i=>this.id===i&&!this.fixed, h=x=>has(a,x), path=x=>full(ctx.cwd,x), paths=names(a).map(path)
    const target=paths[0]||ctx.cwd, first=a[0]||'', u=this.user, ok=success, err=failure
    if(a.includes('--help')&&recipes[k])return ok(recipes[k])
    if(k==='kubectl'){
      if(this.id!==6)return err('kubectl: 当前工单没有关联集群。可进入 K8s 就绪探针工单。')
      if(first==='get'&&['po','pod','pods'].includes(a[1]))return ok(await this.bash.readFile(this.home+'/incident/pods.txt'))
      if(first==='get'&&a[1]==='events'||first==='describe'&&['pod','po','pods'].includes(a[1])&&['orders-c','orders-d'].includes(a[2]))return ok(await this.bash.readFile(this.home+'/incident/events.log'))
      return err('此演练支持 kubectl get pods、kubectl get events、kubectl describe pod orders-c。')
    }
    if(this.id===7){
      if(k==='iostat'||k==='vmstat')return ok(await this.bash.readFile(this.home+'/incident/'+(k==='vmstat'?'vmstat':'disk')+'.txt'))
      if(k==='nproc')return ok('8')
      if(k==='lscpu')return ok('Architecture: x86_64\nCPU(s): 8\nModel name: Virtual CPU')
      if(['top','htop','uptime'].includes(k))return ok(bad(7)?'load average: 18.00, 12.02, 7.20  wa 61%  id 25%':'load average: 3.00, 6.02, 9.20  wa 4%  id 83%')
    }
    if(k==='iostat')return ok('Device r_await w_await aqu-sz %util\nvda    2       4       1      15')
    switch(k){
      case 'whoami':case 'users':return ok(u)
      case 'who':return ok(u+'  pts/0  May 10 00:50 (10.0.0.1)')
      case 'w':return ok('1 user, load average: 0.41, 0.38, 0.34\nUSER  TTY   FROM      WHAT\n'+u+'   pts/0 10.0.0.1  bash')
      case 'arch':return ok('x86_64')
      case 'hostnamectl':return ok('Static hostname: '+this.host+'\nOperating System: Ubuntu 22.04.5 LTS\nKernel: Linux 5.15.0-generic\nArchitecture: x86-64')
      case 'vmstat':return ok(' r  b swpd    free   buff  cache si so bi bo   in   cs us sy id wa st\n 1  0    0 5242880 131072 917504  0  0 10 40  162  307  4  2 94  0  0')
      case 'hostname':return ok(h('I')?'10.0.0.12':this.host)
      case 'id':return ok(h('u')?(h('n')?u:'1000'):'uid=1000('+u+') gid=1000('+u+') groups=1000('+u+'),4(adm)')
      case 'groups':return ok(u+' adm')
      case 'uname':return ok(h('a')?'Linux '+this.host+' 5.15.0-generic #1 SMP x86_64 GNU/Linux':h('r')?'5.15.0-generic':h('m')?'x86_64':'Linux')
      case 'uptime':return ok(' up 24 days,  4:23,  1 user,  load average: 0.41, 0.38, 0.34')
      case 'free':return ok('             total    used    free  shared   buff/cache  available\nMem:       '+(h('h')?'  8.0Gi   2.0Gi   5.0Gi    64Mi        1.0Gi      6.0Gi':h('m')?'   8192    2048    5120      64         1024       6144':'8388608 2097152 5242880   65536      1048576    6291456')+'\nSwap:            0       0       0')
      case 'nproc':return ok('4')
      case 'lscpu':return ok('Architecture: x86_64\nCPU(s): 4\nModel name: Virtual CPU')
      case 'lsblk':return ok('NAME   MAJ:MIN  SIZE TYPE MOUNTPOINT\nvda    252:0    100G disk\n└─vda1 252:1    100G part /')
      case 'ps':case 'top':case 'htop':case 'pgrep':{
        const rows=['root        1  0.1  0.2  /sbin/init','root      323  0.0  0.1  nginx: master process','www-data  324  0.3  0.2  nginx: worker process','pay       412  1.2  2.4  pay-api --port 8081',...bad(2)?[]:['dispatch  541  2.3  1.4  dispatch'],u+'      1131  0.0  0.1  bash']
        if(k==='pgrep'){let result=rows.filter(x=>x.includes(a.at(-1))).map(x=>x.trim().split(/\s+/)[1]);return ok(result.join('\n'),result.length?0:1)}
        return ok((k==='ps'?'':'load average: 0.41, 0.38, 0.34   CPU idle: 94.3%  [单次快照]\n')+'USER      PID %CPU %MEM  COMMAND\n'+rows.join('\n'))
      }
      case 'df':{
        if(target!=='/dev/vda1'&&!await this.fs.exists(target))return err('df: '+target+': No such file or directory')
        if(h('i'))return ok('Filesystem  Inodes  IUsed   IFree IUse% Mounted on\n/dev/vda1  6500000 450000 6050000    7% /')
        const human=h('h')||h('H')||a.includes('--human-readable'), size=bad(0)?98:63, scale=human?1:h('m')?1024:1048576,suffix=human?'G':''
        return ok('Filesystem  '+(h('T')?'Type  ':'')+'Size      Used      Avail     Use%  Mounted on\n/dev/vda1   '+(h('T')?'ext4  ':'')+[100,size,100-size].map(n=>(n*scale+suffix).padEnd(10)).join('')+size+'%   /'+(paths.length?'':'\ntmpfs       '+(h('T')?'tmpfs ':'')+(human?'4G        0         4G        ':'4194304   0         4194304   ')+'0%    /run'))
      }
      case 'du':{
        const table={'/':bad(0)?98:63,'/var':bad(0)?78:43,'/var/log':bad(0)?51:16,'/var/lib':26,'/var/cache':1,[dbLog]:bad(0)?50:15,[dbLog+'/access.log']:15,'/var/log/nginx':1,'/usr':19,'/home':1}
        if(bad(0))table[dbLog+'/access.log.1']=35
        const dirs=a.filter((v,i)=>!v.startsWith('-')&&!['-d','--max-depth'].includes(a[i-1]))
        if(!dirs.length)dirs.push('.')
        const depth=h('s')?0:Number(a.join(' ').match(/(?:-d\s*|--max-depth[= ])(\d+)/)?.[1]??99)
        if(dirs.every(x=>table[path(x)]==null))return null
        if(dirs.some(x=>table[path(x)]==null)){
          let results=[]
          for(let d of dirs){
            const short=['-s',...(h('h')?['-h']:[]),d]
            const row=table[path(d)]==null?await this.originalDu.execute(short,ctx):await this.command('du',short,ctx)
            results.push(row)
          }
          return {stdout:results.map(r=>r.stdout).join(''),stderr:results.map(r=>r.stderr).join(''),exitCode:results.some(r=>r.exitCode)?1:0}
        }
        const out=[]
        for(const d of dirs){
          const root=path(d),pre=root==='/'?'/':root+'/'
          for(let p of Object.keys(table).sort((x,y)=>y.length-x.length)){
            if(p!==root&&(!p.startsWith(pre)||p.slice(pre.length).split('/').length>depth||!h('a')&&p.includes('access.log')))continue
            out.push((h('h')?table[p]+'G':table[p]*(h('m')?1024:1048576))+'\t'+(p===root?d:p))
          }
        }
        return ok(out.join('\n'))
      }
      case 'ls':case 'stat':{
        if(!(h('l')||k==='stat'))break
        if(paths.length>1&&paths.every(p=>p.startsWith(dbLog+'/access.log'))){
          let rows=[]
          for(const f of names(a)){
            let row=await this.command(k,[...a.filter(x=>x.startsWith('-')),f],ctx)
            if(!row) return null
            rows.push(row.stdout)
          }
          if(h('S'))rows.sort((a,b)=>parseInt(b.split(/\s+/)[4])-parseInt(a.split(/\s+/)[4]))
          return ok(rows.join(''))
        }
        if(paths.length>1)break
        let file=target===yaml||target==='/etc/dispatch', orders=target===dbLog||target.startsWith(dbLog+'/access.log')
        if(!file&&!orders||!await this.fs.exists(target))break
        let rows=file?[[bad(2)?'-rw-------':'-rw-r-----','root',bad(2)?'root':'dispatch',412,'May 10','app.yml']]:[['-rw-r-----','ops','adm',15*1073741824,'May 10','access.log'],...bad(0)?[['-rw-r-----','ops','adm',35*1073741824,'May 01','access.log.1']]:[]]
        if(h('S'))rows.sort((x,y)=>y[3]-x[3])
        if(orders&&target===dbLog){
          const children=await this.fs.readdir(target)
          rows=rows.filter(r=>children.includes(r[5]))
          for(const child of children)if(!rows.some(r=>r[5]===child)&&(!child.startsWith('.')||h('a'))){
            const st=await this.fs.stat(dbLog+'/'+child)
            rows.push([st.isDirectory?'drwxr-xr-x':'-rw-r--r--',u,u,st.size,'May 10',child])
          }
        }
        let single=target!==dbLog&&target!=='/etc/dispatch'
        if(single)rows=rows.filter(r=>target.endsWith('/'+r[5]))
        if(k==='stat'&&!single)break
        return ok(rows.map(([mode,user,group,n,t,name])=>k==='stat'?'  File: '+target+'\n  Size: '+n+'\nAccess: ('+(mode==='-rw-------'?'0600':'0640')+'/'+mode+') Uid: '+user+' Gid: '+group:mode+' 1 '+user+' '+group+' '+(h('h')&&n>1000?n/1073741824+'G':n)+' '+t+' 01:00 '+(single?names(a)[0]:name)).join('\n'))
      }
      case 'ip':case 'ifconfig':return ok(['route','r'].includes(first)?'default via 10.0.0.1 dev eth0\n10.0.0.0/24 dev eth0 src 10.0.0.12':'1: lo: <LOOPBACK,UP>\n    inet 127.0.0.1/8\n2: eth0: <UP>\n    inet 10.0.0.12/24')
      case 'ping':return ['127.0.0.1','localhost',this.host,'10.0.0.1'].includes(a.at(-1))?ok('64 bytes from '+a.at(-1)+': icmp_seq=1 ttl=64 time=0.13 ms\n1 packets transmitted, 1 received, 0% packet loss'):err('模拟环境不访问公网，请使用 ping localhost。')
      case 'ss':case 'netstat':case 'lsof':{
        if(k==='lsof'&&a.includes('+L1'))return ok('',1)
        let rows=['LISTEN  0  511  0.0.0.0:80      0.0.0.0:*   nginx','LISTEN  0  128  127.0.0.1:8081  0.0.0.0:*   pay-api']
        let port=a.join(' ').match(/:(\d+)/)?.[1]
        if(port)rows=rows.filter(x=>x.includes(':'+port+' '))
        return ok(['State  Recv-Q Send-Q Local Address  Peer     Process',...rows].join('\n'))
      }
      case 'curl':{
        let url=a.find(x=>/^(https?:\/\/|localhost|127\.0\.0\.1)/.test(x))
        if(!url)return err('curl: 请提供本机 URL，例如 http://localhost')
        let parsed;try{parsed=new URL(url.includes('://')?url:'http://'+url)}catch{return err('curl: invalid URL')}
        if(!['localhost','127.0.0.1'].includes(parsed.hostname))return err('curl: 仅支持模拟主机 localhost 和 127.0.0.1',6)
        if(parsed.port&&parsed.port!=='8081')return err('curl: (7) Failed to connect to port '+parsed.port+': Connection refused',7)
        let gateway=!parsed.port&&parsed.pathname.startsWith('/pay'),status=gateway&&bad(1)?'502 Bad Gateway':(parsed.port?parsed.pathname==='/health':['/pay/health','/','/health'].includes(parsed.pathname))?'200 OK':'404 Not Found'
        let body=status.startsWith('200')?(parsed.pathname==='/'?'Welcome to nginx!':'ready'):status
        return ok((h('i')||h('I')||a.includes('--include')?'HTTP/1.1 '+status+'\nContent-Type: text/plain\n\n':'')+(h('I')?'':body),h('f')&&status[0]!=='2'?22:0)
      }
      case 'nginx':return h('t')||h('T')?ok('nginx: configuration file /etc/nginx/nginx.conf test is successful'+(h('T')?'\n'+await this.bash.readFile('/etc/nginx/nginx.conf'):'')):err('请在决策区执行变更，终端支持 nginx -t 和 nginx -T。')
      case 'systemctl':{
        let op=a.find(x=>!x.startsWith('-')),svc=a.find(x=>/^(dispatch|nginx|pay-api)(\.service)?$/.test(x))?.split('.')[0]
        if(this.id===0){
          if(op==='list-timers'&&(!a[1]||a.includes('logrotate.timer')||a[1].startsWith('-')))return ok('NEXT          LAST          UNIT              ACTIVATES\nMay 11 00:00  May 10 00:00  logrotate.timer   logrotate.service')
          if(op==='list-unit-files'&&a.includes('--type=timer'))return ok('UNIT FILE         STATE    VENDOR PRESET\nlogrotate.timer   enabled  enabled')
          if(a.includes('logrotate.timer')){
            if(op==='cat')return ok('# '+timerFile+'\n'+await this.bash.readFile(timerFile))
            if(op==='status')return ok('● logrotate.timer - Daily rotation of log files\n     Loaded: loaded ('+timerFile+'; enabled; vendor preset: enabled)\n     Active: active (waiting)\n    Trigger: May 11 00:00\n   Triggers: ● logrotate.service')
            if(a.includes('show'))return ok(timerProperties(a))
            if(op==='is-active')return ok('active')
            if(op==='is-enabled')return ok('enabled')
          }
          if(a.includes('logrotate.service')){
            if(op==='cat')return ok('# '+serviceFile+'\n'+await this.bash.readFile(serviceFile))
            if(op==='status')return ok('logrotate.service - Rotate log files\n  Loaded: loaded ('+serviceFile+'; static)\n  Active: inactive (dead)\n  status=0/SUCCESS')
          }
        }
        if(!op||op==='list-units'||op==='--failed')return ok('UNIT                 LOAD    ACTIVE\nnginx.service        loaded  active\npay-api.service      loaded  active\ndispatch.service     loaded  '+(bad(2)?'failed':'active'))
        if(!svc)return err('Unit not found. 试试 systemctl list-units',4)
        let failed=svc==='dispatch'&&bad(2)
        if(op==='status')return ok('● '+svc+'.service\n   Loaded: loaded (enabled)\n   Active: '+(failed?'failed (Result: exit-code)\n   status=1/FAILURE':'active (running)'),failed?3:0)
        if(op==='is-active')return ok(failed?'failed':'active',failed?3:0)
        if(op==='show')return ok(['User='+svc,'Group='+svc,'ActiveState='+(failed?'failed':'active')].filter(x=>!a.includes('-p')||a.includes(x.split('=')[0])).join('\n'))
        if(op==='is-enabled')return ok('enabled')
        return err('服务变更请通过工单的决策区执行。')
      }
      case 'journalctl':{
        let svc=(a.includes('-u')?arg(a,'-u'):a.find(x=>x.startsWith('--unit='))?.slice(7))?.replace(/\.service$/,'')
        if(this.id===0&&svc==='logrotate')return ok('May 01 00:00 logrotate: rotated /var/log/orders/access.log\nMay 10 00:00 systemd: Finished logrotate.service (status=0/SUCCESS)')
        let lines=svc==='dispatch'?['systemd: Starting dispatch.service',bad(2)?'dispatch[402]: open /etc/dispatch/app.yml: permission denied':'dispatch[541]: ready']:svc==='nginx'?(await this.bash.readFile('/var/log/nginx/error.log')).trim().split('\n'):svc?['-- No entries --']:(await this.bash.readFile('/var/log/syslog')).trim().split('\n')
        return ok(lines.slice(-Number(a.includes('-n')?arg(a,'-n'):100)).join('\n'))
      }
      case 'docker':{
        if(first==='ps'||a.join(' ').startsWith('container ls'))return ok('CONTAINER ID   IMAGE         STATUS                   NAMES'+(!bad(3)||h('a')||a.includes('--all')?'\nc08ce423a1dc   report:1.4    '+(bad(3)?'Exited (137) 10s ago     ':'Up 1 hour                ')+'report':''))
        if(!a.some(x=>['report','c08ce423a1dc'].includes(x))&&!['stats','images'].includes(first))return err('docker: 请指定容器名 report。')
        if(first==='logs')return ok(bad(3)?'export rows=2400000 batch=2400000\nloading all rows into memory':'export rows=2400000 batch=10000\ncompleted')
        if(first==='inspect'){
          const data={State:{OOMKilled:bad(3),ExitCode:bad(3)?137:0,Running:!bad(3)},HostConfig:{Memory:536870912}}
          let format=a.includes('-f')?arg(a,'-f'):a.includes('--format')?arg(a,'--format'):null
          return ok(format?format.replace(/{{\s*\.(\w+)\.(\w+)\s*}}/g,(_,x,y)=>String(data[x]?.[y]??'<no value>')):JSON.stringify([data],null,2))
        }
        if(first==='stats')return ok('NAME    CPU %   MEM USAGE / LIMIT\nreport  '+(bad(3)?'0%      0B / 512MiB (stopped)':'24%     184MiB / 512MiB'))
        if(first==='images')return ok('REPOSITORY  TAG\nreport      1.4')
        break
      }
      case 'll':return this.bash.commands.get('ls').execute(['-la',...a],ctx)
      case 'less':case 'more':return this.bash.commands.get('cat').execute(a,ctx)
      case 'clear':return ok()
      case 'sudo':return err('这是练习终端，查询命令可直接运行。服务变更请在决策区执行。')
      case 'man':return Object.hasOwn(recipes,first)?ok(recipes[first]):available.includes(first)?ok('支持 '+first+' 的常用语法。输入 help 查看示例。'):err('No manual entry for '+first)
      case 'history':return ok(this.history.map((x,i)=>String(i+1).padStart(4)+'  '+x).join('\n'))
    }
  }
  complete(text,at){return suggest(this,available,text,at)}
  async execute(s){
    const before=this.cwd
    this.history.push(s);this.calls=[]
    if(/^help(\s|$)/.test(s)){
      let key=s.split(/\s+/)[1]
      this.code=0
      return {...success(key?(Object.hasOwn(recipes,key)?recipes[key]:'输入 man '+key+' 或使用「命令手册」。'):Object.entries(examples).map(([t,v])=>t+'\n  '+v.join('   ')).join('\n')+'\n\n可用命令（部分只支持常用参数）\n'+available.join(' ')),cwd:this.cwd,hits:[]}
    }
    let setup=this.env.SHELLOPTS?.includes('pipefail')?'set -o pipefail\n':''
    const aliases=Object.entries(this.env).filter(([k])=>/^BASH_ALIAS_[A-Za-z0-9_]+$/.test(k)).map(([k,v])=>"alias "+k.slice(11)+"='"+v.replaceAll("'","'\\''")+"'\n").join('')
    let r=await this.bash.exec('shopt -s expand_aliases\n'+aliases+setup+(this.code?'(exit '+this.code+')\n':'')+s,{cwd:this.cwd,env:this.env})
    this.env=r.env;this.cwd=r.env.PWD||before;this.code=r.exitCode
    let hits=await this.evidence(s,r,before)
    // In the follow-up only credit readings from the relevant host sources.
    // Keep these separate from the first incident's repair verification.
    const rotationChecks=this.id===0&&this.fixed&&r.exitCode===0?this.rotationChecks(r.stdout):[]
    let limit=t=>t.length<=18000?t:t.slice(0,10500)+'\n… 终端折叠了中间输出，使用管道可处理完整数据 …\n'+t.slice(-6000)
    let typo=''
    if(this.code===127){
      const cmd=s.split(/\s+/)[0]
      typo=available.find(x=>x.length===cmd.length&&[...x].filter((c,i)=>c!==cmd[i]).length===1)||''
    }
    return {stdout:limit(r.stdout),stderr:limit(r.stderr),exitCode:r.exitCode,cwd:this.cwd,hits,rotationChecks,typo,clear:this.calls.some(c=>c.k==='clear')}
  }
  rotationChecks(out){
    const matches=(op,test)=>this.calls.some(c=>c.k===op&&c.code===0&&test(c.args))
    const readFile=file=>this.calls.some(c=>['cat','head','tail','grep','sed','awk','rg','nl','less','more'].includes(c.k)&&
      c.code===0&&c.args.some(a=>full(c.cwd,a)===file))
    const config=readFile('/etc/logrotate.d/orders')
    const timer=matches('systemctl',a=>a.includes('logrotate.timer')||a.includes('list-timers'))
    const source=readFile(timerFile)||matches('systemctl',a=>a.includes('cat')&&a.includes('logrotate.timer'))
    const history=matches('journalctl',a=>a.some(x=>/^(?:--unit=)?logrotate(?:\.service)?$/.test(x)))||
      matches('systemctl',a=>a.includes('logrotate.service'))
    return [config&&/\bmonthly\b/.test(out)&&/\bnocompress\b/.test(out),
      timer&&/Trigger: May 11 00:00|May 11 00:00.*logrotate\.timer|NextElapseUSecRealtime=May 11 00:00/.test(out),
      history&&out.includes('status=0/SUCCESS'),
      source&&out.includes('OnCalendar=daily')].flatMap((yes,i)=>yes?[i]:[])
  }
  async evidence(s,r,before){
    const out=r.stdout,called=(...ks)=>this.calls.some(c=>ks.includes(c.k))
    const used=(p,...ks)=>this.calls.some(c=>ks.includes(c.k)&&c.args.some(x=>full(c.cwd,x)===p))
    const reads=p=>used(p,'cat','head','tail','grep','rg','awk','cut','sort','sed','nl','egrep','fgrep')||s.includes('<')&&s.includes(p.split('/').at(-1))
    if(this.mission){
      const from=file=>reads(this.home+'/incident/'+file)
      if(this.fixed){
        const verify=from('verify.log')&&out.includes(this.mission.verify[1])
        const probe=this.id===6&&called('kubectl')&&out.split('1/1').length===7
        return verify||probe?['verified']:[]
      }
      return this.mission.evidence.flatMap(([file,_,goal,cmd,reason,needle],i)=>{
        const native=cmd.split(' ')[0]
        const source=from(file)||['kubectl','vmstat','iostat'].includes(native)&&called(native)
        return source&&out.includes(needle)?[i]:[]
      })
    }
    if(this.basic){
      const h=this.home,n=h+'/notes.txt',check=async p=>{try{return await this.bash.readFile(p)}catch{return null}}
      const expected='Learn Linux\nPractice Bash\nReview Linux\n'
      if(this.id===-12)return [this.cwd===h+'/Documents'&&/\bcd\b/.test(s),called('ls')&&out.includes('guide.txt')&&this.cwd===h+'/Documents',reads(h+'/Documents/guide.txt')&&out.includes('Welcome to Linux!')&&this.cwd===h+'/Documents'].flatMap((ok,i)=>ok?[i]:[])
      return await [
        ()=>/\bpwd\b/.test(s)&&out.includes(h),
        ()=>called('ls')&&out.includes('Documents'),
        ()=>this.cwd===h+'/Documents'&&before!==this.cwd,
        ()=>this.cwd===h&&before!==h,
        ()=>used(h+'/lab','mkdir')&&this.fs.exists(h+'/lab'),
        async()=>used(h+'/todo.txt','touch')&&await check(h+'/todo.txt')==='',
        ()=>reads(n)&&out.includes('Practice Bash'),
        async()=>called('cp')&&await check(n)===expected&&await check(h+'/backup.txt')===expected,
        async()=>called('mv')&&await check(n)===null&&await check(h+'/plan.txt')===expected,
        ()=>called('grep','rg')&&out.includes('Learn Linux')&&out.includes('Review Linux')&&!out.includes('Practice Bash'),
        ()=>called('wc')&&s.includes('-l')&&/\b3\b/.test(out)&&s.includes('notes.txt')
      ][-this.id-1]?.()?[0]:[]
    }
    if(this.fixed){
      return [called('df')&&out.includes('63%'),called('curl')&&s.includes('/pay/health')&&/(200 OK|ready)/.test(out),called('systemctl')&&s.includes('dispatch')&&/\bactive\b/.test(out),called('docker')&&out.includes('184MiB'),s.includes('verify.sh')&&out.includes('恢复成功')&&!r.exitCode,s.includes('check-release.sh')&&out.includes('v2 traffic 0%')&&!r.exitCode][this.id]?['verified']:[]
    }
    let result=[]
    switch(this.id){
      case 0:result=[called('df')&&out.includes('98%'),called('du')&&(/\/var\/log(?:\s|$)/.test(out)&&/\/var\/lib(?:\s|$)/.test(out)||this.calls.some(c=>c.k==='du'&&c.cwd==='/var')&&/\slog(?:\s|$)/.test(out)&&/\slib(?:\s|$)/.test(out)),called('ls','stat')&&out.includes('access.log.1')&&/May 01/.test(out)&&/(35G|37580963840)/.test(out)];break
      case 1:result=[(called('journalctl')||reads('/var/log/nginx/error.log'))&&/8080|Connection refused/.test(out),called('ss','netstat','lsof')&&out.includes('8081')&&out.includes('pay-api'),called('curl')&&s.includes('8081/health')&&/200 OK|ready/.test(out)];break
      case 2:result=[called('systemctl')&&out.includes('failed')&&s.includes('dispatch'),called('journalctl')&&out.includes('permission denied'),called('systemctl')&&/User=dispatch/.test(out)&&/Group=dispatch/.test(out),called('ls','stat')&&out.includes('app.yml')&&out.includes('rw-------')];break
      case 3:result=[called('docker')&&out.includes('Exited (137)'),called('docker')&&out.includes('true')&&out.includes('536870912'),called('docker')&&out.includes('batch=2400000')];break
      case 4:result=[reads(this.home+'/backup.sh')&&out.includes('pg_dump')&&out.includes('gzip'),reads(this.home+'/backup.log')&&out.includes('connection failed'),/\bfalse\s*\|/.test(s)&&s.includes('$?')&&/(^|\n)[01]\s*$/.test(out)];break
      case 5:{
        const data=reads(this.home+'/checkout.log')||s.includes('checkout.log')&&called('awk','grep','cat','cut')
        const pair=(v,n)=>new RegExp('(?:^|\\n)\\s*(?:'+n+'\\s+'+v+'|'+v+'[ :\\t]+'+n+')\\s*(?:\\n|$)').test(out)
        result=[data&&/^v[12] \d{3} \d+/m.test(out),data&&pair('v1',9000)&&pair('v2',1000),data&&pair('v1',9)&&pair('v2',110)]
      }
    }
    return result.flatMap((x,i)=>x?[i]:[])
  }
}
export {examples,recipes,available}
