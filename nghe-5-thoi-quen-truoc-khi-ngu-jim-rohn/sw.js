const CACHE='jim-rohn-audio-v3';
async function buildAudio(){
  const cache=await caches.open(CACHE);
  let hit=await cache.match('audio.mp3');
  if(hit) return hit;
  let t='';
  for(let i=0;i<5;i++){ t+=await (await fetch('audio-'+i+'.mp3.b64?v=v1')).text(); }
  const bin=atob(t.replace(/\s/g,''));
  const bytes=new Uint8Array(bin.length);
  for(let j=0;j<bin.length;j++)bytes[j]=bin.charCodeAt(j);
  const res=new Response(bytes,{headers:{'Content-Type':'audio/mpeg','Content-Length':String(bytes.length),'Accept-Ranges':'bytes'}});
  await cache.put('audio.mp3',res.clone());
  return res;
}
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(clients.claim());});
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(!url.pathname.endsWith('/audio.mp3')) return;
  e.respondWith((async()=>{
    const full=await buildAudio();
    const range=e.request.headers.get('range');
    if(!range) return full;
    const buf=await full.clone().arrayBuffer();
    const m=/bytes=(\d*)-(\d*)/.exec(range);
    let start=m&&m[1]?parseInt(m[1]):0;
    let end=m&&m[2]?parseInt(m[2]):buf.byteLength-1;
    if(end>=buf.byteLength)end=buf.byteLength-1;
    const slice=buf.slice(start,end+1);
    return new Response(slice,{status:206,headers:{'Content-Type':'audio/mpeg','Content-Length':String(slice.byteLength),'Content-Range':'bytes '+start+'-'+end+'/'+buf.byteLength,'Accept-Ranges':'bytes'}});
  })());
});
