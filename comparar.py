"""Gera o comparativo agregado da pós-graduação sem publicar registros pessoais."""
from atualizar import BASE, page, check, DATE
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from collections import Counter
import json

IES={'UNCISAL':5278,'UFAL':4353,'UNEAL':5275,'CESMAC':4391}
YEAR=2024
ROUTES=['online/ies','online/ppg','observatorio/projeto_pesquisa','catalogo/producao','observatorio/producao']

def url(sigla,path,n=0):
    q=f'id-ies:({IES[sigla]})'
    if not path.startswith('online'):q+=f'%3Bano-base:({YEAR})'
    return BASE+path+f'?query={q}&page={n}&size=500'

def current(s, get=page):
    info=get(url(s,'online/ies'))
    check(len(info)==1 and info[0]['idIes']==IES[s] and info[0]['sigla']==s and info[0]['uf']=='AL','Instituição divergente')
    src=get(url(s,'online/ppg'))
    check(0<len(src)<500 and len({p['idPrograma'] for p in src})==len(src),'Revisar IDs de programas')
    active=[p for p in src if p['situacao']=='EM FUNCIONAMENTO']
    check(active,'Sem programas ativos, conferir')
    fields=['idPrograma','nome','codigo','siglaIes','grau','modalidade','nomeGrandeAreaConhecimento','programaEmRede','conceito']
    return dict(nome=info[0]['nome'],id=IES[s],programas=[{k:p[k] for k in fields} for p in active])

def update():
    file=Path('comparacao.json')
    data=json.loads(file.read_text())
    with ThreadPoolExecutor(2) as pool:
        for s,group in zip(IES,pool.map(current,IES)):
            before=data['instituicoes'][s]
            check(len(group['programas'])>=len(before['programas']),'Redução de programas, conferir')
            before.update(group)
    data['cadastro']=DATE
    file.write_text(json.dumps(data,ensure_ascii=False,indent=2))

if __name__=='__main__':update()
