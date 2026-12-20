/* Calendário de conteúdo no estilo do Calendário da Apple: Ano, Mês, Semana e Dia,
   com posts e dias de gravação (verde). Também guarda os capítulos (trimestres). */
export function initPlano(ctx){
  const {db,fs:{collection,doc,onSnapshot,setDoc,deleteDoc},$,esc,toast,isAdmin,me,arts,openArt,icons}=ctx;
  const LANES=[
    ['reforma','Reforma tributária','CBS, IBS, split payment e o que muda na loja e na fábrica'],
    ['fiscal','Fiscal','Imposto, nota fiscal e obrigações do varejo de material de construção (RJ e SP)'],
    ['contabil','Contábil','DRE, balanço, balancete, caixa e separação das contas'],
    ['dp','DP','Funcionários, folha, férias e benefícios'],
    ['paralegal','Paralegal','Abrir, alterar e regularizar a empresa'],
    ['inovacao','Inovação e integração','Tecnologia, sistemas integrados e novidades da Aliat'],
    ['parcerias','Parcerias','Clientes, parceiros do setor e indicações'],
    ['escritorio','Escritório e time','Rotina, bastidores, cultura e os sócios']
  ];
  const LANE=Object.fromEntries(LANES.map(l=>[l[0],l]));
  const DEPTS=[['contabil','Contábil'],['fiscal','Fiscal'],['dp','DP'],['paralegal','Paralegal'],['escritorio','Escritório e time'],['socios','Danilo e Francine']];
  const WITH=[['socios','Danilo e Francine'],['time','Time']];
  const DEPT=Object.fromEntries(DEPTS);
  const FORMATS=['Reels','Carrossel','Stories','Post','Live','Vídeo longo'];
  const STATUS=[['ideia','Ideia'],['roteiro','Roteiro pronto'],['gravado','Gravado'],['aprovacao','Em aprovação'],['publicado','Publicado']];
  const GSTATUS=[['agendada','Agendada'],['gravado','Gravado'],['adiada','Adiada']];
  const ST=Object.fromEntries(STATUS.concat(GSTATUS));
  const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const DIA=['dom','seg','ter','qua','qui','sex','sáb'];
  const DIAL=['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
  const QNAME=['jan – mar','abr – jun','jul – set','out – dez'];
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
  const quarters=new Map(),pautas=new Map();
  const ready={q:false,p:false};
  const pad=n=>String(n).padStart(2,'0');
  const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const parse=s=>new Date(s+'T12:00:00');
  const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x;};
  const todayS=iso(new Date());
  const soon=new Date(Date.now()+30*864e5);
  let mode='mes',cur=new Date(soon.getFullYear(),soon.getMonth(),1,12),filt='all',onChange=()=>{};
  let year=cur.getFullYear(),qsel=Math.floor(cur.getMonth()/3)+1,lane='all';

  onSnapshot(collection(db,'plano'),s=>{quarters.clear();s.docs.forEach(d=>quarters.set(d.id,{id:d.id,...d.data()}));ready.q=true;onChange();},e=>console.error(e));
  onSnapshot(collection(db,'pautas'),s=>{pautas.clear();s.docs.forEach(d=>pautas.set(d.id,{id:d.id,...d.data()}));ready.p=true;onChange();},e=>console.error(e));

  /* feriados nacionais (e Carnaval) */
  const hcache={};
  function holidays(y){
    if(hcache[y])return hcache[y];
    const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
    const mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;const E=new Date(y,mo-1,da,12);
    const H={};const fx=(mm,dd,n)=>{H[y+'-'+pad(mm)+'-'+pad(dd)]=n;};const rel=(n,name)=>{H[iso(addD(E,n))]=name;};
    fx(1,1,'Confraternização Universal');rel(-48,'Carnaval');rel(-47,'Carnaval');rel(-2,'Sexta-feira Santa');fx(4,21,'Tiradentes');fx(5,1,'Dia do Trabalho');rel(60,'Corpus Christi');fx(9,7,'Independência');fx(10,12,'Nossa Senhora Aparecida');fx(11,2,'Finados');fx(11,15,'Proclamação da República');fx(11,20,'Consciência Negra');fx(12,25,'Natal');
    return hcache[y]=H;
  }
  const holiday=s=>holidays(+s.slice(0,4))[s]||'';
  const dim=(y,m)=>new Date(y,m+1,0).getDate();
  const lastWeek=d=>d.getDate()>dim(d.getFullYear(),d.getMonth())-7;

  const isG=p=>p.kind==='gravacao';
  const isS=p=>isG(p)&&(p.with==='socios'||(!p.with&&p.dept==='socios'));
  const gcls=p=>isS(p)?'ev-gs':'ev-gt';
  const gdot=p=>'<i class="ldot '+(isS(p)?'l-gs':'l-gt')+'"></i>';
  const pass=p=>filt==='all'||(filt==='grav'?isG(p):filt==='gs'?isS(p):filt==='gt'?(isG(p)&&!isS(p)):filt==='post'?!isG(p):(isG(p)?p.dept===filt:p.lane===filt));
  const byDate=new Map();
  function index(){byDate.clear();for(const p of pautas.values()){if(!p.date)continue;if(!byDate.has(p.date))byDate.set(p.date,[]);byDate.get(p.date).push(p);}
    for(const l of byDate.values())l.sort((a,b)=>(isG(b)-isG(a))||(a.time||'').localeCompare(b.time||'')||(a.at||0)-(b.at||0));}
  const evs=s=>(byDate.get(s)||[]).filter(pass);
  const allOn=s=>byDate.get(s)||[];
  const laneDot=k=>'<i class="ldot l-'+esc(k)+'"></i>';
  const label=p=>isG(p)?(isS(p)?'Gravação com Danilo e Francine':'Gravação com o time'+(p.dept&&p.dept!=='socios'?' · '+(DEPT[p.dept]||''):'')):esc((LANE[p.lane]||[0,'Post'])[1]);
  const evTitle=p=>isG(p)?(p.title||'Gravação'):(p.title||'Sem título');
  const chip=p=>'<button class="ev '+(isG(p)?gcls(p):'ev-p l-bg-'+esc(p.lane||''))+'" data-pp="'+esc(p.id)+'" title="'+esc(evTitle(p))+'">'+(isG(p)?gdot(p):laneDot(p.lane))+'<span>'+(p.time?'<b>'+esc(p.time)+'</b> ':'')+esc(evTitle(p))+'</span></button>';

  /* ---------- barra de ferramentas ---------- */
  function titleFor(){
    if(mode==='ano')return String(cur.getFullYear());
    if(mode==='mes')return cap(MES[cur.getMonth()])+' <span>'+cur.getFullYear()+'</span>';
    if(mode==='semana'){const s=addD(cur,-cur.getDay()),e=addD(s,6);return (s.getMonth()===e.getMonth()?s.getDate()+' – '+e.getDate()+' de '+MES[e.getMonth()]:s.getDate()+' '+MES[s.getMonth()].slice(0,3)+' – '+e.getDate()+' '+MES[e.getMonth()].slice(0,3))+' <span>'+e.getFullYear()+'</span>';}
    if(mode==='dia')return cur.getDate()+' de '+MES[cur.getMonth()]+' <span>'+cur.getFullYear()+'</span>';
    return 'Capítulos <span>'+year+'</span>';
  }
  function toolbar(){
    const seg=[['dia','Dia'],['semana','Semana'],['mes','Mês'],['ano','Ano'],['cap','Capítulos']].map(([k,l])=>'<button class="tab" data-cv="'+k+'" aria-selected="'+(mode===k)+'">'+l+'</button>').join('');
    const chips=[['all','Tudo'],['gs','Gravação com Danilo e Francine'],['gt','Gravação com o time'],['post','Só posts']].concat(LANES.map(l=>[l[0],l[1]])).map(([k,l])=>'<button class="fchip" data-cf="'+k+'" aria-pressed="'+(filt===k)+'">'+(k==='gs'?'<i class="ldot l-gs"></i>':k==='gt'?'<i class="ldot l-gt"></i>':LANE[k]?laneDot(k):'')+l+'</button>').join('');
    return '<div class="cal-top"><div class="cal-title"><h1>'+titleFor()+'</h1><div class="cal-nav"><button data-cn="-1" aria-label="Anterior">'+icons.prev+'</button><button class="today" data-cn="0">Hoje</button><button data-cn="1" aria-label="Próximo">'+icons.next+'</button></div></div>'+
      '<div class="cal-tools"><div class="tabs cal-seg" role="tablist">'+seg+'</div>'+(isAdmin()?'<div class="cal-add"><button class="btn small" data-pnew="post">'+icons.plus+' Post</button><button class="btn small btn-g" data-pnew="grav">'+icons.plus+' Gravação</button></div>':'')+'</div></div>'+
      (mode!=='cap'?'<div class="cats cal-chips">'+chips+'</div>':'');
  }

  /* ---------- Ano ---------- */
  function mini(y,m,big){
    const first=new Date(y,m,1,12),start=addD(first,-first.getDay());const n=dim(y,m);
    let g=0,p=0;for(let d=1;d<=n;d++){const l=evs(y+'-'+pad(m+1)+'-'+pad(d));g+=l.filter(isG).length;p+=l.filter(x=>!isG(x)).length;}
    let cells='';for(let i=0;i<42;i++){const d=addD(start,i);const s=iso(d);const inM=d.getMonth()===m;if(!inM){cells+='<span class="md out"></span>';continue;}
      const l=evs(s);const hasS=l.some(isS),hasG=l.some(x=>isG(x)&&!isS(x)),hasP=l.some(x=>!isG(x));
      cells+='<button class="md'+(s===todayS?' now':'')+(mode==='dia'&&s===iso(cur)?' sel':'')+(holiday(s)?' hol':'')+'" data-cd="'+s+'" aria-label="'+d.getDate()+' de '+MES[m]+(hasG?', gravação':'')+(hasP?', post':'')+'">'+d.getDate()+'<i class="mk">'+(hasS?'<b class="gs"></b>':'')+(hasG?'<b class="g"></b>':'')+(hasP?'<b class="p"></b>':'')+'</i></button>';}
    return '<section class="mini'+(big?' big':'')+'"><button class="mini-h" data-cm="'+y+'-'+pad(m+1)+'"><strong>'+cap(MES[m])+'</strong><span>'+(g?'<em class="gtag">'+g+' '+(g>1?'gravações':'gravação')+'</em>':'')+(p?'<em>'+p+' '+(p>1?'posts':'post')+'</em>':'')+'</span></button><div class="mini-g">'+DIA.map(x=>'<span class="wd">'+x.charAt(0).toUpperCase()+'</span>').join('')+cells+'</div></section>';
  }
  const renderYear=()=>'<div class="year">'+Array.from({length:12},(_,m)=>mini(cur.getFullYear(),m)).join('')+'</div>';

  /* ---------- Mês ---------- */
  function renderMonth(){
    const y=cur.getFullYear(),m=cur.getMonth(),first=new Date(y,m,1,12),start=addD(first,-first.getDay()),n=dim(y,m);
    const weeks=Math.ceil((first.getDay()+n)/7);
    let gS=0,gT=0,posts=0;for(let d=1;d<=n;d++){const l=evs(y+'-'+pad(m+1)+'-'+pad(d));gS+=l.filter(isS).length;gT+=l.filter(x=>isG(x)&&!isS(x)).length;posts+=l.filter(x=>!isG(x)).length;}
    const Q=quarters.get(y+'-T'+(Math.floor(m/3)+1))||{};const theme=Q.meses&&Q.meses[m+1];
    const undated=[...pautas.values()].filter(p=>!p.date&&p.year===y&&p.month===m+1&&pass(p));
    let rows='';
    for(let w=0;w<weeks;w++){
      let wg=0,cells='';
      for(let i=0;i<7;i++){const d=addD(start,w*7+i),s=iso(d),inM=d.getMonth()===m;const l=inM?evs(s):[];if(inM)wg+=l.filter(isG).length;
        const hol=inM&&holiday(s);
        cells+='<div class="mc'+(inM?'':' out')+(s===todayS?' now':'')+(hol?' hol':'')+(i===0||i===6?' we':'')+'" data-cd="'+(inM?s:'')+'" role="button" tabindex="'+(inM?0:-1)+'"><div class="mc-h"><span class="dn">'+d.getDate()+'</span>'+(hol?'<span class="hn">'+esc(hol)+'</span>':'')+'</div>'+
          (inM?'<div class="mc-e">'+l.slice(0,3).map(chip).join('')+(l.length>3?'<span class="more">mais '+(l.length-3)+'</span>':'')+'</div><div class="mc-dots">'+(l.some(isS)?'<b class="gs"></b>':'')+(l.some(x=>isG(x)&&!isS(x))?'<b class="g"></b>':'')+(l.some(x=>!isG(x))?'<b class="p"></b>':'')+'</div>':'')+'</div>';}
      const inMonthWeek=[0,1,2,3,4,5,6].some(i=>addD(start,w*7+i).getMonth()===m);
      rows+='<div class="mw"><div class="wk'+(wg>=2?' ok':wg?' low':'')+'" title="'+wg+' '+(wg===1?'gravação':'gravações')+' nesta semana">'+(inMonthWeek?'<b>'+wg+'</b><span>grav.</span>':'')+'</div>'+cells+'</div>';
    }
    return '<div class="msum"><span class="gbadge gs"><i class="ldot l-gs"></i>'+gS+' com Danilo e Francine</span><span class="gbadge gt"><i class="ldot l-gt"></i>'+gT+' com o time</span><span>'+posts+' '+(posts===1?'post':'posts')+'</span>'+(theme?'<span>Tema do mês: <b>'+esc(theme)+'</b></span>':'')+'</div>'+
      '<div class="month-grid"><div class="mw head"><div class="wk"></div>'+DIA.map(x=>'<div class="wdh">'+x+'</div>').join('')+'</div>'+rows+'</div>'+
      (undated.length?'<div class="undated"><h3>Sem data em '+MES[m]+'</h3><div class="ulist">'+undated.map(chip).join('')+'</div></div>':'');
  }

  /* ---------- Semana ---------- */
  function renderWeek(){
    const s=addD(cur,-cur.getDay());let cols='';
    for(let i=0;i<7;i++){const d=addD(s,i),ds=iso(d),l=evs(ds),hol=holiday(ds);
      cols+='<section class="wcol'+(ds===todayS?' now':'')+'"><button class="wcol-h" data-cd="'+ds+'"><span>'+DIA[i]+'</span><strong>'+d.getDate()+'</strong></button>'+(hol?'<p class="hn">'+esc(hol)+'</p>':'')+
        '<div class="wlist">'+(l.length?l.map(p=>'<button class="wev '+(isG(p)?gcls(p):'ev-p l-bg-'+esc(p.lane||''))+'" data-pp="'+esc(p.id)+'"><span class="pmeta">'+(isG(p)?gdot(p):laneDot(p.lane))+label(p)+(p.time?' · '+esc(p.time):'')+'</span><strong>'+esc(evTitle(p))+'</strong>'+(!isG(p)&&p.format?'<span class="sub">'+esc(p.format)+'</span>':'')+'</button>').join(''):'<p class="pempty">Livre</p>')+'</div></section>';}
    return '<div class="week">'+cols+'</div>';
  }

  /* ---------- Dia ---------- */
  function renderDay(){
    const ds=iso(cur),l=evs(ds),hol=holiday(ds),adm=isAdmin();
    const card=p=>{const art=p.artId?arts.get(p.artId):null;
      return '<article class="dev '+(isG(p)?gcls(p):'ev-p l-bg-'+esc(p.lane||''))+'"><div class="dev-h"><span class="pmeta">'+(isG(p)?gdot(p):laneDot(p.lane))+label(p)+(p.time?' · '+esc(p.time):'')+(!isG(p)&&p.format?' · '+esc(p.format):'')+'</span><span class="pst s-'+esc(p.status||'')+'">'+esc(ST[p.status]||'')+'</span></div><h3>'+esc(evTitle(p))+'</h3>'+(p.desc?'<p>'+esc(p.desc)+'</p>':'')+
        '<div class="row">'+(art?'<button class="btn small" data-part="'+esc(art.id)+'">Ver a arte</button>':'')+(adm?'<button class="btn small" data-pp="'+esc(p.id)+'">Editar</button>':'')+'</div></article>';};
    return '<div class="day"><div class="day-main"><p class="day-k">'+cap(DIAL[cur.getDay()])+(hol?' · <b>'+esc(hol)+'</b>':'')+'</p>'+
      (l.length?l.map(card).join(''):'<div class="empty day-empty"><strong>Dia livre</strong>Nada marcado para este dia'+(filt!=='all'?' com esse filtro':'')+'.</div>')+
      (adm?'<div class="row day-add"><button class="btn small" data-pnew="post" data-pd="'+ds+'">'+icons.plus+' Post neste dia</button><button class="btn small btn-g" data-pnew="grav" data-pd="'+ds+'">'+icons.plus+' Gravação neste dia</button></div>':'')+
      '</div><aside class="day-side">'+mini(cur.getFullYear(),cur.getMonth(),true)+'</aside></div>';
  }

  /* ---------- Capítulos (trimestres) ---------- */
  const qid=(y,q)=>y+'-T'+q;
  const qOf=p=>Math.floor((p.month-1)/3)+1;
  const inQ=(y,q)=>[...pautas.values()].filter(p=>p.year===y&&qOf(p)===q&&!isG(p));
  const progress=list=>({n:list.length,pub:list.filter(p=>p.status==='publicado').length,gr:list.filter(p=>['gravado','aprovacao','publicado'].includes(p.status)).length});
  function renderChapters(){
    const Q=quarters.get(qid(year,qsel))||{};const all=inQ(year,qsel);const pr=progress(all);
    const gq=[...pautas.values()].filter(p=>isG(p)&&p.year===year&&qOf(p)===qsel).length;
    const chapters=[1,2,3,4].map(q=>{const d=quarters.get(qid(year,q))||{};const pp=progress(inQ(year,q));const months=[0,1,2].map(i=>{const m=(q-1)*3+i+1;return (d.meses&&d.meses[m])||'';});
      return '<button class="chap" data-pq="'+q+'" aria-pressed="'+(q===qsel)+'"><span class="chap-k">Capítulo '+q+' · '+QNAME[q-1]+'</span><strong>'+esc(d.titulo||'Sem título ainda')+'</strong><span class="chap-m">'+months.map((t,i)=>'<span><b>'+MES[(q-1)*3+i].slice(0,3)+'</b> '+esc(t||'—')+'</span>').join('')+'</span><span class="chap-f">'+(pp.n?pp.n+(pp.n>1?' posts':' post')+' · '+pp.pub+(pp.pub===1?' publicado':' publicados'):'Nenhum post ainda')+'</span></button>';}).join('');
    return '<div class="chaps" role="tablist" aria-label="Trimestres">'+chapters+'</div>'+
      '<section class="story"><div class="story-h"><div><span class="story-k">Capítulo '+qsel+' de '+year+' · '+QNAME[qsel-1]+'</span><h2>'+esc(Q.titulo||'Este capítulo ainda não tem uma história')+'</h2></div>'+(isAdmin()?'<button class="btn small" data-pedit="1">'+(Q.titulo?'Editar capítulo':'Escrever capítulo')+'</button>':'')+'</div>'+
      (Q.historia?'<p class="story-t">'+esc(Q.historia)+'</p>':(isAdmin()?'<p class="story-t muted">Escreva a linha de raciocínio do trimestre: o que queremos que as pessoas sintam e entendam até o fim dele.</p>':''))+
      (Q.metas?'<p class="story-g"><b>Metas</b> '+esc(Q.metas)+'</p>':'')+
      '<p class="story-p">'+pr.n+' posts · '+pr.gr+' já gravados · '+pr.pub+' publicados · '+gq+' '+(gq===1?'gravação marcada':'gravações marcadas')+'</p>'+
      '<div class="lanes">'+LANES.map(([k,l,d])=>'<div class="lane">'+laneDot(k)+'<div><b>'+l+'</b><span>'+esc(d)+'</span></div></div>').join('')+'<div class="lane"><i class="ldot l-gs"></i><div><b>Gravação com Danilo e Francine</b><span>Verde escuro. Só nas três primeiras semanas do mês.</span></div></div><div class="lane"><i class="ldot l-gt"></i><div><b>Gravação com o time</b><span>Verde claro. Séries do Contábil, Fiscal, DP e Paralegal explicando o que cada um faz.</span></div></div></div>'+
      '<div class="row" style="margin-top:20px">'+[0,1,2].map(i=>{const m=(qsel-1)*3+i;return '<button class="btn small" data-cm="'+year+'-'+pad(m+1)+'">Abrir '+MES[m]+'</button>';}).join('')+'</div></section>';
  }

  function render(view,cb){
    if(cb)onChange=cb;
    if(!ready.q||!ready.p){view.innerHTML='<div class="skel" aria-label="Carregando calendário">'+'<div></div>'.repeat(4)+'</div>';return;}
    index();
    if(mode==='cap'){year=cur.getFullYear();}
    const body=mode==='ano'?renderYear():mode==='mes'?renderMonth():mode==='semana'?renderWeek():mode==='dia'?renderDay():renderChapters();
    view.innerHTML='<div class="cal cal-'+mode+'">'+toolbar()+body+'</div>';
  }

  /* ---------- janela do evento ---------- */
  function openPauta(id,kind,dateS){
    const base=dateS?parse(dateS):cur;
    const p=id?pautas.get(id):{kind:kind==='grav'?'gravacao':'post',year:base.getFullYear(),month:base.getMonth()+1,date:dateS||'',lane:LANE[filt]?filt:'reforma',format:'Reels',status:kind==='grav'?'agendada':'ideia',dept:'contabil',with:'time',time:'09:00'};if(!p)return;
    const g=isG(p),adm=isAdmin();
    const art=p.artId?arts.get(p.artId):null;
    if(!adm){
      $('#modal-root').innerHTML='<div class="overlay"><div class="modal pmodal" role="dialog" aria-modal="true" aria-labelledby="pm-t"><span class="pmeta">'+(g?gdot(p):laneDot(p.lane))+label(p)+(!g&&p.format?' · '+esc(p.format):'')+'</span><h2 id="pm-t">'+esc(evTitle(p))+'</h2>'+
        '<dl class="pdl"><div><dt>Quando</dt><dd>'+(p.date?cap(DIAL[parse(p.date).getDay()])+', '+parse(p.date).getDate()+' de '+MES[parse(p.date).getMonth()]+(p.time?' · '+esc(p.time):''):cap(MES[p.month-1])+' de '+p.year)+'</dd></div><div><dt>Andamento</dt><dd><span class="pst s-'+esc(p.status||'')+'">'+esc(ST[p.status]||'')+'</span></dd></div></dl>'+
        (p.desc?'<p class="pdesc">'+esc(p.desc)+'</p>':'')+(art?'<button class="btn small" data-part="'+esc(art.id)+'">Ver a arte no site</button>':'')+
        '<div class="row" style="justify-content:flex-end"><button class="btn" data-act="m-cancel">Fechar</button></div></div></div>';
      return;
    }
    const opt=(arr,sel)=>arr.map(([v,l])=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(l)+'</option>').join('');
    const artList=[...arts.values()].sort((a,b)=>(b.at||0)-(a.at||0));
    $('#modal-root').innerHTML='<div class="overlay"><form class="modal pmodal" id="pform" novalidate><h2>'+(id?'Editar':'Novo')+'</h2>'+
      '<div class="tabs kindsw" role="radiogroup"><label><input type="radio" name="pf-kind" value="post"'+(!g?' checked':'')+'><span>Post</span></label><label><input type="radio" name="pf-kind" value="gravacao"'+(g?' checked':'')+'><span><i class="ldot l-gs"></i>Gravação</span></label></div>'+
      '<label class="lbl">Título<input type="text" id="pf-title" maxlength="140" value="'+esc(p.title||'')+'" placeholder="'+(g?'Ex.: Série Contábil: como ler uma DRE':'Ex.: Reforma tributária no balcão da loja')+'"></label>'+
      '<div class="only-post"><div class="lbl"><span>Tema</span><div class="catpick">'+LANES.map(([k,l])=>'<label class="cpick"><input type="radio" name="pf-lane" value="'+k+'"'+((LANE[p.lane]?p.lane:'reforma')===k?' checked':'')+'><span>'+laneDot(k)+l+'</span></label>').join('')+'</div></div></div>'+
      '<div class="pgrid">'+
        '<label class="lbl only-post">Formato<select id="pf-format">'+opt(FORMATS.map(f=>[f,f]),p.format||'Reels')+'</select></label>'+
        '<label class="lbl only-grav">Com quem<select id="pf-with">'+opt(WITH,isS(p)?'socios':'time')+'</select></label>'+
        '<label class="lbl only-grav only-team">Série do time<select id="pf-dept">'+opt(DEPTS.filter(d=>d[0]!=='socios'),p.dept&&p.dept!=='socios'?p.dept:'contabil')+'</select></label>'+
        '<label class="lbl">Andamento<select id="pf-status" data-post="'+esc(g?'ideia':(p.status||'ideia'))+'" data-grav="'+esc(g?(p.status||'agendada'):'agendada')+'"></select></label>'+
        '<label class="lbl">Data<input type="date" id="pf-date" value="'+esc(p.date||'')+'"></label>'+
        '<label class="lbl">Horário (opcional)<input type="text" id="pf-time" inputmode="numeric" maxlength="5" placeholder="09:00" value="'+esc(p.time||'')+'"></label>'+
      '</div>'+
      '<label class="lbl">'+'<span class="only-post">A ideia</span><span class="only-grav">O que vamos gravar</span>'+'<textarea id="pf-desc" placeholder="O gancho, o que mostrar e como isso conversa com a história do trimestre.">'+esc(p.desc||'')+'</textarea></label>'+
      '<label class="lbl only-post">Arte no site (opcional)<select id="pf-art"><option value="">Nenhuma</option>'+artList.map(a=>'<option value="'+esc(a.id)+'"'+(a.id===p.artId?' selected':'')+'>'+esc(a.title||'Sem título')+'</option>').join('')+'</select></label>'+
      '<p class="note gwarn" id="pf-warn" hidden></p>'+
      '<div class="err" id="pf-err"></div><div class="row" style="justify-content:space-between">'+(id?'<button type="button" class="btn danger" data-pdel="'+esc(id)+'">Excluir</button>':'<span></span>')+'<span class="row"><button type="button" class="btn" data-act="m-cancel">Cancelar</button><button type="submit" class="btn gold-btn">Salvar</button></span></div></form></div>';
    const f=$('#pform');
    const sync=()=>{const gg=f.querySelector('input[name="pf-kind"]:checked').value==='gravacao';f.classList.toggle('is-grav',gg);
      const sel=$('#pf-status');const want=gg?sel.dataset.grav:sel.dataset.post;sel.innerHTML=opt(gg?GSTATUS:STATUS,want);
      const soc=gg&&$('#pf-with').value==='socios';f.classList.toggle('is-soc',soc);
      const dv=$('#pf-date').value;const w=$('#pf-warn');if(dv){const d=parse(dv);const msg=soc&&lastWeek(d)?'Na última semana do mês não dá para gravar com o Danilo e a Francine. Escolha outro dia ou grave com o time.':holiday(dv)?'Essa data é feriado: '+holiday(dv)+'.':(d.getDay()===0||d.getDay()===6)?'Essa data cai no fim de semana.':'';w.hidden=!msg;w.textContent=msg;}else w.hidden=true;};
    f.addEventListener('change',e=>{if(e.target.id==='pf-status'){const gg=f.classList.contains('is-grav');e.target.dataset[gg?'grav':'post']=e.target.value;}sync();});
    sync();$('#pf-title').focus();
    f.addEventListener('submit',async e=>{e.preventDefault();
      const gg=f.classList.contains('is-grav');const title=$('#pf-title').value.trim();
      if(!title){$('#pf-err').textContent='Dê um título.';return;}
      const date=$('#pf-date').value;if(gg&&!date){$('#pf-err').textContent='Escolha o dia da gravação.';return;}
      const time=$('#pf-time').value.trim();if(time&&!/^([01]?\d|2[0-3]):[0-5]\d$/.test(time)){$('#pf-err').textContent='Use o horário no formato 09:00.';return;}
      const d=date?parse(date):null;
      const data={kind:gg?'gravacao':'post',title,status:$('#pf-status').value,date:date||'',time:time?time.padStart(5,'0'):'',year:d?d.getFullYear():p.year,month:d?d.getMonth()+1:p.month,desc:$('#pf-desc').value.trim(),by:me(),at:id?(p.at||Date.now()):Date.now(),upd:Date.now()};
      if(gg){data.with=$('#pf-with').value;data.dept=data.with==='socios'?'socios':$('#pf-dept').value;data.lane='';data.format='';data.artId='';}
      else{data.lane=(f.querySelector('input[name="pf-lane"]:checked')||{}).value||'reforma';data.format=$('#pf-format').value;data.artId=$('#pf-art').value||'';data.dept='';data.with='';}
      if(gg&&data.with==='socios'&&d&&lastWeek(d)){$('#pf-err').textContent='Na última semana do mês não dá para gravar com o Danilo e a Francine.';return;}
      try{await setDoc(id?doc(db,'pautas',id):doc(collection(db,'pautas')),data);$('#modal-root').innerHTML='';toast(id?'Atualizado.':(gg?'Gravação marcada.':'Post criado.'));}catch(er){console.error(er);$('#pf-err').textContent='Não foi possível salvar. Tente de novo.';}
    });
  }
  function editChapter(){
    const Q=quarters.get(qid(year,qsel))||{};const ms=[0,1,2].map(i=>(qsel-1)*3+i+1);
    $('#modal-root').innerHTML='<div class="overlay"><form class="modal pmodal" id="cform" novalidate><h2>Capítulo '+qsel+' de '+year+'</h2>'+
      '<label class="lbl">Título do capítulo<input type="text" id="cf-t" maxlength="80" value="'+esc(Q.titulo||'')+'" placeholder="Ex.: A reforma chegou ao balcão"></label>'+
      '<label class="lbl">A história do trimestre<textarea id="cf-h" style="min-height:130px">'+esc(Q.historia||'')+'</textarea></label>'+
      ms.map(m=>'<label class="lbl">Tema de '+MES[m-1]+'<input type="text" data-cmt="'+m+'" maxlength="70" value="'+esc((Q.meses&&Q.meses[m])||'')+'"></label>').join('')+
      '<label class="lbl">Metas do trimestre (opcional)<input type="text" id="cf-g" maxlength="160" value="'+esc(Q.metas||'')+'"></label>'+
      '<div class="err" id="cf-err"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-act="m-cancel">Cancelar</button><button type="submit" class="btn gold-btn">Salvar capítulo</button></div></form></div>';
    $('#cform').addEventListener('submit',async e=>{e.preventDefault();
      const meses={};document.querySelectorAll('[data-cmt]').forEach(i=>{meses[i.dataset.cmt]=i.value.trim();});
      try{await setDoc(doc(db,'plano',qid(year,qsel)),{year,q:qsel,titulo:$('#cf-t').value.trim(),historia:$('#cf-h').value.trim(),metas:$('#cf-g').value.trim(),meses,upd:Date.now()},{merge:true});$('#modal-root').innerHTML='';toast('Capítulo salvo.');}catch(er){console.error(er);$('#cf-err').textContent='Não foi possível salvar.';}
    });
  }

  /* ---------- navegação ---------- */
  function step(dir){
    if(dir===0){cur=new Date();cur.setHours(12);if(mode==='cap'){year=cur.getFullYear();qsel=Math.floor(cur.getMonth()/3)+1;}return;}
    if(mode==='ano')cur=new Date(cur.getFullYear()+dir,cur.getMonth(),1,12);
    else if(mode==='mes')cur=new Date(cur.getFullYear(),cur.getMonth()+dir,1,12);
    else if(mode==='semana')cur=addD(cur,7*dir);
    else if(mode==='dia')cur=addD(cur,dir);
    else{qsel+=dir;if(qsel>4){qsel=1;year++;}if(qsel<1){qsel=4;year--;}cur=new Date(year,(qsel-1)*3,1,12);}
  }
  let delArm=null;
  const go=()=>{onChange();if(window.innerWidth<720)document.querySelector('.cal')&&window.scrollTo({top:0});};
  document.addEventListener('click',e=>{
    const t=e.target.closest('button,[data-cd]');if(!t||!t.closest('.cal,#modal-root'))return;const d=t.dataset;
    if(d.pp){e.stopPropagation();return openPauta(d.pp);}
    if(d.part){$('#modal-root').innerHTML='';return openArt(d.part);}
    if(d.cv){mode=d.cv;if(mode==='cap'){year=cur.getFullYear();qsel=Math.floor(cur.getMonth()/3)+1;}return onChange();}
    if(d.cn!==undefined){step(+d.cn);return onChange();}
    if(d.cf){filt=d.cf;return onChange();}
    if(d.cm){const[y,m]=d.cm.split('-').map(Number);cur=new Date(y,m-1,1,12);mode='mes';return go();}
    if(d.cd){cur=parse(d.cd);mode='dia';return go();}
    if(d.pq){qsel=+d.pq;cur=new Date(year,(qsel-1)*3,1,12);return onChange();}
    if(d.pnew)return openPauta(null,d.pnew,d.pd||'');
    if(d.pedit)return editChapter();
    if(d.pdel){if(delArm!==d.pdel){delArm=d.pdel;t.textContent='Confirmar exclusão';setTimeout(()=>{delArm=null;if(t.isConnected)t.textContent='Excluir';},4000);return;}
      deleteDoc(doc(db,'pautas',d.pdel)).then(()=>{$('#modal-root').innerHTML='';toast('Excluído.');}).catch(er=>{console.error(er);toast('Não foi possível excluir.');});}
  });
  document.addEventListener('keydown',e=>{const t=e.target;if((e.key==='Enter'||e.key===' ')&&t.dataset&&t.dataset.cd&&t.classList.contains('mc')){e.preventDefault();cur=parse(t.dataset.cd);mode='dia';onChange();}});
  return {render};
}
