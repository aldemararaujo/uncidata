# UnciData
[Painel público](https://aldemararaujo.github.io/uncidata/) · [Versões e desenvolvimento](https://aldemararaujo.github.io/uncidata/#versoes)

Observatório de Pesquisa, Pós-Graduação e Inovação da UNCISAL. Desenvolvimento por Aldemar Araujo Castro.

A [versão estável 1.0.0](lancamentos/v1.0.0.md) reúne a produção declarada por programas vinculados à instituição 5278 na [API pública da CAPES](https://apigw-proxy.capes.gov.br/observatorio/documentacao). Coleta de quarta-feira, 16/12/2026. Período observado de 2017 a 2024. O conjunto inclui 1.766 produções do Observatório e 79 dissertações do Catálogo, sem sobreposição de ID. Não representa toda a pesquisa institucional. Patentes declaradas exigem verificação no INPI.

Cada linha em dados.json segue a ordem ano, tipo, subtipo, título, programa, ID. O histórico e o plano estão em versoes.json. A coleta semanal é executada pelo GitHub Actions. Os filtros são aplicados localmente e aparecem na URL. Evite inserir dados pessoais na busca.

Para executar em ambiente local, use python -m http.server 8000 na raiz e abra http://localhost:8000/ no navegador. O Pages publica a raiz de main.

## Projetos e produções

[Projetos](https://aldemararaujo.github.io/uncidata/projetos.html) permite filtrar por termo, natureza, linha, programa e ano de coleta. Em projetos.json, anos contém as coletas nas quais o ID foi retornado. O campo registros contém IDs do acervo.

Para cada um dos 20 projetos, foram consultadas as rotas observatorio/producao e catalogo/producao com query=id-projeto-pesquisa:(ID)%3Bid-ies:(5278), page=0 e size=500. Nenhum retorno chegou ao limite. Os 1.026 IDs foram conferidos por instituição, programa, título e ano. Um projeto sem resultados pode ter produções fora do recorte ou sem vínculo informado.

## Triagem do NIT

O [Painel do NIT](https://aldemararaujo.github.io/uncidata/nit.html) aplica cinco filtros de subtipo à produção técnica da mesma coleta. A seleção para revisão permanece apenas em memória e pode ser exportada como CSV. São 354 IDs, dos quais 274 vinculados a projetos do acervo. O painel do INPI apresenta as correspondências e os despachos disponíveis.

## Atualização da Sucupira
O fluxo em .github/workflows/sucupira.yml aceita acionamento manual e roda às segundas-feiras, às 09h17 UTC, 06h17 em Maceió. O script atualizar.py usa Python 3, curl e o fuso America/Maceio. A rotina valida a instituição, IDs, coletas anuais, projetos e vínculos. Dados brutos de autoria não são gravados. A publicação é interrompida caso a coleta principal falhe ou haja perda de IDs, anos ou vínculos. Verifique as execuções em GitHub Actions antes de aceitar exclusões reais da fonte. O registro de coletas validadas fica em versoes.json. Não são necessárias chaves da CAPES.

## Comparação institucional
[Comparar](https://aldemararaujo.github.io/uncidata/comparar.html) oferece nove indicadores e os códigos dos programas por instituição. A rotina semanal consulta online/ies e online/ppg com id-ies, preservando o cadastro anterior se houver falha. A série 2017 a 2024 e os volumes de 2024 são recortes fixos em comparacao.json.

Para a série, foram contados IDs de observatorio/ppg por instituição e ano-base. Para os volumes foram usados observatorio/producao, catalogo/producao e observatorio/projeto_pesquisa com os mesmos filtros de instituição e ano. Na UFAL, foram localizadas as últimas páginas não vazias de tamanho 1, com numeração iniciada em zero. Para confirmar os resultados de 6.771, 598 e 1.769 registros, as páginas de tamanho 5 de índices 1354, 119 e 353 retornaram 1, 3 e 4 itens respectivamente. São estimativas de linhas sem deduplicação integral. Não somar programas em rede como se fossem exclusivos.

## Integração com o INPI
[Consulta de processos](https://aldemararaujo.github.io/uncidata/inpi.html). A curadoria inicial cruzou as bases públicas de patentes, desenhos industriais e programas de computador com os IDs CAPES por título, data e coincidência de nomes. Para o dispensador, o título e o número foram conferidos na relação do CESMAC indicada no painel. As associações têm revisão humana pendente quando indicado. Não são conclusões sobre vigência.

O arquivo inpi.json guarda números, referências, entidades e códigos de despacho, sem nomes de pessoas físicas, documentos pessoais ou resumos técnicos. A rotina atualizar_inpi.py confere o histórico de cada processo contra os arquivos de despachos das três bases e preserva o conjunto anterior se encontrar dados incompletos. Novos IDs da CAPES aparecem como pendentes até avaliação. A atualização periódica não revê os depositantes ou a titularidade.

## Validação e reprodução

Na raiz do projeto, execute `python3 validar.py` para verificar as cinco bases sem consultar serviços externos. A coleta automática executa essa validação antes de gravar as atualizações. Os históricos do INPI e o cadastro comparativo mantêm a última base disponível se a respectiva atualização falhar.

Para reproduzir o lançamento, baixe os arquivos da [versão 1.0.0](https://github.com/aldemararaujo/uncidata/releases/tag/v1.0.0) e inicie o servidor local. A branch main continua recebendo coletas semanais.
