'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'public');
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const e of fs.readdirSync(root,{withFileTypes:true}))if(e.isFile()&&/\.(html|css|js|ico|png|webp)$/i.test(e.name))fs.copyFileSync(path.join(root,e.name),path.join(out,e.name));
fs.cpSync(path.join(root,'assets'),path.join(out,'assets'),{recursive:true});
