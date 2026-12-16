# UnciData
[Painel público](https://aldemararaujo.github.io/uncidata/) · [Versões e desenvolvimento](https://aldemararaujo.github.io/uncidata/#versoes)

Observatório de Pesquisa, Pós-Graduação e Inovação da UNCISAL. Desenvolvimento por Aldemar Araujo Castro.

A versão 0.6.0 reúne a produção declarada por programas vinculados à instituição 5278 na [API pública da CAPES](https://apigw-proxy.capes.gov.br/observatorio/documentacao). Coleta de quarta-feira, 16/12/2026. Período observado de 2017 a 2024. O conjunto inclui 1.766 produções do Observatório e 79 dissertações do Catálogo, sem sobreposição de ID. Não representa toda a pesquisa institucional. Patentes declaradas exigem verificação no INPI.

Cada linha em dados.json segue a ordem ano, tipo, subtipo, título, programa, ID. O histórico e o plano estão em versoes.json. A coleta semanal é executada pelo GitHub Actions. Os filtros são aplicados localmente e aparecem na URL. Evite inserir dados pessoais na busca.

Para executar em ambiente local, use python -m http.server 8000 na raiz e abra http://localhost:8000/ no navegador. O Pages publica a raiz de main.

## Projetos e produções

[Projetos](https://aldemararaujo.github.io/uncidata/projetos.html) permite filtrar por termo, natureza, linha, programa e ano de coleta. Em projetos.json, anos contém as coletas nas quais o ID foi retornado. O campo registros contém IDs do acervo.

Para cada um dos 20 projetos, foram consultadas as rotas observatorio/producao e catalogo/producao com query=id-projeto-pesquisa:(ID)%3Bid-ies:(5278), page=0 e size=500. Nenhum retorno chegou ao limite. Os 1.026 IDs foram conferidos por instituição, programa, título e ano. Um projeto sem resultados pode ter produções fora do recorte ou sem vínculo informado.

## Versão 0.5.0

O [Painel do NIT](https://aldemararaujo.github.io/uncidata/nit.html) aplica cinco filtros de subtipo à produção técnica da mesma coleta. A seleção para revisão permanece apenas em memória e pode ser exportada como CSV. São 354 IDs, dos quais 274 vinculados a projetos do acervo. Não houve validação de titularidade ou situação no INPI.

## Atualização da Sucupira
O fluxo em .github/workflows/sucupira.yml aceita acionamento manual e roda às segundas-feiras, às 09h17 UTC, 06h17 em Maceió. O script atualizar.py usa Python 3, curl e o fuso America/Maceio. A rotina valida a instituição, IDs, coletas anuais, projetos e vínculos. Dados brutos de autoria não são gravados. A publicação é interrompida caso uma consulta falhe ou haja perda de IDs, anos ou vínculos. Verifique as execuções em GitHub Actions antes de aceitar exclusões reais da fonte. O registro de coletas validadas fica em versoes.json. Não são necessárias chaves da CAPES.
