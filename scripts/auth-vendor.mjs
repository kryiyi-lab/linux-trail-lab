import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'

const license=async(name,file)=>{
  const path='node_modules/'+name+'/'
  const {version}=JSON.parse(await readFile(path+'package.json','utf8'))
  return name+' '+version+'\n'+await readFile(path+file,'utf8')
}
await build({
  stdin:{contents:"export {AuthClient} from '@supabase/auth-js'",resolveDir:process.cwd()},
  bundle:true,supported:{'template-literal':false},platform:'browser',format:'esm',minify:true,outfile:'dist/vendor/auth.js',
  banner:{js:'// See auth-LICENSE.txt for @supabase/auth-js and tslib licenses.'}
})
await writeFile('dist/vendor/auth-LICENSE.txt',[
  await license('@supabase/auth-js','LICENSE'),await license('tslib','LICENSE.txt'),
  await license('tslib','CopyrightNotice.txt')
].join('\n\n').replaceAll('\r','').split('\n').map(s=>s.trimEnd()).join('\n').trim()+'\n')
