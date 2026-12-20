/* Calendário de conteúdo: o ano em 4 capítulos (trimestres), com pautas por mês. */
export function initPlano(ctx){
  const {db,fs:{collection,doc,onSnapshot,setDoc,deleteDoc},$,esc,toast,isAdmin,me,arts,openArt,icons}=ctx;
  const LANES=[
    ['estrategico','Estratégico','O que a Aliat resolve para quem vende e fabrica material de construção'],
    ['pessoal','Pessoal','Danilo, Francine e a história por trás da Aliat'],
    ['time','Time','As aliatas, a rotina e a cultura do escritório'],
    ['alta','Em alta','Assuntos do momento, datas e notícias que o público está comentando']
  ];
  const LANE=Object.fromEntries(LANES.map(l=>[l[0],l]));
  const FORMATS=['Reels','Carrossel','Stories','Post','Live','Vídeo longo'];
  const STATUS=[['ideia','Ideia'],['roteiro','Roteiro pronto'],['gravado','Gravado'],['aprovacao','Em aprovação'],['publicado','Publicado']];
  const ST=Object.fromEntries(STATUS);
  const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const DIA=['dom','seg','ter','qua','qui','sex','sáb'];
  const QNAME=['jan – mar','abr – jun','jul – set','out – dez'];
  const quarters=new Map(),pautas=new Map();
  let ready={q:false,p:false};
  const soon=new Date(Date.now()+30*864e5);
  let year=soon.getFullYear(),qsel=Math.floor(soon.getMonth()/3)+1,lane='all',onChange=()=>{};

  onSnapshot(collection(db,'plano'),s=>{quarters.clear();s.docs.forEach(d=>quarters.set(d.id,{id:d.id,...d.data()}));ready.q=true;onChange();},e=>console.error(e));
  onSnapshot(collection(db,'pautas'),s=>{pautas.clear();s.docs.forEach(d=>pautas.set(d.id,{id:d.id,...d.data()}));ready.p=true;onChange();},e=>console.error(e));

  const qid=(y,q)=>y+'-T'+q;
  const qOf=p=>Math.floor((p.month-1)/3)+1;
  const inQ=(y,q)=>[...pautas.values()].filter(p=>p.year===y&&qOf(p)===q);
  const fmtD=s=>{if(!s)return'';const d=new Date(s+'T12:00:00');return DIA[d.getDay()]+', '+d.getDate()+' '+MES[d.getMonth()].slice(0,3);};
  const laneDot=k=>'<i class="ldot l-'+esc(k)+'"></i>';
  const progress=list=>{const n=list.length,pub=list.filter(p=>p.status==='publicado').length,gr=list.filter(p=>['gravado','aprovacao','publicado'].includes(p.status)).length;return{n,pub,gr};};

  function render(view,cb){
    onChange=cb||onChange;
    if(!ready.q||!ready.p){view.innerHTML='<div class="skel" aria-label="Carregando calendário">'+'<div></div>'.repeat(4)+'</div>';return;}
    const Q=quarters.get(qid(year,qsel))||{};
    const all=inQ(year,qsel);
    const list=all.filter(p=>lane==='all'||p.lane===lane).sort((a,b)=>(a.date||'9').localeCompare(b.date||'9')||(a.at||0)-(b.at||0));
    const pr=progress(all);
    const chapters=[1,2,3,4].map(q=>{const d=quarters.get(qid(year,q))||{};const pp=progress(inQ(year,q));const months=[0,1,2].map(i=>{const m=(q-1)*3+i+1;return (d.meses&&d.meses[m])||'';});
      return '<button class="chap" data-pq="'+q+'" aria-pressed="'+(q===qsel)+'"><span class="chap-k">Capítulo '+q+' · '+QNAME[q-1]+'</span><strong>'+esc(d.titulo||'Sem título ainda')+'</strong><span class="chap-m">'+months.map((t,i)=>'<span><b>'+MES[(q-1)*3+i].slice(0,3)+'</b> '+esc(t||'—')+'</span>').join('')+'</span><span class="chap-f">'+(pp.n?pp.n+(pp.n>1?' pautas':' pauta')+' · '+pp.pub+(pp.pub===1?' publicada':' publicadas'):'Nenhuma pauta ainda')+'</span></button>';}).join('');
    const counts=k=>all.filter(p=>k==='all'||p.lane===k).length;
    const lanesHelp='<div class="lanes">'+LANES.map(([k,l,d])=>'<div class="lane">'+laneDot(k)+'<div><b>'+l+'</b><span>'+esc(d)+'</span></div></div>').join('')+'</div>';
    const months=[0,1,2].map(i=>{const m=(qsel-1)*3+i+1;const items=list.filter(p=>p.month===m);const theme=(Q.meses&&Q.meses[m])||'';
      return '<section class="month"><header><h3>'+MES[m-1].charAt(0).toUpperCase()+MES[m-1].slice(1)+'</h3>'+(theme?'<p>'+esc(theme)+'</p>':'')+'</header><div class="plist">'+
        (items.length?items.map(p=>'<button class="pcard" data-pp="'+esc(p.id)+'"><span class="pmeta">'+laneDot(p.lane)+'<span>'+esc((LANE[p.lane]||[0,'Outro'])[1])+'</span><span class="sep">·</span><span>'+esc(p.format||'')+'</span></span><strong>'+esc(p.title||'Sem título')+'</strong><span class="pfoot"><span>'+(p.date?esc(fmtD(p.date)):'Sem data')+'</span><span class="pst s-'+esc(p.status||'ideia')+'">'+esc(ST[p.status||'ideia']||'Ideia')+'</span></span></button>').join(''):'<p class="pempty">'+(lane==='all'?'Nenhuma pauta neste mês.':'Nada de '+esc(LANE[lane][1])+' neste mês.')+'</p>')+
        (isAdmin()?'<button class="padd" data-pnew="'+m+'">'+icons.plus+' Pauta em '+MES[m-1]+'</button>':'')+'</div></section>';}).join('');
    view.innerHTML=
      '<section class="hero hero-plan"><div class="hero-in"><div><h1>Calendário de conteúdo</h1><p class="lede">O ano contado em 4 capítulos. Cada trimestre tem uma história, e cada pauta é uma parte dela.</p></div>'+
      '<div class="yearsw" role="group" aria-label="Ano"><button data-py="-1" aria-label="Ano anterior">'+icons.prev+'</button><span>'+year+'</span><button data-py="1" aria-label="Próximo ano">'+icons.next+'</button></div></div></section>'+
      '<div class="chaps" role="tablist" aria-label="Trimestres">'+chapters+'</div>'+
      '<section class="story"><div class="story-h"><div><span class="story-k">Capítulo '+qsel+' de '+year+' · '+QNAME[qsel-1]+'</span><h2>'+esc(Q.titulo||'Este capítulo ainda não tem uma história')+'</h2></div>'+(isAdmin()?'<button class="btn small" data-pedit="1">'+(Q.titulo?'Editar capítulo':'Escrever capítulo')+'</button>':'')+'</div>'+
      (Q.historia?'<p class="story-t">'+esc(Q.historia)+'</p>':(isAdmin()?'<p class="story-t muted">Escreva a linha de raciocínio do trimestre: o que queremos que as pessoas sintam e entendam até o fim dele.</p>':''))+
      (Q.metas?'<p class="story-g"><b>Metas</b> '+esc(Q.metas)+'</p>':'')+
      '<p class="story-p">'+(pr.n?pr.n+(pr.n>1?' pautas':' pauta')+' no capítulo · '+pr.gr+' já '+(pr.gr===1?'gravada':'gravadas')+' · '+pr.pub+' '+(pr.pub===1?'publicada':'publicadas'):'Nenhuma pauta neste capítulo ainda.')+'</p>'+lanesHelp+'</section>'+
      '<div class="pbar"><div class="cats pcats">'+[['all','Todas']].concat(LANES.map(l=>[l[0],l[1]])).map(([k,l])=>'<button class="fchip" data-pl="'+k+'" aria-pressed="'+(lane===k)+'">'+(k==='all'?'':laneDot(k))+l+' <i>'+counts(k)+'</i></button>').join('')+'</div></div>'+
      '<div class="months">'+months+'</div>';
  }

  /* ---- janela da pauta ---- */
  function openPauta(id,month){
    const p=id?pautas.get(id):{year,month,lane:lane==='all'?'estrategico':lane,format:'Reels',status:'ideia'};if(!p)return;
    const adm=isAdmin();
    const artList=[...arts.values()].sort((a,b)=>(b.at||0)-(a.at||0));
    const art=p.artId?arts.get(p.artId):null;
    if(!adm){
      $('#modal-root').innerHTML='<div class="overlay"><div class="modal pmodal" role="dialog" aria-modal="true" aria-labelledby="pm-t"><span class="pmeta">'+laneDot(p.lane)+'<span>'+esc((LANE[p.lane]||[0,''])[1])+'</span><span class="sep">·</span><span>'+esc(p.format||'')+'</span></span><h2 id="pm-t">'+esc(p.title)+'</h2>'+
        '<dl class="pdl"><div><dt>Quando</dt><dd>'+(p.date?esc(fmtD(p.date))+' de '+p.year:MES[p.month-1]+' de '+p.year)+'</dd></div><div><dt>Andamento</dt><dd><span class="pst s-'+esc(p.status||'ideia')+'">'+esc(ST[p.status||'ideia'])+'</span></dd></div></dl>'+
        (p.desc?'<p class="pdesc">'+esc(p.desc)+'</p>':'')+(art?'<button class="btn small" data-part="'+esc(art.id)+'">Ver a arte no site</button>':'')+
        '<div class="row" style="justify-content:flex-end"><button class="btn" data-act="m-cancel">Fechar</button></div></div></div>';
      return;
    }
    const opt=(arr,sel)=>arr.map(([v,l])=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(l)+'</option>').join('');
    $('#modal-root').innerHTML='<div class="overlay"><form class="modal pmodal" id="pform" data-id="'+esc(id||'')+'" novalidate><h2>'+(id?'Editar pauta':'Nova pauta')+'</h2>'+
      '<label class="lbl">Título da pauta<input type="text" id="pf-title" maxlength="140" value="'+esc(p.title||'')+'" placeholder="Ex.: Danilo conta como a Aliat começou"></label>'+
      '<div class="lbl"><span>Tipo de conteúdo</span><div class="catpick">'+LANES.map(([k,l])=>'<label class="cpick"><input type="radio" name="pf-lane" value="'+k+'"'+(p.lane===k?' checked':'')+'><span>'+laneDot(k)+l+'</span></label>').join('')+'</div></div>'+
      '<div class="pgrid"><label class="lbl">Formato<select id="pf-format">'+opt(FORMATS.map(f=>[f,f]),p.format)+'</select></label>'+
      '<label class="lbl">Andamento<select id="pf-status">'+opt(STATUS,p.status||'ideia')+'</select></label>'+
      '<label class="lbl">Mês<select id="pf-month">'+opt(MES.map((m,i)=>[String(i+1),m.charAt(0).toUpperCase()+m.slice(1)]),String(p.month))+'</select></label>'+
      '<label class="lbl">Data (opcional)<input type="date" id="pf-date" value="'+esc(p.date||'')+'"></label></div>'+
      '<label class="lbl">A ideia<textarea id="pf-desc" placeholder="O que vamos mostrar, o gancho e como isso conversa com a história do trimestre.">'+esc(p.desc||'')+'</textarea></label>'+
      '<label class="lbl">Arte no site (opcional)<select id="pf-art"><option value="">Nenhuma</option>'+artList.map(a=>'<option value="'+esc(a.id)+'"'+(a.id===p.artId?' selected':'')+'>'+esc(a.title||'Sem título')+'</option>').join('')+'</select></label>'+
      '<div class="err" id="pf-err"></div><div class="row" style="justify-content:space-between">'+(id?'<button type="button" class="btn danger" data-pdel="'+esc(id)+'">Excluir</button>':'<span></span>')+'<span class="row"><button type="button" class="btn" data-act="m-cancel">Cancelar</button><button type="submit" class="btn gold-btn">Salvar</button></span></div></form></div>';
    $('#pf-title').focus();
    $('#pform').addEventListener('submit',async e=>{e.preventDefault();
      const title=$('#pf-title').value.trim();if(!title){$('#pf-err').textContent='Dê um título para a pauta.';return;}
      const date=$('#pf-date').value;let month=+$('#pf-month').value,y=p.year||year;
      if(date){const d=new Date(date+'T12:00:00');month=d.getMonth()+1;y=d.getFullYear();}
      const data={title,lane:(document.querySelector('input[name="pf-lane"]:checked')||{}).value||'estrategico',format:$('#pf-format').value,status:$('#pf-status').value,month,year:y,date:date||'',desc:$('#pf-desc').value.trim(),artId:$('#pf-art').value||'',by:me(),at:id?(p.at||Date.now()):Date.now(),upd:Date.now()};
      try{await setDoc(id?doc(db,'pautas',id):doc(collection(db,'pautas')),data);$('#modal-root').innerHTML='';toast(id?'Pauta atualizada.':'Pauta criada.');}catch(er){console.error(er);$('#pf-err').textContent='Não foi possível salvar. Tente de novo.';}
    });
  }
  function editChapter(){
    const Q=quarters.get(qid(year,qsel))||{};const ms=[0,1,2].map(i=>(qsel-1)*3+i+1);
    $('#modal-root').innerHTML='<div class="overlay"><form class="modal pmodal" id="cform" novalidate><h2>Capítulo '+qsel+' de '+year+'</h2>'+
      '<label class="lbl">Título do capítulo<input type="text" id="cf-t" maxlength="80" value="'+esc(Q.titulo||'')+'" placeholder="Ex.: A reforma chegou ao balcão"></label>'+
      '<label class="lbl">A história do trimestre<textarea id="cf-h" style="min-height:130px" placeholder="O fio que liga todas as pautas: o que queremos que as pessoas entendam e sintam.">'+esc(Q.historia||'')+'</textarea></label>'+
      ms.map(m=>'<label class="lbl">Tema de '+MES[m-1]+'<input type="text" data-cm="'+m+'" maxlength="70" value="'+esc((Q.meses&&Q.meses[m])||'')+'"></label>').join('')+
      '<label class="lbl">Metas do trimestre (opcional)<input type="text" id="cf-g" maxlength="160" value="'+esc(Q.metas||'')+'" placeholder="Ex.: 500 seguidores · 8 mil de alcance por mês"></label>'+
      '<div class="err" id="cf-err"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-act="m-cancel">Cancelar</button><button type="submit" class="btn gold-btn">Salvar capítulo</button></div></form></div>';
    $('#cform').addEventListener('submit',async e=>{e.preventDefault();
      const meses={};document.querySelectorAll('[data-cm]').forEach(i=>{meses[i.dataset.cm]=i.value.trim();});
      try{await setDoc(doc(db,'plano',qid(year,qsel)),{year,q:qsel,titulo:$('#cf-t').value.trim(),historia:$('#cf-h').value.trim(),metas:$('#cf-g').value.trim(),meses,upd:Date.now()},{merge:true});$('#modal-root').innerHTML='';toast('Capítulo salvo.');}catch(er){console.error(er);$('#cf-err').textContent='Não foi possível salvar.';}
    });
  }
  let delArm=null;
  document.addEventListener('click',e=>{
    const t=e.target.closest('button');if(!t)return;const d=t.dataset;
    if(d.pq){qsel=+d.pq;lane='all';return onChange();}
    if(d.py){year+=+d.py;return onChange();}
    if(d.pl){lane=d.pl;return onChange();}
    if(d.pp)return openPauta(d.pp);
    if(d.pnew)return openPauta(null,+d.pnew);
    if(d.pedit)return editChapter();
    if(d.part){$('#modal-root').innerHTML='';return openArt(d.part);}
    if(d.pdel){if(delArm!==d.pdel){delArm=d.pdel;t.textContent='Confirmar exclusão';setTimeout(()=>{delArm=null;if(t.isConnected)t.textContent='Excluir';},4000);return;}
      deleteDoc(doc(db,'pautas',d.pdel)).then(()=>{$('#modal-root').innerHTML='';toast('Pauta excluída.');}).catch(er=>{console.error(er);toast('Não foi possível excluir.');});}
  });
  return {render,count:()=>inQ(year,qsel).filter(p=>p.status!=='publicado').length};
}
