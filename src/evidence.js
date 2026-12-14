export const uid=()=>crypto.randomUUID()
export const today=()=>new Date(Date.now()+3600000).toISOString().slice(0,10)
export function download(blob,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export function media(id,file){
 return new Promise((resolve,reject)=>{
  const db=indexedDB.open('eagle-field-v1',1)
  db.onupgradeneeded=()=>db.result.createObjectStore('media')
  db.onerror=()=>reject(Error('Browser storage unavailable'))
  db.onsuccess=()=>{
   const t=db.result.transaction('media',file===undefined?'readonly':'readwrite')
   const store=t.objectStore('media')
   const r=file===undefined?store.get(id):file===null?store.delete(id):store.put(file,id)
   t.oncomplete=()=>{db.result.close();resolve(r.result)}
   t.onabort=()=>{db.result.close();reject(Error('Media storage failed. Check browser space.'))}
  }
 })
}
export function distance(p,e){
 const rad=Math.PI/180
 const h=Math.sin(rad*(p.lat-e.lat)/2)**2+Math.cos(rad*p.lat)*Math.cos(rad*e.lat)*Math.sin(rad*(p.lng-e.lng)/2)**2
 return Math.round(12742000*Math.asin(Math.min(1,Math.sqrt(h))))
}
export async function hash(file){
 const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
 return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
}
export const kinds=['Citizen','CSO','Drone','Commercial satellite','Site inspector']
const types=['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime']
export function validate(e,file){
 if(!file?.size||file.size>52428800||!types.includes(file.type))throw Error('Choose a JPEG, PNG, WebP, MP4, MOV or WebM up to 50 MB.')
 if(!kinds.includes(e.kind)||typeof e.by!=='string'||!e.by.trim()||typeof e.note!=='string'||!e.note.trim()||
 !Number.isFinite(e.lat)||!Number.isFinite(e.lng)||Math.abs(e.lat)>90||Math.abs(e.lng)>180||
 typeof e.time!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(e.time)||!(Date.parse(e.time+'+01:00')<=Date.now()+60000))
 throw Error('Check the contributor, observation, coordinates and capture time (WAT).')
}
export function pack(project,entry,file){
 const header=JSON.stringify({version:1,project:project.id,entry,type:file.type})
 if(new Blob([header]).size>16000)throw Error('Shorten the description.')
 return new Blob([header,'\n',file],{type:'application/octet-stream'})
}
export async function unpack(project,blob){
 const bytes=new Uint8Array(await blob.slice(0,16002).arrayBuffer()),n=bytes.indexOf(10)
 if(n<1)throw Error('Invalid field report')
 const h=JSON.parse(new TextDecoder().decode(bytes.subarray(0,n)))
 if(h.version!==1||h.project!==project.id)throw Error('Select the matching project before importing.')
 const {kind,by,note,lat,lng,time,digest}=h.entry
 const file=blob.slice(n+1,undefined,h.type)
 const entry={kind,by,note,lat,lng,time,digest,source:'External report',name:'Field media',type:file.type}
 validate(entry,file)
 if(await hash(file)!==digest)throw Error('Media checksum mismatch.')
 return {entry,file}
}
export function warnings(p){
 const list=[]
 if(p.released>p.approved)list.push('Releases exceed the approved amount.')
 if(p.spent>p.released)list.push('Recorded spending exceeds releases.')
 if(p.steps?.some(m=>!m.done&&m.due<today()))list.push('Milestone overdue.')
 if(p.scan?.flagged)list.push('Satellite change needs a field check.')
 if(p.scan&&!p.scan.flagged&&p.approved>0&&p.released>=.75*p.approved)list.push('High releases with limited detected vegetation change. Check on site.')
 if(p.evidence?.some(e=>distance(p,e)>500))list.push('Evidence more than 500 m from pin.')
 if(p.reviews?.some(r=>r.result==='Disputed'))list.push('Review history includes a dispute.')
 return list
}
