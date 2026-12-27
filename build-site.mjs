// Builds the solo website from the same files as the local game: node build-site.mjs
import { cpSync,readFileSync,rmSync,writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { fillPage,release,version } from './page.mjs'

export function buildSite(folder=new URL('./site/',import.meta.url)){
  const here=path=>new URL(path,import.meta.url),index=new URL('index.html',folder)
  rmSync(folder,{recursive:true,force:true})
  cpSync(here('./public/'),folder,{recursive:true})
  cpSync(here('./licenses/'),new URL('licenses/',folder),{recursive:true})
  writeFileSync(index,fillPage(readFileSync(index,'utf8'),{matches:false}))
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  buildSite()
  console.log(`Built version ${release} (${version.slice(0,4)}) in site/`)
}
