"""Atualização pública do UnciData. Execute na raiz do repositório."""
import concurrent.futures as cf
import json, os, re, subprocess, time
from datetime import datetime
from pathlib import Path
from urllib.parse import quote
from zoneinfo import ZoneInfo

BASE='https://apigw-proxy.capes.gov.br/observatorio/data/'
IES='id-ies:(5278)'
NOW=datetime.now(ZoneInfo('America/Maceio'))
DAYS='Segunda-feira Terça-feira Quarta-feira Quinta-feira Sexta-feira Sábado Domingo'.split()
DATE=DAYS[NOW.weekday()]+NOW.strftime(', %d/%m/%Y')
SOURCES=['observatorio/producao','catalogo/producao']
PROJECTS='observatorio/projeto_pesquisa'

def check(valid,msg):
    if not valid: raise ValueError(msg)

def read(path):
    return json.loads(Path(path).read_text())

def page(url):
    for attempt in range(2):
        try:
            data=subprocess.check_output(['curl','-4','-fsS','--connect-timeout','20','--max-time','90',url])
            result=json.loads(data)['content']
            check(isinstance(result,list),'Formato de resposta inválido')
            return result
        except (KeyError,ValueError,subprocess.CalledProcessError):
            if attempt==1: raise
            time.sleep(3*(attempt+1))

def fetch(task):
    path,q=task
    result={}
    for n in range(100):
        url=BASE+path+'?query='+quote(q,safe='():*')+f'&page={n}&size=500'
        batch=page(url)
        for r in batch:
            i=r['id']
            check(type(i)==int and i>0 and i not in result,'ID duplicado ou inválido em '+path)
            check(r['siglaIes']=='UNCISAL','Instituição divergente')
            result[i]=r
        if len(batch)<500:return result
    raise ValueError('Limite de páginas atingido')

def parallel(tasks):
    with cf.ThreadPoolExecutor(3) as pool:
        return dict(zip(tasks,pool.map(fetch,tasks)))

def safe(s):
    check(isinstance(s,str) and s.strip() and not re.search(r'\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b|[\w.+-]+@[\w.-]+',s),'Campo vazio ou possível dado pessoal, revisar')
    return s

def row(x):
    year=x['anoBase']
    check(type(year)==int and 2013<=year<=NOW.year,'Ano inválido')
    check(x['nomeTipoProducao'] in ('TÉCNICA','BIBLIOGRÁFICA','TRABALHO DE CONCLUSÃO'),'Tipo novo, revisar painel')
    if x['nomeTipoProducao']=='TRABALHO DE CONCLUSÃO':
        check(x['nomeSubTipoProducao']=='DISSERTAÇÃO','Novo subtipo de conclusão')
    return [year,x['nomeTipoProducao'],safe(x['nomeSubTipoProducao']),safe(x['nomeProducao']),safe(x['nomePrograma']),x['id']]

def main():
    old={r[5]:r for r in read('dados.json')}
    previous={p['id']:p for p in read('projetos.json')}
    meta=read('versoes.json')
    initial=parallel([(path,IES) for path in SOURCES+[PROJECTS]])
    projects=initial[PROJECTS,IES]
    rows={}
    for path in SOURCES:
        for i,x in initial[path,IES].items():
            check(i not in rows,'ID repetido entre fontes')
            rows[i]=row(x)
    check(old.keys()<=rows.keys(),'Produções ausentes, revisar antes de remover')
    check(previous.keys()<=projects.keys(),'Projetos ausentes, revisar antes de remover')
    print('Registros e projetos',len(rows),len(projects),flush=True)
    years=range(2013,max(max(r[0] for r in rows.values()),NOW.year)+1)
    def annual(y):return IES+f';ano-base:({y})'
    def link(i):return f'id-projeto-pesquisa:({i});'+IES
    tasks=[(PROJECTS,annual(y)) for y in years]
    tasks.extend((p,annual(y)) for p in SOURCES for y in sorted({x['anoBase'] for x in initial[p,IES].values()}))
    tasks.extend((p,link(i)) for i in projects for p in SOURCES)
    checks=parallel(tasks)
    for (path,q),records in checks.items():
        if path==PROJECTS:
            check(records.keys()<=projects.keys(),'Projeto anual fora da base')
        elif q.startswith(IES):
            year=int(q.split('(')[-1][:-1])
            check(records.keys()=={i for i,x in initial[path,IES].items() if x['anoBase']==year},'Divergência na coleta anual '+str(year))
    output={}
    for i,x in projects.items():
        p={'id':i}
        for field,source in zip(['nome','programa','linha','area','natureza'],['nomeProjeto','nomePrograma','nomeLinhaPesquisa','nomeAreaConcentracao','nomeNaturezaProjeto']):
            p[field]=safe(x[source])
        p['anos']=[y for y in years if i in checks[PROJECTS,annual(y)]]
        ids=[]
        for path in SOURCES:
            for j,r in checks[path,link(i)].items():
                check(j in initial[path,IES] and rows[j]==row(r) and p['programa']==rows[j][4],'Vínculo inconsistente')
                ids.append(j)
        p['registros']=sorted(ids)
        before=previous.get(i,{'anos':[],'registros':[]})
        for k in ['anos','registros']:
            check(set(before[k])<=set(p[k]),'Redução de vínculos ou anos do projeto '+str(i))
        output[i]=p
    changes=sum(rows[i]!=x for i,x in old.items())
    changed_projects=sum(output[i]!=dict(x,registros=sorted(x['registros'])) for i,x in previous.items())
    entry=dict(data=DATE,hora=NOW.strftime('%H:%M'),execucao=os.getenv('GITHUB_RUN_ID',''),total=len(rows),projetos=len(output),
               novos=sorted(rows.keys()-old.keys()),alterados=changes,novosProjetos=sorted(projects.keys()-previous.keys()),
               projetosAlterados=changed_projects,vinculos=sum(len(p['registros']) for p in output.values()))
    meta['coleta']=DATE
    meta.setdefault('coletas',[]).insert(0,entry)
    # Preserve a ordenação anterior se não há diferenças relevantes.
    files={'versoes.json':meta}
    if entry['novos'] or changes:files['dados.json']=sorted(rows.values(),key=lambda r:(-r[0],r[3],r[5]))
    if entry['novosProjetos'] or changed_projects:files['projetos.json']=sorted(output.values(),key=lambda p:p['id'])
    for name,obj in files.items():
        Path(name).write_text(json.dumps(obj,ensure_ascii=False,indent=2 if name=='versoes.json' else None))
    print(json.dumps(entry,ensure_ascii=False))
if __name__=='__main__':main()
