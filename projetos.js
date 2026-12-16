const $=id=>document.getElementById(id)
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const label=s=>s[0]+s.slice(1).toLowerCase()
const val=k=>$(k).value
const fields=['termo','programa','anos','natureza','linha']
const element=(tag,text,css)=>{const el=document.createElement(tag);el.textContent=text;if(css)el.className=css;return el}
let all,view
function render(){
 const ps=new URLSearchParams()
 for(const k of fields)if(val(k))ps.set(k,val(k))
 history.replaceState(null,'',location.pathname+(ps.size?'?'+ps:''))
 view=all.filter(r=>['programa','natureza','linha'].every(k=>!val(k)||r[k]===val(k))&&(!val('anos')||r.anos.includes(Number(val('anos'))))&&norm([r.id,r.nome,r.area,r.linha].join(' ')).includes(norm(val('termo').trim())))
 const total=new Set(view.flatMap(r=>r.registros)).size
 $('res').textContent=view.length+' de '+all.length+' projetos · '+total.toLocaleString('pt-BR')+' registros vinculados em todos os anos'
 $('exportar').disabled=!view.length
 $('items').replaceChildren()
 for(const r of view){
  const card=element('article',''),n=r.registros.length
  card.append(element('div',label(r.natureza)+' · ID '+r.id,'tag'),element('h2',r.nome),element('b',label(r.programa)),element('div','Linha de pesquisa · '+label(r.linha)),element('div','Área de concentração · '+r.area),element('small','Coletas · '+r.anos.join(', ')))
  if(n){const link=element('a',n===1?'Ver 1 registro →':'Ver '+n+' registros →');link.href='./?pr='+r.id;card.append(link)}
  else card.append(element('small','Nenhum vínculo encontrado no acervo consultado.'))
  $('items').append(card)
 }
}
function download(){
 const esc=v=>'"'+String(v).replace(/^(\s*[=+@-])/,"'$1").replaceAll('"','""')+'"'
 const content='\uFEFFID;Projeto;Natureza;Programa;Linha;Área;Coletas;Total vinculado;IDs vinculados\r\n'+view.map(r=>[r.id,r.nome,r.natureza,r.programa,r.linha,r.area,r.anos.join(', '),r.registros.length,r.registros.join(', ')].map(esc).join(';')).join('\r\n')
 const link=element('a','');link.download='UnciData-projetos.csv';link.href=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
async function init(){
 const read=async name=>{const res=await fetch(name,{cache:"no-cache"});if(!res.ok)throw Error(name);return res.json()}
 const [projects,historyData]=await Promise.all([read('projetos.json'),read('versoes.json')])
 all=projects.sort((a,b)=>b.registros.length-a.registros.length||a.nome.localeCompare(b.nome,'pt-BR'))
 const last=historyData.plano.filter(x=>x.executada).at(-1)
 $('version').textContent=' · v'+(last.revisoes?.at(-1)||last).versao+' · Coleta de '+historyData.coleta.toLowerCase()
 const ps=new URLSearchParams(location.search)
 for(const k of fields){
  if(k!=='termo')for(const v of [...new Set(all.flatMap(r=>r[k]))].sort())$(k).add(new Option(label(String(v)),v))
  $(k).value=ps.get(k)||'';if(!val(k))$(k).value=''
  $(k).oninput=render
 }
 $('pf').onsubmit=e=>e.preventDefault()
 $('pf').onreset=e=>{e.preventDefault();for(const k of fields)$(k).value='';render()}
 $('exportar').onclick=download;render()
}
init().catch(e=>{$('res').textContent='Não foi possível abrir os projetos. Atualize a página.';console.error(e)})
