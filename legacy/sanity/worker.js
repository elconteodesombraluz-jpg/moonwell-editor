import Model from 'mdx-m3-viewer/dist/cjs/parsers/mdlx/model';
import check from 'mdx-m3-viewer/dist/cjs/utils/mdlx/sanitytest/sanitytest';

self.onmessage=({data})=>{
 try{
  const bytes=new Uint8Array(data),binary=new TextDecoder().decode(bytes.subarray(0,4))==='MDLX';
  if(binary){
   const view=new DataView(data);
   let version=false,info=false;
   for(let p=4;p<bytes.length;){
    if(bytes.length-p<8)throw Error('Truncated MDX chunk header at byte '+p);
    const tag=String.fromCharCode(...bytes.subarray(p,p+4)),size=view.getUint32(p+4,true);
    if(size>bytes.length-p-8)throw Error('Chunk '+tag+' truncated at byte '+p);
    if(tag==='VERS')version=true;
    if(tag==='MODL')info=true;
    p+=8+size;
   }
   if(!version||!info)throw Error('Incomplete MDX header (missing VERS or MODL).');
  }
  const m=new Model();
  m.load(binary?bytes:new TextDecoder().decode(bytes));
  const result=check(m),issues=[];
  function walk(nodes,trail){
   for(const node of nodes){
    if(node.type==='node'){
     const path=[...trail,node.name];
     if(!trail.length&&node.uses===0)issues.push(['unused',path.join(' › '),'Unreferenced object']);
     walk(node.nodes,path);
    }else issues.push([node.type,trail.join(' › ')||'Model',node.message])
   }
  }
  walk(result.nodes,[]);
  const {errors,severe,warnings,unused}=result;
  self.postMessage({format:binary?'MDX':'MDL',version:m.version,geosets:m.geosets.length,bones:m.bones.length,sequences:m.sequences.length,textures:m.textures.length,issues,counts:{error:errors,severe,warning:warnings,unused}})
 }catch(e){self.postMessage({failure:String(e.message||e).slice(0,500)})}
}
