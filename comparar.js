const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('pt-BR')
const norm=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
function el(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
const metrics=[
 ['ativos','Programas em funcionamento',r=>r.programas.length],
 ['academicos','Programas acadêmicos',r=>r.programas.filter(x=>x.modalidade==='ACADÊMICO').length],
 ['profissionais','Programas profissionais',r=>r.programas.filter(x=>x.modalidade==='PROFISSIONAL').length],
 ['rede','Programas em rede',r=>r.programas.filter(x=>x.programaEmRede===1).length],
 ['doutorado','Programas com doutorado',r=>r.programas.filter(x=>x.grau.includes('Doutorado')).length],
 ['saude','Grande área de Ciências da Saúde',r=>r.programas.filter(x=>x.nomeGrandeAreaConhecimento==='CIÊNCIAS DA SAÚDE').length],
 ['producao','Produções do Observatório · 2024',r=>r.ano2024.producao],
 ['catalogo','Trabalhos do Catálogo · 2024',r=>r.ano2024.catalogo],
 ['projetos','Projetos · 2024',r=>r.ano2024.projetos]]
let data,schools,items,shown
const years=Array.from({length:8},(_,i)=>2017+i)
function download(name,rows){
 const esc=v=>'"'+String(v).replace(/^(\s*[=+@-])/,"'$1").replaceAll('"','""')+'"'
 const a=el('a','');a.href=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.map(esc).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 a.download='UnciData-'+name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function directory(){
 const s=$('inst').value,r=items[s],q=norm($('term').value.trim())
 $('name').textContent=s+' · '+r.nome
 shown=r.programas.filter(p=>norm([p.nome,p.codigo,p.nomeGrandeAreaConhecimento,p.grau,p.modalidade].join(' ')).includes(q)).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'))
 $('result').textContent=shown.length+' de '+r.programas.length+' programas · Cadastro de '+data.cadastro.toLowerCase()
 $('directory').replaceChildren();$('programCsv').disabled=!shown.length
 for(const p of shown){
 const a=el('article','')
 a.append(el('h3',p.nome),el('p',p.grau+' · Conceito '+p.conceito),el('p',p.nomeGrandeAreaConhecimento),el('small','Código '+p.codigo+' · '+p.siglaIes+(p.programaEmRede?' · Em rede':'')))
 $('directory').append(a)}
}
function render(){
 const s=$('inst').value,[id,label,count]=metrics.find(m=>m[0]===$('metric').value)
 const hist=id in items[s].ano2024
 history.replaceState(null,'','?ies='+s+'&indicador='+id)
 $('subtitle').textContent=label
 $('date').textContent=(hist?'Coleta histórica de ':'Cadastro consultado em ')+(hist?data.coletaHistorica:data.cadastro).toLowerCase()
 $('context').textContent=hist?'Ano-base 2024. Os totais da UFAL foram estimados pela paginação da API. Veja a metodologia abaixo.':'Programas em funcionamento, inclusive em rede. Um programa pode estar vinculado a mais de uma instituição.'
 const max=Math.max(1,...schools.map(k=>count(items[k])))
 $('chart').replaceChildren()
 for(const k of schools){
  const n=count(items[k]),b=el('button',k),i=el('i','')
  i.style.width=100*n/max+'%';b.setAttribute('aria-pressed',s===k)
  b.append(i,el('b',(hist&&k==='UFAL'?'≈ ':'')+fmt(n)))
  b.onclick=()=>{$('inst').value=k;$('term').value='';render();$('programas').scrollIntoView()}
  $('chart').append(b)
 }
 $('timeline').replaceChildren()
 for(const y of years){
  const tr=el('tr',''),h=el('th',y);h.scope='row';tr.append(h)
  for(const k of schools){const td=el('td',items[k].serie[y]);if(k===s)td.className='sel';tr.append(td)}
  $('timeline').append(tr)
 }
 directory()
}
async function init(){
 const res=await fetch('comparacao.json',{cache:'no-cache'});if(!res.ok)throw Error(res.status)
 data=await res.json();items=data.instituicoes;schools=['UNCISAL','UFAL','UNEAL','CESMAC']
 for(const k of schools)$('inst').add(new Option(k,k))
 for(const [id,title] of metrics)$('metric').add(new Option(title,id))
 const ps=new URLSearchParams(location.search)
 if(schools.includes(ps.get('ies')))$('inst').value=ps.get('ies')
 if(metrics.some(m=>m[0]===ps.get('indicador')))$('metric').value=ps.get('indicador')
 $('metric').onchange=render;$('inst').onchange=()=>{$('term').value='';render()};$('term').oninput=directory
 $('csv').disabled=false
 $('csv').onclick=()=>download('comparacao',[['Instituição','ID CAPES',...metrics.map(m=>m[1]),...years.map(y=>'Programas '+y),'Método para volumes de 2024','Data do cadastro','Coleta histórica'],...schools.map(k=>[k,items[k].id,...metrics.map(m=>m[2](items[k])),...years.map(y=>items[k].serie[y]),k==='UFAL'?'Estimativa pela paginação':'IDs distintos',data.cadastro,data.coletaHistorica])])
 $('programCsv').onclick=()=>download('programas-'+$('inst').value,[['Instituição','Código','Programa','Sigla no cadastro','Grau','Modalidade','Grande área','Em rede','Conceito','Consulta'],...shown.map(p=>[$('inst').value,p.codigo,p.nome,p.siglaIes,p.grau,p.modalidade,p.nomeGrandeAreaConhecimento,p.programaEmRede?'Sim':'Não',p.conceito,data.cadastro])])
 $('limits').textContent='Para UNCISAL, UNEAL e CESMAC, os volumes de 2024 contam IDs distintos por fonte. A API retornou erros em lotes grandes da UFAL. Para essa instituição, estimamos os volumes pela última página com resultados, confirmada com páginas de um e cinco itens. Essas estimativas podem incluir duplicidades. A série anual e o cadastro de programas foram conferidos por ID nas quatro instituições.'
 $('sources').textContent='Identificadores da CAPES · '+schools.map(k=>k+' '+items[k].id).join(' · ')+'. Série e volumes coletados em '+data.coletaHistorica.toLowerCase()+'. O cadastro de programas é atualizado separadamente.'
 render()
}
init().catch(e=>{$('context').textContent='Não foi possível carregar a comparação. Atualize a página.';console.error(e)})
