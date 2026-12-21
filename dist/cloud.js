// Read the subject from the signed-in session. PostgreSQL also verifies it via
// auth.uid(), which is the actual access boundary.
export function progressAPI(config,auth){
  async function request(uid,method,query,payload){
    const {data,error}=await auth.getSession()
    const session=data?.session
    if(error||!session||session.user.id!==uid)throw Error('expired')
    const response=await fetch(config.url+'/rest/v1/trail_progress?'+query,{
      method,cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000),
      headers:{apikey:config.publishableKey,Authorization:'Bearer '+session.access_token,
        'Content-Type':'application/json',Prefer:'return=representation'},
      body:payload?JSON.stringify({payload}):undefined
    })
    if(response.status===401)throw Error('expired')
    if(response.status===409)throw Error('conflict')
    if(response.status===413)throw Error('size')
    if(!response.ok)throw Error('cloud')
    const rows=await response.json()
    if(!Array.isArray(rows)||rows.length>1)throw Error('cloud')
    const row=rows[0]
    if(row&&(!Number.isSafeInteger(row.revision)||row.revision<1))throw Error('cloud')
    return row
  }
  return {
    read(uid){
      return request(uid,'GET','select=revision,payload&user_id=eq.'+encodeURIComponent(uid))
    },
    async write({uid,revision,payload}){
      if(new Blob([JSON.stringify(payload)]).size>1900000)throw Error('size')
      const query='select=revision'+(revision?'&user_id=eq.'+encodeURIComponent(uid)+'&revision=eq.'+revision:'')
      const row=await request(uid,revision?'PATCH':'POST',query,payload)
      if(!row)throw Error('conflict')
      return row.revision
    }
  }
}
