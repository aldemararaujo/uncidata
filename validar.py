"""Confere a consistência das bases que serão publicadas pelo UnciData."""
from datetime import date
import json
from pathlib import Path


def ler(nome):
    return json.loads(Path(nome + '.json').read_text(encoding='utf-8'))


def exigir(condicao, mensagem):
    if not condicao:
        raise ValueError(mensagem)


def validar():
    dados = ler('dados')
    projetos = ler('projetos')
    coleta = ler('versoes')['coletas'][0]
    registros = {}
    for ano, tipo, subtipo, titulo, programa, codigo in dados:
        exigir(isinstance(codigo, int) and codigo > 0 and codigo not in registros, f'ID inválido ou repetido {codigo}')
        exigir(isinstance(ano, int) and 2017 <= ano <= date.today().year and all(
            s.strip() for s in [tipo, subtipo, titulo, programa]), f'Campos inválidos no ID {codigo}')
        registros[codigo] = (ano, programa, subtipo)
    exigir(len(registros) == coleta['total'] > 0, 'Total do acervo divergente')
    exigir(len({p['id'] for p in projetos}) == len(projetos) == coleta['projetos'] > 0, 'Projetos divergentes')
    vinculos = set()
    for p in projetos:
        for codigo in p['registros']:
            exigir(codigo in registros and codigo not in vinculos, f'Vínculo ausente ou ambíguo {codigo}')
            ano, programa, _ = registros[codigo]
            exigir(ano in p['anos'] and programa == p['programa'], f'Projeto incompatível com {codigo}')
            vinculos.add(codigo)
    exigir(len(vinculos) == coleta['vinculos'], 'Total de vínculos divergente')
    instituicoes = ler('comparacao')['instituicoes']
    exigir(instituicoes['UNCISAL']['id'] == 5278 and len(instituicoes) == 4, 'Revisar instituições')
    for sigla, ies in instituicoes.items():
        programas = ies['programas']
        exigir(len({p['idPrograma'] for p in programas}) == len(programas) > 0, f'Revisar programas de {sigla}')
    processos = ler('inpi')['processos']
    exigir(len({p['numero'] for p in processos}) == len(processos) > 0, 'Revisar processos')
    mapeados = set()
    for p in processos:
        ids = p['ids']
        exigir(ids and len(set(ids)) == len(ids) and not mapeados.intersection(ids)
               and set(p['revisar']) <= set(ids), f"Vínculo INPI inválido {p['numero']}")
        for codigo in ids:
            exigir(codigo in registros and registros[codigo][2] == 'PATENTE', f'Conferir ID INPI {codigo}')
        mapeados.update(ids)
        eventos = p['eventos']
        exigir(eventos and len(set(map(tuple, eventos))) == len(eventos), f"Revisar histórico {p['numero']}")
        for revista, dia, codigo in eventos:
            exigir(int(revista) > 0 and codigo and date.fromisoformat(p['deposito']) <= date.fromisoformat(dia)
                   <= date.today(), f"Despacho inválido {p['numero']}")
    pendentes = {k for k, v in registros.items() if v[2] == 'PATENTE'} - mapeados
    if pendentes:
        print('::warning::IDs sem correspondência no INPI', sorted(pendentes))
    print(len(dados), 'registros,', len(projetos), 'projetos,', len(vinculos), 'vínculos,',
          len(processos), 'processos,', sum(len(p['eventos']) for p in processos), 'despachos')


if __name__ == '__main__':
    validar()
