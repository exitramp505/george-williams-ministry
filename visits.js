(()=>{
const key='gw:visits',skip='gw:exclude'
const button=document.querySelector('#privacy-choice')
let pending=false
try{
  const ignored=()=>localStorage.getItem(skip)==='1'||navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'
  const label=()=>{button.textContent=ignored()?'Visit counting off':'Exclude this browser'}
  label()
  button.onclick=()=>{
    if(navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'){button.textContent='Off in browser settings';return}
    if(ignored())localStorage.removeItem(skip)
    else{localStorage.setItem(skip,'1');localStorage.removeItem(key)}
    label()
  }
  async function count(){
    if(pending||ignored()||document.visibilityState!=='visible'||navigator.webdriver)return
    pending=true
    try{
      const now=Date.now()
      let v={}
      try{v=JSON.parse(localStorage.getItem(key))||{}}catch{}
      if(!v.browser||now-v.last>90*86400000)v={browser:crypto.randomUUID()}
      if(!v.session||now-v.last>=1800000){v.session=crypto.randomUUID();v.sent=false}
      v.last=now
      localStorage.setItem(key,JSON.stringify(v))
      if(v.sent)return
      const r=await fetch('/api/visits',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'visit',browser:v.browser,session:v.session}),keepalive:true,referrerPolicy:'no-referrer'})
      if(r.ok&&!ignored()&&JSON.parse(localStorage.getItem(key))?.session===v.session){
        v.sent=true;localStorage.setItem(key,JSON.stringify(v))
      }
    }catch{}finally{pending=false}
  }
  if(!ignored()){
    const start=()=>{if(document.visibilityState==='visible')setTimeout(count,1200)}
    start()
    document.addEventListener('visibilitychange',start)
    window.addEventListener('pageshow',e=>{if(e.persisted)start()})
    window.addEventListener('online',start)
  }
}catch{button.hidden=true}
})()