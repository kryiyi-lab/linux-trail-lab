import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
const out = 'dist/vendor/'
const modules = ['just-bash','base64-js','ieee754','buffer','sprintf-js','fflate','diff','turndown']
const notices = await Promise.all(modules.map(async name => {
  const dir = resolve('node_modules',name)
  const meta = JSON.parse(await readFile(resolve(dir,'package.json'),'utf8'))
  const license = await readFile(resolve(dir,'LICENSE'),'utf8')
  const source = name==='just-bash'? ' (https://github.com/vercel-labs/just-bash), browser bundle adapted with esbuild, buffer and fflate for this simulator.':''
  return name+' '+meta.version+source+'\n\n'+license
}))
await build({
  entryPoints:['node_modules/just-bash/dist/bundle/browser.js'],
  bundle:true,alias:{'node:zlib':'./scripts/zlib.js'},inject:['./scripts/inject.js'],
  format:'esm',platform:'browser',minify:true,outfile:out+'just-bash.js'
})
await writeFile(out+'LICENSE.txt',notices.join('\n\n'))
