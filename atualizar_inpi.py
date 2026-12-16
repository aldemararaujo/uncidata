"""Atualiza apenas os despachos de processos revisados, sem importar nomes ou documentos pessoais."""
import datetime,json,re,subprocess,tempfile
from pathlib import Path
from zoneinfo import ZoneInfo

FILES={'patentes':('PATENTES',['10','20']),'desenhos_industriais':('DI',['30']),'programas_de_computador':('PROG_COMP',['51'])}
def refresh(base,local=None):
    for path,(name,prefixes) in FILES.items():
        file=name+'_DESPACHOS.csv'
        target={re.sub(r'\D','',p['numero'])[:12]:p for p in base['processos'] if p['numero'][3:5] in prefixes}
        with tempfile.TemporaryDirectory() as temp:
            f=Path(local or temp)/file
            if local is None:
                subprocess.run(['curl','-fsSL','--retry','2','--max-time','300','-o',str(f),'https://dadosabertos.inpi.gov.br/download/'+path+'/'+file],check=True)
            events={n:set() for n in target}
            pattern=re.compile(rb'^\d+,(' + b'|'.join(n.encode() for n in target) + rb'),(\d+),(\d{4}-\d\d-\d\d),([0-9.]+),')
            with f.open('rb') as src:
                if b'numero_inpi' not in src.readline():raise ValueError('Formato desconhecido')
                for line in src:
                    m=pattern.match(line)
                    if m:
                        n,r,d,c=[x.decode() for x in m.groups()]
                        datetime.date.fromisoformat(d)
                        events[n].add((int(r),d,c))
            for n,p in target.items():
                if not events[n] or not set(map(tuple,p['eventos']))<=events[n]:raise ValueError('Histórico incompleto '+n)
                p['eventos']=[list(x) for x in sorted(events[n],reverse=True)]
    base['consulta']=datetime.datetime.now(ZoneInfo('America/Maceio')).date().isoformat()
    return base

if __name__=='__main__':
    out=Path('inpi.json')
    records=refresh(json.loads(out.read_text()))
    tmp=out.with_suffix('.tmp')
    tmp.write_text(json.dumps(records,ensure_ascii=False,indent=2))
    tmp.replace(out)
    print('Históricos validados:',len(records['processos']))
