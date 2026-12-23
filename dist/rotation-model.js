// INC-101: a deliberately small, deterministic training model, not a system
// config parser. Learner text is data only and is never run as shell code.
const RotationModel=(()=>{
  const old='/var/log/orders/access.log {\n    monthly\n    rotate 12\n    nocompress\n    missingok\n    notifempty\n}'
  const example=`/var/log/orders/access.log {
    daily
    maxsize 1G
    rotate 7
    compress
    delaycompress
    missingok
    notifempty
    create 0640 ops adm
    postrotate
        systemctl reload orders.service
    endscript
}`
  const timer='[Timer]\nOnCalendar=\nOnCalendar=hourly\nPersistent=true'
  const lines=text=>text.split('\n').map(x=>x.trim().replace(/\s+/g,' ')).filter(x=>x&&!x.startsWith('#'))
  function checkConfig(text){
    const cfg=lines(text.replace(/access\.log\s*\{/,'access.log {'))
    if(cfg.shift()!=='/var/log/orders/access.log {'||cfg.pop()!=='}')return 'path'
    const script=cfg.indexOf('postrotate')
    if(script<0||!/^((\/usr)?\/bin\/)?systemctl reload orders(\.service)?$/.test(cfg[script+1])||cfg[script+2]!=='endscript')return 'reload'
    cfg.splice(script,3)
    const required=['daily','maxsize 1G','rotate 7','compress','delaycompress','notifempty','create 0640 ops adm']
    const normalized=cfg.map(x=>x.replace(/^maxsize (1024M|1G)$/i,'maxsize 1G').replace(/^create 640 /,'create 0640 '))
    for(const rule of required)if(!normalized.includes(rule))return rule
    if(normalized.some(x=>!required.includes(x)&&x!=='missingok')||new Set(normalized).size!==normalized.length)return 'extra'
    return ''
  }
  function interval(text){
    const cfg=lines(text).map(x=>x.replace(/\s*=\s*/,'='))
    if(cfg.shift()!=='[Timer]'||!cfg.includes('Persistent=true'))return 0
    const schedules=cfg.filter(x=>x.startsWith('OnCalendar='))
    if(schedules.length!==2||schedules[0]!=='OnCalendar='||cfg.length!==3)return 0
    return {'OnCalendar=hourly':1,'OnCalendar=daily':24}[schedules[1]]||0
  }
  // MiB. 48 GiB non-log usage + a 15 GiB active file. Start just after
  // midnight. Compression ratio and fixed hourly traffic are scenario inputs.
  function simulate(hours){
    if(![1,24].includes(hours))throw Error('invalid interval')
    let active=15*1024,archives=[],last=0,peak=0,rotations=0
    const events=[]
    for(let hour=1;hour<=24;hour++){
      active+=600
      peak=Math.max(peak,active)
      if(hour%hours===0&&(active>1024||hour-last>=24)){
        archives=[active,...archives.map((size,i)=>i===0?size/4:size)].slice(0,7)
        active=0;last=hour;rotations++
      }
      events.push({hour,active,total:48*1024+active+archives.reduce((a,b)=>a+b,0),rotated:last===hour})
    }
    return {events,archives,peak,rotations,active}
  }
  function alerts(threshold,minutes,usage,failedFor){
    return {disk:usage>threshold?'FIRING':'OK',
      unit:failedFor===null?'OK':failedFor>=minutes?'FIRING':'PENDING'}
  }
  function rules(threshold,minutes){
    return `groups:
  - name: orders-storage
    rules:
      - alert: RootDiskHigh
        expr: 100 * (1 - node_filesystem_avail_bytes{mountpoint="/"} / node_filesystem_size_bytes{mountpoint="/"}) > ${threshold}
        labels:
          severity: critical
      - alert: LogrotateFailed
        expr: node_systemd_unit_state{name="logrotate.service",state="failed"} == 1
        for: ${minutes}m
        labels:
          severity: warning`
  }
  return {old,example,timer,checkConfig,interval,simulate,alerts,rules}
})()
