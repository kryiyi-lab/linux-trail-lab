import {readFileSync,writeFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {fileURLToPath} from 'node:url'
const source=readFileSync(new URL('../dist/command-cards.js',import.meta.url),'utf8')
const cards=runInNewContext(source+';commandCards')
const site='https://kryiyi-lab.github.io/linux-trail-lab/'
const groups=[...new Set(cards.map(c=>c.group))]
export function commandGuide(){
  const parts=['# Linux 命令速查 · '+cards.length+' 个值班示例',
    '[在线搜索]('+site+'#handbook/commands) · [按故障找命令]('+site+'#handbook) · [每日一练]('+site+'#handbook/daily)',
    '示例使用 Linux 小径的模拟服务与样本文件。点击「去练习」可打开预填命令的自由终端，按 Enter 才会运行。']
  for(const group of groups){
    const row=cards.filter(c=>c.group===group).map(c=>'[`'+c.id+'`](#'+c.id+')').join(' · ')
    parts.push('**'+group+'**　'+row)
  }
  for(const group of groups){
    parts.push('## '+group)
    for(const c of cards.filter(c=>c.group===group)){
      parts.push('### '+c.id,'**'+c.title+'**　[去练习]('+site+'playground.html#cmd/'+c.id+')',
        '```bash\n'+c.line+'\n```',c.syntax,c.tip)
    }
  }
  return parts.join('\n\n')+'\n'
}
if(fileURLToPath(import.meta.url)===process.argv[1]){
  writeFileSync(new URL('../docs/commands.md',import.meta.url),commandGuide())
}
