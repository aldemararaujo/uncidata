fetch('versoes.json',{cache:'no-cache'}).then(r=>r.json()).then(d=>{
 const stage=d.plano.filter(x=>x.executada).at(-1)
 const release=stage.revisoes?.at(-1)||stage
 document.getElementById('version').textContent=' · v'+release.versao+' · Site atualizado em '+release.data.toLowerCase()
}).catch(()=>{})
