import test from 'node:test'
import assert from 'node:assert/strict'
import {distance,hash,pack,unpack,warnings} from './src/evidence.js'
import {compare} from './api/change.js'
function scene(nir,cl=4){
 const a=n=>new Float32Array(2304).fill(n)
 return {red:a(.1),green:a(.2),blue:a(.15),nir:a(nir),scl:a(cl)}
}
test('scan masks clouds, detects losses and ignores stable land',()=>{
 assert.equal(compare(scene(.5),scene(.5,9)),null)
 assert.equal(compare(scene(.5),scene(.5)).change,0)
 const loss=compare(scene(.5),scene(.1))
 assert.equal(loss.flagged,true)
 assert.equal(Buffer.from(loss.images[2],'base64')[0],2)
})
test('milestone and financial issues are reported separately',()=>{
 assert.equal(warnings({released:55,approved:50,spent:60,steps:[{due:'2000-01-01'}]}).length,3)
 assert.equal(distance({lat:10,lng:7},{lat:10,lng:7}),0)
})
test('evidence binds to the selected project and checks transmitted bytes',async()=>{
 const p={id:'test'},file=new Blob(['example'],{type:'image/jpeg'})
 const e={kind:'Citizen',by:'A',lat:10,lng:7,note:'Test',time:'2025-01-01T09:00',digest:await hash(file)}
 const b=pack(p,e,file)
 assert.equal((await unpack(p,b)).entry.by,'A')
 await assert.rejects(unpack({id:'different'},b),/matching project/)
 await assert.rejects(unpack(p,new Blob([b,'x'])),/checksum/)
})
