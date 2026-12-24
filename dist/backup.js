// Only course data is portable. Never read the sandbox database or run a draft.
const Backup=(()=>{
  const format='linux-trail-progress-v1'
  const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
  const uint=x=>Number.isSafeInteger(x)&&x>=0
  const bool=x=>typeof x==='boolean'
  const text=x=>typeof x==='string'
  const arrayOf=(ok,max)=>x=>Array.isArray(x)&&x.length<=max&&x.every(ok)
  const unique=(ok,max)=>x=>arrayOf(ok,max)(x)&&new Set(x).size===x.length
  const index=x=>uint(x)&&x<cases.length
  const numbered=(count,validate)=>entries=>object(entries)&&Object.entries(entries).every(([n,item])=>
    /^(0|[1-9]\d*)$/.test(n)&&Number(n)<count&&validate(item,Number(n)))
  const fields=(rules,required=[])=>x=>object(x)&&required.every(k=>Object.hasOwn(x,k))&&
    Object.keys(x).every(k=>Object.hasOwn(rules,k)&&rules[k](x[k]))
  const evidence=fields({label:text,cmd:text,text},['label','cmd','text'])
  const history=fields({date:uint,elapsed:uint,started:uint,hints:uint,mistakes:uint,solo:bool,mastered:bool,evidence:arrayOf(evidence,10)},['date','hints','mistakes','evidence'])
  const checkpoint=fields({
    trace:unique(uint,10),evidence:arrayOf(evidence,10),hints:uint,mistakes:uint,started:uint,
    solo:bool,exam:bool,gatePassed:bool,repaired:bool
  },['trace','evidence','hints','mistakes','started','solo','exam','gatePassed','repaired'])
  const proof=fields({index:n=>uint(n)&&n<4,cmd:x=>text(x)&&x.length<=500,text:x=>text(x)&&x.length<=900},['index','cmd','text'])
  const rotation=fields({
    exam:bool,solo:bool,hints:uint,mistakes:uint,proof:arrayOf(proof,4),simulated:bool,
    step:n=>uint(n)&&n<=4,passed:n=>uint(n)&&n<=5,seen:n=>uint(n)&&n<=15,
    config:x=>text(x)&&x.length<=3000,timer:x=>text(x)&&x.length<=500,
    threshold:n=>[80,90,99].includes(n),minutes:n=>[0,2,5].includes(n),
    drill:n=>uint(n)&&n<=3,notes:x=>arrayOf(v=>text(v)&&v.length<=1000,3)(x)&&x.length===3,
    done:bool
  },['step','passed','seen','config','timer','threshold','minutes','drill','notes','done'])
  const progress=fields({rotation,checkpoint,history:arrayOf(history,5),passed:bool,independent:bool,streak:n=>uint(n)&&n<=3,due:uint,
    answer:text,rubric:x=>arrayOf(bool,4)(x)&&x.length===4,retry:x=>['现场判断','处置决策'].includes(x)})
  const script=fields({passed:bool,independent:bool,best:text,draft:text,help:bool,attempts:uint})
  function pin(key){
    return text(key)&&(commandCards.some(c=>key==='commands/'+c.id)||
      cases.some((_,i)=>key==='cases/'+(i+1)||key==='interview/'+(i+1)))
  }
  const study=fields({
    pins:unique(pin,200),review:unique(index,100),known:unique(index,100),miss:unique(index,100),
    days:numbered(100000,n=>uint(n)&&n<3)
  },['pins','review','known','miss','days'])
  function plan(values,i){
    const d=drills[i]
    return Array.isArray(values)&&values.length===d.knobs.length&&
      values.every((v,j)=>{
        const [,min,max,step]=d.knobs[j]
        return uint(v)&&min<=v&&v<=max&&(v-min)%step===0
      })&&!assessDrill(i,values).reason
  }
  function parse(input){
    const data=JSON.parse(input)
    const ops=fields({
      current:index,study,plans:numbered(drills.length,plan),
      code:numbered(challenges.length,x=>script(x)&&(!x.passed||text(x.best))),
      ...Object.fromEntries(cases.map((_,i)=>[i,progress]))
    })
    const valid=fields({format:x=>x===format,created:uint,ops,lessons:unique(n=>uint(n)&&n<12,12),
      lesson:n=>uint(n)&&n<12},['format','created','ops','lessons','lesson'])
    if(!valid(data))throw Error('无效的学习备份')
    return data
  }
  function snapshot(){
    return {...LearningStore.snapshot(LearningStore.current),ops:saved}
  }
  function write(storage,data){
    const entries=[['linuxPath',JSON.stringify(data.lessons)],['linuxIdx',String(data.lesson)],['opsTrail',JSON.stringify(data.ops)]]
    const previous=entries.map(([key])=>[key,storage.getItem(key)])
    let n=0
    try{
      for(const [k,v] of entries){storage.setItem(k,v);n++}
    }catch(e){
      for(const [k,v] of previous.slice(0,n).reverse()){
        if(v==null)storage.removeItem(k)
        else storage.setItem(k,v)
      }
      throw e
    }
  }
  function description(data){
    const s=data.ops
    return '基础课 '+data.lessons.length+' 关，工单 '+cases.filter((_,i)=>s[i]?.passed).length+
      ' 张，脚本 '+Object.values(s.code||{}).filter(x=>x.passed).length+' 题，收藏 '+(s.study?.pins.length||0)+' 项'
  }
  function exportFile(){
    try{
      const json=JSON.stringify(snapshot(),null,2)
      parse(json)
      textFile('Linux小径-学习备份-'+Date.now()+'.json',json)
    }catch{$('fgImportStatus').textContent='无法读取完整的本机记录，请先导出 Markdown 复盘。'}
  }
  function mount(){
    $('fgBackup').onclick=exportFile
    const file=$('fgFile'),modal=$('fgConfirm')
    $('fgRestore').onclick=()=>{file.value='';file.click()}
    file.onchange=async()=>{
      const item=file.files[0],status=$('fgImportStatus')
      if(!item)return
      status.textContent=''
      if(item.size>10*1024*1024){status.textContent='备份文件超过 10 MiB，未更改记录。';return}
      try{
        const data=parse(await item.text())
        $('fgCurrent').textContent=description(snapshot())
        $('fgIncoming').textContent=description(data)
        $('fgDate').textContent=new Date(data.created).toLocaleString('zh-CN')
        $('fgKeep').onclick=exportFile
        $('fgReplace').onclick=async()=>{
          try{
            if(LearningStore.member){
              if(!LearningStore.flush||!await LearningStore.flush()){
                modal.close()
                status.textContent='请先在账号面板处理未同步的修改。'
                return
              }
              LearningStore.store({...LearningStore.member,payload:data,dirty:true})
              await LearningStore.flush()
            }
            else write(LearningStore.guest,data)
            window.history.replaceState(null,'',location.pathname+'#stats')
            location.reload()
          }catch{modal.close();status.textContent='无法写入备份，请检查浏览器的存储空间和权限。'}
        }
        modal.showModal()
      }catch{status.textContent='无法读取这份学习备份，请选择本站导出的 JSON 文件。原有记录未更改。'}
    }
  }
  return {parse,write,snapshot,mount}
})()
