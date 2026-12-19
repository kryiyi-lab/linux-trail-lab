import './problems.js'
import {Bash} from './vendor/just-bash.js'
export async function grade(id,code,sample=false){
 const exercise=globalThis.challenges[id]
 const out=[]
 for(const [label,input,expected] of exercise.tests.slice(0,sample?1:undefined)){
   const b=new Bash({executionLimits:{maxLoopIterations:2000,maxCommandCount:3000,maxAwkIterations:20000,maxOutputSize:64000,maxFileSystemBytes:1048576,maxCallDepth:20}})
   let result=await b.exec(code,{stdin:input})
   const actual=result.stdout.replace(/\r?\n$/,'')
   out.push({label,actual:actual.slice(0,500),stderr:result.stderr.slice(0,400),exit:result.exitCode,ok:result.exitCode===0&&actual===expected&&!result.stderr})
 }
 return out
}
if(typeof self!=='undefined')self.onmessage=async({data:d})=>{
 try{postMessage({results:await grade(d.id,d.code,d.sample)})}
 catch(e){postMessage({error:e.message})}
}
