import {Lab,examples} from './engine.js?v=inc101-3'
let lab
self.onmessage=async({data:{op,value}})=>{
  try{
    if(op==='init'){
      lab=await new Lab(value).init()
      postMessage({op,cwd:lab.cwd,user:lab.user,host:lab.host,examples})
    }else if(op==='repair'){
      await lab.repair();postMessage({op})
    }else if(op==='complete'){
      try{postMessage({op,seq:value.seq,...await lab.complete(value.text,value.at)})}
      catch{postMessage({op,seq:value.seq,notice:'补全失败，请检查路径后重试'})}
    }
    else postMessage({op,...await lab.execute(value)})
  }catch(e){postMessage({op:'fault',reason:e.message})}
}
