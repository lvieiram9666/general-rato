# General Rato · Exército das Ofertas

Abra [o painel privado](https://general-rato.netlify.app/) e clique em **Iniciar robô**. A primeira consulta é imediata quando o acesso está liberado. O agendador do Netlify confere o estado a cada 15 minutos, em horários fixos. Quando ativo, o servidor consulta um termo por vez, alternando informática e papelaria. O botão **Pausar** desativa as próximas buscas. Salvar os filtros também pausa o monitoramento.

O painel não depende de uma pasta, de uma extensão ou de um navegador aberto. O estado fica em Netlify Blobs, compartilhado com a equipe que tem acesso ao projeto. Preserve a proteção de equipe do Netlify. O serviço depende dessa proteção para restringir o painel. O agendamento e as consultas usam recursos do plano Netlify.

A busca consulta páginas públicas brasileiras e analisa o HTML recebido. Sem login ou preço visível, a leitura pode falhar. Login obrigatório, verificações e recusas de acesso interrompem as consultas. Verifique Atividade antes de iniciar novamente. O servidor confere até três candidatos por termo e mantém até 30 ofertas das últimas 24 horas. Os filtros incluem preço, desconto, nota, avaliações e reputação do vendedor. Frete e cupons não entram na comparação.

O canal indicado é Exército das Ofertas | General Rato. A geração do link de afiliado e a postagem no WhatsApp são manuais. Não inclua senhas, cookies ou tokens no repositório. Os dados do Chrome não são importados.

## Projeto

A produção usa a branch main, a pasta site e as funções radar e rodada. O código do servidor está em lib. Execute npm ci e node qa/cloudtest.mjs para testar o fluxo com respostas simuladas.

A pasta radar e o atualizador antigo são independentes do site. Pause a rotina local antiga se ela ainda estiver em execução. As configurações e as ofertas locais não são migradas.

## Análise no site

Quando a consulta pública é recusada, a seção **Filtrar resultados copiados** funciona com a lista de resultados copiada diretamente do navegador em formato HTML. O conteúdo é lido localmente em um template inerte, sem envio ao servidor. O painel acumula até 300 anúncios nesta aba, deduplica e aplica os filtros salvos. O formato da página pode mudar. Cartões sem dados suficientes ficam de fora. Os candidatos exigem conferência manual de preço e vendedor e ficam separados das aprovações do servidor. O modo estrito de três dias requer histórico e não seleciona cartões colados. Recarregar limpa a lista local.
