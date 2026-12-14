import React,{useState} from 'react'
import {validate,kinds,pack,download,hash} from './evidence'
import './verification.css'

const wat=ms=>new Date(ms+3600000).toISOString().slice(0,16)
export function EvidenceForm({p,save}){
 const [loc,set]=useState({lat:'',lng:'',time:'',source:'Manual'})
 const [msg,say]=useState(''),[busy,wait]=useState(false)
 const [file,choose]=useState(null)
 async function read(f){
  choose(f);say('');set({lat:'',lng:'',time:'',source:'Manual'})
  if(!f||!f.type.startsWith('image/')||f.size>52428800)return
  wait(true)
  try{
   const exifr=await import('exifr')
   const x=await exifr.default.parse(f,{reviveValues:false})
   const gps=Number.isFinite(x?.latitude)&&Number.isFinite(x?.longitude)
   const time=String(x?.DateTimeOriginal||'').replace(/^(\d{4}):(\d\d):(\d\d) /,'$1-$2-$3T').slice(0,16)
   set({lat:gps?x.latitude:'',lng:gps?x.longitude:'',source:gps?'Photo GPS':'Manual',time})
   say('Confirm the capture location and time in Nigeria local time.')
  }catch{say('Enter capture details manually.')}finally{wait(false)}
 }
 function locate(){
  if(!navigator.geolocation)return say('Location unavailable. Enter coordinates.')
  navigator.geolocation.getCurrentPosition(({coords:c})=>set(x=>({...x,lat:c.latitude,lng:c.longitude,source:'Device GPS ±'+Math.round(c.accuracy)+' m'})),()=>say('GPS unavailable. Enter coordinates.'),{enableHighAccuracy:true,timeout:10000})
 }
 async function submit(event){
  event.preventDefault();wait(true);say('Checking media…')
  try{
   const data=Object.fromEntries(new FormData(event.currentTarget))
   const entry={...data,...loc,lat:Number(loc.lat),lng:Number(loc.lng),type:file.type,name:file.name}
   validate(entry,file)
   entry.digest=await hash(file)
   if(save)await save(entry,file)
   else{download(pack(p,entry,file),'Field-report.eagle');say('Downloaded. Send the .eagle file to your project reviewer through a trusted channel.')}
  }catch(e){say(e.message)}finally{wait(false)}
 }
 return <form onSubmit={submit}>
 <h3>{save?'Add field evidence':'Submit a field observation'}</h3>
 <p>Share only material you have permission to use. Files include location and may contain personal metadata. Avoid identifiable bystanders.</p>
 <div className="vf-grid">
 <label>Contributor or alias<input name="by" required maxLength="90"/></label>
 <label>Source<select name="kind">{kinds.map(k=><option key={k}>{k}</option>)}</select></label>
 </div>
 <label>Original photo or video · up to 50 MB<input type="file" required disabled={busy} accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" onChange={e=>read(e.target.files[0])}/></label>
 <div className="vf-grid">
 {['lat','lng'].map(k=><label key={k}>{k==='lat'?'Latitude':'Longitude'}<input required type="number" step="any" value={loc[k]} onChange={e=>set({...loc,[k]:e.target.value,source:'Manual'})}/></label>)}
 </div>
 <button type="button" onClick={locate}>Use current GPS</button> <small>{loc.source} · use only at the site</small>
 <label>Captured in WAT<input required type="datetime-local" max={wat(Date.now()+60000)} value={loc.time} onChange={e=>set({...loc,time:e.target.value})}/></label>
 <label>What did you observe?<textarea name="note" maxLength="1500" required placeholder="Describe the work, location and any uncertainty."/></label>
 <button className="primary" disabled={busy}>{save?'Save evidence':'Download field report'}</button>
 <p role="status">{msg}</p>
 </form>
}
export default function FieldReport(){
 let p
 try{p=JSON.parse(decodeURIComponent(location.hash.slice(7)))}catch{}
 return <main className="vf vf-public"><small>EAGLE EYE / FIELD REPORT</small>
 {typeof p?.title==='string'&&typeof p.id==='string'?<><h2>{p.title}</h2>
 <p>Project pin · {Number(p.lat).toFixed(5)}, {Number(p.lng).toFixed(5)}. Confirm the site with the organiser. This link contains contributor-supplied project details.</p>
 <p>Nothing uploads automatically. Download the report, then send it to the organiser.</p><EvidenceForm p={p}/></>:<p>Invalid field link. Request a new link.</p>}</main>
}
