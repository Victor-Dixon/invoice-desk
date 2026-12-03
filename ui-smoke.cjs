const {test}=require('node:test'), a=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
function start(){
 class Element {
  constructor(){this.children=[];this.textContent='';this.hidden=false;this.attrs={};}
  append(child){this.children.push(child);}
  insertCell(){const e=new Element();this.append(e);return e;}
  replaceChildren(f){this.children=f.children;}
  setAttribute(k,v){this.attrs[k]=v;}
  click(){return this.onclick?.();}
  remove(){}
 }
 const ids=Object.fromEntries(['sample','file','template','asof','source','error','columns','ready','review','excluded','total','export','jobs','status'].map(id=>[id,new Element()]));
 const controls=['all','ready','review','excluded'].map(state=>Object.assign(new Element(),{dataset:{state}}));
 let download;
 const context={document:{getElementById:id=>ids[id],querySelectorAll:()=>controls,createDocumentFragment:()=>new Element(),createElement:()=>new Element(),body:new Element()},Blob,URL:{createObjectURL:b=>{download=b;return 'blob:stub';},revokeObjectURL(){}},setTimeout:()=>{}};
 vm.runInNewContext(fs.readFileSync('index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],context);
 return {ids,controls,getDownload:()=>download};
}
test('standalone page initializes and filters the queue, then exports the shown rows',async ()=>{
 const {ids,controls,getDownload}=start();
 a.equal(ids.ready.textContent,2); a.equal(ids.total.textContent,'$1,735.00');
 controls[2].click(); a.equal(ids.jobs.children.length,4);
 a.equal(controls[2].attrs['aria-pressed'],'true');
 controls[1].click(); ids.export.click();
 const csv=await getDownload().text();
 a.match(csv,/HV-1040/);a.match(csv,/HV-1041/);a.doesNotMatch(csv,/HV-1042/);
});
test('bad imports clear results and disable export; sample recovers',async ()=>{
 const {ids}=start();
 await ids.file.onchange({target:{files:[{size:15,name:'bad.csv',text:async()=> 'wrong\nvalue'}]}});
 a.equal(ids.export.disabled,true);a.match(ids.error.textContent,/Missing columns/);a.equal(ids.ready.textContent,0);
 ids.sample.click();a.equal(ids.ready.textContent,2);a.equal(ids.error.hidden,true);
});
test('a slow file read does not replace a newer selection',async ()=>{
 const {ids}=start();let finish;
 const pending=ids.file.onchange({target:{files:[{size:15,name:'slow.csv',text:()=>new Promise(r=>finish=r)}]}});
 ids.sample.click();finish('wrong\ndata');await pending;
 a.equal(ids.ready.textContent,2);a.equal(ids.error.hidden,true);
});
