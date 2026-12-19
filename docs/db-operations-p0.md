# D'Hages — PostgreSQL P0 + API access control

Amostra 19/12: 779 operações. Sem mudanças de schema ou dados.

- Home e catálogo: cache CDN de 30 segundos exclusivamente para páginas públicas informativas. Os preços/disponibilidade exibidos podem refletir alterações com até 30 segundos de atraso (detalhe já tinha ISR de 60s). A busca de disponibilidade continua sem cache de aplicação.
- Compartilhamento: consulta direta por slug com relacionamentos específicos em vez de obter todo o catálogo via HTTP interno; preserva URLs e props públicas. Detalhe de pacote mantém ISR de 60s e geração sob demanda (primeiro acesso frio pode levar mais tempo), evitando consultar todos os pacotes durante cada build.
- Incrementos legados de views/likes passam de leitura+gravação a incremento atômico; demais contadores preservados. Prisma compartilhado em páginas/APIs alteradas, sem disconnect a cada request.
- Segurança: middleware anterior protegia somente /admin, mas exportação de inscritos, dashboard, upload e algumas mutações CRUD não verificavam ADMIN. Novo guard server-side NextAuth antes da operação. GET público de catálogo/banner/galeria continua público e no-store. CRUD existente com guard permanece inalterado. A exportação CSV agora está privada e no-store. Nenhuma lista de inscritos foi baixada.
- Dashboard seleciona só os campos de contadores usados. Registros administrativos, autenticação, lista de inscritos e métricas não são cacheados publicamente.

## Validação
node --test tests/db-operations-p0.test.mjs (testes de contrato estáticos, não substituem QA integrado). Preview: build + home/catalog/search/compartilhamento/404 + cache HIT; testar GET sem sessão no export/dashboard e confirmar 401/no-store sem dados. Não chamar endpoints de mutação ou incrementar métricas em preview compartilhado. Testar edição/admin autenticada em ambiente isolado. Após publicação, medir operações em janela equivalente; sem extrapolar redução de contadores para o consumo total.
