import {readFileSync} from 'node:fs'
import {createHmac} from 'node:crypto'
import assert from 'node:assert/strict'
const [pub,admin,dir]=process.argv.slice(2)
if(!dir||!/^https:\/\/(127\.0\.0\.1:5073|nb-admin-v2-[a-z0-9-]+\.onrender\.com)$/.test(admin)) throw Error('Use an isolated test site')
const invites=JSON.parse(readFileSync(dir+'/invites.json','utf8'))
const cookies={}
async function request(user,path,form,expected=200) {
 const jar=cookies[user]??={}
 const res=await fetch((user?admin:pub)+path,{headers:{cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; ')},redirect:'manual',method:form?'POST':'GET',body:form||undefined,signal:AbortSignal.timeout(150000)})
 for(const cookie of res.headers.getSetCookie()){
   const [k,v]=cookie.split(';')[0].split('=')
   if(k==='__Host-nb-staff')assert.match(cookie,/secure; samesite=strict; httponly/i)
   jar[k]=v
 }
 assert.equal(res.status,expected,user+' '+path+' expected '+expected+' got '+res.status)
 return res.text()
}
function otp(name){
 const secret=invites.find(x=>x.User.Name===name).Key
 const bits=[...secret].map(ch=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(ch).toString(2).padStart(5,'0')).join('')
 const key=Buffer.from(bits.match(/.{8}/g).map(x=>parseInt(x,2)))
 const t=Buffer.alloc(8);t.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)))
 const h=createHmac('sha1',key).update(t).digest()
 return String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,'0')
}
const token=body=>body.match(/name="__RequestVerificationToken" type="hidden" value="([^"]+)"/)?.[1]??assert.fail('No CSRF token')
const login=async(role)=>{
 const name=role.toLowerCase()
 const password=readFileSync(dir+'/'+role+'.txt','utf8').trim().split(/\r?\n/)[1]
 const f=new URLSearchParams({username:name,password,code:otp(name),__RequestVerificationToken:token(await request(name,'/Login'))})
 if(role==='Steward'){const bad=new URLSearchParams(f);bad.set('code','wrong');await request(name,'/Login',bad,401)}
 await request(name,'/Login',f,302)
}
const send=async(name,data,status=302)=>{
 const f=new FormData()
 for(const [k,v] of Object.entries(data))f.set(k,v)
 f.set('__RequestVerificationToken',token(await request(name,'/')))
 return request(name,'/',f,status)
}
await request('','/api/v1/admin/queue',null,404)
await request('anonymous','/api/v1/admin/queue',null,401)
await request('','/site.css')
await request('anonymous','/site.css')
console.log('PASS separate hosts, staff access denial and CSS')
for(const role of ['Steward','Analyst','Publisher'])await login(role)
await request('steward','/',new URLSearchParams({command:'Logout'}),400)
console.log('PASS second factor and CSRF')
const name='Community clinic '+Date.now()
const src=readFileSync('samples/return.csv','utf8').replace('Community clinic equipment',name)
const file=new File([src],'return.csv',{type:'text/csv'})
await send('steward',{file,command:'Import'})
await send('steward',{file,command:'Import'},409)
const queue=JSON.parse(await request('steward','/api/v1/admin/queue'))
const {id}=queue.find(d=>d.project===name)
const path='/api/v1/public/releases/'+id
await request('',path,null,404)
const note='Private review note'
await send('steward',{command:'Submit',id,note})
await send('steward',{command:'Approve',id,note},403)
await send('analyst',{command:'Approve',id,note})
await request('',path,null,404)
console.log('PASS import, duplicate prevention, self-review denial, hidden approved draft')
await send('publisher',{command:'Publish',id,note})
const body=await request('',path),release=JSON.parse(body)
assert.equal(release.execution,40);assert.equal(release.remaining,60000000);assert.equal(release.released,null)
assert.doesNotMatch(body,/Private review|events|hash|raw|actor/i)
const cells=(await request('','/download/'+id)).split('\n')[1].split(',')
assert.equal(cells[9],'')
assert.deepEqual([8,10,11].map(i=>Number(cells[i])),[40000000,40,60000000])
const page=await request('','/?release='+id)
assert.match(page,/40%/)
assert.match(page,/Q3 cumulative/)
assert.doesNotMatch(page,/Q@/)
const saved={...cookies.steward}
await send('steward',{command:'Logout'})
cookies.steward=saved
await request('steward','/api/v1/admin/queue',null,401)
console.log('PASS publication, projection, figures, CSV, session revocation',id)
