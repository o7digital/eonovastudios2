// Isolated fixture: no real account, customer data or publishing connector.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {firefox}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const maps=new Map(),drafts=new Map();let enabled=true;let documentReads=0;
const html=`<!doctype html><html><head><link rel="stylesheet" href="/mindmap.css"></head><body><main id="map"></main><script type="module">import {mountMindMap} from '/mindmap.js';mountMindMap(document.querySelector('#map'),{brand:'Temas QA',topics:['Proyectos','Publicaciones','Ideas'],authors:['Equipo QA'],transport:async(path,body,method)=>{const r=await fetch('/editorial/'+path,{method:method||(body===undefined?'GET':'POST'),headers:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});const data=await r.json();if(!r.ok)throw new Error(data.error);return data;}});</script></body></html>`;
const server=createServer(async(req,res)=>{try{
 if(req.url==='/'){res.setHeader('Content-Type','text/html');return res.end(html);}
 if(['/mindmap.js','/mindmap.css'].includes(req.url)){res.setHeader('Content-Type',req.url.endsWith('.js')?'text/javascript':'text/css');return res.end(await readFile(new URL('../public'+req.url,import.meta.url)));}
 const route=req.url.replace('/editorial/',''),store=route.startsWith('maps')?maps:drafts;res.setHeader('Content-Type','application/json');
 if(route==='access')return res.end(JSON.stringify({enabled,contactEmail:'sales@example.test',canManage:false}));
 if(req.method==='GET')documentReads++;
 if(req.method==='GET')return res.end(JSON.stringify({[route]:[...store.values()]}));
 const chunks=[];for await(const c of req)chunks.push(c);const body=JSON.parse(Buffer.concat(chunks));const old=store.get(body.id);
 if(route.endsWith('/prepare')&&old)return res.end(JSON.stringify(old));
 if((old?.revision||0)!==(body.revision||0)){res.statusCode=409;return res.end(JSON.stringify({error:'Conflicto'}));}
 if(route.endsWith('/delete')){store.delete(body.id);return res.end('{"ok":true}');}
 const saved={...body,revision:(old?.revision||0)+1};store.set(saved.id,saved);res.end(JSON.stringify(saved));
 }catch(e){res.statusCode=500;res.end(JSON.stringify({error:e.message}));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await firefox.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1450,height:1100}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.getByLabel('Tema',{exact:true}).fill('Plan QA');await page.getByRole('button',{name:'+ Añadir subtema',exact:true}).click();
 await page.getByLabel('Tema',{exact:true}).fill('Concepto QA');await page.getByLabel('Notas y enfoque').fill('Notas compartidas para revisar.');
 const node=page.getByRole('button',{name:'Idea: Concepto QA',exact:true});let b=await node.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+35,b.y+b.height/2+50,{steps:6});await page.mouse.up();
 await page.getByRole('button',{name:'Conectar',exact:true}).click();await node.click();await page.getByRole('button',{name:'Idea: Ideas',exact:true}).click();
 await page.getByRole('button',{name:'Dibujar',exact:true}).click();b=await page.locator('.mindmap-viewport').boundingBox();await page.mouse.move(b.x+40,b.y+40);await page.mouse.down();await page.mouse.move(b.x+140,b.y+100,{steps:8});await page.mouse.up();
 await page.getByRole('button',{name:'Guardar mapa',exact:true}).click();await page.getByText('Mapa guardado para el equipo.',{exact:true}).waitFor();await page.reload();await node.waitFor();
 const saved=[...maps.values()][0];assert.equal(saved.nodes.length,5);assert.equal(saved.edges.length,5);assert.equal(saved.strokes.length,1);assert(saved.nodes.find(n=>n.title==='Concepto QA').notes.includes('compartidas'));
 await node.click();await page.getByRole('button',{name:'Crear borrador de contenido',exact:true}).click();await page.getByRole('heading',{name:'Borradores editoriales',exact:true}).waitFor();assert((await page.getByLabel('Contenido del borrador',{exact:true}).inputValue()).includes('Notas compartidas'));
 await page.getByLabel('Contenido del borrador',{exact:true}).fill('Texto revisado por el equipo.');await page.getByRole('button',{name:'Guardar borrador',exact:true}).click();await page.getByText('Borrador guardado para el equipo.',{exact:true}).waitFor();
 await page.getByRole('button',{name:'← Mapa mental',exact:true}).click();await node.click();await page.getByRole('button',{name:'Abrir borrador de contenido',exact:true}).click();assert.equal(await page.getByLabel('Contenido del borrador',{exact:true}).inputValue(),'Texto revisado por el equipo.');assert.equal(drafts.size,1);
 await page.getByRole('button',{name:'← Mapa mental',exact:true}).click();await node.click();await page.getByRole('button',{name:'Crear borrador para redes',exact:true}).click();await page.getByRole('heading',{name:'Borradores editoriales',exact:true}).waitFor();assert.equal(drafts.size,2);assert([...drafts.values()].some(d=>d.kind==='social'));
 await page.getByRole('button',{name:'← Mapa mental',exact:true}).click();await page.locator('.mindmap-node').first().waitFor();await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'/tmp/o7-mindmap-shared-mobile.png',fullPage:true});assert.deepEqual(errors,[]);
 enabled=false;const before=documentReads;await page.reload();await page.getByText('Opción de pago',{exact:true}).waitFor();assert.equal(await page.locator('.mindmap-canvas').count(),0);assert.equal(documentReads,before);assert.equal(await page.getByRole('link',{name:'Solicitar activación'}).getAttribute('href'),'mailto:sales@example.test?subject=Activaci%C3%B3n%20del%20mapa%20mental%20%C2%B7%20Temas%20QA');
 enabled=true;await page.getByRole('button',{name:'Comprobar activación'}).click();await page.locator('.mindmap-node').first().waitFor();assert(documentReads>before);assert.deepEqual(errors,[]);
 console.log('Shared editor Firefox: drag, connect, drawing, persistence, separate drafts, retry without duplicates, preserved edits and mobile pass.');
}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
