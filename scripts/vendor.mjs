import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
const out = 'dist/vendor/'
const modules = ['just-bash','base64-js','ieee754','buffer','sprintf-js','fflate','diff','turndown','@xterm/xterm','@xterm/addon-fit']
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

// Ship the browser terminal with the static site, including its license notices.
await build({
  stdin:{contents:"export {Terminal} from '@xterm/xterm'; export {FitAddon} from '@xterm/addon-fit'; import '@xterm/xterm/css/xterm.css'",resolveDir:process.cwd()},
  bundle:true,platform:'browser',format:'esm',minify:true,outfile:out+'xterm.js'
})
await import('./auth-vendor.mjs')
