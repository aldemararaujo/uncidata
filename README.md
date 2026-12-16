# UnciData
[Painel público](https://aldemararaujo.github.io/uncidata/) · [Versões e desenvolvimento](https://aldemararaujo.github.io/uncidata/#versoes)

Observatório de Pesquisa, Pós-Graduação e Inovação da UNCISAL. Desenvolvimento por Aldemar Araujo Castro.

A versão 0.3.0 reúne a produção declarada por programas vinculados à instituição 5278 na [API pública da CAPES](https://apigw-proxy.capes.gov.br/observatorio/documentacao). Coleta de quarta-feira, 16/12/2026. Período observado de 2017 a 2024. O conjunto inclui 1.766 produções do Observatório e 79 dissertações do Catálogo, sem sobreposição de ID. Não representa toda a pesquisa institucional. Patentes declaradas exigem verificação no INPI.

Cada linha em dados.json segue a ordem ano, tipo, subtipo, título, programa, ID. O histórico e o plano estão em versoes.json. A coleta é manual nesta versão. Os filtros são aplicados localmente e aparecem na URL. Evite inserir dados pessoais na busca.

Para executar em ambiente local, use python -m http.server 8000 na raiz e abra http://localhost:8000/ no navegador. O Pages publica a raiz de main.
