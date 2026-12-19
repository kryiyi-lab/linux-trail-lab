// One mental model per incident. Interview answers remain the learner's own.
const primers=[
 ['容量与文件节点','文件系统既要有空间装内容，也要有 inode 存放文件信息。海量小文件可能让 inode 先耗尽。df 查分区，du 查目录，两种视角要一起用。'],
 ['反向代理与上游','网关接收用户请求，再交给后端。后端就是它的上游。用户可以连到网关，网关和后端之间仍可能出问题。'],
 ['服务与进程','systemd 管理服务的启动方式、运行身份和退出状态。开机时尝试启动，与此刻进程是否健康，是两件事。'],
 ['容器内存上限','容器共享宿主机内核，却有自己的资源配额。OOM 表示内存用尽。先看退出记录，再区分宿主机压力和容器限制。'],
 ['退出码与管道','退出码 0 通常表示这条命令成功。管道把输出送给下一条命令。流水线如果仅关注最后一个返回值，就可能错过前面某步失败。'],
 ['灰度发布','先让少数请求使用新版本，观察对照组和实验组，再决定是否扩大流量。分组失败率要用各自的请求数作分母。'],
 ['Pod 与两种探针','Pod 是 Kubernetes 调度的基本单位。存活探针看服务是否需要重启，就绪探针看能否接收流量。就像店铺开了灯，可能还没开始营业。'],
 ['负载与等待','Linux 平均负载会计入排队运行和不可中断等待的任务。CPU 利用率低、队列却长时，要关注正在等磁盘的进程。'],
 ['权威解析与 TTL','权威服务器维护记录，递归解析器可以把答案暂存一阵。TTL 是允许缓存的时间，单位为秒。检查时要知道观察的是哪一层。'],
 ['签发与生效','TLS 证书用于证明服务身份。签发系统产出新证书后，节点还要拿到完整证书链并加载。用户实际看到的是当前连接节点提供的版本。'],
 ['执行计划与索引','执行计划解释数据库如何得到结果。顺序扫描像逐页查书，索引像目录。索引能提高一些读取效率，也要付出写入与存储开销。'],
 ['过期与淘汰','过期是键的有效期结束，淘汰是为了释放受限空间而移走键。缓存未命中后重新查数据库叫回源。高峰期要盯住未命中量。'],
 ['分区与消费位点','分区是有序的消息序列。消费位点标记处理进度。Lag 是尚未追上的偏移量差值，本题简化为待消费条数。按分区分析才看得见热点。'],
 ['SLI、SLO 与错误预算','SLI 是实际测到的指标，SLO 是一段时间内的目标。若目标成功率为 99.9%，允许失败的比例就是 0.1%。消耗速度衡量当前失败率是允许比例的几倍。'],
 ['认证与授权','认证回答“你是谁”，授权回答“这个身份能否对这份资源做这件事”。回归测试要同时覆盖应该放行和必须拒绝的请求。'],
 ['字段白名单','只让经过评审的必要字段进入日志，新增字段默认不记录。trace_id 可以串联一次请求的多个服务，仍需限制访问范围与保存时间。'],
 ['Cookie 的三个属性','Secure 要求通过安全连接发送。HttpOnly 限制网页脚本读取。SameSite 决定跨站场景中的发送行为。三个属性各自处理不同的风险。'],
 ['限流与退避','配额控制一段时间内的请求量。429 表示请求过多。客户端可以按 Retry-After 等待再试，避免所有调用方在同一时刻一起重试。'],
 ['幂等与调用预算','同一笔业务反复提交仍只产生一次预期效果，叫幂等。调用方超时后，服务端可能已经完成操作。重试时还得考虑下游容量和整个请求的截止时间。'],
 ['共享缓存与数据边界','CDN 会在靠近用户的地方缓存内容。可共享的目录页和私有账户页有不同要求。no-store 要求不得存储响应，已有对象仍需单独清理。']
]
function concept(i){
  const node=$('concept')
  node.open=false
  node.firstElementChild.textContent='关键概念 · '+primers[i][0]
  node.lastElementChild.textContent=primers[i][1]
}
function interview(i){
  const node=document.createElement('div')
  node.className='oral'
  node.innerHTML='<div class=row><b>60 秒值班交接</b><button>开始计时</button></div><p>先口述，再对照下面四项自评。可以把口述要点和面试回答一起记在上方。</p><div class="rubric"></div><p class="note"></p>'
  $('review').append(node)
  const timer=node.querySelector('button'),note=node.querySelector('.note')
  const points=['影响范围与数据口径','关键证据与排除项','止损动作与回退条件','验收指标与后续负责人']
  const entry=saved[i]
  entry.rubric??=[false,false,false,false]
  function refresh(){
    const missing=points.filter((_,n)=>!entry.rubric[n])
    note.textContent=missing.length?'可以再补充　'+missing.join('、'):'四项已自评。再练一次，尝试用一句话说明你还无法确认的事实。'
  }
  points.forEach((p,n)=>{
    let label=document.createElement('label')
    label.innerHTML='<input type=checkbox> '+p
    let input=label.firstChild;input.checked=!!entry.rubric[n]
    input.onchange=()=>{entry.rubric[n]=input.checked;refresh();persist()}
    node.querySelector('.rubric').append(label)
  })
  refresh()
  let ticker
  timer.onclick=()=>{
    if(ticker){clearInterval(ticker);ticker=null;timer.textContent='重新计时';return}
    const end=Date.now()+60000
    timer.textContent='60 秒 · 停止'
    ticker=setInterval(()=>{
      const sec=Math.ceil((end-Date.now())/1000)
      if(sec<=0||!timer.isConnected){clearInterval(ticker);ticker=null;timer.textContent='时间到 · 再练一次'}
      else timer.textContent=sec+' 秒 · 停止'
    },250)
  }
}
