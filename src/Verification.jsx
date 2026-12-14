import React,{useEffect,useState,useRef} from 'react'
import {createPortal} from 'react-dom'
import {EvidenceForm} from './FieldReport'
import {uid,media,distance,download,pack,unpack,warnings,today} from './evidence'
import './verification.css'

const money=v=>'₦'+Number(v||0).toLocaleString('en-NG',{maximumFractionDigits:2})
const stamp=()=>new Date().toISOString()
const formData=e=>{e.preventDefault();return Object.fromEntries(new FormData(e.currentTarget))}
const saveJSON=(x,name)=>download(new Blob([JSON.stringify(x,null,2)],{type:'application/json'}),name)
function Raster({raw,size,mask}){
 const ref=useRef(null)
 useEffect(()=>{
  const ctx=ref.current.getContext('2d'),img=ctx.createImageData(size,size),data=atob(raw)
  const palette=[[9,17,28],[148,163,184],[244,126,60],[16,185,129]]
  for(let i=0;i<size*size;i++){
   const rgb=mask?palette[data.charCodeAt(i)]:[0,1,2].map(j=>data.charCodeAt(i*3+j))
   img.data.set([...rgb,255],i*4)
  }
  ctx.putImageData(img,0,0)
 },[raw,size,mask])
 return <canvas width={size} height={size} ref={ref}/>
}
function Scan({p,update}){
 const [busy,set]=useState(false),[error,say]=useState(''),s=p.scan
 async function run(){
  set(true);say('')
  try{
   const res=await fetch('/api/change?lat='+Number(p.lat).toFixed(5)+'&lng='+Number(p.lng).toFixed(5))
   const result=await res.json()
   if(!res.ok||!result.images)throw Error(result.error||'No comparison returned.')
   const {images,...summary}=result
   update({scan:result,history:[summary,...(p.history||[]).filter(x=>String(x.ids)!==String(result.ids))].slice(0,12)})
  }catch(e){say(e.message.includes('Satellite')||e.message.startsWith('No two')?e.message:'Scan failed. Check connectivity and retry.')}finally{set(false)}
 }
 return <section><h3>Sentinel-2 change detection</h3>
 <p>Compare two recent clear observations around this pin. The scan uses a 480 m square and checks up to nine candidate scenes from the last 60 days. Only the site coordinates go to the scan service.</p>
 <button className="primary" disabled={busy} onClick={run}>{busy?'Comparing satellite pixels…':'Run change detection'}</button>
 {error&&<p role="alert">{error} {s?'Showing the last successful result.':''}</p>}
 {s&&<><h3>{s.flagged?'Field review recommended':'Below review threshold'} · {s.change.toFixed(1)}% changed</h3>
 <div className="vf-tiles">{s.images.map((raw,i)=><figure key={i}><Raster raw={raw} size={s.width} mask={i===2}/><figcaption>{s.dates[i]||'NDVI change'}</figcaption></figure>)}</div>
 <p>Orange indicates vegetation loss and green indicates gain. Grey is stable. Black is excluded. Mean NDVI moved from {s.ndvi.join(' to ')}. Comparable land covers {s.coverage.toFixed(1)}% of the square.</p>
 <small>Checked {new Date(s.checked).toLocaleString()} · {s.ids.join(' / ')}</small></>}
 <p>Screening rule: flag when at least 15% of comparable 10 m cells change by 0.15 or more in NDVI. At least 65% must be clear land in both images. Season, shadows and farming can trigger changes. Small structures can be missed. Always confirm by field inspection.</p>
 {p.history?.length>1&&<details><summary>Previous comparisons</summary>{p.history.slice(1).map(s=><p key={s.ids.join()}>{s.dates.join(' → ')} · {s.change}% changed</p>)}</details>}
 </section>
}
function Finance({p,update}){
 const [saved,set]=useState('')
 const steps=p.steps||[]
 function budget(e){
  const d=formData(e)
  for(const k of ['approved','released','spent'])d[k]=Number(d[k])
  update({...d,ledger:[{...d,at:stamp()},...(p.ledger||[])]})
  set('Financial record saved.')
 }
 return <><section><h3>Contract and expenditure</h3>
 <form onSubmit={budget} onChange={()=>set('')}>
 <div className="vf-grid">{Object.entries({contractor:'Contractor',mda:'Responsible agency',budgetYear:'Budget year',expectedEnd:'Contract deadline',approved:'Approved (₦)',released:'Released (₦)',spent:'Spent to date (₦)',reference:'Source / voucher reference'}).map(([k,label])=>{
 const amount=['spent','released','approved'].includes(k)
 return <label key={k}>{label}<input name={k} type={amount||k==='budgetYear'?'number':k==='expectedEnd'?'date':'text'} required={amount||k==='reference'} step={amount?'0.01':undefined} min={amount?0:undefined} defaultValue={p[k]??''} maxLength="180"/></label>})}</div>
 <p>Enter cumulative amounts. Released less spent: {p.spent==null?'pending expenditure entry':money(p.released-p.spent)}</p>
 <button className="primary">Save financial record</button> <small role="status">{saved}</small>
 </form>
 {!!p.ledger?.length&&<details><summary>Financial history ({p.ledger.length})</summary>{p.ledger.map(x=><p key={x.at}>{x.at.slice(0,10)} · {x.reference} · Approved {money(x.approved)} · Released {money(x.released)} · Spent {money(x.spent)}</p>)}</details>}
 </section>
 <section><h3>Milestones · {steps.filter(m=>m.done).length} of {steps.length} complete</h3>
 {steps.map(m=><div className="vf-line" key={m.id}><div><strong>{m.name}</strong><p>{m.done?'Marked complete '+m.done:m.due<today()?'Overdue since '+m.due:'Due '+m.due}</p></div>
 <button onClick={()=>update({steps:steps.map(q=>q.id===m.id?{...m,done:m.done?null:today()}:q)})}>{m.done?'Reopen':'Mark complete'}</button></div>)}
 <form onSubmit={e=>{const d=formData(e);if(!d.name.trim())return;update({steps:[...steps,{...d,id:uid()}]});e.target.reset()}}>
 <div className="vf-grid"><label>Milestone<input name="name" required maxLength="150" placeholder="e.g. Roof installed"/></label><label>Due date<input name="due" type="date" required/></label></div><button>Add milestone</button></form>
 </section></>
}
function EvidenceItem({e,p,overlay}){
 const [file,set]=useState(),[url,show]=useState(''),[err,say]=useState('')
 useEffect(()=>{let active=true,u;media(e.id).then(f=>{
 if(!active)return
 if(!f)return say('Original file unavailable in this browser.')
 set(f);u=URL.createObjectURL(f);show(u)
 }).catch(x=>say(x.message));return ()=>{active=false;if(u)URL.revokeObjectURL(u)}},[e.id])
 return <article><h3>{e.kind} · {e.by}</h3><p>{e.time.replace('T',' ')} WAT · {e.source} · {distance(p,e)} m from pin</p>
 {url&&(e.type.startsWith('video/')?<video src={url} controls preload="metadata"/>:<img src={url} alt={e.note}/>)}
 <p>{e.note}</p><small>{e.lat}, {e.lng} · SHA-256 {e.digest}</small>
 <p>{err}</p>{file&&<button onClick={()=>download(pack(p,e,file),'Observation-'+e.id+'.eagle')}>Export observation</button>}
 {file&&e.type.startsWith('image/')&&['Drone','Commercial satellite'].includes(e.kind)&&<details><summary>Overlay an orthophoto on the map</summary>
 <p>Only use a north-up, rectified image with known WGS84 boundaries. Do not apply this to oblique photos.</p>
 <form onSubmit={ev=>{const d=formData(ev);const [w,s,r,n]=['West','South','East','North'].map(k=>Number(d[k]));if(!(w<r&&s<n&&w>=-180&&r<=180&&s>=-85&&n<=85))return say('Check bounds. West must be below east and south below north.');overlay(file,[[w,n],[r,n],[r,s],[w,s]])}}>
 <div className="vf-grid">{['West','South','East','North'].map(k=><label key={k}>{k}<input type="number" step="any" name={k} required/></label>)}</div>
 <button>Show image on map</button></form></details>}
 </article>
}
function Evidence({p,update,overlay}){
 const [msg,say]=useState(''),[key,reset]=useState(0),[busy,set]=useState(false)
 const list=p.evidence||[]
 const url=location.origin+location.pathname+'#field='+encodeURIComponent(JSON.stringify({id:p.id,title:p.title,lat:p.lat,lng:p.lng}))
 async function add(entry,file){
  if(list.some(x=>x.digest===entry.digest))throw Error('That media file is already attached.')
  const id=uid()
  await media(id,file)
  update({evidence:[{...entry,id,received:stamp()},...list]})
  reset(k=>k+1);say('Observation saved for review.')
 }
 return <><section><h3>Citizen and CSO reports</h3><p>Share the field link with a contributor. It includes the project title and pin. They can return a .eagle file privately. No public uploads or automatic messages.</p>
 <label>Field link<input readOnly value={url} onFocus={e=>e.target.select()}/></label>
 <button onClick={()=>navigator.clipboard.writeText(url).then(()=>say('Link copied.')).catch(()=>say('Select the field link and copy manually.'))}>Copy field link</button>
 <label>Import returned report<input disabled={busy} type="file" accept=".eagle" onChange={async ev=>{
 const f=ev.target.files[0];ev.target.value='';if(!f)return;set(true)
 try{const {file,entry}=await unpack(p,f);await add(entry,file)}catch(e){say(e.message)}finally{set(false)}
 }}/></label></section>
 <p role="status">{msg}</p>
 <section><EvidenceForm key={key} p={p} save={add}/></section>
 <h3>Evidence register ({list.length})</h3>
 {list.map(e=><EvidenceItem key={e.id} {...{e,p,overlay}}/>)}</>
}
function Review({p,update}){
 const list=p.evidence||[], reviews=p.reviews||[]
 const [msg,say]=useState('')
 function submit(e){
  const d=formData(e),ev=list.find(x=>x.id===d.evidenceId)
  if(!ev||!d.reviewer.trim()||!d.reason.trim()||ev.by.trim().toLowerCase()===d.reviewer.trim().toLowerCase())return say('A different named reviewer and a finding are required.')
  update({reviews:[{...d,id:uid(),digest:ev.digest,at:stamp()},...reviews]})
  e.target.reset();say('Review recorded.')
 }
 return <section><h3>Independent evidence review</h3><p>Reviewers should inspect the actual file, verify the date and location, and record how they checked the claim. Names and GPS are self-reported. This local log cannot authenticate identities.</p>
 {list.length?<form onSubmit={submit}>
 <label>Observation<select required name="evidenceId">{list.map(x=><option key={x.id} value={x.id}>{x.kind} · {x.by} · {x.time} · {x.digest.slice(0,8)}</option>)}</select></label>
 <label>Reviewer / organisation<input required name="reviewer" maxLength="100"/></label>
 <label>Finding<select name="result">{['Needs field visit','Corroborated','Disputed','Inconclusive'].map(t=><option key={t}>{t}</option>)}</select></label>
 <label>Milestone<select name="milestone"><option>Whole project</option>{p.steps?.map(x=><option key={x.id}>{x.name}</option>)}</select></label>
 <label>How was this checked?<textarea required name="reason" maxLength="1500"/></label>
 <button className="primary">Record review</button><p role="status">{msg}</p></form>:<p>Add evidence first.</p>}
 {reviews.map(x=><article key={x.id}><strong>{x.result} · {x.milestone}</strong><p>{x.reason}</p><small>{x.reviewer} · {x.at} · File {x.digest.slice(0,12)}</small></article>)}</section>
}
function Imagery({p,update}){
 const delta=0.5/111,dx=delta/Math.cos(p.lat*Math.PI/180),w=p.lng-dx,r=p.lng+dx,n=p.lat+delta,s=p.lat-delta
 const aoi={type:'Feature',properties:{title:p.title,resolution:'0.5 m or finer',cloud:'Request clear site',capture:'Confirm date and licensing before ordering'},geometry:{type:'Polygon',coordinates:[[[w,s],[r,s],[r,n],[w,n],[w,s]]]}}
 return <section><h3>High-resolution imagery request</h3><p>Download a roughly 1 km² area around this project. Use it to seek a dated archive image or a new capture from an imagery provider. Verify pricing, coverage and publication rights before buying. No payment is made here.</p>
 <button onClick={()=>saveJSON(aoi,'Site-AOI.geojson')}>Download area of interest</button> <a href="https://www.skyfi.com/" target="_blank" rel="noreferrer">Open SkyFi ↗</a>
 <form onSubmit={e=>{const d=formData(e);update({orders:[{...d,at:stamp()},...(p.orders||[])]});e.target.reset()}}>
 <label>Vendor / reference<input required name="ref" maxLength="150"/></label>
 <div className="vf-grid"><label>Capture date requested<input required type="date" name="date"/></label><label>Quote (include currency)<input name="price" maxLength="50"/></label></div>
 <label>Status<select name="status"><option>Quote requested</option><option>Ordered externally</option><option>Image received</option><option>Declined</option></select></label>
 <button>Log imagery request</button></form>
 {p.orders?.map(o=><p key={o.at}>{o.ref} · {o.date} · {o.price} · {o.status}</p>)}
 <p>Attach a delivered image in Evidence using Commercial satellite. A georeferenced image can be overlaid using its bounds.</p></section>
}
export default function Verification({projects,p,select,update,close,overlay,add,start,error}){
 const [page,tab]=useState(start||'Budget')
 const ref=useRef()
 useEffect(()=>{const d=ref.current;d.showModal();return()=>d.close()},[])
 const flags=p?warnings(p):[]
 return createPortal(<dialog ref={ref} className="vf vf-panel" onCancel={close}>
 <header><div><small>EAGLE EYE / LOCAL WORKSPACE</small><h2>Project verification</h2></div><button onClick={close}>Close</button></header>
 <div className="vf-body">{error&&<p role="alert">{error}</p>}
 {!projects.length?<section><h3>Start with a project pin</h3><p>Inspect a location and choose Save &amp; Track Project, or add a project using its coordinates.</p><button className="primary" onClick={add}>Add project</button></section>:<>
 <label>Tracked project<select value={p.id} onChange={e=>select(e.target.value)}>{projects.map(x=><option value={x.id} key={x.id}>{x.title} · {x.state} {x.budgetYear}</option>)}</select></label>
 <small>{p.lat}, {p.lng} · {p.evidence?.length||0} observations · {p.reviews?.length||0} reviews</small>
 <div className="vf-stats">{[['Approved',p.approved],['Released',p.released],['Spent',p.spent]].map(([l,v])=><div key={l}>{l}<strong>{v==null?'Pending':money(v)}</strong></div>)}</div>
 {flags.map(x=><div className="vf-alert" key={x}>{x}</div>)}
 <nav>{['Budget','Evidence','Changes','Review','Imagery'].map(x=><button key={x} aria-pressed={page===x} onClick={()=>tab(x)}>{x}</button>)}</nav>
 <div key={p.id+page}>{React.createElement(({Budget:Finance,Evidence,Changes:Scan,Review,Imagery})[page],{p,update:patch=>update(p.id,patch),overlay})}</div>
 <footer>Private to this browser profile. Export records before clearing browser data. Exports include precise locations. Original media is exported per observation.<br/>
 <button onClick={()=>saveJSON({...p,photos:undefined,flags,exported:stamp()},'Verification-record.json')}>Download verification record</button></footer>
 </>}
 </div></dialog>,document.body)
}

