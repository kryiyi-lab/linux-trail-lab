import {Lab,available,examples} from './engine.js'
import {suggest} from './completion.js'

const os='Ubuntu 24.04 LTS', kernel='6.6.87.2-microsoft-standard-WSL2'
const commands=[...new Set([...available,'nano','vim','vi','neofetch','fastfetch','lsb_release','history','reset','help'])].sort()
const flags={
  ls:['-a','-l','-la','-lah','-lh','-ltr','-F','-R','-S','-t','-1','--help'],
  grep:['-i','-in','-n','-v','-E','-F','-c','-r','-w','--help'],
  find:['-name','-iname','-type','-maxdepth','-mindepth','-size','-print'],
  du:['-a','-h','-s','-sh','--max-depth=1','--help'],
  df:['-h','-i','-Th','--human-readable','--help'],
  head:['-n','-c','--help'],tail:['-n','-c','--help'],
  wc:['-l','-w','-c'],sort:['-n','-r','-nr','-h','-hr','-u','--help'],
  uname:['-a','-m','-n','-r'],help:['-a'],lsb_release:['-a','-rs','-ds']
}
export const home='/home/student'
const ok=(s='')=>({stdout:s?s+'\n':'',stderr:'',exitCode:0})
const fail=s=>({stdout:'',stderr:s+'\n',exitCode:1})
export const handbook={
  '自由终端':['ls -lah','pwd','cd ~/projects','cd -','history','uname -a','neofetch','help'],
  '文本与脚本':['cat ~/projects/access.log','grep " 503 " ~/projects/access.log', "awk '{print $3}' ~/projects/access.log | sort | uniq -c",'bash ~/scripts/status.sh','nano ~/scripts/status.sh','vim ~/notes.txt'],
  ...examples
}
const extraHelp={
  nano:'nano 文件名   编辑文本，Ctrl+O 保存，Ctrl+X 退出。',
  vim:'vim 文件名    基础模拟。i 插入，Esc 返回普通模式，:w 保存，:q 退出，:wq 保存退出。',
  neofetch:'neofetch      查看模拟系统信息。',
  history:'history       查看本标签的命令。Ctrl+R 搜索历史记录。',
  exit:'exit          关闭当前 Shell 标签，最后一个标签会重启。'
}
const profile={
  '/etc/os-release':'PRETTY_NAME="Ubuntu 24.04 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nVERSION="24.04 LTS (Noble Numbat)"\nID=ubuntu\nVERSION_CODENAME=noble\n',
  '/etc/issue':os+' \\n \\l\n',
  '/proc/version':'Linux version '+kernel+' (simulated)\n',
  '/etc/wsl.conf':'[boot]\nsystemd=true\n',
  [home+'/projects/access.log']:'09:10 GET 200 /orders\n09:11 POST 503 /pay\n09:12 GET 200 /health\n09:13 POST 503 /pay\n09:14 POST 201 /orders\n',
  [home+'/scripts/status.sh']:'#!/bin/bash\n# 按 HTTP 状态码统计请求数\nawk \'{print $3}\' "$HOME/projects/access.log" | sort | uniq -c\n',
  [home+'/notes.txt']:'Linux Trail Lab · 自由终端\n\nls ~/projects\nbash ~/scripts/status.sh\nnano ~/notes.txt\n'
}

export class Sandbox extends Lab{
  constructor(fs){
    super(-13,{fs,host:'linux-trail'})
    Object.assign(this.env,{WSL_DISTRO_NAME:'Ubuntu-24.04',WSL_INTEROP:'/run/WSL/simulated',TERM_PROGRAM:'Linux Trail Lab'})
    this.bash.registerCommand({name:'lsb_release',execute:async args=>ok(args.includes('-rs')?'24.04':args.includes('-ds')?os:'Distributor ID:\tUbuntu\nDescription:\t'+os+'\nRelease:\t24.04\nCodename:\tnoble')})
  }
  async boot(){
    await this.init()
    for(const folder of [home+'/Desktop','/mnt/c/Users/student','/mnt/c/Users/student/Documents'])await this.fs.mkdir(folder,{recursive:true})
    for(const [path,data] of Object.entries(profile))await this.fs.writeFile(path,data)
    await this.fs.chmod(home+'/scripts/status.sh',0o755)
    return this
  }
  async command(k,args,ctx){
    if(k==='uname'){
      const flags=args.join('')
      if(flags.includes('a'))return ok('Linux linux-trail '+kernel+' #1 SMP x86_64 GNU/Linux')
      if(flags.includes('r'))return ok(kernel)
      if(flags.includes('n'))return ok(this.host)
    }
    if(k==='hostnamectl')return ok('Static hostname: linux-trail\nVirtualization: wsl (simulated)\nOperating System: '+os+'\nKernel: Linux '+kernel+'\nArchitecture: x86-64')
    if(k==='sudo')return fail('sudo: 模拟环境不提供权限提升。请直接执行练习命令。')
    if(k==='kubectl')return fail('kubectl: 自由终端未连接集群。可在值班实战第 7 题练习 Pod 排障。')
    if(k==='systemctl' && args.some(s=>['start','restart','stop','reload','enable','disable'].includes(s)))return fail('systemctl: 这里只提供只读的服务快照，试试 systemctl status nginx。')
    if(k==='man' && Object.hasOwn(extraHelp,args[0]))return ok(extraHelp[args[0]])
    const result=await super.command(k,args,ctx)
    if(result==null&&k==='ls'&&args.some(s=>/^-[^-]*l/.test(s))){
      const listing=await this.originalLs.execute(args,ctx)
      listing.stdout=await showModes(this.fs,ctx.cwd,args,listing.stdout)
      return listing
    }
    return result
  }
  complete(text,at){return suggest(this,commands,text,at,flags)}
  async evidence(){return []}
  async execute(s){
    const cmd=s.trim()
    if(cmd==='help'||cmd==='help -a'||(cmd.startsWith('help ')&&Object.hasOwn(extraHelp,cmd.slice(5)))){
      this.history.push(s)
      this.code=0
      const text=cmd==='help -a'?commands.join('  '):cmd==='help'?
        ['Linux Trail Lab  ·  自由终端','在浏览器中运行，系统服务和网络使用模拟数据。家目录在本机保存。','',
         'Tab 补全   ↑ ↓ 历史   Ctrl+R 搜索   Ctrl+C 中断   Ctrl+L 清屏',
         'help -a 列出命令   man ls 查看用法   nano 文件   vim 文件   exit 退出','',
         ...Object.entries(handbook).map(([key,v])=>key+'\n  '+v.slice(0,4).join('    '))].join('\n'):extraHelp[cmd.slice(5)]
      return {...ok(text),cwd:this.cwd}
    }
    const r=await super.execute(s)
    this.history=this.history.slice(-300)
    return r
  }
}

// just-bash 3.6 hard-codes 0644 and 0755 for long listings. Preserve its
// ordering and formatting, but show the same virtual modes as chmod and stat.
async function showModes(fs,cwd,args,output){
  const paths=args.filter(a=>!a.startsWith('-'))
  const classify=args.some(a=>/^-[^-]*F/.test(a))
  let directory=cwd
  if(paths.length===1&&!args.some(a=>/^-[^-]*d/.test(a))){
    const path=fs.resolvePath(cwd,paths[0])
    try{if((await fs.stat(path)).isDirectory)directory=path}catch{}
  }
  const rows=output.split('\n')
  for(const [i,row] of rows.entries()){
    if(row.endsWith(':')&&rows[i+1]?.startsWith('total '))directory=fs.resolvePath(cwd,row.slice(0,-1))
    const match=row.match(/^[d-][rwx-]{9} 1 user user +\S+ +\S+ +\d+ +\d+:\d+ (.*)$/)
    if(!match)continue
    const name=classify?match[1].replace(/[\/*@]$/,''):match[1]
    try{
      const st=await fs.lstat(fs.resolvePath(directory,name))
      const mode=Array.from('rwxrwxrwx',(c,j)=>st.mode&(0o400>>j)?c:'-').join('')
      rows[i]=(st.isSymbolicLink?'l':st.isDirectory?'d':'-')+mode+row.slice(10)
    }catch{} // Keep the original line if the file disappeared.
  }
  return rows.join('\n')
}

// Persist only the student's home. Do not follow symlinks into other trees.
export async function snapshot(fs){
  const files=[]
  for(const path of fs.getAllPaths()){
    if(!path.startsWith(home+'/'))continue
    const st=await fs.lstat(path)
    const entry={path,mode:st.mode,mtime:st.mtime}
    if(st.isSymbolicLink)entry.link=await fs.readlink(path)
    else if(st.isFile)entry.bytes=await fs.readFileBuffer(path)
    files.push(entry)
  }
  return files
}
export async function restore(fs,files){
  if(!files)return
  await fs.rm(home,{recursive:true,force:true})
  await fs.mkdir(home,{recursive:true})
  for(const entry of files){
    const {path,mode,bytes,link,mtime}=entry
    if(!path.startsWith(home+'/')||fs.resolvePath('/',path)!==path)throw Error('无效的文件路径')
    if(link!=null)continue
    if(bytes)await fs.writeFile(path,bytes)
    else await fs.mkdir(path,{recursive:true})
    await fs.chmod(path,mode)
    if(mtime)await fs.utimes(path,mtime,mtime)
  }
  for(const {link,path} of files)if(link!=null)await fs.symlink(link,path)
}

export function editorPath(lab,arg){
  let file=arg.trim()
  if(!file)throw Error('请指定文件名，例如 nano notes.txt')
  if(/^"[^"]*"$|^'[^']*'$/.test(file))file=file.slice(1,-1)
  else if(/(^|[^\\])\s/.test(file))throw Error('一次只能编辑一个文件，带空格的路径请加引号。')
  file=file.replace(/\\(.)/g,'$1').replace(/^(~|\$HOME)(?=\/|$)/,home)
  return lab.fs.resolvePath(lab.cwd,file)
}
export async function readText(fs,path){
  if(!await fs.exists(path))return null
  if(!(await fs.stat(path)).isFile)throw Error('只能编辑普通文件')
  const bytes=await fs.readFileBuffer(path)
  if(bytes.length>256*1024||bytes.includes(0))throw Error('仅可编辑不超过 256 KiB 的文本文件')
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes)
}
