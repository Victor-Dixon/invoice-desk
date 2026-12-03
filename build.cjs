const fs = require('node:fs');
const path = require('node:path');
const loc = (file) => path.join(__dirname, file);
const result = fs.readFileSync(loc('desk.template.html'),'utf8').replace('/* ENGINE */',()=>fs.readFileSync(loc('engine.js'),'utf8'));
if(process.argv.includes('--check')){
 if(result!==fs.readFileSync(loc('index.html'),'utf8')) throw Error('Run node build.cjs to update index.html');
} else fs.writeFileSync(loc('index.html'),result);
