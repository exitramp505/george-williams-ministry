import {getStore} from '@netlify/blobs'
import {createHash,timingSafeEqual} from 'node:crypto'

export const config={path:'/api/visits'}
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','Content-Type':'application/json'}
const reply=(status,body)=>new Response(body?JSON.stringify(body):null,{status,headers})
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'})
const digest=s=>createHash('sha256').update(s).digest()
export default async function(req){
  if(req.method!=='POST')return reply(405)
  if(req.headers.get('origin')!=='https://george-williams-ministry.netlify.app'||req.headers.get('content-type')!=='application/json')return reply(403)
  if(Number(req.headers.get('content-length'))>512)return reply(413)
  const data=await req.json().catch(()=>null)
  if(!data)return reply(400)
  try{
    const store=getStore({name:'profile-visits-v1',consistency:'strong'})
    if(data.action==='visit'){
      if(/bot|preview|spider|crawler|headless|slurp|facebookexternalhit/i.test(req.headers.get('user-agent')||''))return reply(204)
      if(![data.browser,data.session].every(x=>typeof x==='string'&&uuid.test(x)))return reply(400)
      const key=day.format(new Date())+'/'+digest(data.browser).toString('hex').slice(0,32)+'/'+data.session
      await store.set(key,'1',{onlyIfNew:true})
      return reply(204)
    }
    if(data.action!=='report')return reply(400)
    const expected=Netlify.env.get('VISITS_ACCESS_SHA256')
    if(!/^[a-f0-9]{64}$/.test(expected||''))return reply(503)
    if(typeof data.code!=='string'||!timingSafeEqual(digest(data.code),Buffer.from(expected,'hex')))return reply(401)
    const {blobs}=await store.list()
    const today=day.format(new Date())
    const totals=[1,7,30,0].map(days=>{
      const cutoff=new Date(today+'T12:00:00Z')
      cutoff.setUTCDate(cutoff.getUTCDate()-days+1)
      const start=days?day.format(cutoff):''
      const visitors=new Set(),sessions=new Set()
      for(const {key} of blobs){
        const [date,browser,session]=key.split('/')
        if(date>=start&&date<=today&&browser&&session){visitors.add(browser);sessions.add(session)}
      }
      return {days,visits:sessions.size,visitors:visitors.size}
    })
    return reply(200,{totals,today})
  }catch{return reply(503)}
}