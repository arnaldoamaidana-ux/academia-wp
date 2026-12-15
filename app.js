{
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const landing=$('landing'),comm=$('comunidad');
  const route=()=>{
    const c=location.hash==='#comunidad';
    comm.hidden=!c;landing.hidden=c;
    if(c)window.scrollTo(0,0);
    else if(location.hash){const t=document.querySelector(location.hash);if(t)t.scrollIntoView();}
  };
  addEventListener('hashchange',route);route();

  const tabs=[...document.querySelectorAll('.tabs button')];
  tabs.forEach(b=>b.addEventListener('click',()=>{
    tabs.forEach(x=>{const on=x===b;x.setAttribute('aria-selected',on);$('t-'+x.dataset.t).hidden=!on;});
  }));

  const st=$('cstatus');
  const S={me:null,write:false,owner:false,intros:new Map(),tips:[],replies:[],matches:[],filt:'Todos',open:new Set(),rk:'mes',stats:new Map()};
  const nm=id=>{const i=S.intros.get(id);return i?i.nombre:'Jugador'};
  const fdate=ts=>ts?new Date(ts).toLocaleDateString('es-PY',{day:'numeric',month:'short',year:'numeric'}):'';
  const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const curMonth=()=>ymd(new Date()).slice(0,7);
  $('mFecha').value=ymd(new Date());
  const forms=['fIntro','fTip','fMatch'];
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
    return e.length?`<span class="mini">${e.map(({m,t})=>`<i style="--c:${color(m,t)}" title="${esc(m.n+(m.lv.length>1?' '+TN[t]:''))}">${m.g}</i>`).join('')}</span>`:''};
  const nameH=id=>esc(nm(id))+mini(id);
  const renderLogros=()=>{
    const s=S.stats.get(S.me);
    $('myHint').textContent=S.me&&S.intros.has(S.me)?'Tu progreso hacia cada medalla.':'Presentate para empezar a sumar medallas.';
    $('myMedals').innerHTML=MEDALS.map(m=>{
      const v=s?Number(m.v(s))||0:0,t=m.lv.filter(l=>v>=l).length,goal=m.lv[Math.min(t,m.lv.length-1)],done=t===m.lv.length;
      return `<div class="medal${t?'':' off'}"><div class="ic" style="--c:${color(m,t)}">${m.g}</div><div><b>${esc(m.n)}${t&&m.lv.length>1?' · '+TN[t]:''}</b>
        <span>${done?'¡Completada!':`${Math.min(v,goal)} de ${goal}`}</span><div class="bar"><i style="width:${Math.round(Math.min(v,goal)/goal*100)}%"></i></div></div></div>`}).join('');
    $('allMedals').innerHTML=MEDALS.map(m=>{
      const who=[...S.stats.keys()].filter(id=>S.intros.has(id)&&earned(id).some(e=>e.m===m));
      return `<div class="medal"><div class="ic" style="--c:${m.lv.length>1?TIER[m.lv.length]:'#b4ec3c'}">${m.g}</div><div><b>${esc(m.n)}</b><span>${esc(m.d)}</span>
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
        ${e.length?`<div class="pbadges">${e.map(({m,t})=>`<span><i style="--c:${color(m,t)}">${m.g}</i>${esc(m.n)}${m.lv.length>1?' '+TN[t]:''}</span>`).join('')}</div>`:''}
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

  // ---------- tips ----------
  const TIPOS=['Todos','Tip','Experiencia','Pregunta'];
  const renderFilt=()=>{$('tFilt').innerHTML=TIPOS.map(t=>`<button type="button" data-f="${t}" aria-pressed="${S.filt===t}">${t}</button>`).join('')};
  $('tFilt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.filt=b.dataset.f;renderFilt();renderPosts();});
  renderFilt();
  let pend=false;
  const renderPosts=()=>{
    const f=document.activeElement;if(f&&f.closest&&f.closest('#posts .rform')&&f.value){pend=true;return;}pend=false;
    const byPost=new Map();S.replies.forEach(({d})=>{if(!byPost.has(d.post))byPost.set(d.post,[]);byPost.get(d.post).push(d);});
    const list=S.tips.filter(p=>S.filt==='Todos'||p.d.tipo===S.filt);
    $('posts').innerHTML=list.length?list.map(({id,d})=>{
      const o=S.open.has(id),reps=byPost.get(id)||[],likes=Object.values(d.likes||{}).filter(Boolean).length,mine=!!(d.likes&&d.likes[S.me]);
      return `<article class="post" data-id="${esc(id)}">
        <span class="pill">${esc(d.tipo)}</span>
        <h4 style="margin-top:8px">${esc(d.tit)}</h4>
        <div class="meta">${nameH(d.by)} · ${fdate(d.ts)}</div>
        <p>${esc(d.txt)}</p>
        <div class="acts">
          <button class="lnk like" data-a="like" aria-pressed="${mine}"${S.write&&d.by!==S.me?'':' disabled'}>Me gusta · ${likes}</button>
          <button class="lnk" data-a="rep">${o?'Ocultar respuestas':`Respuestas (${reps.length})`}</button>
          ${(d.by===S.me||S.owner)?'<button class="lnk" data-a="del">Borrar</button>':''}
        </div>
        ${o?`<div class="replies">${reps.map(r=>`<div class="reply"><b>${nameH(r.by)}</b> <span class="meta">${fdate(r.ts)}</span><br>${esc(r.txt)}</div>`).join('')||'<span class="meta">Sin respuestas todavía.</span>'}
          ${S.write?`<form class="rform" data-id="${esc(id)}"><input maxlength="1000" placeholder="Escribí una respuesta" aria-label="Respuesta" required><button>Responder</button></form>`:''}</div>`:''}
      </article>`}).join(''):'<p class="empty">No hay publicaciones todavía.</p>';
  };
  $('posts').addEventListener('focusout',()=>setTimeout(()=>{if(pend)renderPosts()},0));
  $('posts').addEventListener('click',async e=>{
    const b=e.target.closest('button[data-a]');if(!b)return;
    const id=b.closest('.post').dataset.id,t=S.tips.find(x=>x.id===id);
    if(b.dataset.a==='rep'){S.open.has(id)?S.open.delete(id):S.open.add(id);renderPosts();return;}
    try{
      if(b.dataset.a==='like'){const on=!(t&&t.d.likes&&t.d.likes[S.me]);await ok(on?sb.from('tip_likes').insert({tip:id,usuario:S.me}):sb.from('tip_likes').delete().eq('tip',id).eq('usuario',S.me));}
      if(b.dataset.a==='del'){if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='¿Seguro? Tocá de nuevo';return;}await ok(sb.from('tips').delete().eq('id',id));}
    await load();}catch(err){fail(err)}
  });
  $('posts').addEventListener('submit',async e=>{
    e.preventDefault();const f=e.target,inp=f.querySelector('input'),txt=inp.value.trim();if(!txt)return;
    if(!S.intros.has(S.me)){st.textContent='Antes de responder, presentate en la pestaña "Presentate".';return;}
    try{await ok(sb.from('replies').insert({tip:f.dataset.id,autor:S.me,txt}));inp.value='';pend=false;await load();}catch(err){fail(err)}
  });
  $('fTip').addEventListener('submit',async e=>{
    e.preventDefault();if(!S.me)return;
    if(!S.intros.has(S.me)){st.textContent='Antes de publicar, presentate en la pestaña "Presentate".';return;}
    try{await ok(sb.from('tips').insert({autor:S.me,tipo:$('tTipo').value,tit:$('tTit').value.trim(),txt:$('tTxt').value.trim()}));await load();
      $('tTit').value='';$('tTxt').value='';}catch(err){fail(err)}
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
    if(!S.intros.has(S.me)){er.textContent='Primero presentate en la pestaña "Presentate".';return;}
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

  const all=()=>{compute();renderPeople();fillSelects();renderPosts();renderMatches();renderLogros();};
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
    fillMine();all();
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
    catch(e){console.error(e);st.textContent='No se pudo conectar con la comunidad. Probá recargar la página.';}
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
