// node test.cjs [model.mdx] after npm ci --ignore-scripts
const assert=require('node:assert/strict'),fs=require('node:fs');
const Model=require('mdx-m3-viewer/dist/cjs/parsers/mdlx/model').default;
const check=require('mdx-m3-viewer/dist/cjs/utils/mdlx/sanitytest/sanitytest').default;
let result;
global.self={postMessage:r=>result=r};
require('./sanity36.js');
function run(data){result=null;self.onmessage({data:new Uint8Array(data).buffer});return result}
assert(run(Buffer.from('MDLX')).failure);
assert(run(Buffer.from('hello')).failure);
function compare(m){
 const {errors,severe,warnings,unused}=check(m);
 const r=run(m.saveMdx());
 assert.deepEqual(r.counts,{error:errors,severe,warning:warnings,unused});
 for(const [k,n] of Object.entries(r.counts))assert.equal(r.issues.filter(([kind])=>kind===k).length,n);
 return r
}
const base=new Model();
base.name='Fixture';
compare(base);
assert.equal(run(Buffer.from(base.saveMdl())).format,'MDL');
for(const f of process.argv.slice(2)){
 const m=new Model();m.load(new Uint8Array(fs.readFileSync(f)));
 const r=compare(m);
 assert(run(new Uint8Array(m.saveMdx()).slice(0,-5)).failure);
 if(m.geosets.length&&r.counts.error===0){
  m.geosets[0].materialId=m.materials.length+1;
  assert(compare(m).counts.error>0)
 }
 console.log(f,r.counts)
}
console.log('PASS');
