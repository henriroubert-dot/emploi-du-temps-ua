const $ = id => document.getElementById(id);
let weekOffset = 0;
let allEvents = [];
let config = JSON.parse(localStorage.getItem('uaCalendarConfig') || '{}');
const pad = n => String(n).padStart(2,'0');
const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const startOfWeek = d => { const x = new Date(d); x.setHours(0,0,0,0); x.setDate(x.getDate() - ((x.getDay()+6)%7)); return x; };
const fmt = d => new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long'}).format(d);
function parseDate(value, tzid='') {
  const v=value.trim();
  if (/^\d{8}$/.test(v)) return new Date(+v.slice(0,4),+v.slice(4,6)-1,+v.slice(6,8));
  const m=v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  if(!m) return null;
  if(m[7]) return new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0)));
  // Floating times and Europe/Paris TZID are displayed in the device's local timezone.
  return new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0));
}
function unescapeIcs(s=''){return s.replace(/\\n/gi,'\n').replace(/\\,/g,',').replace(/\\;/g,';').replace(/\\\\/g,'\\');}
function parseIcs(text){
  const lines=text.replace(/\r\n/g,'\n').replace(/\r/g,'\n').split('\n');
  const unfolded=[];
  for(const line of lines){if(/^[ \t]/.test(line)&&unfolded.length)unfolded[unfolded.length-1]+=line.slice(1);else unfolded.push(line);}
  const events=[];let current=null;
  for(const line of unfolded){
    if(line==='BEGIN:VEVENT'){current={};continue;}
    if(line==='END:VEVENT'&&current){
      if(current.start&&current.title) events.push(current);current=null;continue;
    }
    if(!current)continue;
    const idx=line.indexOf(':');if(idx<0)continue;
    const keyPart=line.slice(0,idx), value=line.slice(idx+1);
    const key=keyPart.split(';')[0].toUpperCase();
    const tz=(keyPart.match(/TZID=([^;:]+)/i)||[])[1]||'';
    if(key==='DTSTART')current.start=parseDate(value,tz);
    if(key==='DTEND')current.end=parseDate(value,tz);
    if(key==='SUMMARY')current.title=unescapeIcs(value);
    if(key==='LOCATION')current.location=unescapeIcs(value);
  }
  return events.filter(e=>e.start instanceof Date&&!isNaN(e.start)).sort((a,b)=>a.start-b.start);
}
function render(){
  const monday=startOfWeek(new Date());monday.setDate(monday.getDate()+weekOffset*7);
  const sunday=new Date(monday);sunday.setDate(sunday.getDate()+6);
  $('weekTitle').textContent=weekOffset===0?'Cette semaine':weekOffset===1?'Semaine prochaine':weekOffset===-1?'Semaine précédente':'Semaine du '+fmt(monday);
  $('weekRange').textContent=`${fmt(monday)} – ${fmt(sunday)}`;
  $('days').innerHTML='';
  for(let i=0;i<7;i++){
    const day=new Date(monday);day.setDate(day.getDate()+i);
    const next=new Date(day);next.setDate(next.getDate()+1);
    const list=allEvents.filter(e=>e.start>=day&&e.start<next);
    const section=document.createElement('article');section.className='day';
    const head=document.createElement('div');head.className='day-head';
    const h=document.createElement('h2');h.textContent=new Intl.DateTimeFormat('fr-FR',{weekday:'long'}).format(day);
    const date=document.createElement('span');date.textContent=fmt(day);head.append(h,date);section.append(head);
    if(!list.length){const empty=document.createElement('div');empty.className='empty';empty.textContent='Aucun cours prévu';section.append(empty);}
    for(const e of list){const card=document.createElement('div');card.className='event';
      const time=document.createElement('div');time.className='event-time';
      time.textContent=e.end?`${pad(e.start.getHours())}:${pad(e.start.getMinutes())} – ${pad(e.end.getHours())}:${pad(e.end.getMinutes())}`:`${pad(e.start.getHours())}:${pad(e.start.getMinutes())}`;
      const title=document.createElement('div');title.className='event-title';title.textContent=e.title;
      card.append(time,title);if(e.location){const place=document.createElement('div');place.className='event-place';place.textContent=e.location;card.append(place);}section.append(card);
    }
    $('days').append(section);
  }
}
function notice(message,error=false){$('notice').textContent=message;$('notice').className=error?'notice error':'notice';}
async function loadCalendar(){
  if(!config.workerUrl){notice('Ouvre les paramètres ⚙ et ajoute l’adresse de ton Worker Cloudflare.');$('syncStatus').textContent='Connexion non configurée';return;}
  $('refreshBtn').disabled=true;$('refreshBtn').textContent='Chargement…';
  try{
    const url=config.workerUrl.replace(/\/$/,'')+'/calendar';
    const response=await fetch(url,{cache:'no-store'});
    if(!response.ok)throw new Error(`Le serveur répond ${response.status}`);
    const data=await response.json();
    if(!data.ics)throw new Error('Aucun calendrier enregistré sur le serveur. Vérifie la configuration Cloudflare.');
    allEvents=parseIcs(data.ics);render();
    const updated=data.updatedAt?new Date(data.updatedAt):null;
    $('syncStatus').textContent=updated?`Données synchronisées le ${updated.toLocaleDateString('fr-FR')} à ${updated.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}`:'Calendrier chargé';
    notice(`${allEvents.length} événement(s) récupéré(s).`);
  }catch(err){notice(`Impossible de charger le calendrier : ${err.message}`,true);$('syncStatus').textContent='Erreur de synchronisation';}
  finally{$('refreshBtn').disabled=false;$('refreshBtn').textContent='↻ Actualiser';}
}
async function refreshNow(){
  // Le Worker récupère le calendrier UA directement à chaque appel.
  await loadCalendar();
}
$('prevWeek').onclick=()=>{weekOffset--;render();};$('nextWeek').onclick=()=>{weekOffset++;render();};$('todayBtn').onclick=()=>{weekOffset=0;render();};$('refreshBtn').onclick=refreshNow;
$('settingsBtn').onclick=()=>{$('workerUrl').value=config.workerUrl||'';$('settingsDialog').showModal();};
$('cancelSettings').onclick=()=>$('settingsDialog').close();
$('settingsForm').onsubmit=e=>{e.preventDefault();config={workerUrl:$('workerUrl').value.trim().replace(/\/$/,'')};localStorage.setItem('uaCalendarConfig',JSON.stringify(config));$('settingsDialog').close();loadCalendar();};
render();loadCalendar();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
