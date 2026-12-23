// Deterministic, simplified capacity-planning exercises. No production traffic.
const drills=[
 {
  name:'抢购高峰',headline:'多开几台机器，能救支付吗？',target:'入口每秒 1,200 笔订单，每笔都要支付。至少保留 5% 的额外调用预算消化瞬时失败。下游最多承受 1,400 次调用/秒，每个应用副本安全处理 240 笔订单/秒，成本最多允许 6 个副本。',
  knobs:[['应用副本',2,10,1,4,' 个'],['额外支付调用比例',0,100,5,50,'%']],
  model:([n,r])=>[
    ['应用请求',1200,n*240,' 笔/s'],['支付调用',Math.round(1200*(1+r/100)),1400,' 次/s'],['副本成本',n,6,' 个']
  ],
  gate:([n,r])=>r<5?'保留至少 5% 的重试预算。演练假定每次重试都有幂等保护。':'',
  formula:'应用容量 = 副本 × 240。下游峰值按预算全部用完估算，等于 1,200 ×（1 + 额外比例）。只增加应用副本不会降低支付压力。',
  lesson:'试着保留 5 个副本，再把额外调用从 15% 提到 20%。下游会从 1,380 跳到 1,440 次/秒，超过上限。真实重试还要限定可重试错误、退避和总时限。',ref:18
 },
 {
  name:'短信追赶',headline:'五分钟内清掉 36,000 条积压',target:'每秒新增 300 条消息。6 个分区均匀分配，每个有效消费者上限 90 条/秒。下游最多承接 500 条/秒。选择消费者数量和全组限速，既要在 300 秒内清完，又不能过载。',
  knobs:[['消费者数量',1,10,1,3,' 个'],['全组限速',250,650,10,350,' 条/s']],
  model:([n,limit])=>{
    let send=Math.min(6,n)*90
    let rate=Math.min(send,limit)
    return [['下游发送',rate,500,' 条/s'],['清空时间',rate>300?Math.ceil(36000/(rate-300)):Infinity,300,' 秒'],['消费者数量',n,6,' 个']]
  },
  gate:()=>'',formula:'有效吞吐 = min(消费者数，分区数) × 90，再取全组限速的较小值。追赶时间 = 36,000 ÷（有效吞吐 − 300），向上取整。预算不允许配置空闲消费者。',
  lesson:'5 个消费者、450 条/秒的限速就能在 240 秒清空。这里假定各分区均衡。单个热点分区仍需单独分析。',ref:12
 },
 {
  name:'隐私优先',headline:'私有请求必须绕开共享缓存',target:'已有 700 RPS 的公共回源，另有 360 RPS 的私有请求需要旁路共享缓存。私有请求必须全部旁路。每台源站安全容量 200 RPS，最多开 5 台。非核心公共请求最多可降级 20%。',
  knobs:[['源站副本',3,8,1,4,' 个'],['私有请求旁路',0,100,10,50,'%'],['公共请求降级',0,35,5,0,'%']],
  model:([n,p,d])=>[['回源峰值',Math.round(700*(1-d/100)+360*p/100),n*200,' RPS'],['副本成本',n,5,' 个'],['公共请求降级',d,20,'%']],
  gate:([n,p])=>p!==100?'隐私边界尚未满足。必须先让全部私有请求绕开共享缓存，再解决容量。':'',
  formula:'回源峰值 = 700 ×（1 − 公共降级比例）+ 360 × 私有旁路比例。RPS 表示每秒请求数。任何未旁路的私有请求都会阻止通过。',
  lesson:'满额 5 台时至少要减少 60 RPS 的公共回源。按每档 5% 计算，降级 10% 可把峰值压到 990。真实发布还应预留冗余并演练一台故障。',ref:19
 }]
function assessDrill(index,values){
 const config=drills[index],metrics=config.model(values)
 const reason=config.gate(values)||metrics.filter(([,v,max])=>v>max).map(([name])=>name+'超出限制').join('，')
 return {reason,metrics}
}
let drillId=0
function simulate(index=0){
 drillId=index
 const d=drills[index]
 saved.plans??={}
 const el=$('sim')
 el.innerHTML=`<div class="simtabs">${drills.map((item,i)=>`<button class="${i===index?'active':''}" onclick="simulate(${i})">${saved.plans[i]?'✓ ':''}${item.name}</button>`).join('')}</div>
 <section><small>CAPACITY　/　0${index+1}</small><h2>${d.headline}</h2><p>${d.target}</p>
 <div class="simboard">
 <div><h3>调整方案</h3><div id=knobs></div><p class=note>${d.formula}</p></div>
 <div class=monitor><h3>预测负载 / 上限</h3><div id=gauges></div><p id=constraint aria-live=polite></p></div></div>
 <div class="row endtools"><button id=approve class=primary>检验并记录方案</button><button onclick="simulate(${index})">还原现场</button><button onclick="goCase(${d.ref})">关联工单</button></div>
 <div id=explainPlan role=status></div>
 <p class=note>采用固定速率的简化模型，预测值仅用于理解约束。线上容量需要压测、冗余和回滚预案。</p></section>`
 d.knobs.forEach(([name,min,max,step,value,unit],i)=>{
   const label=document.createElement('label')
   label.innerHTML=`<span class=row>${name}<b></b></span><input aria-label="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">`
   if(saved.plans[index])label.querySelector('input').value=saved.plans[index][i]
   $('knobs').append(label)
 })
 const inputs=[...$('knobs').querySelectorAll('input')]
 const read=()=>inputs.map(el=>Number(el.value))
 function change(){
   const values=read(),{reason,metrics}=assessDrill(index,values)
   inputs.forEach((el,i)=>el.parentElement.querySelector('b').textContent=values[i]+d.knobs[i][5])
   $('gauges').innerHTML=metrics.map(([name,v,max,u])=>`<div class=gauge><div class=row><span>${name}</span><strong>${Number.isFinite(v)?v:'无法清空'} / ${max}${u}</strong></div><div class=track><div style="width:${Math.min(100,100*v/max)}%;background:${v>max?'#ff916f':'#87dbb4'}"></div></div></div>`).join('')
   $('constraint').textContent=reason||'✓ 所有演练约束均满足。'
   $('constraint').className=reason?'blocked':''
   $('explainPlan').textContent=''
 }
 inputs.forEach(el=>el.oninput=change);change()
 $('approve').onclick=()=>{
   const values=read(),{reason}=assessDrill(index,values)
   if(reason){$('explainPlan').textContent='方案未通过。'+reason;return}
   saved.plans[index]=values;persist()
   el.querySelector('.simtabs .active').textContent='✓ '+d.name
   $('explainPlan').textContent='✓ 已记录。'+d.lesson
 }
}
