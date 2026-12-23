// Postgres jsonb reorders keys. An interrupted response can leave an already
// committed snapshot in the browser. Only acknowledge it on an exact match.
export function sameProgress(a,b){
  if(a===b)return true
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
  const keys=Object.keys(a)
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&sameProgress(a[k],b[k]))
}

// Inputs have passed Backup.parse. Keep answers and drafts already present
// in the account. This is explicit guest import, never cross-account merging.
export function addGuestProgress(account,guest){
  const result=structuredClone(account)
  const ops=result.ops,source=guest.ops
  const union=(a,b)=>[...new Set([...a,...b])]
  result.lessons=union(result.lessons,guest.lessons)
  if(!account.lessons.length&&!account.lesson)result.lesson=guest.lesson
  for(const [key,item] of Object.entries(source)){
    if(!/^\d+$/.test(key)||!Object.keys(item).length)continue
    const old=ops[key]||{}
    const merged={...item,...old}
    if(!old.answer&&item.answer)merged.answer=item.answer
    if(old.passed&&!old.checkpoint)delete merged.checkpoint
    if(item.passed&&!old.passed){
      for(const field of ['passed','history','streak','due','independent']){
        if(Object.hasOwn(item,field))merged[field]=item[field]
      }
    }
    ops[key]=merged
  }
  if(source.current!=null&&(ops.current==null||!Object.keys(account.ops[ops.current]||{}).length))ops.current=source.current
  for(const key of ['plans','code']){
    if(source[key])ops[key]={...source[key],...ops[key]}
  }
  if(source.study){
    const study=ops.study
    if(!study)ops.study=source.study
    else{
      study.pins=union(study.pins,source.study.pins)
      study.miss=union(study.miss,source.study.miss)
      for(const [list,other] of [['known','review'],['review','known']]){
        study[list]=union(study[list],source.study[list].filter(i=>!study[other].includes(i)))
      }
      study.days={...source.study.days,...study.days}
    }
  }
  return result
}
