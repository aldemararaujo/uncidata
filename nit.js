const rules=[
 ['patentes','Patentes','PATENTE','Confira a modalidade, as partes informadas e os despachos do INPI.'],
 ['produtos','Produtos','DESENVOLVIMENTO DE PRODUTO','Qual problema o produto resolve e em que estágio está a validação?'],
 ['aplicativos','Aplicativos','DESENVOLVIMENTO DE APLICATIVO','Qual versão está disponível e quem desenvolveu o código?'],
 ['materiais','Materiais didáticos','DESENVOLVIMENTO DE MATERIAL DIDÁTICO E INSTRUCIONAL','Qual é o público, a autoria e a licença de uso do material?'],
 ['tecnicas','Técnicas','DESENVOLVIMENTO DE TÉCNICA','O procedimento está documentado e foi avaliado em serviço?']
]
const $=id=>document.getElementById(id)
function el(tag,text,css){const n=document.createElement(tag);n.textContent=text;if(css)n.className=css;return n}
function link(url,text){const n=el('a',text);n.href=url;return n}
const norm=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const value=k=>$(k).value
const chosen=new Set(),names=new Map(),fields=['q','p','a','v']
const matchINPI=new Map()
let all=[],view=[],group='',pg=0
function buttons(){
 $('pick').textContent='Exportar seleção ('+chosen.size+')'
 $('pick').disabled=$('clear').disabled=!chosen.size
}
function render(){
 const ps=new URLSearchParams()
 for(const k of fields)if(value(k))ps.set(k,value(k))
 if(group)ps.set('categoria',group)
 if($('dup').checked)ps.set('repetidos','1')
 history.replaceState(null,'',location.pathname+(ps.size?'?'+ps:'')+location.hash)
 const q=norm(value('q').trim())
 const base=all.filter(x=>(!value('p')||x.program===value('p'))&&(!value('a')||x.year==value('a'))&&(!value('v')||value('v')===(x.project?'com':'sem'))&&(!$('dup').checked||x.same.length>1)&&(!$('only').checked||chosen.has(x.id))&&x.search.includes(q))
 for(const [id] of [[''],...rules]){
  const b=$('group-'+id);b.setAttribute('aria-pressed',id===group);b.firstChild.textContent=id?base.filter(x=>x.rule[0]===id).length:base.length
 }
 view=base.filter(x=>!group||group===x.rule[0])
 const n=view.filter(x=>x.project).length,titles=new Set(view.map(x=>x.key)).size
 $('heading').textContent=group?rules.find(r=>r[0]===group)[1]:'Registros para triagem'
 $('count').textContent=view.length?view.length+(view.length===1?' registro · ':' registros · ')+titles+(titles===1?' título distinto · ':' títulos distintos · ')+n+' com projeto · '+(view.length-n)+' sem vínculo identificado':'Nenhum resultado. Altere os filtros ou limpe a busca.'
 $('csv').disabled=!view.length
 pg=0;page();buttons()
}
function page(){
 $('results').replaceChildren()
 for(const x of view.slice(pg*10,pg*10+10)){
  const a=el('article',''),top=el('div','','line'),label=el('label','Selecionar'),box=el('input','')
  box.type='checkbox';box.checked=chosen.has(x.id);box.setAttribute('aria-label','Selecionar ID '+x.id)
  box.onchange=()=>{if(box.checked)chosen.add(x.id);else chosen.delete(x.id);if($('only').checked)render();else buttons()}
  label.prepend(box);top.append(el('span',x.year+' · '+x.rule[1]+' · ID '+x.id,'tag'),label)
  a.append(top,el('h3',x.title),el('small',x.program))
  if(x.same.length>1)a.append(el('mark','Mesmo título em '+x.same.filter(i=>i!==x.id).map(i=>'ID '+i+' ('+all.find(r=>r.id===i).rule[1]+')').join(', ')))
  a.append(el('p',x.rule[3]))
  if(x.rule[0]==='patentes'){
   const ip=matchINPI.get(x.id)
   const text=ip?(ip.revisar.includes(x.id)?'Candidato em revisão · ':'Conferir no INPI · ')+ip.numero:'Correspondência pendente'
   const ref=el('p','');ref.append(link('inpi.html?q='+x.id,text));a.append(ref)
  }
  if(x.project)a.append(link('projetos.html?termo='+x.project.id,'Projeto · '+x.project.nome))
  else a.append(el('small','Sem vínculo identificado nos projetos consultados.'))
  const p=el('p','');p.append(link('./?q='+x.id+'#acervo','Abrir no acervo'));a.append(p);$('results').append(a)
 }
 $('prev').disabled=!pg;$('next').disabled=(pg+1)*10>=view.length
 $('page').textContent=view.length?(pg+1)+' / '+Math.ceil(view.length/10):'0 / 0'
}
function download(rows,name){
 const esc=v=>'"'+String(v).replace(/^(\s*[=+@-])/,"'$1").replaceAll('"','""')+'"'
 const file='\uFEFFID;Ano;Subtipo CAPES;Título;Programa;ID projeto;Projeto;Outros IDs com mesmo título;Questão para revisão;Verificação INPI\r\n'+rows.map(x=>[x.id,x.year,x.rule[2],x.title,x.program,x.project?.id||'',x.project?.nome||'',x.same.filter(i=>i!==x.id).join(', '),x.rule[3],matchINPI.has(x.id)?matchINPI.get(x.id).numero+(matchINPI.get(x.id).revisar.includes(x.id)?' (em revisão)':''):'Sem cruzamento'].map(esc).join(';')).join('\r\n')
 const a=link(URL.createObjectURL(new Blob([file],{type:'text/csv;charset=utf-8'})),'');a.download='UnciData-NIT-'+name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function init(){
 const [rows,projects,v,ip]=await Promise.all(['dados.json','projetos.json','versoes.json','inpi.json'].map(async f=>{const r=await fetch(f,{cache:"no-cache"});if(!r.ok)throw Error(f);return r.json()}))
 for(const item of ip.processos)for(const id of item.ids)matchINPI.set(id,item)
 const years=rows.filter(r=>r[1]==='TÉCNICA').map(r=>r[0])
 $('periodo').textContent='de '+Math.min(...years)+' a '+Math.max(...years)
 const byId=new Map()
 for(const p of projects)for(const i of p.registros)byId.set(i,p)
 for(const [year,type,sub,title,program,id] of rows){
  const rule=rules.find(r=>r[2]===sub)
  if(type!=='TÉCNICA'||!rule)continue
  const project=byId.get(id),key=title.toUpperCase().trim().replace(/\s+/g,' ')
  if(!names.has(key))names.set(key,[])
  names.get(key).push(id)
  all.push({year,rule,title,program,id,project,key,same:names.get(key),search:norm([id,title,project?.nome,project?.id].join(' '))})
 }
 for(const [id,label,sub] of [['','Todos'],...rules]){
  const b=el('button',label);b.id='group-'+id;b.prepend(el('strong',''));b.onclick=()=>{group=id===group?'':id;render()};$('groups').append(b)
  if(id)$('rules').append(el('li',label+' · '+sub))
 }
 for(const [k,prop] of [['a','year'],['p','program']])for(const x of [...new Set(all.map(r=>r[prop]))].sort())$(k).add(new Option(x,x))
 const ps=new URLSearchParams(location.search)
 if(rules.some(r=>r[0]===ps.get('categoria')))group=ps.get('categoria')
 for(const k of fields){$(k).value=ps.get(k)||'';if(!value(k))$(k).value='';$(k).oninput=render}
 $('dup').checked=ps.get('repetidos')==='1';$('dup').onchange=$('only').onchange=render
 $('filters').onsubmit=e=>e.preventDefault()
 $('filters').onreset=e=>{e.preventDefault();for(const k of fields)$(k).value='';$('dup').checked=$('only').checked=false;group='';render()}
 $('clear').onclick=()=>{chosen.clear();$('only').checked=false;render()}
 $('csv').onclick=()=>download(view,'resultados')
 $('pick').onclick=()=>download(all.filter(x=>chosen.has(x.id)),'selecao')
 for(const [id,d] of [['prev',-1],['next',1]])$(id).onclick=()=>{pg+=d;page();$('acervo').focus({preventScroll:true});$('acervo').scrollIntoView()}
 const last=v.plano.filter(x=>x.executada).at(-1)
 $('version').textContent=' · v'+(last.revisoes?.at(-1)||last).versao+' · Coleta de '+v.coleta.toLowerCase()
 render()
}
init().catch(e=>{$('count').textContent='Falha ao carregar o painel. Atualize a página.';console.error(e)})
