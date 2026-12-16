const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('pt-BR')
function node(tag,text,cl){const e=document.createElement(tag);e.textContent=text;if(cl)e.className=cl;return e}
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const pretty=s=>s.toLowerCase().replace(/(^| )\p{L}/gu,x=>x.toUpperCase()).replace(/ (Em|Da|E|De) /g,x=>x.toLowerCase())
const fields=['q','p','a','s','pr','tipo'],types=['TÉCNICA','BIBLIOGRÁFICA','TRABALHO DE CONCLUSÃO']
let projects,rows,filtered,pg=0,type='',years,programs
function route(){
 const h=location.hash.slice(1),v=h==='versoes'
 $('versoes').hidden=!v;$('painel').hidden=v
 if(['painel','versoes','acervo','metodo'].includes(h))$(h).focus({preventScroll:true})
 if(['acervo','metodo'].includes(h))$(h).scrollIntoView();else window.scrollTo(0,0)
}
function versions(d){
 const done=d.plano.filter(x=>x.executada),last=done.at(-1).revisoes?.at(-1)||done.at(-1)
 $('progress').textContent=done.length+' de '+d.plano.length+' etapas executadas · '+(done.length/d.plano.length).toLocaleString('pt-BR',{style:'percent',maximumFractionDigits:1})
 $('plan').hidden=done.length===d.plano.length
 $('stable').hidden=!done.some(x=>x.versao==='1.0.0')
 $('meter').max=d.plano.length;$('meter').value=done.length
 for(const x of [...done].reverse()){
  for(const patch of [...(x.revisoes||[])].reverse()){
   const item=node('details','');item.append(node('summary',patch.entrega+' · v'+patch.versao),node('small',patch.data),node('p',patch.detalhes));$('history').append(item)
  }
  const e=node('details','');e.append(node('summary',x.etapa+'. '+x.entrega+' · v'+x.versao),node('small','Executada · '+x.data),node('p',x.detalhes));$('history').append(e)
 }
 for(const x of d.plano.filter(x=>!x.executada))$('plan').append(node('div',x.etapa+'. '+x.entrega+' · v'+x.versao,'item'))
 $('version').textContent=' · v'+last.versao+' · Site atualizado em '+last.data.toLowerCase()
 const catalog=rows.filter(r=>r[1]===types[2]).length
 $('periodo').textContent='de '+years[0]+' a '+years.at(-1)
 $('totais').textContent='O Observatório retornou '+fmt(rows.length-catalog)+' produções. O Catálogo acrescentou '+fmt(catalog)+' dissertações sem IDs coincidentes.'
 $('audit').textContent=$('fonte').textContent='Coleta de '+d.coleta.toLowerCase()+' · '+fmt(rows.length)+' registros · '+projects.length+' projetos.'
 for(const x of d.coletas||[]){
  const block=node('details','')
  block.append(node('summary',x.data+' às '+x.hora+' · '+fmt(x.total)+' registros · '+x.projetos+' projetos'))
  block.append(node('p',x.novos.length+' registros novos e '+x.alterados+' alterados. Projetos novos ou atualizados · '+(x.novosProjetos.length+x.projetosAlterados)+'. Vínculos · '+fmt(x.vinculos)+'.'))
  for(const id of x.novos){const a=node('a','Registro '+id);a.href='./?q='+id+'#acervo';block.append(a,node('br',''))}
  for(const id of x.novosProjetos){const a=node('a','Projeto '+id);a.href='projetos.html?termo='+id;block.append(a,node('br',''))}
  if(x.origem)block.append(node('small',x.origem));if(x.execucao){const a=node('a','Ver execução no GitHub');a.href='https://github.com/aldemararaujo/uncidata/actions/runs/'+x.execucao;block.append(a)}
  $('coletas').append(block)
 }
}
function choices(k,id){
 const opts=[...new Set(rows.map(r=>r[k]))].sort((a,b)=>String(a).localeCompare(String(b),'pt-BR'))
 for(const v of opts)$(id).add(new Option(pretty(String(v)),v))
 return opts
}
function btn(label,on,fn){const b=node('button',label);b.setAttribute('aria-pressed',String(on));b.onclick=fn;return b}
function chart(id,options,key,target){
 const values=options.map(v=>filtered.filter(r=>r[key]===v).length),max=Math.max(1,...values)
 $(id).replaceChildren()
 options.forEach((v,j)=>{
 const active=$(target).value===String(v),n=values[j],b=btn('',active,()=>{$(target).value=active?'':v;render()}),i=node('i','')
 b.setAttribute('aria-label',v+', '+n+' registros');b.title=v+' · '+n
 if(key===0){i.style.setProperty("--share",100*n/max+"%");i.style.height=(154*n/max)+'px';b.append(node('b',n),i,node('span',v))}
 else{i.style.width=100*n/max+'%';b.append(node('b',fmt(n)),pretty(v),i)}
 $(id).append(b)
 })
}
function render(){
 const active=document.activeElement,group=active.parentElement
 const pos=group&&['cards','bars','progs'].includes(group.id)?Array.from(group.children).indexOf(active):-1
 pg=0
 const q=norm($('q').value.trim()),params=new URLSearchParams()
 for(const k of fields){const v=k==='tipo'?type:$(k).value;if(v)params.set(k,v)}
 history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash)
 const project=projects.find(x=>x.id==$('pr').value)
 filtered=rows.filter(r=>(!project||project.registros.includes(r[5]))&&(!type||r[1]===type)&&(!$('p').value||r[4]===$('p').value)&&(!$('a').value||r[0]==$('a').value)&&(!$('s').value||r[2]===$('s').value)&&(!q||norm(r[3]+' '+r[5]).includes(q)))
 if($('sort').value==='asc')filtered.sort((a,b)=>a[0]-b[0])
 if($('sort').value==='title')filtered.sort((a,b)=>a[3].localeCompare(b[3],'pt-BR'))
 $('cards').replaceChildren()
 ;['Todos os registros','Técnicas','Bibliográficas','Dissertações'].forEach((label,j)=>{
 const t=types[j-1]||'',b=btn(label,type===t,()=>{type=type===t?'':t;render()})
 b.prepend(node('strong',fmt(t?filtered.filter(r=>r[1]===t).length:filtered.length)));$('cards').append(b)
 })
 chart('bars',years,0,'a');chart('progs',programs,4,'p');$('csv').disabled=!filtered.length
 if(pos>=0)group.children[pos].focus({preventScroll:true})
 $('totalAviso').textContent=filtered.length?fmt(filtered.length)+' registros encontrados':''
 $('n').textContent='· '+fmt(filtered.length)
 $('status').textContent=filtered.length?'':'Nenhum registro encontrado. Limpe os filtros ou altere a busca.'
 page()
}
function page(){
 $('list').replaceChildren()
 for(const r of filtered.slice(10*pg,10*pg+10)){
 const e=node('div',r[3]);e.append(node('small',[r[0],pretty(r[2]),pretty(r[4]),'ID '+r[5]].join(' · ')))
  const box=node('details',''),h=node('summary','Ver detalhes e vínculos')
  box.append(h,node('p',pretty(r[1])+' · '+(r[1]===types[2]?'Catálogo de Teses e Dissertações':'Observatório da CAPES')))
  const links=projects.filter(x=>x.registros.includes(r[5]))
  if(!links.length)box.append(node('small','Sem vínculo identificado nos projetos consultados.'))
  for(const x of links){const link=node('a',x.nome);link.href='projetos.html?termo='+x.id;box.append(link)}
  e.append(box);$('list').append(e)
 }
 $('prev').disabled=!pg;$('next').disabled=10*(pg+1)>=filtered.length;$('page').textContent=filtered.length?(pg+1)+' / '+Math.ceil(filtered.length/10):'0 / 0'
}
function download(){
 const esc=v=>'"'+String(v).replace(/^(\s*[=+@-])/,"'$1").replaceAll('"','""')+'"'
 const file='\uFEFFAno;Tipo;Subtipo;Título;Programa;ID\r\n'+filtered.map(r=>r.map(esc).join(';')).join('\r\n')
 const a=node('a','');a.href=URL.createObjectURL(new Blob([file],{type:'text/csv;charset=utf-8'}));a.download='UnciData.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function start(){
 const read=async p=>{const r=await fetch(p,{cache:"no-cache"});if(!r.ok)throw Error(p);return r.json()}
 const [data,d,proj]=await Promise.all([read('dados.json'),read('versoes.json'),read('projetos.json')]);rows=data;projects=proj
 for(const x of proj)$('pr').add(new Option(x.nome+' ('+x.registros.length+')',x.id))
 $('pr').onchange=render;$('sort').onchange=render
 years=choices(0,'a');programs=choices(4,'p');choices(2,'s')
 const ps=new URLSearchParams(location.search)
 for(const k of fields.slice(0,5)){$(k).value=ps.get(k)||'';if(!$(k).value)$(k).value=''}
 if(types.includes(ps.get('tipo')))type=ps.get('tipo')
 $('f').onsubmit=e=>e.preventDefault();$('f').oninput=()=>render()
 $('f').onreset=e=>{e.preventDefault();for(const k of fields.slice(0,5))$(k).value='';type='';$('sort').value='desc';render()}
 $('csv').onclick=download
 for(const [id,delta] of [['prev',-1],['next',1]])$(id).onclick=()=>{pg+=delta;page();$('acervo').focus({preventScroll:true});$('acervo').scrollIntoView()}
 versions(d);render();window.onhashchange=route;route()
}
start().catch(e=>{$('status').textContent='Falha ao carregar o acervo. Atualize a página.';console.error(e)})
