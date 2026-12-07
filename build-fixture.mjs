import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const vite=await import(process.env.VITE_MODULE ? pathToFileURL(process.env.VITE_MODULE).href : 'vite');
const project=fileURLToPath(new URL('.',import.meta.url));
for(const [version,title] of [['v1','Version 1'],['v2','Version 2']]){
  await vite.build({
    root:path.join(project,'fixture'),
    configFile:false, publicDir:false,
    define:{__DEMO_TITLE__:JSON.stringify(title)},
    build:{
      outDir:path.join(project,'dist',version), emptyOutDir:true,
      manifest:true,minify:false,target:'es2022',
      rollupOptions:{input:{entry:path.join(project,'fixture/entry.js')},preserveEntrySignatures:'strict'}
    },
  });
}
