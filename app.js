{
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const landing=$('landing'),comm=$('comunidad');
  const st=$('cstatus');
  const S={me:null,write:false,owner:false,intros:new Map(),tips:[],replies:[],matches:[],cat:null,topic:null,loaded:false,rk:'mes',stats:new Map()};
  const nm=id=>{const i=S.intros.get(id);return i?i.nombre:'Jugador'};
  const fdate=ts=>ts?new Date(ts).toLocaleDateString('es-PY',{day:'numeric',month:'short',year:'numeric'}):'';
  const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const curMonth=()=>ymd(new Date()).slice(0,7);
  $('mFecha').value=ymd(new Date());
  const forms=['fIntro','fTip','fMatch','fReply'];
  const lock=on=>forms.forEach(f=>[...$(f).elements].forEach(e=>e.disabled=on));
  lock(true);
  const fail=e=>{
    console.error(e);
    st.textContent=e&&e.code==='42501'?'No tenés permiso para hacer eso.':e&&e.code==='23505'?'Eso ya estaba registrado.':'No se pudo guardar. Probá de nuevo en un momento.';
  };

  // ---------- partidos: utilidades ----------
  const status=m=>{
    if(m.no&&Object.values(m.no).some(Boolean))return 'no';
    return (m.b||[]).every(r=>m.ok&&m.ok[r])?'ok':'pe';
  };
  const winner=m=>{let a=0,b=0;(m.sets||[]).forEach(([x,y])=>{if(x>y)a++;else if(y>x)b++;});return a>b?'a':'b'};
  const confirmed=()=>S.matches.map(x=>x.d).filter(d=>status(d)==='ok').sort((x,y)=>(x.fecha||'').localeCompare(y.fecha||'')||(x.ts||0)-(y.ts||0));
  const rankOf=list=>{
    const r=new Map();
    list.forEach(d=>{const w=winner(d);[['a',d.a],['b',d.b]].forEach(([side,arr])=>(arr||[]).forEach(p=>{const o=r.get(p)||{pj:0,pg:0};o.pj++;if(side===w)o.pg++;r.set(p,o);}));});
    return [...r.entries()].sort((a,b)=>b[1].pg-a[1].pg||(b[1].pg/b[1].pj)-(a[1].pg/a[1].pj)||b[1].pj-a[1].pj);
  };

  // ---------- íconos ----------
  const ICON={
    bienv:'<circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/><path d="M19 8v6M16 11h6"/>',
    net:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    profe:'<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
    star:'<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    first:'<ellipse cx="12" cy="8.5" rx="6" ry="6.5"/><path d="M12 15v7"/><path d="M10 6h.01M14 6h.01M12 9h.01M10 12h.01M14 12h.01"/>',
    racha:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.3.2 1.6 1.2 2.8 2.5 2.8z"/>',
    vet:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 11 2 2 4-4"/>',
    socio:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2"/><path d="M16 3.1a4 4 0 0 1 0 7.8M22 21v-2a4 4 0 0 0-3-3.9"/>',
    rosco:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    limpio:'<path d="M7 10v12"/><path d="M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z"/>',
    const:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 16 2 2 4-4"/>',
    top3:'<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1 1.2C7.9 18.8 7 20.2 7 22M14 14.7V17c0 .6.5 1 1 1.2 1.1.6 2 2 2 3.8M18 2H6v7a6 6 0 0 0 12 0V2z"/>',
    pres:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    Tip:'<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"/>',
    Experiencia:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
    Pregunta:'<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    res:'<circle cx="12" cy="12" r="10"/><path d="M6 5.3a9 9 0 0 1 0 13.4M18 5.3a9 9 0 0 0 0 13.4"/>',
    logros:'<circle cx="12" cy="15" r="6"/><path d="M8.2 10.4 5 2h4l3 6 3-6h4l-3.2 8.4"/><path d="m12 12.5.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/>'
  };
  const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]||''}</svg>`;
  // ---------- logros ----------
  const TIER={1:'#cd7f32',2:'#c0c7d1',3:'#f2c94c',4:'#7fe3ff'};
  const TN=['','Bronce','Plata','Oro','Diamante'];
  const MEDALS=[
    {k:'bienv',g:'B',n:'Bienvenido a WP',d:'Publicó su presentación.',lv:[1],v:s=>s.intro},
    {k:'net',g:'N',n:'Networker',d:'Respondió a 10 compañeros distintos.',lv:[10],v:s=>s.repTo},
    {k:'profe',g:'P',n:'Profe en potencia',d:'Compartió 5 tips.',lv:[5],v:s=>s.tips},
    {k:'star',g:'T',n:'Tip estrella',d:'Un tip suyo llegó a 10 me gusta.',lv:[10],v:s=>s.maxLikes},
    {k:'first',g:'1',n:'Primer partido',d:'Tiene su primer resultado confirmado.',lv:[1],v:s=>s.pj},
    {k:'racha',g:'R',n:'Racha',d:'Victorias seguidas: 3 bronce, 5 plata, 10 oro.',lv:[3,5,10],v:s=>s.streak},
    {k:'vet',g:'V',n:'Veterano',d:'Partidos confirmados: 10 bronce, 25 plata, 50 oro, 100 diamante.',lv:[10,25,50,100],v:s=>s.pj},
    {k:'socio',g:'S',n:'Socio fiel',d:'10 partidos con el mismo compañero.',lv:[10],v:s=>s.partner},
    {k:'rosco',g:'0',n:'Rosco',d:'Ganó un set 6-0.',lv:[1],v:s=>s.rosco},
    {k:'limpio',g:'J',n:'Juego limpio',d:'20 resultados cargados y confirmados sin ningún rechazo.',lv:[20],v:s=>s.clean},
    {k:'const',g:'C',n:'Constancia',d:'Activo 4 semanas seguidas en la comunidad.',lv:[4],v:s=>s.weeks},
    {k:'top3',g:'3',n:'Top 3',d:'Terminó un mes en el podio del ranking.',lv:[1],v:s=>s.podios}
  ];
  const WK=7*864e5,week=ts=>Math.floor((ts+3*864e5)/WK);
  const blank=()=>({intro:0,repTo:new Set(),tips:0,maxLikes:0,pj:0,streak:0,cur:0,partners:new Map(),partner:0,rosco:0,clean:0,weeks:new Set(),podios:0});
  const compute=()=>{
    const M=new Map(),g=id=>{if(!M.has(id))M.set(id,blank());return M.get(id)};
    S.intros.forEach((p,id)=>{const s=g(id);s.intro=1;if(p.ts)s.weeks.add(week(p.ts));});
    const author=new Map(S.tips.map(t=>[t.id,t.d.by]));
    S.tips.forEach(({d})=>{const s=g(d.by);if(d.ts)s.weeks.add(week(d.ts));if(d.tipo==='Tip'){s.tips++;s.maxLikes=Math.max(s.maxLikes,Object.values(d.likes||{}).filter(Boolean).length);}});
    S.replies.forEach(({d})=>{const s=g(d.by),to=author.get(d.post);if(to&&to!==d.by)s.repTo.add(to);if(d.ts)s.weeks.add(week(d.ts));});
    [...S.matches].map(x=>x.d).sort((x,y)=>(x.ts||0)-(y.ts||0)).forEach(d=>{
      const s=g(d.by);if(d.ts)s.weeks.add(week(d.ts));
      const t=status(d);if(t==='ok')s.clean++;else if(t==='no')s.clean=0;
    });
    const cf=confirmed();
    cf.forEach(d=>{const w=winner(d);
      [['a',d.a],['b',d.b]].forEach(([side,arr])=>(arr||[]).forEach(p=>{
        const s=g(p);s.pj++;
        if(side===w){s.cur++;s.streak=Math.max(s.streak,s.cur);}else s.cur=0;
        const mate=arr.find(x=>x!==p);if(mate){const n=(s.partners.get(mate)||0)+1;s.partners.set(mate,n);s.partner=Math.max(s.partner,n);}
        if((d.sets||[]).some(([x,y])=>side==='a'?(x===6&&y===0):(y===6&&x===0)))s.rosco=1;
      }));});
    const months=new Map();cf.forEach(d=>{const k=(d.fecha||'').slice(0,7);if(!months.has(k))months.set(k,[]);months.get(k).push(d);});
    const cm=curMonth();
    months.forEach((list,k)=>{if(k>=cm)return;rankOf(list).filter(([,o])=>o.pg>0).slice(0,3).forEach(([p])=>g(p).podios++);});
    M.forEach(s=>{s.repTo=s.repTo.size;const w=[...s.weeks].sort((a,b)=>a-b);let best=0,run=0;w.forEach((x,i)=>{run=i&&x===w[i-1]+1?run+1:1;best=Math.max(best,run)});s.weeks=best;});
    S.stats=M;
  };
  const earned=id=>{const s=S.stats.get(id);if(!s)return [];
    return MEDALS.map(m=>{const v=Number(m.v(s))||0,t=m.lv.filter(l=>v>=l).length;return {m,v,t};}).filter(x=>x.t>0);};
  const color=(m,t)=>m.lv.length>1?TIER[t]:'#b4ec3c';
  const mini=id=>{const e=earned(id).sort((a,b)=>b.t-a.t||(b.m.lv.length-a.m.lv.length)).slice(0,4);
    return e.length?`<span class="mini">${e.map(({m,t})=>`<i style="--c:${color(m,t)}" title="${esc(m.n+(m.lv.length>1?' '+TN[t]:''))}">${svg(m.k)}</i>`).join('')}</span>`:''};
  const nameH=id=>esc(nm(id))+mini(id);
  const renderLogros=()=>{
    const s=S.stats.get(S.me);
    $('myHint').textContent=S.me&&S.intros.has(S.me)?'Tu progreso hacia cada medalla.':'Presentate para empezar a sumar medallas.';
    $('myMedals').innerHTML=MEDALS.map(m=>{
      const v=s?Number(m.v(s))||0:0,t=m.lv.filter(l=>v>=l).length,goal=m.lv[Math.min(t,m.lv.length-1)],done=t===m.lv.length;
      return `<div class="medal${t?'':' off'}"><div class="ic" style="--c:${color(m,t)}">${svg(m.k)}</div><div><b>${esc(m.n)}${t&&m.lv.length>1?' · '+TN[t]:''}</b>
        <span>${done?'¡Completada!':`${Math.min(v,goal)} de ${goal}`}</span><div class="bar"><i style="width:${Math.round(Math.min(v,goal)/goal*100)}%"></i></div></div></div>`}).join('');
    $('allMedals').innerHTML=MEDALS.map(m=>{
      const who=[...S.stats.keys()].filter(id=>S.intros.has(id)&&earned(id).some(e=>e.m===m));
      return `<div class="medal"><div class="ic" style="--c:${m.lv.length>1?TIER[m.lv.length]:'#b4ec3c'}">${svg(m.k)}</div><div><b>${esc(m.n)}</b><span>${esc(m.d)}</span>
        <div class="who">${who.length?'La tienen: '+who.slice(0,6).map(id=>esc(nm(id))).join(', ')+(who.length>6?` y ${who.length-6} más`:''):'Nadie la tiene todavía.'}</div></div></div>`}).join('');
  };

  // ---------- presentaciones ----------
  const renderPeople=()=>{
    const list=[...S.intros.entries()].sort((a,b)=>(b[1].ts||0)-(a[1].ts||0));
    $('people').innerHTML=list.length?list.map(([id,p])=>{
      const e=earned(id);
      return `<div class="person">
        <div class="av">${esc((p.nombre||'?').trim().charAt(0).toUpperCase())}</div>
        <h4>${esc(p.nombre)}${p.edad?`, ${esc(p.edad)}`:''}</h4>
        <div class="meta">${[p.prof,p.nivel&&('Nivel '+p.nivel)].filter(Boolean).map(esc).join(' · ')}</div>
        ${p.bio?`<p>${esc(p.bio)}</p>`:''}
        ${p.cont?`<p class="meta">Contacto: ${esc(p.cont)}</p>`:''}
        ${e.length?`<div class="pbadges">${e.map(({m,t})=>`<span><i style="--c:${color(m,t)}">${svg(m.k)}</i>${esc(m.n)}${m.lv.length>1?' '+TN[t]:''}</span>`).join('')}</div>`:''}
      </div>`}).join(''):'<p class="empty">Todavía nadie se presentó. ¡Sé el primero!</p>';
    const mine=S.me&&S.intros.get(S.me);
    $('introTitle').textContent=mine?'Tu presentación':'Presentate en la academia';
    $('iSave').textContent=mine?'Guardar cambios':'Publicar mi presentación';
  };
  let introFilled=false;
  const fillMine=()=>{
    const m=S.intros.get(S.me);if(!m||introFilled)return;introFilled=true;
    $('iNombre').value=m.nombre||'';$('iEdad').value=m.edad||'';$('iProf').value=m.prof||'';
    $('iNivel').value=m.nivel||'';$('iBio').value=m.bio||'';$('iCont').value=m.cont||'';
  };
  $('fIntro').addEventListener('submit',async e=>{
    e.preventDefault();if(!S.me)return;
    const prev=S.intros.get(S.me);
    const d={nombre:$('iNombre').value.trim(),edad:$('iEdad').value?Number($('iEdad').value):null,prof:$('iProf').value.trim(),
      nivel:$('iNivel').value.trim(),bio:$('iBio').value.trim(),cont:$('iCont').value.trim(),ts:prev&&prev.ts||Date.now()};
    const row={id:S.me,nombre:d.nombre,edad:d.edad,prof:d.prof,nivel:d.nivel,bio:d.bio,cont:d.cont};
    try{await ok(sb.from('profiles').upsert(row));await load();st.textContent='¡Listo! Tu presentación está publicada.';}catch(err){fail(err)}
  });

  // ---------- foro ----------
  const TIPOS=['Tip','Experiencia','Pregunta'];
  const CATS=[
    {g:'Comunidad'},
    {k:'pres',ic:'P',n:'Presentaciones',d:'Conocé a los demás alumnos: quiénes son, a qué se dedican y desde cuándo juegan.'},
    {g:'Pádel'},
    {k:'Tip',ic:'T',n:'Tips',d:'Técnica, táctica, físico y equipamiento: lo que te sirvió en la cancha.'},
    {k:'Experiencia',ic:'E',n:'Experiencias',d:'Torneos, clases, partidos y todo lo que vivís en la academia.'},
    {k:'Pregunta',ic:'?',n:'Preguntas',d:'¿Tenés una duda? Preguntale a la comunidad y a los profes.'},
    {g:'Competencia'},
    {k:'res',ic:'R',n:'Resultados y ranking',d:'Cargá tus partidos 2 vs 2, confirmá los de tus rivales y mirá el ranking del mes.'},
    {k:'logros',ic:'M',n:'Logros',d:'Las medallas de la comunidad y tu progreso para ganarlas.'}
  ];
  const catOf=k=>CATS.find(c=>c.k===k);
  const fdt=ts=>{if(!ts)return '';const d=new Date(ts),h=d.toLocaleTimeString('es-PY',{hour:'2-digit',minute:'2-digit'});
    const day=x=>ymd(x),t=new Date(),y=new Date(t-864e5);
    return day(d)===day(t)?'Hoy, '+h:day(d)===day(y)?'Ayer, '+h:d.toLocaleDateString('es-PY',{day:'numeric',month:'short',year:'numeric'})+', '+h;};
  const av=id=>`<span class="av">${esc((nm(id)||'?').trim().charAt(0).toUpperCase())}</span>`;
  const lastH=l=>l?`<div class="flast">${av(l.by)}<b>${esc(l.t)}</b><span>por <em>${esc(nm(l.by))}</em></span><span>${fdt(l.ts)}</span></div>`:'<div class="flast"><span></span><span>Sin mensajes todavía</span></div>';
  const repsOf=id=>S.replies.filter(r=>r.d.post===id).map(r=>r.d);
  const topicInfo=({id,d})=>{const r=repsOf(id),lr=r[r.length-1];return {id,d,reps:r.length,likes:Object.values(d.likes||{}).filter(Boolean).length,
    last:lr&&lr.ts>d.ts?{by:lr.by,ts:lr.ts,t:'Re: '+d.tit}:{by:d.by,ts:d.ts,t:d.tit}};};
  const catStats=k=>{
    if(k==='pres'){const l=[...S.intros.entries()].sort((a,b)=>(b[1].ts||0)-(a[1].ts||0))[0];
      return {t:S.intros.size,m:S.intros.size,last:l&&{by:l[0],ts:l[1].ts,t:'Hola, soy '+l[1].nombre}};}
    if(k==='res'){const m=S.matches[0];const tm=arr=>(arr||[]).map(nm).join(' y ');
      return {t:S.matches.length,m:S.matches.length+S.matches.reduce((n,x)=>n+Object.keys(x.d.ok||{}).length+Object.keys(x.d.no||{}).length,0),last:m&&{by:m.d.by,ts:m.d.ts,t:tm(m.d.a)+' vs '+tm(m.d.b)}};}
    if(k==='logros'){let n=0;S.intros.forEach((_,id)=>n+=earned(id).length);return {t:MEDALS.length,m:n,last:null,lbl:['Medallas','Ganadas']};}
    const ts=S.tips.filter(x=>x.d.tipo===k).map(topicInfo);
    const last=ts.map(x=>x.last).sort((a,b)=>b.ts-a.ts)[0];
    return {t:ts.length,m:ts.length+ts.reduce((n,x)=>n+x.reps,0),last};
  };
  const renderDir=()=>{
    $('dir').innerHTML='<div class="frow fhead"><span>Foro</span><span></span><span class="fnum">Temas</span><span class="fnum">Mensajes</span><span>Último mensaje</span></div>'+
      CATS.map(c=>{if(c.g)return `<div class="fgroup">${esc(c.g)}</div>`;
        const s=catStats(c.k),lb=s.lbl||['temas','mensajes'];
        return `<a class="frow" href="#comunidad/${c.k}"><span class="fic">${svg(c.k)}</span><div class="fmain"><b>${esc(c.n)}</b><span>${esc(c.d)}</span><span class="fstats">${s.t} ${lb[0].toLowerCase()} · ${s.m} ${lb[1].toLowerCase()}</span></div>
          <span class="fnum">${s.t}</span><span class="fnum">${s.m}</span>${c.k==='logros'?'<div class="flast"><span></span><span>Mirá tus medallas y quién tiene cada una</span></div>':lastH(s.last)}</a>`}).join('');
  };
  const renderCat=()=>{
    if(!TIPOS.includes(S.cat))return;
    const c=catOf(S.cat);$('catDesc').textContent=c.d;
    $('newTitle').textContent=S.cat==='Pregunta'?'Nueva pregunta':'Nuevo tema en '+c.n;
    const ts=S.tips.filter(x=>x.d.tipo===S.cat).map(topicInfo).sort((a,b)=>b.last.ts-a.last.ts);
    $('topics').innerHTML='<div class="frow fhead"><span>Tema</span><span class="fnum">Respuestas</span><span class="fnum">Me gusta</span><span>Último mensaje</span></div>'+
      (ts.length?ts.map(t=>`<a class="frow" href="#comunidad/${S.cat}/${esc(t.id)}"><div class="fmain"><b>${esc(t.d.tit)}</b><span>por ${nameH(t.d.by)} · ${fdt(t.d.ts)}</span><span class="fstats">${t.reps} respuestas · ${t.likes} me gusta</span></div>
        <span class="fnum">${t.reps}</span><span class="fnum">${t.likes}</span>${lastH(t.last)}</a>`).join(''):'<p class="empty" style="padding:20px">Todavía no hay temas. ¡Abrí el primero!</p>');
  };
  const msgH=(by,ts,body,acts,op)=>{const p=S.intros.get(by);
    return `<div class="msg${op?' op':''}"><div class="au">${av(by)}<span>${esc(nm(by))}${mini(by)}</span><small>${esc([p&&p.nivel&&('Nivel '+p.nivel),p&&p.prof].filter(Boolean).join(' · '))}</small></div>
      <div class="bd"><div class="meta">${fdt(ts)}</div>${body}${acts?`<div class="acts">${acts}</div>`:''}</div></div>`;};
  const renderTopic=()=>{
    if(!S.topic)return;
    const t=S.tips.find(x=>x.id===S.topic);
    if(!t){$('thread').innerHTML=S.loaded?'<p class="empty">Este tema no existe o fue borrado.</p>':'';$('fReply').hidden=true;return;}
    const d=t.d,likes=Object.values(d.likes||{}).filter(Boolean).length,mine=!!(d.likes&&d.likes[S.me]);
    const acts=`<button class="lnk like" data-a="like" aria-pressed="${mine}"${S.write&&d.by!==S.me?'':' disabled'}>Me gusta · ${likes}</button>${(d.by===S.me||S.owner)?'<button class="lnk" data-a="del">Borrar tema</button>':''}`;
    $('thread').innerHTML=msgH(d.by,d.ts,`<h3 style="margin:6px 0 0">${esc(d.tit)}</h3><p>${esc(d.txt)}</p>`,acts,true)+
      S.replies.filter(r=>r.d.post===t.id).map(r=>msgH(r.d.by,r.d.ts,`<p>${esc(r.d.txt)}</p>`,(r.d.by===S.me||S.owner)?`<button class="lnk" data-a="delr" data-id="${esc(r.id)}">Borrar</button>`:'')).join('');
    $('fReply').hidden=!S.write;
  };
  const renderForum=()=>{renderDir();renderCat();renderTopic();renderCrumbs();};
  const renderCrumbs=()=>{
    const c=S.cat&&catOf(S.cat),t=S.topic&&S.tips.find(x=>x.id===S.topic);
    $('crumbs').innerHTML=!c?'<span>Foro</span>':`<a href="#comunidad">Foro</a> › `+(t?`<a href="#comunidad/${c.k}">${esc(c.n)}</a> › <span>${esc(t.d.tit)}</span>`:`<span>${esc(c.n)}</span>`);
  };
  const PANES=['dir','cat','topic','pres','res','logros'];
  const showView=()=>{
    let v='dir';
    if(['pres','res','logros'].includes(S.cat))v=S.cat;
    else if(TIPOS.includes(S.cat))v=S.topic?'topic':'cat';
    else S.cat=null;
    PANES.forEach(p=>$('t-'+p).hidden=p!==v);
    $('fTip').hidden=true;$('newBtn').hidden=false;
    renderForum();
  };
  const needIntro=()=>{if(S.intros.has(S.me))return false;st.innerHTML='Antes de publicar, presentate en <a href="#comunidad/pres">Presentaciones</a>.';return true;};
  $('newBtn').addEventListener('click',()=>{if(needIntro())return;$('fTip').hidden=false;$('newBtn').hidden=true;$('tTit').focus();});
  $('newCancel').addEventListener('click',()=>{$('fTip').hidden=true;$('newBtn').hidden=false;});
  $('thread').addEventListener('click',async e=>{
    const b=e.target.closest('button[data-a]');if(!b)return;
    const id=S.topic,t=S.tips.find(x=>x.id===id);
    if((b.dataset.a==='del'||b.dataset.a==='delr')&&b.dataset.c!=='1'){b.dataset.c='1';b.textContent='¿Seguro? Tocá de nuevo';return;}
    try{
      if(b.dataset.a==='like'){const on=!(t&&t.d.likes&&t.d.likes[S.me]);await ok(on?sb.from('tip_likes').insert({tip:id,usuario:S.me}):sb.from('tip_likes').delete().eq('tip',id).eq('usuario',S.me));}
      if(b.dataset.a==='del'){await ok(sb.from('tips').delete().eq('id',id));location.hash='#comunidad/'+S.cat;}
      if(b.dataset.a==='delr')await ok(sb.from('replies').delete().eq('id',b.dataset.id));
    await load();}catch(err){fail(err)}
  });
  $('fReply').addEventListener('submit',async e=>{
    e.preventDefault();const txt=$('rTxt').value.trim();if(!txt||needIntro())return;
    try{await ok(sb.from('replies').insert({tip:S.topic,autor:S.me,txt}));$('rTxt').value='';await load();}catch(err){fail(err)}
  });
  $('fTip').addEventListener('submit',async e=>{
    e.preventDefault();if(!S.me||needIntro())return;
    try{const r=await ok(sb.from('tips').insert({autor:S.me,tipo:S.cat,tit:$('tTit').value.trim(),txt:$('tTxt').value.trim()}).select('id').single());
      $('tTit').value='';$('tTxt').value='';await load();location.hash='#comunidad/'+S.cat+'/'+r.id;}catch(err){fail(err)}
  });

  // ---------- resultados ----------
  const fmtUI=()=>{const one=$('mFmt').value==='1';document.querySelectorAll('.s23').forEach(x=>x.hidden=one);$('setLbl').textContent=one?'Set (tu pareja – rivales)':'Sets (tu pareja – rivales)';};
  $('mFmt').addEventListener('change',fmtUI);fmtUI();
  const fillSelects=()=>{
    const opts=[...S.intros.entries()].filter(([id])=>id!==S.me).sort((a,b)=>(a[1].nombre||'').localeCompare(b[1].nombre||''));
    const html='<option value="">Elegí un jugador</option>'+opts.map(([id,p])=>`<option value="${esc(id)}">${esc(p.nombre)}</option>`).join('');
    ['mP','mR1','mR2'].forEach(k=>{const el=$(k);if(document.activeElement===el)return;const v=el.value;el.innerHTML=html;el.value=v;});
  };
  $('rkSel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.rk=b.dataset.r;[...$('rkSel').children].forEach(x=>x.setAttribute('aria-pressed',x===b));renderRank();});
  const renderRank=()=>{
    const cm=curMonth(),list=confirmed().filter(d=>S.rk==='hist'||(d.fecha||'').slice(0,7)===cm);
    const rows=rankOf(list);
    $('rank').innerHTML=rows.length?rows.map(([p,o],i)=>`<tr><td>${i+1}</td><td>${nameH(p)}</td><td>${o.pj}</td><td>${o.pg}</td><td>${Math.round(o.pg/o.pj*100)}%</td></tr>`).join(''):`<tr><td colspan="5" class="meta">Sin partidos confirmados${S.rk==='mes'?' este mes':''}.</td></tr>`;
  };
  const renderMatches=()=>{
    const ms=S.matches;
    $('matches').innerHTML=ms.length?ms.map(({id,d})=>{
      const s=status(d),w=winner(d),t=arr=>arr.map(nameH).join(' y ');
      const iRival=(d.b||[]).includes(S.me),answered=(d.ok&&d.ok[S.me])||(d.no&&d.no[S.me]);
      const lbl={ok:'Confirmado',pe:'Pendiente de confirmación',no:'Rechazado'}[s];
      const canDel=(d.by===S.me&&s!=='ok')||S.owner,canAns=iRival&&!answered&&s==='pe';
      return `<div class="match" data-id="${esc(id)}">
        <div>
          <div class="teams"><span class="${w==='a'?'w':''}">${t(d.a||[])}</span> <span class="meta">vs</span> <span class="${w==='b'?'w':''}">${t(d.b||[])}</span></div>
          <div class="meta">${esc(d.fecha)}<span class="fmt">${d.fmt==='3'?'Mejor de 3':'A 1 set'}</span> · cargado por ${esc(nm(d.by))} · <span class="st ${s}">${lbl}</span></div>
        </div>
        <div class="score">${(d.sets||[]).map(([x,y])=>`${Number(x)}-${Number(y)}`).join(' ')}</div>
        ${canAns||canDel?`<div class="acts">
          ${canAns?'<button class="lnk y" data-a="ok">Confirmar resultado</button><button class="lnk" data-a="no">No es correcto</button>':''}
          ${canDel?'<button class="lnk" data-a="del">Borrar</button>':''}
        </div>`:''}
      </div>`}).join(''):'<p class="empty">Todavía no hay partidos cargados.</p>';
    renderRank();
  };
  $('matches').addEventListener('click',async e=>{
    const b=e.target.closest('button[data-a]');if(!b)return;
    const mid=b.closest('.match').dataset.id;
    try{
      if(b.dataset.a==='ok')await ok(sb.from('match_votes').insert({partido:mid,usuario:S.me,ok:true}));
      if(b.dataset.a==='no')await ok(sb.from('match_votes').insert({partido:mid,usuario:S.me,ok:false}));
      if(b.dataset.a==='del'){if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='¿Seguro? Tocá de nuevo';return;}await ok(sb.from('matches').delete().eq('id',mid));}
      await load();
    }catch(err){fail(err)}
  });
  $('fMatch').addEventListener('submit',async e=>{
    e.preventDefault();const er=$('mErr');er.textContent='';
    if(!S.intros.has(S.me)){er.textContent='Primero presentate en Presentaciones.';return;}
    const p=$('mP').value,r1=$('mR1').value,r2=$('mR2').value,fmt=$('mFmt').value;
    if(!p||!r1||!r2||new Set([p,r1,r2]).size<3){er.textContent='Elegí cuatro jugadores distintos.';return;}
    const n=fmt==='1'?[1]:[1,2,3];
    const sets=n.map(i=>[$('s'+i+'a').value,$('s'+i+'b').value]).filter(([a,b])=>a!==''&&b!=='').map(([a,b])=>[Number(a),Number(b)]);
    if(!sets.length||sets.some(([a,b])=>a===b)){er.textContent='Revisá los sets: cada set necesita un ganador.';return;}
    let a=0,b=0;sets.forEach(([x,y])=>x>y?a++:b++);
    if(fmt==='3'&&(Math.max(a,b)!==2||sets.length<2)){er.textContent='Al mejor de 3, el ganador tiene que llevarse 2 sets.';return;}
    if(fmt==='3'&&sets.length===3&&(a===2&&b===0||b===2&&a===0)){er.textContent='Si un equipo ganó 2-0, no hace falta el tercer set.';return;}
    try{await ok(sb.from('matches').insert({autor:S.me,a1:S.me,a2:p,b1:r1,b2:r2,fmt,sets,fecha:$('mFecha').value}));await load();
      ['s1a','s1b','s2a','s2b','s3a','s3b'].forEach(k=>$(k).value='');st.textContent='Resultado enviado. Queda pendiente hasta que tus rivales lo confirmen.';}
    catch(err){fail(err)}
  });

  const all=()=>{compute();renderPeople();fillSelects();renderMatches();renderLogros();renderForum();};
  const route=()=>{
    const h=decodeURIComponent(location.hash),c=h==='#comunidad'||h.startsWith('#comunidad/');
    comm.hidden=!c;landing.hidden=c;
    if(c){const [,cat,top]=h.split('/');S.cat=cat||null;S.topic=top||null;showView();window.scrollTo(0,0);}
    else if(location.hash){const t=document.querySelector(location.hash);if(t)t.scrollIntoView();}
  };
  addEventListener('hashchange',route);route();
  all();

  // ---------- conexión (Supabase) ----------
  const C=window.WP_CONFIG||{};
  const sb=window.supabase&&C.supabaseUrl&&!C.supabaseUrl.startsWith('PEGAR')?window.supabase.createClient(C.supabaseUrl,C.supabaseAnonKey):null;
  const ok=async q=>{const r=await q;if(r.error)throw r.error;return r.data;};
  const ms=t=>t?new Date(t).getTime():0;
  const load=async()=>{
    const [pr,ad,tp,lk,rp,mt,vt]=await Promise.all([
      ok(sb.from('profiles').select('*')),ok(sb.from('admins').select('usuario')),
      ok(sb.from('tips').select('*').order('created_at',{ascending:false}).limit(300)),
      ok(sb.from('tip_likes').select('tip,usuario')),
      ok(sb.from('replies').select('*').order('created_at').limit(2000)),
      ok(sb.from('matches').select('*').order('created_at',{ascending:false}).limit(2000)),
      ok(sb.from('match_votes').select('partido,usuario,ok'))]);
    S.owner=ad.some(x=>x.usuario===S.me);
    S.intros=new Map(pr.map(p=>[p.id,{...p,ts:ms(p.created_at)}]));
    const likes={};lk.forEach(l=>{(likes[l.tip]=likes[l.tip]||{})[l.usuario]=true;});
    S.tips=tp.map(t=>({id:t.id,d:{by:t.autor,tipo:t.tipo,tit:t.tit,txt:t.txt,ts:ms(t.created_at),likes:likes[t.id]||{}}}));
    S.replies=rp.map(r=>({id:r.id,d:{post:r.tip,by:r.autor,txt:r.txt,ts:ms(r.created_at)}}));
    const votes={};vt.forEach(v=>{const o=votes[v.partido]=votes[v.partido]||{ok:{},no:{}};o[v.ok?'ok':'no'][v.usuario]=true;});
    S.matches=mt.map(m=>({id:m.id,d:{by:m.autor,a:[m.a1,m.a2],b:[m.b1,m.b2],fmt:m.fmt,sets:m.sets,fecha:m.fecha,ts:ms(m.created_at),...(votes[m.id]||{ok:{},no:{}})}}));
    S.loaded=true;fillMine();all();
  };
  let timer=null;const later=()=>{clearTimeout(timer);timer=setTimeout(()=>load().catch(()=>{}),400);};
  let chan=null;
  const enter=async session=>{
    S.me=session?session.user.id:null;
    $('fAuth').hidden=!!S.me;$('cbody').hidden=!S.me;
    const who=$('who');who.hidden=!S.me;
    if(!S.me){if(chan){sb.removeChannel(chan);chan=null;}S.write=false;lock(true);st.textContent='';return;}
    who.innerHTML='';who.append('Sesión iniciada como '+session.user.email+' · ');
    const out=document.createElement('button');out.className='lnk';out.textContent='Salir';out.onclick=()=>sb.auth.signOut();who.append(out);
    S.write=true;lock(false);st.textContent='Cargando…';
    try{await load();st.textContent=S.intros.has(S.me)?'':'¡Bienvenido! Empezá presentándote para poder publicar y cargar partidos.';}
    catch(e){console.error(e);const miss=e&&(e.code==='PGRST205'||e.code==='42P01'||/does not exist|schema cache/i.test(e.message||''));
      st.textContent=miss?'La base de datos todavía no tiene las tablas de la comunidad: falta correr supabase/schema.sql en Supabase (SQL Editor).':'No se pudo conectar con la comunidad'+(e&&e.message?' ('+e.message+')':'')+'. Probá recargar la página.';}
    if(!chan)chan=sb.channel('wp').on('postgres_changes',{event:'*',schema:'public'},later).subscribe();
  };
  if(!sb){st.textContent='La comunidad todavía no está configurada (falta completar config.js).';}
  else{
    $('fAuth').addEventListener('submit',async e=>{
      e.preventDefault();const mode=e.submitter&&e.submitter.dataset.m,er=$('aErr');er.textContent='';
      const cred={email:$('aMail').value.trim(),password:$('aPass').value};
      const r=mode==='up'?await sb.auth.signUp(cred):await sb.auth.signInWithPassword(cred);
      if(r.error){er.textContent=r.error.message.includes('Invalid login')?'Correo o contraseña incorrectos.':r.error.message.includes('already')?'Ese correo ya tiene cuenta: tocá Ingresar.':'No se pudo: '+r.error.message;return;}
      if(mode==='up'&&!r.data.session)er.textContent='Te enviamos un correo para confirmar tu cuenta. Después volvé y tocá Ingresar.';
    });
    sb.auth.getSession().then(({data})=>enter(data.session));
    sb.auth.onAuthStateChange((ev,session)=>{if(ev==='SIGNED_IN'||ev==='SIGNED_OUT')enter(session);});
  }
}
