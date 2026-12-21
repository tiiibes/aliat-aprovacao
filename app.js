const firebaseConfig=window.firebaseConfig,adminPinHash=window.adminPinHash;
const sha256=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(x=>x.toString(16).padStart(2,'0')).join('');
import {initPlano} from './plano.js?v=5';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {initializeFirestore,collection,doc,onSnapshot,setDoc,addDoc,deleteDoc,getDoc,getDocs,query,orderBy} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=t=>t?new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'';
const fmtDay=t=>t?new Date(t).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'}):'';
const fmtFull=t=>t?new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}):'';
const fmtSize=b=>b>=1048576?(b/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(b/1024))+' KB';
const REACTS=[['joinha','👍','Joinha'],['amei','❤️','Amei'],['neutro','😐','Neutro'],['nao','🤨','NÃO!']];
const IC=(p)=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
const I_BACK=IC('<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>'),I_CHECK=IC('<path d="M20 6 9 17l-5-5"/>'),I_X=IC('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),I_PREV=IC('<path d="m15 18-6-6 6-6"/>'),I_NEXT=IC('<path d="m9 18 6-6-6-6"/>'),I_GRIP=IC('<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>'),I_FILES=IC('<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>'),I_PLUS=IC('<path d="M12 5v14"/><path d="M5 12h14"/>'),I_DOWN=IC('<path d="m6 9 6 6 6-6"/>'),I_CAL=IC('<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>'),I_CHAT=IC('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>');
const ACR=new Set(['RH','DP','CBS','IBS','IR','TI','PDF','MKT','CNPJ','CPF','MEI','LTDA','EPP','ICMS','ISS','INSS','FGTS','DAS','ALIAT','A4','A3','PJ','PF','RJ','SP','LP','ESG','IA','CRC','DET','DBE','VR','VT','LGPD','KPI','TCU','EC','UMC']);
const SMALL=new Set(['de','da','do','das','dos','e','em','na','no','nas','nos','para','pra','com','a','o','as','os','ao','à','por','sem','um','uma']);
const nice=t=>{t=String(t||'');const letters=t.replace(/[^A-Za-zÀ-ÿ]/g,'');if(!letters||letters!==letters.toUpperCase()||letters.length<4)return t;
  return t.toLowerCase().split(/(\s+|-|\/|\(|\))/).map((w,i)=>{if(!w.trim()||/^[-\/()]$/.test(w))return w;const up=w.toUpperCase();if(ACR.has(up.replace(/[^A-Z0-9À-Ý]/g,'')))return up==='ALIAT'?'Aliat':up;if(/^\d/.test(w))return w;if(i>0&&SMALL.has(w))return w;return w.charAt(0).toUpperCase()+w.slice(1);}).join('');};
const KIND={image:'Imagem',video:'Vídeo',pdf:'PDF',file:'Arquivo',link:'Link'};
const MAX_FILE=12*1048576, MAX_ITEMS=12, CHUNK=900000;
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};

if(!firebaseConfig||!firebaseConfig.projectId||firebaseConfig.projectId==='COLE-AQUI'){
  $('#view').innerHTML='<div class="empty"><strong>Falta ligar o banco de dados</strong>Abra o arquivo firebase-config.js e cole os dados do seu projeto Firebase. O passo a passo está no LEIA-ME.</div>';
  throw new Error('firebase-config.js ainda não preenchido');
}
const db=initializeFirestore(initializeApp(firebaseConfig),{experimentalAutoDetectLongPolling:true});

let uid=ls.get('aliat_uid');if(!uid){uid='u'+Math.random().toString(36).slice(2,10)+Date.now().toString(36);ls.set('aliat_uid',uid);}
let myName=ls.get('aliat_nome')||'';
let isAdmin=ls.get('aliat_admin')==='1';
let ready=false,tab='open',q='',cat='all',bulkConfirm=false,sec='arts';
const arts=new Map();
const CATS=[['institucional','Institucional'],['instagram','Instagram'],['linkedin','LinkedIn'],['comercial','Comercial'],['interno','Interno'],['rh','RH']];
const catLabel=k=>{const c=CATS.find(x=>x[0]===k);return c?c[1]:'';};
const catPicker=(name,sel)=>'<div class="catpick" role="radiogroup">'+CATS.map(([k,l])=>'<label class="cpick"><input type="radio" name="'+name+'" value="'+k+'"'+(sel===k?' checked':'')+'><span>'+l+'</span></label>').join('')+'</div>';
const reqs=new Map();let reqPending=[];
const REQST={nova:['pend','Nova'],andamento:['mix','Em andamento'],feita:['ok','Concluída']};
const REQORD={nova:0,andamento:1,feita:2};
const subs={list:null,versions:new Map(),votes:new Map()};
let cur=null;
const fileCache=new Map();

function toast(m){const r=$('#toast-root');r.innerHTML='<div class="toast"></div>';r.firstChild.textContent=m;clearTimeout(toast.t);toast.t=setTimeout(()=>{r.innerHTML=''},3400);}
function renderWho(){
  $('#who').innerHTML=myName?'<span>Olá, <b>'+esc(myName)+'</b></span><button class="linklike" id="btn-name">trocar nome</button>':'';
  $('#btn-admin').textContent=isAdmin?'Sair do acesso Lauany Tibes':'Acesso Lauany Tibes';
}
function askName(force){
  if(myName&&!force)return Promise.resolve();
  return new Promise(res=>{
    $('#modal-root').innerHTML='<div class="overlay"><form class="modal" id="f-name"><h2 class="gold">Qual é o seu nome?</h2><div class="note">Digite nome e sobrenome. Ele fica registrado junto das suas reações, aprovações e comentários, com data e hora.</div><input type="text" id="n-in" autocomplete="name" placeholder="Ex.: Carlos Almeida" value="'+esc(myName)+'" maxlength="60"><div class="err" id="n-err"></div><div class="row" style="justify-content:flex-end"><button class="btn gold-btn" type="submit">Entrar</button></div></form></div>';
    $('#n-in').focus();
    $('#f-name').addEventListener('submit',e=>{e.preventDefault();const v=$('#n-in').value.trim().split(/ +/).join(' ');if(v.split(' ').filter(x=>x.length>1).length<2){$('#n-err').textContent='Informe nome e sobrenome.';return;}myName=v;ls.set('aliat_nome',v);$('#modal-root').innerHTML='';renderWho();refresh();res();});
  });
}

function tally(votes){const t={joinha:0,amei:0,neutro:0,nao:0,aprovado:0,recusado:0};votes.forEach(v=>{if(v.reaction&&t[v.reaction]!=null)t[v.reaction]++;if(v.decision==='aprovado')t.aprovado++;if(v.decision==='recusado')t.recusado++;});return t;}
function status(t){if(t.aprovado&&t.recusado)return['mix','Opiniões divididas'];if(t.recusado)return['no','Recusada'];if(t.aprovado)return['ok','Aprovada'];return['pend','Aguardando'];}
const latest=a=>a.versions[a.versions.length-1];
/* Aprovada = marcada pela Lauany OU a versão atual tem aprovação e nenhuma recusa (a menos que ela tenha reaberto) */
function aprovadaPorVotos(a){const t=tally(a.latestVotes||[]);return t.aprovado>0&&t.recusado===0;}
function recusadaPorVotos(a){const t=tally(a.latestVotes||[]);return t.recusado>0&&t.aprovado===0;}
/* open = em aprovação, done = aprovadas, arch = arquivo (recusadas ou arquivadas à mão; só quem tem o acesso Lauany Tibes vê) */
function stateOf(a){
  if(a.archived===true)return'arch';
  if(a.done===true)return'done';
  if(!a.reopened&&aprovadaPorVotos(a))return'done';
  if(!a.unarchived&&recusadaPorVotos(a))return'arch';
  return'open';
}
const isDone=a=>stateOf(a)==='done';
const doneAtOf=a=>a.doneAt||Math.max(0,...(a.latestVotes||[]).filter(v=>v.decision==='aprovado').map(v=>v.decisionAt||v.at||0));
function itemsOf(v){
  if(!v)return[];
  if(v.items&&v.items.length)return v.items;
  if(v.thumb)return[{id:'main',kind:'image',legacy:true,thumb:v.thumb,name:'Arte'}];
  return[];
}
const thumbOf=v=>{const it=itemsOf(v).find(i=>i.thumb);return it?it.thumb:null;};
const sigOf=a=>a.versions.map(v=>v.id+':'+itemsOf(v).map(i=>i.id).join('.')).join(',');

/* ---- dados ---- */
function subscribeList(){
  subs.list=onSnapshot(collection(db,'arts'),snap=>{
    const seen=new Set();
    snap.docs.forEach(d=>{seen.add(d.id);const a=arts.get(d.id)||{id:d.id,versions:[],latestVotes:[],votesKey:null};Object.assign(a,d.data());arts.set(d.id,a);if(!subs.versions.has(d.id))subscribeVersions(d.id);});
    [...arts.keys()].forEach(id=>{if(!seen.has(id)){arts.delete(id);(subs.versions.get(id)||(()=>{}))();subs.versions.delete(id);(subs.votes.get(id)||(()=>{}))();subs.votes.delete(id);}});
    if(cur&&!arts.has(cur.artId))closeDetail();
    ready=true;refresh();
  },e=>{console.error(e);ready=true;$('#view').innerHTML='<div class="empty"><strong>Não consegui ler as artes</strong>Confira o LEIA-ME: o banco de dados precisa estar criado e com as regras publicadas.</div>';});
}
function subscribeVersions(id){
  const un=onSnapshot(query(collection(db,'arts',id,'versions'),orderBy('n')),snap=>{
    const a=arts.get(id);if(!a)return;
    a.versions=snap.docs.map(d=>({id:d.id,...d.data()}));
    const l=latest(a);
    if(l&&a.votesKey!==id+'/'+l.id){
      (subs.votes.get(id)||(()=>{}))();
      a.votesKey=id+'/'+l.id;a.latestVotes=[];
      subs.votes.set(id,onSnapshot(collection(db,'arts',id,'versions',l.id,'votes'),s=>{a.latestVotes=s.docs.map(x=>({uid:x.id,...x.data()}));refresh();}));
    }
    if(cur&&cur.artId===id&&!a.versions.find(v=>v.id===cur.vid)&&l)selectVersion(l.id);
    refresh();
  });
  subs.versions.set(id,un);
}
async function loadItem(artId,vid,it){
  if(it.kind==='link')return it.url;
  const k=artId+'/'+vid+'/'+it.id;
  if(fileCache.has(k))return fileCache.get(k);
  let data=null;
  if(it.legacy){const s=await getDoc(doc(db,'arts',artId,'files',vid));data=s.exists()?s.data().image:null;}
  else{
    const parts=await Promise.all(Array.from({length:it.chunks||1},(_,i)=>getDoc(doc(db,'arts',artId,'files',vid+'_'+it.id+'_'+i))));
    data=parts.map(p=>p.exists()?p.data().d:'').join('');
  }
  if(!data)return null;
  let out=data;
  if(it.kind!=='image'){const b=await (await fetch(data)).blob();out=URL.createObjectURL(b);}
  fileCache.set(k,out);return out;
}

/* ---- lista ---- */
function renderList(){
  const v=$('#view');
  if(!ready){v.innerHTML='<div class="skel" aria-label="Carregando artes">'+'<div></div>'.repeat(8)+'</div>';return;}
  if(tab==='arch'&&!isAdmin)tab='open';
  const all=[...arts.values()];
  const nOpen=all.filter(a=>stateOf(a)==='open').length,nDone=all.filter(isDone).length,nArch=all.filter(a=>stateOf(a)==='arch').length;
  if(!$('#grid')){
    v.innerHTML='<section class="hero"><div class="hero-bg" id="herobg" aria-hidden="true"></div><div class="hero-in"><div><h1 id="ph">Artes</h1><p class="lede" id="lede"></p><span class="scrollhint">Role para ver as artes '+I_DOWN+'</span></div>'+(isAdmin?'<button class="btn gold-btn" data-act="new">'+I_PLUS+' Nova arte</button>':'<span></span>')+'</div></section>'+
      '<div class="tabrow"><div class="tabs" role="tablist"><button class="tab" role="tab" data-tab="open"></button><button class="tab" role="tab" data-tab="done"></button><button class="tab" role="tab" data-tab="arch" id="tab-arch" hidden></button></div><input type="text" id="q" class="search" placeholder="Buscar pelo nome" value="'+esc(q)+'"></div><div class="cats" id="cats"></div><div class="bulk" id="bulk"></div><div id="grid"></div>';
    $('#q').addEventListener('input',e=>{q=e.target.value;renderList();});
  }
  const nb=$('.hero .btn');if(nb)nb.hidden=!isAdmin;
  renderPdfBackfill();
  const tabs=document.querySelectorAll('#view .tab');
  tabs[0].innerHTML='Em aprovação <span class="count">'+nOpen+'</span>';tabs[1].innerHTML='Aprovadas <span class="count">'+nDone+'</span>';tabs[2].hidden=!isAdmin;tabs[2].innerHTML='Arquivo <span class="count">'+nArch+'</span>';tabs[2].setAttribute('aria-selected',tab==='arch');
  tabs[0].setAttribute('aria-selected',tab==='open');tabs[1].setAttribute('aria-selected',tab==='done');
  $('#ph').textContent=tab==='open'?'Em aprovação':tab==='done'?'Aprovadas':'Arquivo';
  const ld=$('#lede');if(ld)ld.textContent=tab==='open'?(nOpen?(nOpen===1?'1 arte esperando':nOpen+' artes esperando')+' a sua avaliação. Abra uma para reagir, comentar e aprovar.':'Tudo em dia. Nenhuma arte esperando avaliação.'):tab==='done'?(nDone===1?'1 arte aprovada':nDone+' artes aprovadas')+', guardadas para consulta.':'Artes arquivadas ou recusadas. Só você vê esta aba.';
  const hb=$('#herobg');if(hb){const pool=all.filter(a=>stateOf(a)===tab).sort((x,y)=>(y.at||0)-(x.at||0)).map(a=>{const l=latest(a);return l?thumbOf(l):null;}).filter(Boolean).slice(0,18);const key=pool.length+'|'+pool.map(s=>s.length).join(',');if(hb.dataset.k!==key){hb.dataset.k=key;const src=pool.length?pool:[];hb.innerHTML=src.length?Array.from({length:18},(_,i)=>'<span style="background-image:url(\''+src[i%src.length]+'\')"></span>').join(''):'';}}
  const term=q.trim().toLowerCase();
  const inTab=all.filter(a=>stateOf(a)===tab&&(!term||(a.title||'').toLowerCase().includes(term)));
  const cnt=k=>inTab.filter(a=>k==='all'?true:k==='none'?!catLabel(a.cat):a.cat===k).length;
  const nNone=cnt('none');
  if(cat==='none'&&!nNone)cat='all';
  $('#cats').innerHTML='<button class="fchip" data-cat="all" aria-pressed="'+(cat==='all')+'">Todas <i>'+inTab.length+'</i></button>'+CATS.map(([k,l])=>'<button class="fchip" data-cat="'+k+'" aria-pressed="'+(cat===k)+'">'+l+' <i>'+cnt(k)+'</i></button>').join('')+(nNone?'<button class="fchip" data-cat="none" aria-pressed="'+(cat==='none')+'">Sem tipo <i>'+nNone+'</i></button>':'');
  let list=inTab.filter(a=>cat==='all'?true:cat==='none'?!catLabel(a.cat):a.cat===cat);
  list.sort((a,b)=>tab==='done'?doneAtOf(b)-doneAtOf(a):(b.at||0)-(a.at||0));
  renderBulk(list);
  const g=$('#grid');
  if(!list.length){
    g.className='';
    const filtered=term||cat!=='all';
    g.innerHTML='<div class="empty"><strong>'+(filtered?'Nada encontrado':tab==='open'?'Nenhuma arte esperando aprovação':tab==='done'?'Nenhuma arte aprovada ainda':'Nenhuma arte arquivada')+'</strong>'+(filtered?(cat!=='all'?'Não há artes de '+esc(catLabel(cat)||'sem tipo')+' aqui.':'Tente outro nome.'):tab==='open'?(isAdmin?'Clique em “Nova arte” para enviar a primeira.':'Quando uma arte for enviada, ela aparece aqui.'):'As artes que você marcar como aprovadas ficam guardadas aqui para consulta.')+'</div>';
    return;
  }
  g.className='grid';
  g.innerHTML=list.map(a=>{
    const l=latest(a);const t=tally(a.latestVotes);const[s,sl]=status(t);
    const th=l?thumbOf(l):null;const n=l?itemsOf(l).length:0;
    const kinds=l?itemsOf(l)[0]:null;
    const chip=stateOf(a)==='arch'?'<span class="chip no">'+(a.archived===true?'Arquivada':'Recusada')+'</span>':isDone(a)?'<span class="chip ok">Aprovada em '+esc(fmtDay(doneAtOf(a)))+'</span>':'<span class="chip '+s+'">'+sl+'</span>';
    const rx=[['👍',t.joinha],['❤️',t.amei],['😐',t.neutro],['🤨',t.nao]].filter(x=>x[1]).map(x=>x[0]+' '+x[1]).join('  ');
    const kick=[catLabel(a.cat),l&&l.n>1?'Versão '+l.n:''].filter(Boolean).join(' · ');
    return '<button class="card" data-open="'+esc(a.id)+'"><div class="thumb">'+(th?'<img alt="" loading="lazy" src="'+esc(th)+'">':'<span class="ph">'+esc(kinds?KIND[kinds.kind]:'Sem arquivo')+'</span>')+(n>1?'<span class="badge">'+I_FILES+n+'</span>':'')+'</div><div class="meta">'+(kick?'<span class="kicker">'+esc(kick)+'</span>':'')+'<h3>'+esc(nice(a.title)||'Sem título')+'</h3><div class="foot">'+chip+(rx?'<span class="rx">'+rx+'</span>':'')+(t.aprovado?'<span class="v-ok">'+I_CHECK+t.aprovado+'</span>':'')+(t.recusado?'<span class="v-no">'+I_X+t.recusado+'</span>':'')+'</div></div></button>';
  }).join('');
}

/* ---- aprovar em lote ---- */
let bulkList=[];
function renderBulk(list){
  const b=$('#bulk');if(!b)return;
  bulkList=tab==='open'&&cat!=='all'&&cat!=='none'?list.filter(a=>latest(a)&&!(a.latestVotes||[]).some(v=>v.uid===uid&&v.decision==='aprovado')):[];
  if(tab!=='open'||cat==='all'||cat==='none'||!list.length){b.innerHTML='';bulkConfirm=false;return;}
  const lb=esc(catLabel(cat)),n=bulkList.length;
  if(!n){b.innerHTML='<span class="sub">'+I_CHECK+' Você já aprovou todas as artes de '+lb+'.</span>';bulkConfirm=false;return;}
  b.innerHTML=bulkConfirm
    ?'<span class="sub">Aprovar '+n+(n>1?' artes':' arte')+' de '+lb+' em seu nome?</span><button class="btn small ok-btn" data-act="bulk-go">Confirmar</button><button class="btn small" data-act="bulk-cancel">Cancelar</button>'
    :'<button class="btn small ok-btn" data-act="bulk">'+I_CHECK+' Aprovar todas de '+lb+' ('+n+')</button><span class="sub">Ou abra cada arte para avaliar uma por uma.</span>';
}
async function bulkApprove(btn){
  await askName();
  const list=bulkList.slice();if(!list.length)return;
  if(btn){btn.disabled=true;btn.textContent='Aprovando…';}
  let ok=0;
  for(const a of list){
    const l=latest(a);if(!l)continue;const now=Date.now();
    try{await setDoc(doc(db,'arts',a.id,'versions',l.id,'votes',uid),{decision:'aprovado',decisionAt:now,name:myName,at:now},{merge:true});if(isAdmin)await setDoc(doc(db,'arts',a.id),{done:true,doneAt:now},{merge:true});ok++;}catch(e){console.error(e);}
  }
  bulkConfirm=false;renderList();
  toast(ok===list.length?ok+(ok>1?' artes aprovadas.':' arte aprovada.'):'Aprovei '+ok+' de '+list.length+'. Tente de novo para as restantes.');
}

/* ---- detalhe ---- */
function openArt(id){
  const a=arts.get(id);if(!a)return;const l=latest(a);
  cur={artId:id,vid:l?l.id:null,votes:[],comments:[],unsubs:[],confirmDelete:false,stageKey:null,itemIdx:0,showTok:0};
  buildDetail();subscribeDetail();
  if(!a.versions.length)getDocs(query(collection(db,'arts',id,'versions'),orderBy('n'))).then(sn=>{
    if(!cur||cur.artId!==id||a.versions.length||!sn.docs.length)return;
    a.versions=sn.docs.map(d=>({id:d.id,...d.data()}));selectVersion(latest(a).id);
  }).catch(e=>console.error(e));
}
function selectVersion(vid){
  cur.unsubs.forEach(u=>u());cur.unsubs=[];cur.vid=vid;cur.votes=[];cur.comments=[];cur.confirmDelete=false;cur.stageKey=null;cur.itemIdx=0;
  subscribeDetail();refresh();
}
function subscribeDetail(){
  if(!cur.vid)return;const me=cur;const {artId,vid}=cur;
  cur.unsubs.push(onSnapshot(collection(db,'arts',artId,'versions',vid,'votes'),s=>{if(cur!==me)return;cur.votes=s.docs.map(x=>({uid:x.id,...x.data()}));refreshSide();}));
  cur.unsubs.push(onSnapshot(query(collection(db,'arts',artId,'versions',vid,'comments'),orderBy('at')),s=>{if(cur!==me)return;cur.comments=s.docs.map(x=>({id:x.id,...x.data()}));refreshSide();}));
}
const detailEyebrow=a=>'Arte'+(catLabel(a.cat)?' · '+esc(catLabel(a.cat)):'')+(isDone(a)?' · aprovada em '+esc(fmtDay(doneAtOf(a))):'');
function closeDetail(){if(cur){cur.unsubs.forEach(u=>u());cur=null;}refresh();}
function buildDetail(){
  const a=arts.get(cur.artId);
  $('#view').innerHTML='<button class="back" data-act="back">'+I_BACK+' '+(stateOf(a)==='done'?'Aprovadas':stateOf(a)==='arch'?'Arquivo':'Em aprovação')+'</button>'+
  '<div class="pagehead" style="padding-top:10px"><div><h1>'+esc(nice(a.title)||'Sem título')+'</h1><div class="dmeta" id="d-eyebrow">'+detailEyebrow(a)+'</div></div></div>'+
  '<div class="detail" style="padding-top:22px"><div class="stage" id="stage"></div><div class="side">'+
  '<section id="s-feedback"></section>'+
  '<section><h2>Comentários</h2><div class="comments" id="s-comments"></div><div><label class="lbl" for="c-text">Seu comentário<textarea id="c-text" placeholder="O que ajustar, o que ficou bom…"></textarea></label><div class="row" style="margin-top:10px"><button class="btn gold-btn" data-act="comment">Comentar</button></div></div></section>'+
  '<section id="s-admin"></section></div></div>';
  refresh();
}
function refreshStage(){
  if(!cur)return;const a=arts.get(cur.artId);const st=$('#stage');if(!a||!st)return;
  const key=cur.vid+'|'+sigOf(a)+'|'+isAdmin;
  if(cur.stageKey===key&&$('#media'))return;
  cur.stageKey=key;
  const v=a.versions.find(x=>x.id===cur.vid);
  const its=itemsOf(v);if(cur.itemIdx>=its.length)cur.itemIdx=0;
  const tabs='<div class="vtabs" role="tablist">'+a.versions.map(x=>'<button class="vtab" role="tab" data-ver="'+esc(x.id)+'" aria-selected="'+(x.id===cur.vid)+'">Versão '+x.n+(x===latest(a)?' · atual':'')+'</button>').join('')+'</div>';
  const strip=its.length>1?'<div class="strip" id="strip">'+its.map((it,i)=>'<div class="sw"'+(isAdmin?' draggable="true" data-si="'+i+'"':'')+'><button class="sth" data-item="'+i+'" aria-selected="'+(i===cur.itemIdx)+'" title="'+esc(it.name||KIND[it.kind])+'">'+(it.thumb?'<img alt="" src="'+esc(it.thumb)+'">':'<span>'+esc(KIND[it.kind])+'</span>')+'<i class="num">'+(i+1)+'</i></button></div>').join('')+'</div>'+(isAdmin?'<div class="reorder"><span class="sub">Arraste as miniaturas para mudar a ordem, ou use os botões no arquivo selecionado.</span><span class="row"><button class="btn small" data-mvs="-1">'+I_PREV+' Para trás</button><button class="btn small" data-mvs="1">Para frente '+I_NEXT+'</button></span></div>':''):'';
  const info=v?'<div class="vinfo"><div class="sub">Versão '+v.n+' · enviada em '+fmt(v.at)+(its.length?' · '+its.length+(its.length>1?' arquivos':' arquivo'):'')+'</div>'+(v.note?'<p>'+esc(v.note)+'</p>':'')+'</div>':'';
  st.innerHTML=tabs+'<div class="media" id="media"></div>'+strip+info;
  showItem();
}
async function showItem(){
  if(!cur)return;
  const a=arts.get(cur.artId);const v=a&&a.versions.find(x=>x.id===cur.vid);const its=itemsOf(v);
  const m=$('#media');if(!m)return;
  document.querySelectorAll('.sth').forEach(b=>b.setAttribute('aria-selected',+b.dataset.item===cur.itemIdx));
  if(!a.versions.length){m.innerHTML='<div class="note" style="padding:60px">Carregando…</div>';return;}
  const it=its[cur.itemIdx];
  if(!it){m.innerHTML='<div class="note" style="padding:60px">Nenhum arquivo nesta versão.</div>';return;}
  const tok=++cur.showTok;
  m.innerHTML=(it.thumb?'<img alt="Carregando" src="'+esc(it.thumb)+'" style="filter:blur(2px)">':'<div class="note" style="padding:60px">Carregando…</div>');
  if(it.kind==='pdf'){
    let prev=null;try{prev=await loadPrev(cur.artId,cur.vid,it);}catch(e){console.error(e);}
    if(!cur||tok!==cur.showTok)return;
    m.innerHTML='<div class="pdfview">'+(prev?'<a href="'+esc(prev)+'" target="_blank" rel="noopener" style="display:contents"><img alt="Prévia da primeira página" src="'+esc(prev)+'"></a>':'<div class="note" style="padding:40px">Prévia indisponível.</div>')+'<div class="sub">'+esc(it.name||'PDF')+(it.size?' · '+fmtSize(it.size):'')+' · prévia da 1ª página</div><div class="row" style="justify-content:center"><a id="pdf-open" class="btn gold-btn disabled" target="_blank" rel="noopener">Carregando PDF…</a><a id="pdf-dl" class="btn disabled" download="'+esc(it.name||'arquivo.pdf')+'">Baixar</a></div></div>';
    let u=null;try{u=await loadItem(cur.artId,cur.vid,it);}catch(e){console.error(e);}
    if(!cur||tok!==cur.showTok||!u)return;
    const o=$('#pdf-open'),d=$('#pdf-dl');if(!o)return;
    o.href=u;o.textContent='Abrir PDF';o.classList.remove('disabled');d.href=u;d.classList.remove('disabled');
    return;
  }
  let src=null;
  try{src=await loadItem(cur.artId,cur.vid,it);}catch(e){console.error(e);}
  if(!cur||tok!==cur.showTok)return;
  if(!src){m.innerHTML='<div class="note" style="padding:60px">Não foi possível carregar este arquivo.</div>';return;}
  const u=esc(src),nm=esc(it.name||KIND[it.kind]);
  if(it.kind==='image')m.innerHTML='<a href="'+u+'" target="_blank" rel="noopener" style="display:contents"><img alt="'+nm+'" src="'+u+'"></a>';
  else if(it.kind==='video')m.innerHTML='<video controls playsinline src="'+u+'"></video>';
  else m.innerHTML='<div class="filecard"><div class="ftype">'+esc(KIND[it.kind])+'</div><div class="fname">'+nm+'</div>'+(it.size?'<div class="sub">'+fmtSize(it.size)+'</div>':'')+'<div class="row" style="justify-content:center"><a class="btn gold-btn" href="'+u+'" target="_blank" rel="noopener">Abrir</a>'+(it.kind==='link'?'':'<a class="btn" href="'+u+'" download="'+nm+'">Baixar</a>')+'</div></div>';
}
function refreshSide(){
  if(!cur||!$('#s-feedback'))return;
  const a=arts.get(cur.artId);
  const my=cur.votes.find(v=>v.uid===uid)||{};
  const t=tally(cur.votes);const[s,sl]=status(t);
  $('#s-feedback').innerHTML=
   '<div class="row" style="justify-content:space-between"><h2>Sua avaliação</h2><span class="chip '+s+'">'+sl+'</span></div>'+
   '<div class="reacts">'+REACTS.map(([k,em,lb])=>'<button class="react'+(k==='nao'?' nao':'')+'" data-react="'+k+'" aria-pressed="'+(my.reaction===k)+'"><span class="em">'+em+'</span><span class="lb">'+lb+'</span><b>'+t[k]+'</b></button>').join('')+'</div>'+
   '<div class="decide"><button class="dec ok" data-dec="aprovado" aria-pressed="'+(my.decision==='aprovado')+'">Aprovado<small>'+t.aprovado+'</small></button><button class="dec no" data-dec="recusado" aria-pressed="'+(my.decision==='recusado')+'">Recusado<small>'+t.recusado+'</small></button></div>'+
   '<div class="note">Clique de novo para desfazer sua escolha.</div>'+
   (cur.votes.some(v=>v.decision||v.reaction)?'<div class="reg"><div class="eyebrow">Registro de avaliações</div>'+cur.votes.filter(v=>v.decision||v.reaction).sort((x,y)=>(y.decisionAt||y.reactionAt||y.at||0)-(x.decisionAt||x.reactionAt||x.at||0)).map(v=>{
     const r=v.reaction?REACTS.find(x=>x[0]===v.reaction):null;
     return '<div class="rg"><div class="rgn">'+esc(v.name||'Alguém')+(v.uid===uid?' <span class="sub">(você)</span>':'')+'</div>'+
       (v.decision?'<div class="rgl '+(v.decision==='aprovado'?'ok':'no')+'"><b>'+(v.decision==='aprovado'?'APROVOU':'RECUSOU')+'</b><span>'+fmtFull(v.decisionAt||v.at)+'</span></div>':'')+
       (r?'<div class="rgl"><b>'+r[1]+' '+esc(r[2])+'</b><span>'+fmtFull(v.reactionAt||v.at)+'</span></div>':'')+'</div>';}).join('')+'</div>':'');
  $('#s-comments').innerHTML=cur.comments.length?cur.comments.map(c=>'<div class="cm"><div class="whoc"><b>'+esc(c.uid===uid?'Você':(c.name||'Alguém'))+'</b><span>'+fmt(c.at)+((c.uid===uid||isAdmin)?' · <button class="linklike" data-delc="'+esc(c.id)+'">apagar</button>':'')+'</span></div><p>'+esc(c.text)+'</p></div>').join(''):'<div class="note">Ainda sem comentários nesta versão.</div>';
  const eb=$('#d-eyebrow');if(eb)eb.innerHTML=detailEyebrow(a);
  const ad=$('#s-admin');ad.hidden=!isAdmin;
  if(isAdmin)ad.innerHTML='<h2>Gerenciar</h2><div class="lbl"><span>Tipo de conteúdo</span>'+catPicker('d-cat',a.cat)+'</div><div class="adm">'+
    (stateOf(a)==='arch'?'<button class="btn small gold-btn" data-act="unarch">Restaurar para aprovação</button>':(isDone(a)?'<button class="btn small" data-act="reopen">Reabrir para aprovação</button>':'<button class="btn small gold-btn" data-act="done">Marcar como aprovada</button>')+'<button class="btn small" data-act="arch">Arquivar (só eu vejo)</button>')+
    '<button class="btn small" data-act="addfiles">Adicionar arquivos a esta versão</button><button class="btn small" data-act="newver">Enviar nova versão</button>'+
    (cur.confirmDelete?'<button class="btn small danger" data-act="del-confirm">Confirmar exclusão da arte</button><button class="btn small" data-act="del-cancel">Cancelar</button>':'<button class="btn small danger" data-act="del">Excluir arte</button>')+'</div>';
}
function refresh(){
  renderNav();
  if(sec==='req')return renderReq();
  if(sec==='plan')return renderPlan();
  if(cur){const ca=arts.get(cur.artId);if(ca&&!isAdmin&&stateOf(ca)==='arch'){closeDetail();return;}if(!$('#stage')){buildDetail();return;}refreshStage();refreshSide();}else renderList();
}

/* ---- ações ---- */
async function setVote(patch){
  if(!cur)return;await askName();
  const {artId,vid}=cur;
  const prev=cur.votes.find(v=>v.uid===uid)||{};
  const now=Date.now();
  const next={reaction:prev.reaction||null,decision:prev.decision||null,reactionAt:prev.reactionAt||(prev.reaction?prev.at:null)||null,decisionAt:prev.decisionAt||(prev.decision?prev.at:null)||null,...patch,name:myName,at:now};
  if('reaction' in patch)next.reactionAt=patch.reaction?now:null;
  if('decision' in patch)next.decisionAt=patch.decision?now:null;
  cur.votes=[...cur.votes.filter(v=>v.uid!==uid),{uid,...next}];refreshSide();
  try{
    await setDoc(doc(db,'arts',artId,'versions',vid,'votes',uid),next);
    if(isAdmin&&patch.decision==='aprovado'){await setDoc(doc(db,'arts',artId),{done:true,doneAt:now},{merge:true});toast('Aprovada e movida para Aprovadas.');}
  }catch(e){console.error(e);toast('Não foi possível salvar. Tente de novo.');}
}
async function addComment(){
  const ta=$('#c-text');const text=ta.value.trim();if(!text||!cur)return;await askName();
  const {artId,vid}=cur;ta.value='';
  try{await addDoc(collection(db,'arts',artId,'versions',vid,'comments'),{uid,name:myName,text,at:Date.now()});}catch(e){console.error(e);ta.value=text;toast('Não foi possível enviar o comentário.');}
}
async function setArch(flag){
  const id=cur.artId;
  try{await setDoc(doc(db,'arts',id),flag?{archived:true,unarchived:false,done:false,doneAt:null}:{archived:false,unarchived:true,reopened:true},{merge:true});
    toast(flag?'Arte movida para o Arquivo. Só você vê.':'Arte restaurada para aprovação.');tab=flag?'arch':'open';closeDetail();}
  catch(e){console.error(e);toast('Não foi possível salvar.');}
}
async function setDone(flag){
  const id=cur.artId;
  try{await setDoc(doc(db,'arts',id),flag?{done:true,doneAt:Date.now(),reopened:false,archived:false}:{done:false,doneAt:null,reopened:true},{merge:true});
    toast(flag?'Arte movida para Aprovadas.':'Arte reaberta para aprovação.');tab=flag?'done':'open';closeDetail();}
  catch(e){console.error(e);toast('Não foi possível salvar.');}
}
async function deleteArt(){
  const a=arts.get(cur.artId);const id=a.id;closeDetail();
  try{
    for(const v of a.versions){
      for(const sub of ['votes','comments']){const s=await getDocs(collection(db,'arts',id,'versions',v.id,sub));for(const d of s.docs)await deleteDoc(d.ref);}
      await deleteDoc(doc(db,'arts',id,'versions',v.id));
    }
    const f=await getDocs(collection(db,'arts',id,'files'));for(const d of f.docs)await deleteDoc(d.ref);
    await deleteDoc(doc(db,'arts',id));toast('Arte excluída.');
  }catch(e){console.error(e);toast('Não foi possível excluir tudo.');}
}

/* ---- envio ---- */
async function shrink(file,maxSide,limitChars){
  const bmp=await createImageBitmap(file);
  let side=maxSide,qq=.88;
  for(let i=0;i<8;i++){
    const k=Math.min(1,side/Math.max(bmp.width,bmp.height));
    const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);
    const url=c.toDataURL('image/jpeg',qq);
    if(url.length<=limitChars)return url;
    qq=Math.max(.5,qq-.08);side=Math.round(side*.85);
  }
  throw new Error('imagem grande demais, reduza o tamanho e tente de novo');
}
let pdfLib=null;
async function loadPdfJs(){
  if(pdfLib)return pdfLib;
  const base='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  await new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=base+'pdf.min.js';sc.onload=res;sc.onerror=()=>rej(new Error('não consegui carregar o leitor de PDF'));document.head.appendChild(sc);});
  const w=await (await fetch(base+'pdf.worker.min.js')).text();
  window.pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([w],{type:'text/javascript'}));
  return pdfLib=window.pdfjsLib;
}
async function pdfPage1(buf){
  const lib=await loadPdfJs();
  const pdf=await lib.getDocument({data:buf}).promise;
  const page=await pdf.getPage(1);
  const v0=page.getViewport({scale:1});
  const vp=page.getViewport({scale:Math.min(4,1600/Math.max(v0.width,v0.height))});
  const cv=document.createElement('canvas');cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);
  const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
  await page.render({canvasContext:cx,viewport:vp}).promise;
  return cv;
}
function shrinkCanvas(cv,maxSide,limitChars){
  let side=maxSide,qq=.88;
  for(let i=0;i<8;i++){
    const k=Math.min(1,side/Math.max(cv.width,cv.height));
    const c=document.createElement('canvas');c.width=Math.round(cv.width*k);c.height=Math.round(cv.height*k);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(cv,0,0,c.width,c.height);
    const url=c.toDataURL('image/jpeg',qq);
    if(url.length<=limitChars)return url;
    qq=Math.max(.5,qq-.08);side=Math.round(side*.85);
  }
  throw new Error('prévia grande demais');
}
const prevCache=new Map();
async function loadPrev(artId,vid,it){
  const k=artId+'/'+vid+'/'+it.id;
  if(prevCache.has(k))return prevCache.get(k);
  let out=null;
  if(it.prevChunks){
    const parts=await Promise.all(Array.from({length:it.prevChunks},(_,i)=>getDoc(doc(db,'arts',artId,'files',vid+'_'+it.id+'p_'+i))));
    out=parts.map(p=>p.exists()?p.data().d:'').join('')||null;
  }
  if(!out){
    const u=await loadItem(artId,vid,it);if(!u)return null;
    const buf=await (await fetch(u)).arrayBuffer();
    out=shrinkCanvas(await pdfPage1(buf),1400,CHUNK);
  }
  prevCache.set(k,out);return out;
}
const readDataUrl=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(new Error('não consegui ler '+f.name));r.readAsDataURL(f);});
function pdfsSemPrevia(){
  const out=[];
  arts.forEach(a=>a.versions.forEach(v=>itemsOf(v).forEach(it=>{if(it.kind==='pdf'&&!it.thumb)out.push({art:a,v,it});})));
  return out;
}
let bfRunning=false;
function renderPdfBackfill(){
  if(!$('#pdfbf')&&$('#grid'))$('#grid').insertAdjacentHTML('beforebegin','<div id="pdfbf"></div>');
  const el=$('#pdfbf');if(!el)return;
  if(bfRunning)return;
  const n=isAdmin?pdfsSemPrevia().length:0;
  el.innerHTML=n?'<div class="bfbar"><span>'+n+(n>1?' PDFs estão':' PDF está')+' sem prévia de imagem.</span><button class="btn small gold-btn" data-act="bf">Gerar prévias</button></div>':'';
}
async function backfillPdfs(){
  if(bfRunning)return;bfRunning=true;
  const list=pdfsSemPrevia();const el=$('#pdfbf');
  const porVersao=new Map();
  list.forEach(x=>{const k=x.art.id+'|'+x.v.id;if(!porVersao.has(k))porVersao.set(k,[]);porVersao.get(k).push(x);});
  let feitos=0,falhas=0;
  for(const [k,xs] of porVersao){
    const [artId,vid]=k.split('|');const upd={};
    for(const x of xs){
      if(el)el.innerHTML='<div class="bfbar"><span>Gerando prévias… '+(feitos+falhas+1)+' de '+list.length+'</span></div>';
      try{
        const u=await loadItem(artId,vid,x.it);if(!u)throw new Error('sem arquivo');
        const cv=await pdfPage1(await (await fetch(u)).arrayBuffer());
        const thumb=shrinkCanvas(cv,420,45000);
        const pc=await saveChunks(artId,vid,x.it.id+'p',shrinkCanvas(cv,1400,CHUNK));
        upd[x.it.id]={thumb,prevChunks:pc};feitos++;
      }catch(e){console.error('prévia',x.it.name,e);falhas++;}
    }
    if(Object.keys(upd).length){
      try{
        const snap=await getDoc(doc(db,'arts',artId,'versions',vid));
        const items=(snap.data().items||[]).map(i=>upd[i.id]?{...i,...upd[i.id]}:i);
        await setDoc(doc(db,'arts',artId,'versions',vid),{items},{merge:true});
      }catch(e){console.error(e);falhas+=Object.keys(upd).length;feitos-=Object.keys(upd).length;}
    }
  }
  bfRunning=false;renderPdfBackfill();
  toast(feitos+(feitos===1?' prévia gerada':' prévias geradas')+(falhas?', '+falhas+' não deu certo.':'.'));
}
function kindOf(f){const t=f.type||'';if(t.startsWith('image/'))return'image';if(t.startsWith('video/'))return'video';if(t==='application/pdf'||/\.pdf$/i.test(f.name))return'pdf';return'file';}
async function saveChunks(artId,vid,itemId,data){
  const n=Math.ceil(data.length/CHUNK);
  for(let i=0;i<n;i+=4){
    await Promise.all(Array.from({length:Math.min(4,n-i)},(_,j)=>setDoc(doc(db,'arts',artId,'files',vid+'_'+itemId+'_'+(i+j)),{d:data.slice((i+j)*CHUNK,(i+j+1)*CHUNK)})));
  }
  return n;
}
let pending=[];
function renderPending(){
  const el=$('#u-list');if(!el)return;
  el.innerHTML=(pending.length>1?'<div class="sub" style="padding-bottom:4px">Arraste para mudar a ordem. Os arquivos aparecem na ordem desta lista.</div>':'')+pending.map((f,i)=>'<div class="pf" draggable="true" data-pi="'+i+'"><span class="grip">'+I_GRIP+'</span><span class="pfn"><b>'+(i+1)+'.</b> '+esc(f.name)+' <span class="sub">'+fmtSize(f.size)+'</span></span><span class="pfb">'+(i>0?'<button type="button" class="linklike" data-mvp="'+i+',-1" title="Subir">▲</button>':'')+(i<pending.length-1?'<button type="button" class="linklike" data-mvp="'+i+',1" title="Descer">▼</button>':'')+'<button type="button" class="linklike" data-rm="'+i+'">remover</button></span></div>').join('');
  $('#u-drop').classList.toggle('has',pending.length>0);
}
function openUpload(mode,artId){
  pending=[];
  const a=artId?arts.get(artId):null;
  const ttl=mode==='new'?'Nova arte':mode==='add'?'Adicionar arquivos à versão atual':'Nova versão de “'+esc(a.title)+'”';
  $('#modal-root').innerHTML='<div class="overlay"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="m-t"><h2 id="m-t">'+ttl+'</h2>'+
   (mode==='new'?'<label class="lbl" for="u-title">Nome da arte<input type="text" id="u-title" placeholder="Ex.: Post aniversário de 1 ano"></label><div class="lbl"><span>Tipo de conteúdo</span>'+catPicker('u-cat',cat!=='all'&&cat!=='none'?cat:'')+'</div>':'')+
   '<label class="drop" id="u-drop" for="u-file"><span>Clique para escolher os arquivos<br><small>Imagens, PDF, vídeos e outros (até 12 MB cada, exceto imagens). Pode escolher vários.</small></span><input type="file" id="u-file" multiple></label>'+
   '<div id="u-list"></div>'+
   '<label class="lbl" for="u-link">Ou cole um link (Drive, YouTube…), opcional<input type="text" id="u-link" placeholder="https://"></label>'+
   (mode==='add'?'':'<label class="lbl" for="u-note">'+(mode==='version'?'O que mudou nesta versão':'Observação para quem vai avaliar')+' (opcional)<textarea id="u-note"></textarea></label>')+
   '<div class="err" id="u-err"></div><div class="row" style="justify-content:flex-end"><button class="btn" data-act="m-cancel">Cancelar</button><button class="btn gold-btn" data-act="m-send" data-mode="'+mode+'" data-art="'+esc(artId||'')+'">Enviar</button></div></div></div>';
  const f=$('#u-file');
  const add=files=>{pending=pending.concat([...files]);renderPending();f.value='';};
  f.addEventListener('change',()=>add(f.files));
  const drop=$('#u-drop');drop.addEventListener('dragover',e=>e.preventDefault());
  drop.addEventListener('drop',e=>{e.preventDefault();add(e.dataTransfer.files);});
}
async function sendUpload(mode,artId,btn){
  const err=$('#u-err');err.textContent='';
  const te=$('#u-title');const title=te?te.value.trim():'';
  const ne=$('#u-note');const note=ne?ne.value.trim():'';
  let link=$('#u-link').value.trim();
  if(link&&!/^https?:\/\//i.test(link))link='https://'+link;
  const ce=document.querySelector('input[name="u-cat"]:checked');const ucat=ce?ce.value:'';
  if(mode==='new'&&!title){err.textContent='Dê um nome para a arte.';return;}
  if(mode==='new'&&!ucat){err.textContent='Escolha o tipo de conteúdo.';return;}
  if(!pending.length&&!link){err.textContent='Escolha ao menos um arquivo ou cole um link.';return;}
  const big=pending.find(f=>kindOf(f)!=='image'&&f.size>MAX_FILE);
  if(big){err.textContent='“'+big.name+'” passa de 12 MB. Envie esse arquivo como link (Drive, YouTube).';return;}
  const a=artId?arts.get(artId):null;
  const cv=a?a.versions.find(x=>x.id===cur.vid):null;
  const existing=mode==='add'?itemsOf(cv):[];
  if(existing.length+pending.length+(link?1:0)>MAX_ITEMS){err.textContent='Cada versão aceita até '+MAX_ITEMS+' arquivos.';return;}
  btn.disabled=true;
  try{
    const id=mode==='new'?doc(collection(db,'arts')).id:artId;
    const n=mode==='version'?a.versions.length+1:mode==='add'?cv.n:1;
    const vid='v'+n;
    const items=[];
    for(let i=0;i<pending.length;i++){
      const f=pending[i];btn.textContent='Enviando '+(i+1)+' de '+(pending.length+(link?1:0))+'…';
      const kind=kindOf(f);const itemId='i'+Date.now().toString(36)+i;
      const it={id:itemId,kind,name:f.name,size:f.size};
      let data;
      if(kind==='image'){data=await shrink(f,1800,CHUNK);it.thumb=await shrink(f,420,45000);}
      else data=await readDataUrl(f);
      it.chunks=await saveChunks(id,vid,itemId,data);
      if(kind==='pdf'){
        try{
          const cv=await pdfPage1(await f.arrayBuffer());
          it.thumb=shrinkCanvas(cv,420,45000);
          it.prevChunks=await saveChunks(id,vid,itemId+'p',shrinkCanvas(cv,1400,CHUNK));
        }catch(e){console.error('prévia do PDF',e);}
      }
      items.push(it);
    }
    if(link)items.push({id:'l'+Date.now().toString(36),kind:'link',name:link.replace(/^https?:\/\//i,'').slice(0,60),url:link});
    btn.textContent='Salvando…';
    if(mode==='add'){
      await setDoc(doc(db,'arts',id,'versions',vid),{items:[...existing,...items]},{merge:true});
    }else{
      await setDoc(doc(db,'arts',id,'versions',vid),{n,items,note,at:Date.now()});
      await setDoc(doc(db,'arts',id),mode==='new'?{title,cat:ucat,at:Date.now(),done:false}:{at:Date.now(),done:false,doneAt:null,reopened:false,archived:false,unarchived:false},{merge:true});
    }
    $('#modal-root').innerHTML='';
    toast(mode==='new'?'Arte enviada para aprovação.':mode==='add'?'Arquivos adicionados.':'Nova versão enviada.');
    if(cur){cur.stageKey=null;if(mode==='version')selectVersion(vid);else refresh();}
  }catch(e){console.error(e);err.textContent='Não foi possível enviar: '+(e&&e.message||'tente de novo');btn.disabled=false;btn.textContent='Enviar';}
}
function askPin(){
  $('#modal-root').innerHTML='<div class="overlay"><form class="modal" id="f-pin"><h2 class="gold">Acesso Lauany Tibes</h2><div class="note">Digite a senha de envio de artes.</div><input type="password" id="p-in" autocomplete="off"><div class="err" id="p-err"></div><div class="row" style="justify-content:flex-end"><button class="btn" type="button" data-act="m-cancel">Cancelar</button><button class="btn gold-btn" type="submit">Entrar</button></div></form></div>';
  $('#p-in').focus();
  $('#f-pin').addEventListener('submit',async e=>{e.preventDefault();if(adminPinHash&&await sha256($('#p-in').value)===adminPinHash){isAdmin=true;ls.set('aliat_admin','1');$('#modal-root').innerHTML='';renderWho();refresh();}else $('#p-err').textContent='Senha incorreta.';});
}

/* ---- seções ---- */
function renderNav(){
  const nOpen=[...arts.values()].filter(a=>stateOf(a)==='open').length;
  const mine=[...reqs.values()].filter(r=>isAdmin||r.uid===uid);
  const nNew=isAdmin?mine.filter(r=>(r.status||'nova')==='nova').length:mine.filter(r=>(r.status||'nova')!=='feita').length;
  $('#secnav').innerHTML='<button class="tab" role="tab" data-sec="arts" aria-selected="'+(sec==='arts')+'">Artes <span class="count">'+nOpen+'</span></button><button class="tab" role="tab" data-sec="req" aria-selected="'+(sec==='req')+'">Solicitações'+(nNew?' <span class="count">'+nNew+'</span>':'')+'</button><button class="tab" role="tab" data-sec="plan" aria-selected="'+(sec==='plan')+'">Calendário</button>';
}
function goSec(s){if(sec===s)return;try{history.replaceState(null,'',s==='plan'?'#calendario':s==='req'?'#solicitacoes':location.pathname)}catch(e){}if(cur){cur.unsubs.forEach(u=>u());cur=null;}sec=s;$('#view').innerHTML='';refresh();window.scrollTo(0,0);}

/* ---- solicitações ---- */
function subscribeReqs(){
  onSnapshot(collection(db,'requests'),snap=>{
    reqs.clear();snap.docs.forEach(d=>reqs.set(d.id,{id:d.id,...d.data()}));
    renderNav();if(sec==='req')renderReq();
  },e=>{console.error(e);});
}
const fmtDue=s=>{if(!s)return'';const[y,m,d]=s.split('-');return d+'/'+m+'/'+y;};
const todayStr=()=>{const t=new Date();return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');};
function renderReqFiles(){
  const el=$('#r-files');if(!el)return;
  el.innerHTML=reqPending.map((f,i)=>'<div class="pf" style="cursor:default"><span class="pfn">'+esc(f.name)+' <span class="sub">'+fmtSize(f.size)+'</span></span><span class="pfb"><button type="button" class="linklike" data-rrm="'+i+'">remover</button></span></div>').join('');
  $('#r-drop').classList.toggle('has',reqPending.length>0);
}
function renderReq(){
  const v=$('#view');
  if(!$('#req-form')){
    reqPending=[];
    v.innerHTML='<div class="pagehead"><div><h1>Peça um conteúdo</h1><p class="lede">Descreva o que precisa e acompanhe o andamento aqui.</p></div></div>'+
    '<div class="reqwrap"><form class="panelf" id="req-form" novalidate><h2>Nova solicitação</h2>'+
    '<label class="lbl" for="r-name">Seu nome<input type="text" id="r-name" autocomplete="name" maxlength="60" placeholder="Nome e sobrenome" value="'+esc(myName)+'"></label>'+
    '<label class="lbl" for="r-title">O que você precisa<input type="text" id="r-title" maxlength="120" placeholder="Ex.: Post sobre o prazo do IR"></label>'+
    '<div class="lbl"><span>Tipo de conteúdo (opcional)</span>'+catPicker('r-cat','')+'</div>'+
    '<label class="lbl" for="r-desc">Descrição<textarea id="r-desc" placeholder="Conte brevemente o que deve ter, para quem é e se há alguma referência."></textarea></label>'+
    '<label class="lbl" for="r-due">Prazo desejado (opcional)<input type="date" id="r-due" min="'+todayStr()+'"></label>'+
    '<label class="drop" id="r-drop" for="r-file"><span>Anexar arquivos (opcional)<br><small>Imagens, PDF, documentos… até 5 arquivos de 12 MB cada.</small></span><input type="file" id="r-file" multiple></label><div id="r-files"></div>'+
    '<div class="err" id="r-err"></div><button class="btn gold-btn" type="submit" id="r-send">Enviar solicitação</button></form>'+
    '<div><div class="eyebrow" id="r-head" style="padding:6px 0 14px"></div><div class="rqlist" id="req-list"></div></div></div>';
    const f=$('#r-file');
    const add=files=>{reqPending=reqPending.concat([...files]).slice(0,5);renderReqFiles();f.value='';};
    f.addEventListener('change',()=>add(f.files));
    const dr=$('#r-drop');dr.addEventListener('dragover',e=>e.preventDefault());dr.addEventListener('drop',e=>{e.preventDefault();add(e.dataTransfer.files);});
    $('#req-form').addEventListener('submit',e=>{e.preventDefault();sendReq();});
  }
  $('#r-head').textContent=isAdmin?'Todas as solicitações':'Suas solicitações';
  const list=[...reqs.values()].filter(r=>isAdmin||r.uid===uid).sort((a,b)=>(REQORD[a.status||'nova']-REQORD[b.status||'nova'])||((a.due||'9999')<(b.due||'9999')?-1:(a.due||'9999')>(b.due||'9999')?1:0)||(b.at||0)-(a.at||0));
  const el=$('#req-list');
  if(!list.length){el.innerHTML='<div class="empty" style="padding:40px 0"><strong>Nenhuma solicitação ainda</strong>'+(isAdmin?'Os pedidos enviados pelo formulário aparecem aqui.':'Os pedidos que você enviar aparecem aqui, com o andamento.')+'</div>';return;}
  const today=todayStr();
  el.innerHTML=list.map(r=>{
    const st=r.status||'nova';const[sc,sl]=REQST[st];
    const late=r.due&&st!=='feita'&&r.due<today;
    return '<article class="rq'+(st==='feita'?' done':'')+'">'+
      '<div class="row" style="justify-content:space-between;align-items:flex-start"><h3>'+esc(r.title||'Sem título')+'</h3><span class="chip '+sc+'">'+sl+'</span></div>'+
      '<div class="row">'+(catLabel(r.cat)?'<span class="tag">'+esc(catLabel(r.cat))+'</span>':'')+'<span class="sub">'+esc(r.uid===uid?'Você':(r.name||'Alguém'))+' · '+esc(fmt(r.at))+'</span></div>'+
      (r.due?'<div class="due'+(late?' late':'')+'">Prazo: '+fmtDue(r.due)+(late?' · atrasado':'')+'</div>':'')+
      (r.desc?'<p>'+esc(r.desc)+'</p>':'')+
      (r.files&&r.files.length?'<div class="rfiles">'+r.files.map((x,i)=>'<button class="btn small" data-rdl="'+esc(r.id)+'|'+i+'">⤓ '+esc(x.name)+' <span class="sub">'+fmtSize(x.size||0)+'</span></button>').join('')+'</div>':'')+
      (isAdmin?'<div class="adm">'+Object.keys(REQST).filter(k=>k!==st).map(k=>'<button class="btn small" data-rst="'+esc(r.id)+'|'+k+'">Marcar: '+REQST[k][1]+'</button>').join('')+'<button class="btn small danger" data-rdel="'+esc(r.id)+'">'+(r._confirm?'Confirmar exclusão':'Excluir')+'</button></div>':(r.uid===uid&&st==='nova'?'<div class="adm"><button class="btn small danger" data-rdel="'+esc(r.id)+'">'+(r._confirm?'Confirmar cancelamento':'Cancelar pedido')+'</button></div>':''))+
      '</article>';
  }).join('');
}
async function sendReq(){
  const err=$('#r-err');err.textContent='';
  const name=$('#r-name').value.trim().split(/ +/).join(' ');
  const title=$('#r-title').value.trim();
  const desc=$('#r-desc').value.trim();
  const due=$('#r-due').value||'';
  const ce=document.querySelector('input[name="r-cat"]:checked');const rcat=ce?ce.value:'';
  if(name.split(' ').filter(x=>x.length>1).length<2){err.textContent='Informe nome e sobrenome.';return;}
  if(!title){err.textContent='Diga o que você precisa.';return;}
  const big=reqPending.find(f=>f.size>MAX_FILE);
  if(big){err.textContent='“'+big.name+'” passa de 12 MB. Mande um link do Drive na descrição.';return;}
  if(name!==myName){myName=name;ls.set('aliat_nome',name);renderWho();}
  const btn=$('#r-send');btn.disabled=true;
  try{
    const id=doc(collection(db,'requests')).id;
    const files=[];
    for(let i=0;i<reqPending.length;i++){
      const f=reqPending[i];btn.textContent='Enviando anexo '+(i+1)+' de '+reqPending.length+'…';
      const data=await readDataUrl(f);const fid='f'+Date.now().toString(36)+i;
      const n=Math.ceil(data.length/CHUNK);
      for(let j=0;j<n;j+=4)await Promise.all(Array.from({length:Math.min(4,n-j)},(_,k)=>setDoc(doc(db,'requests',id,'files',fid+'_'+(j+k)),{d:data.slice((j+k)*CHUNK,(j+k+1)*CHUNK)})));
      files.push({id:fid,name:f.name,size:f.size,chunks:n});
    }
    btn.textContent='Salvando…';
    await setDoc(doc(db,'requests',id),{uid,name,title,desc,due,cat:rcat,files,status:'nova',at:Date.now()});
    $('#r-title').value='';$('#r-desc').value='';$('#r-due').value='';if(ce)ce.checked=false;reqPending=[];renderReqFiles();
    toast('Solicitação enviada. Obrigada!');
  }catch(e){console.error(e);err.textContent='Não foi possível enviar: '+(e&&e.message||'tente de novo');}
  btn.disabled=false;btn.textContent='Enviar solicitação';
}
async function downloadReqFile(id,i,btn){
  const r=reqs.get(id);const f=r&&r.files&&r.files[i];if(!f)return;
  const old=btn.innerHTML;btn.disabled=true;btn.textContent='Baixando…';
  try{
    const k='req/'+id+'/'+f.id;let url=fileCache.get(k);
    if(!url){
      const parts=await Promise.all(Array.from({length:f.chunks||1},(_,j)=>getDoc(doc(db,'requests',id,'files',f.id+'_'+j))));
      const data=parts.map(p=>p.exists()?p.data().d:'').join('');if(!data)throw new Error('arquivo vazio');
      url=URL.createObjectURL(await (await fetch(data)).blob());fileCache.set(k,url);
    }
    const a=document.createElement('a');a.href=url;a.download=f.name;document.body.appendChild(a);a.click();a.remove();
  }catch(e){console.error(e);toast('Não foi possível baixar o anexo.');}
  btn.disabled=false;btn.innerHTML=old;
}
async function deleteReq(id){
  const r=reqs.get(id);if(!r)return;
  if(!r._confirm){r._confirm=true;renderReq();setTimeout(()=>{const x=reqs.get(id);if(x&&x._confirm){x._confirm=false;if(sec==='req')renderReq();}},5000);return;}
  try{
    const fs=await getDocs(collection(db,'requests',id,'files'));for(const d of fs.docs)await deleteDoc(d.ref);
    await deleteDoc(doc(db,'requests',id));toast(isAdmin?'Solicitação excluída.':'Pedido cancelado.');
  }catch(e){console.error(e);toast('Não foi possível excluir.');}
}

/* ---- ordem dos arquivos ---- */
async function move(kind,from,to){
  if(from===to||to<0)return;
  if(kind==='p'){
    if(to>=pending.length)return;
    pending.splice(to,0,pending.splice(from,1)[0]);renderPending();return;
  }
  if(!cur||!isAdmin)return;
  const a=arts.get(cur.artId);const v=a&&a.versions.find(x=>x.id===cur.vid);
  const its=itemsOf(v).slice();
  if(its.length<2||to>=its.length||(its[0]&&its[0].legacy))return;
  its.splice(to,0,its.splice(from,1)[0]);
  v.items=its;cur.itemIdx=to;cur.stageKey=null;refreshStage();
  try{await setDoc(doc(db,'arts',cur.artId,'versions',cur.vid),{items:its},{merge:true});toast('Ordem salva.');}
  catch(e){console.error(e);toast('Não foi possível salvar a ordem.');}
}
let dragSrc=null;
const dragEl=e=>e.target.closest&&e.target.closest('[data-pi],[data-si]');
const dragKind=el=>el.dataset.pi!=null?'p':'s';
document.addEventListener('dragstart',e=>{const el=dragEl(e);if(!el)return;dragSrc={k:dragKind(el),i:+(el.dataset.pi!=null?el.dataset.pi:el.dataset.si)};e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain','ordem');}catch(_){}});
document.addEventListener('dragover',e=>{const el=dragEl(e);if(dragSrc&&el&&dragKind(el)===dragSrc.k){e.preventDefault();document.querySelectorAll('.over').forEach(x=>x!==el&&x.classList.remove('over'));el.classList.add('over');}});
document.addEventListener('drop',e=>{
  document.querySelectorAll('.over').forEach(x=>x.classList.remove('over'));
  const el=dragEl(e);if(!dragSrc||!el||dragKind(el)!==dragSrc.k)return;
  e.preventDefault();const src=dragSrc;dragSrc=null;
  move(src.k,src.i,+(el.dataset.pi!=null?el.dataset.pi:el.dataset.si));
});
document.addEventListener('dragend',()=>{dragSrc=null;document.querySelectorAll('.over').forEach(x=>x.classList.remove('over'));});

/* ---- eventos ---- */
document.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.id==='btn-admin'){if(isAdmin){isAdmin=false;ls.del('aliat_admin');renderWho();refresh();}else askPin();return;}
  if(t.id==='btn-name')return askName(true);
  if(t.dataset.sec)return goSec(t.dataset.sec);
  if(t.dataset.tab){tab=t.dataset.tab;bulkConfirm=false;return renderList();}
  if(t.dataset.cat){cat=t.dataset.cat;bulkConfirm=false;return renderList();}
  if(t.dataset.rrm){reqPending.splice(+t.dataset.rrm,1);return renderReqFiles();}
  if(t.dataset.rdl){const[id,i]=t.dataset.rdl.split('|');return downloadReqFile(id,+i,t);}
  if(t.dataset.rst){const[id,s]=t.dataset.rst.split('|');return setDoc(doc(db,'requests',id),{status:s,statusAt:Date.now()},{merge:true}).then(()=>toast('Status atualizado: '+REQST[s][1]+'.')).catch(e=>{console.error(e);toast('Não foi possível salvar.');});}
  if(t.dataset.rdel)return deleteReq(t.dataset.rdel);
  if(t.dataset.open)return openArt(t.dataset.open);
  if(t.dataset.ver)return selectVersion(t.dataset.ver);
  if(t.dataset.item){cur.itemIdx=+t.dataset.item;return showItem();}
  if(t.dataset.rm){pending.splice(+t.dataset.rm,1);return renderPending();}
  if(t.dataset.mvp){const[i,d]=t.dataset.mvp.split(',').map(Number);return move('p',i,i+d);}
  if(t.dataset.mvs){return move('s',cur.itemIdx,cur.itemIdx+(+t.dataset.mvs));}
  if(t.dataset.react){const my=cur.votes.find(v=>v.uid===uid)||{};return setVote({reaction:my.reaction===t.dataset.react?null:t.dataset.react});}
  if(t.dataset.dec){const my=cur.votes.find(v=>v.uid===uid)||{};return setVote({decision:my.decision===t.dataset.dec?null:t.dataset.dec});}
  if(t.dataset.delc){const{artId,vid}=cur;return deleteDoc(doc(db,'arts',artId,'versions',vid,'comments',t.dataset.delc));}
  switch(t.dataset.act){
    case'back':return closeDetail();
    case'comment':return addComment();
    case'new':return openUpload('new');
    case'newver':return openUpload('version',cur.artId);
    case'addfiles':return openUpload('add',cur.artId);
    case'bf':return backfillPdfs();
    case'arch':return setArch(true);
    case'unarch':return setArch(false);
    case'done':return setDone(true);
    case'reopen':return setDone(false);
    case'del':cur.confirmDelete=true;return refreshSide();
    case'del-cancel':cur.confirmDelete=false;return refreshSide();
    case'del-confirm':return deleteArt();
    case'm-cancel':$('#modal-root').innerHTML='';return;
    case'm-send':return sendUpload(t.dataset.mode,t.dataset.art||null,t);
    case'bulk':bulkConfirm=true;return renderList();
    case'bulk-cancel':bulkConfirm=false;return renderList();
    case'bulk-go':return bulkApprove(t);
  }
});
document.addEventListener('change',e=>{
  if(e.target.name==='d-cat'&&cur&&isAdmin){
    const id=cur.artId,v=e.target.value;const a=arts.get(id);if(a)a.cat=v;
    setDoc(doc(db,'arts',id),{cat:v},{merge:true}).then(()=>toast('Tipo alterado para '+catLabel(v)+'.')).catch(er=>{console.error(er);toast('Não foi possível salvar o tipo.');});
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('#f-name'))$('#modal-root').innerHTML='';
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&e.target.id==='c-text')addComment();
});

const plano=initPlano({db,fs:{collection,doc,onSnapshot,setDoc,deleteDoc},$,esc,toast,isAdmin:()=>isAdmin,me:()=>myName||'Alguém',arts,openArt:id=>{goSec('arts');openArt(id);},icons:{plus:I_PLUS,prev:I_PREV,next:I_NEXT,cal:I_CAL}});
function renderPlan(){plano.render($('#view'),()=>{if(sec==='plan')plano.render($('#view'));});}
if(location.hash==='#calendario')sec='plan';else if(location.hash==='#solicitacoes')sec='req';
renderWho();renderNav();refresh();subscribeList();subscribeReqs();
