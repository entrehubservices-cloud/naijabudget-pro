import {fromUrl} from 'geotiff'
import proj4 from 'proj4'

const width=48, count=width*width
const iso=d=>d.toISOString().slice(0,10)
const avg=(n,k)=>Number((n/k).toFixed(3))

// Match a 480 m square on the same UTM tile. SCL classes 4/5 are clear land.
export function compare(a,b){
  let valid=0, changed=0, sumA=0,sumB=0
  const mask=Buffer.alloc(count), before=Buffer.alloc(count*3), after=Buffer.alloc(count*3)
  for(let i=0;i<count;i++){
    if(![a,b].every(x=>[4,5].includes(x.scl[i])&&x.red[i]>0&&x.nir[i]>0))continue
    const nd=x=>(x.nir[i]-x.red[i])/(x.nir[i]+x.red[i])
    const x=nd(a),y=nd(b)
    sumA+=x;sumB+=y;valid++
    mask[i]=Math.abs(y-x)<.15?1:y<x?2:3
    if(mask[i]>1)changed++
    for(const [j,k] of ['red','green','blue'].entries()){
      before[i*3+j]=Math.max(0,Math.min(255,Math.round(a[k][i]*610)))
      after[i*3+j]=Math.max(0,Math.min(255,Math.round(b[k][i]*610)))
    }
  }
  if(valid<count*.65)return null
  return {width,coverage:avg(valid*100,count),change:avg(100*changed,valid),ndvi:[avg(sumA,valid),avg(sumB,valid)],
    flagged:changed/valid>=.15,images:[before,after,mask].map(x=>x.toString('base64'))}
}

async function sample(f,lat,lng,signal){
  if(f.properties['earthsearch:boa_offset_applied']!==true)return
  const epsg=f.properties['proj:epsg']
  if(![32631,32632,32633].includes(epsg))return
  const [x,y]=proj4('EPSG:4326','+proj=utm +zone='+(epsg-32600)+' +datum=WGS84 +units=m',[lng,lat])
  const out={}
  async function read(key){
    const asset=f.assets[key],url=new URL(asset.href)
    if(url.origin!=='https://sentinel-cogs.s3.us-west-2.amazonaws.com')throw Error('Unexpected source')
    const image=await (await fromUrl(asset.href,{allowFullFile:false},signal)).getImage()
    const [ox,oy]=image.getOrigin(), [dx,dy]=image.getResolution()
    const n=Math.round(480/dx),l=Math.floor((x-ox)/dx)-n/2,t=Math.floor((y-oy)/dy)-n/2
    if(l<0||t<0||l+n>image.getWidth()||t+n>image.getHeight())throw Error('Tile edge')
    const values=await image.readRasters({window:[l,t,l+n,t+n],width,height:width,interleave:true,signal})
    const band=asset['raster:bands']?.[0]
    out[key]=key==='scl'?values:Float32Array.from(values,v=>v*(band?.scale??.0001))
  }
  await read('scl')
  if(out.scl.filter(v=>v===4||v===5).length<count*.65)return
  await Promise.all(['red','nir','green','blue'].map(read))
  return out
}
export async function scan(lat,lng,now=new Date()){
  const signal=AbortSignal.timeout(48000)
  const url=new URL('https://earth-search.aws.element84.com/v1/search')
  url.search=new URLSearchParams({collections:'sentinel-2-l2a',bbox:[lng-.0001,lat-.0001,lng+.0001,lat+.0001].join(','),limit:60,
    datetime:iso(new Date(+now-60*86400000))+'T00:00:00Z/'+now.toISOString()})
  const res=await fetch(url,{signal})
  if(!res.ok)throw Error('Catalogue unavailable')
  const scenes=(await res.json()).features.sort((a,b)=>b.properties.datetime.localeCompare(a.properties.datetime))
  let latest,tries=0,errors=0
  for(const f of scenes){
    const date=f.properties.datetime.slice(0,10), tile=f.id.split('_')[1]
    if(latest&&(latest.tile!==tile||date===latest.date))continue
    if(++tries>9||signal.aborted)break
    let data
    try{data=await sample(f,lat,lng,signal)}catch{errors++;continue}
    if(!data)continue
    if(!latest){latest={data,date,tile,id:f.id};continue}
    const result=compare(data,latest.data)
    if(result)return {...result,dates:[date,latest.date],ids:[f.id,latest.id],lat,lng,checked:now.toISOString()}
  }
  throw Error(errors||signal.aborted?'Satellite reads incomplete. Retry later.':'No two sufficiently clear land observations in the recent scenes checked.')
}
export default async function handler(req,res){
  const lat=Number(req.query.lat),lng=Number(req.query.lng)
  if(req.method!=='GET'||!(lat>=4&&lat<=14.5&&lng>=2&&lng<=15))return res.status(400).json({error:'Select a Nigerian site.'})
  try{
    const data=await scan(lat,lng)
    res.setHeader('Cache-Control','public, s-maxage=10800')
    res.status(200).json(data)
  }catch(e){res.status(503).json({error:e.message?.startsWith('No two')?e.message:'Satellite data unavailable or incomplete. Retry later.'})}
}

