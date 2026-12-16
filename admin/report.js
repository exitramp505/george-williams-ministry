const el=id=>document.getElementById(id)
let secret='',rows=[],generation=0
function render(){
 const row=rows.find(x=>x.days===Number(el('range').value))
 if(!row)return
 for(const name of ['visits','visitors'])el(name).textContent=row[name].toLocaleString()
}
function clear(){
 generation++;secret='';rows=[];el('code').value=''
 el('report').hidden=el('out').hidden=true
 el('login').hidden=false
 el('error').textContent=el('visits').textContent=el('visitors').textContent=''
}
async function load(){
 const id=++generation
 el('error').textContent='';el('refresh').disabled=el('login').querySelector('button').disabled=true
 try{
 const r=await fetch('/api/visits',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({action:'report',code:secret})})
 if(id!==generation)return
 if(r.status===401){clear();el('error').textContent='Check your access code and try again.';return}
 if(!r.ok)throw Error()
 const data=await r.json()
 if(id!==generation)return
 rows=data.totals
 el('login').hidden=true;el('code').value=''
 el('report').hidden=el('out').hidden=false
 try{localStorage.setItem('gw:exclude','1');localStorage.removeItem('gw:visits');el('owner').textContent='Future visits from this browser are excluded while this setting is saved.'}catch{el('owner').textContent='Browser storage unavailable. Automatic exclusion could not be saved.'}
 el('stamp').textContent='Updated '+new Date().toLocaleString('en-US',{timeZone:'America/New_York',dateStyle:'medium',timeStyle:'short'})+' ET'
 render()
 }catch{if(id===generation)el('error').textContent='Unable to update counts. Please try again.'}
 finally{el('refresh').disabled=el('login').querySelector('button').disabled=false}
}
el('login').onsubmit=e=>{e.preventDefault();secret=el('code').value.trim();load()}
el('out').onclick=clear
el('refresh').onclick=load
el('range').onchange=render
window.addEventListener('pagehide',clear)