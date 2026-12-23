// Never echo the provider's raw body. Supabase Auth may wrap a 500 response
// in AuthRetryableFetchError and drop the original error code.
export function authFeedback(error){
  const {status,code,message}=error
  if(status===0||error.name==='TimeoutError'){
    return ['未能连接账号服务。请检查网络后重试。','Could not reach the account service. Check your connection and retry.']
  }
  if(status===429&&!code){
    return ['请求过于频繁，请稍后再试。','Too many requests. Try again later.']
  }
  if(status>=500){
    if(/error sending (?:confirmation|recovery|password reset|verification) (?:email|mail)|smtp error/i.test(message)){
      return ['网站未能发出邮件。请联系站点维护者检查发信配置，暂时可用游客模式练习。',
        'The site could not send the email. Ask the site owner to check email delivery. You can practice as a guest.']
    }
    return ['账号服务暂时出错，请稍后再试。','The account service returned an error. Please retry later.']
  }
  return null
}
