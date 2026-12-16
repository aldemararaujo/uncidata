const $=id=>document.getElementById(id)
const make=(tag,text,css)=>{const x=document.createElement(tag);x.textContent=text;if(css)x.className=css;return x}
const link=(url,label)=>{const x=make('a',label);x.href=url;return x}
const fmt=s=>new Date(s+'T12:00:00Z').toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'})
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')
const modes={'10':'Patente de invenção','20':'Modelo de utilidade','30':'Desenho industrial','51':'Programa de computador'}
const labels={'10/8.11':'Manutenção do arquivamento','10/8.7':'Restauração','10/3.1':'Publicação do pedido','10/11.1.1':'Arquivamento definitivo','20/11.1.1':'Arquivamento definitivo','20/9.2.4':'Indeferimento mantido','20/6.1':'Exigência técnica','20/16.1':'Concessão de patente publicada','20/15.11':'Alteração de classificação','30/39':'Concessão de registro','30/139':'Arquivamento definitivo por falta de cumprimento de exigência técnica','51/730':'Expedição do certificado de registro'}
const fields=['q','kind','org','review']
const eventName=(x,e)=>labels[x.kind+'/'+e[2]]||'Despacho a conferir na RPI'
const source=(x,n)=>'https://revistas.inpi.gov.br/'+(x.kind==='30'?'pdf/Desenhos_Industriais'+n+'.pdf':'txt/'+(x.kind==='51'?'PC':'P')+n+'.zip')
let base,view,capes
function card(x){
 const a=make('article',''),e=x.eventos[0]
 a.append(make('small',modes[x.kind]+' · Depósito em '+fmt(x.deposito)),make('h2',(x.revisar.length===x.ids.length?'Candidato · ':'')+x.numero),make('h3',x.titulo||capes.get(x.ids[0])+' (título da Sucupira)'))
 a.append(make('p',(x.kind==='51'?'Titular no cadastro de software · ':'Depositante no cadastro do INPI · ')+x.partes))
 const last=make('div','','event')
 last.append(make('b',eventName(x,e)),make('small','Último despacho disponível · '+fmt(e[1])+' · Código '+e[2]),link(source(x,e[0]),'RPI '+e[0]+(x.kind==='30'?' (PDF)':' (ZIP)')))
 if(x.numero==='BR 20 2021 022108-4'&&e[0]===2918)last.append(make('br',''),link('https://revistas.inpi.gov.br/pdf/Patentes2918.pdf#page=647','Publicação da concessão (PDF)'))
 if(x.pagina)last.append(make('br',''),link('https://revistas.inpi.gov.br/pdf/'+x.pagina,'Abrir a página do despacho analisado (PDF)'))
 a.append(last,make('p',x.criterio))
 for(const id of x.ids){
  const p=make('p','',x.revisar.includes(id)?'flag':'')
  p.append(link('nit.html?categoria=patentes&q='+id,'Sucupira · ID '+id),make('small',x.revisar.includes(id)?'Vínculo em revisão':id===35472978?'Associação por evidências convergentes':'Correspondência documentada'),make('small',capes.get(id)||'Confira a origem na CAPES'));a.append(p)
 }
 const box=make('details',''),ul=make('ul','')
 box.append(make('summary','Histórico de despachos ('+x.eventos.length+')'))
 for(const [n,d,c] of x.eventos){const li=make('li',fmt(d)+' · Código '+c+' · ');li.append(link(source(x,n),'RPI '+n+(x.kind==='30'?' (PDF)':' (ZIP)')));ul.append(li)}
 box.append(ul);a.append(box);return a
}
function render(){
 const p=new URLSearchParams()
 for(const k of fields)if($(k).value)p.set(k,$(k).value)
 history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+location.hash)
 const q=norm($('q').value),rev=$('review').value
 view=base.processos.filter(x=>(!$('kind').value||x.kind===$('kind').value)&&(!$('org').value||$('org').value===(x.partes.includes('UNCISAL')?'sim':'nao'))&&(!rev||(rev==='pendente'?x.revisar.length:x.eventos.some(e=>e[2]==='16.1'&&['10','20'].includes(x.kind))))&&[x.numero,x.titulo,x.partes,...x.ids,...x.ids.map(i=>capes.get(i)||'')].some(s=>norm(String(s)).includes(q)))
 $('count').textContent=view.length+' de '+base.processos.length+' processos'
 $('csv').disabled=!view.length
 $('processes').replaceChildren(...view.map(card))
}
function csv(){
 const esc=v=>'"'+String(v).replace(/^(\s*[=+@-])/,"'$1").replaceAll('"','""')+'"'
 const rows=view.map(x=>{const e=x.eventos[0];return [x.numero,modes[x.kind],x.titulo||capes.get(x.ids[0]),x.ids.join(', '),x.revisar.join(', '),x.partes,fmt(x.deposito),e[0],fmt(e[1]),e[2],eventName(x,e),x.criterio,source(x,e[0]),fmt(base.consulta)]})
 const data='\uFEFFProcesso;Modalidade;Título;IDs CAPES;IDs em revisão;Depositante ou titular informado;Depósito;RPI;Data;Código;Despacho;Evidência;Fonte;Consulta\r\n'+rows.map(r=>r.map(esc).join(';')).join('\r\n')
 const a=link(URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'})),'');a.download='UnciData-INPI.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function init(){
 const read=async f=>{const res=await fetch(f,{cache:'no-cache'});if(!res.ok)throw Error(f);return res.json()}
 const [ip,d]=await Promise.all([read('inpi.json'),read('dados.json')])
 base=ip;capes=new Map(d.filter(r=>r[1]==='TÉCNICA'&&r[2]==='PATENTE').map(r=>[r[5],r[3]]))
 for(const x of base.processos)x.kind=x.numero.slice(3,5)
 base.processos.sort((x,y)=>y.eventos[0][0]-x.eventos[0][0])
 const ids=new Set(base.processos.flatMap(x=>x.ids))
 for(const [num,text] of [[ids.size,'Registros cruzados'],[base.processos.length,'Processos distintos'],[base.processos.filter(x=>x.partes.includes('UNCISAL')).length,'Com menção à UNCISAL'],[base.processos.flatMap(x=>x.revisar).length,'Vínculos em revisão']]){
  const e=make('div',text);e.prepend(make('strong',num));$('stats').append(e)
 }
 for(const id of capes.keys())if(!ids.has(id))$('pending').append(link('nit.html?q='+id,'Sem conferência · ID '+id),make('br',''))
 $('update').textContent='Consulta dos despachos em '+fmt(ip.consulta)+'. A data da consulta pode ser posterior à última edição disponível nos arquivos.'
 const ps=new URLSearchParams(location.search)
 for(const k of fields){$(k).value=ps.get(k)||'';if(!$(k).value)$(k).value='';$(k).oninput=render}
 $('filters').onsubmit=e=>e.preventDefault()
 $('filters').onreset=e=>{e.preventDefault();for(const k of fields)$(k).value='';render()}
 $('csv').onclick=csv;render()
}
init().catch(e=>{$('count').textContent='Falha ao consultar os processos. Atualize a página.';console.error(e)})
