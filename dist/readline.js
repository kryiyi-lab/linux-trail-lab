// xterm renders the PTY. The shell line is kept separately so Tab, history and
// clipboard paste can update the draft without executing it.
const csi='\x1b['
const up=n=>n>0?csi+n+'A':''
export function clean(s){
  return s.replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g,'')
}
export function shortPath(cwd){
  return cwd.replace(/^\/home\/student(?=\/|$)/,'~')
}
function width(c){
  const n=c.codePointAt(0)
  if(/\p{Mark}/u.test(c))return 0
  return n>=0x1100&&(/[\u1100-\u115f\u2329\u232a\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe6f\uff01-\uff60\uffe0-\uffe6]/u.test(c)||n>=0x20000)?2:1
}
export function prompt(cwd,cols){
  let path=clean(shortPath(cwd)).replace(/\s/g,' ')
  const user=cols>=39?'student@linux-trail':'student'
  if(path.length>Math.max(6,cols/3))path='…'+path.slice(-Math.max(5,Math.floor(cols/4)))
  return '\x1b[1;32m'+user+'\x1b[0m:\x1b[1;34m'+path+'\x1b[0m$ '
}
export class Line {
  constructor(term){
    this.term=term
    this.cwd='/home/student'
    this.text=''
    this.at=0
    this.history=[]
    this.position=0
    this.draft=''
    this.row=0
  }
  eraseSequence(){
    return '\r'+up(this.row)+csi+'J'
  }
  erase(){
    this.term.write(this.eraseSequence())
    this.row=0
  }
  redraw(clear=false){
    const t=this.term,p=prompt(this.cwd,t.cols)
    let col=0,row=0,i=0,cursor
    const next=c=>{
      const w=width(c)
      if(c==='\n'){col=2;row++}
      else{
        if(col+w>t.cols){row++;col=0}
        col+=w
        if(col===t.cols){row++;col=0}
      }
    }
    for(const c of p.replace(/\x1b\[[0-9;]*m/g,''))next(c)
    for(const c of this.text){
      if(i===this.at)cursor={row,col}
      next(c)
      i+=c.length
    }
    cursor??={row,col}
    // xterm can paint between writes. Send erasure, text and cursor together.
    const reset=clear?csi+'2J'+csi+'H'+csi+'3J':this.eraseSequence()
    let display=reset+p+this.text.replaceAll('\n','\r\n> ')
    if(col===0)display+='\r\n'
    t.write(display+'\r'+up(row-cursor.row)+(cursor.col?csi+cursor.col+'C':''))
    this.row=cursor.row
    // A forced scroll invalidates the viewport even at the bottom.
    const {viewportY,baseY}=t.buffer.active
    if(viewportY<baseY)t.scrollToBottom()
  }
  set(text,at=text.length){
    this.text=text
    this.at=at
    this.redraw()
  }
  insert(value){
    value=clean(value.replace(/\r\n?/g,'\n')).replaceAll('\t','    ')
    this.set(this.text.slice(0,this.at)+value+this.text.slice(this.at),this.at+value.length)
  }
  finish(cancel=false){
    const text=this.text
    this.term.writeln(this.eraseSequence()+prompt(this.cwd,this.term.cols)+text.replaceAll('\n','\r\n> ')+(cancel?'^C':''))
    if(!cancel&&text.trim()){
      this.history.push(text)
      if(this.history.length>300)this.history.shift()
    }
    this.row=0
    this.text=this.draft=''
    this.at=0
    this.position=this.history.length
    return text
  }
  recall(delta){
    if(this.position===this.history.length)this.draft=this.text
    this.position=Math.max(0,Math.min(this.history.length,this.position+delta))
    this.set(this.history[this.position]??this.draft)
  }
  key(key){
    const left=this.text.slice(0,this.at),right=this.text.slice(this.at)
    const prev=this.at-([...left].at(-1)?.length||0)
    const next=this.at+(right.codePointAt(0)>65535?2:right.length?1:0)
    switch(key){
      case '\x1b[A':this.recall(-1);return
      case '\x1b[B':this.recall(1);return
      case '\x1b[D':case '\x02':this.at=prev;break
      case '\x1b[C':case '\x06':this.at=next;break
      case '\x01':case '\x1b[H':case '\x1b[1~':this.at=0;break
      case '\x05':case '\x1b[F':case '\x1b[4~':this.at=this.text.length;break
      case '\x1b[1;5D':case '\x1bb':this.at=left.replace(/\S+\s*$/,'').length;break
      case '\x1b[1;5C':case '\x1bf':this.at+=right.match(/^\s*\S*/)[0].length;break
      case '\x7f':case '\x08':this.set(left.slice(0,prev)+right,prev);return
      case '\x04':case '\x1b[3~':this.set(left+this.text.slice(next),this.at);return
      case '\x15':this.set(right,0);return
      case '\x0b':this.set(left);return
      case '\x17':{
        const a=left.replace(/\S+\s*$/,'')
        this.set(a+right,a.length);return
      }
      case '\x0c':this.redraw(true);return
      default:
        if(!key.startsWith('\x1b')&&key>=' ')this.insert(key)
        return
    }
    this.redraw()
  }
}
