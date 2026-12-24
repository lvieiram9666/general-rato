# General Rato

Extensão local do Chrome para selecionar ofertas de informática e papelaria, gerar links pelo painel de afiliados do Mercado Livre e preparar publicações no canal configurado do WhatsApp Web.

## Painel conectado 2.6

Abra uma única aba do WhatsApp Web no canal Exército das Ofertas | General Rato e entre na conta de afiliado do Mercado Livre. No ícone da extensão, clique em **Abrir painel online**. Use a nova aba do [painel do Netlify](https://general-rato.netlify.app/) e mantenha a extensão aberta durante o controle remoto. O site aberto diretamente mostra as instruções de conexão e o modo manual.

O painel aberto pela extensão pode consultar resultados e controlar buscas, filtros e envio. O canal só pode ser alterado localmente. O endereço é identificado na primeira conferência bem-sucedida. Use **Conferir canal sem enviar** na aba WhatsApp ou inicie com envio automático. Verifique o destino na tela. Desconectar encerra o controle online. Use **Pausar tudo** para interromper a rotina.

## App local 2.6

Clique no ícone da extensão para abrir a Visão geral. Em Buscas e filtros, ajuste a seleção, o canal e as frases da mensagem. Na aba WhatsApp, confira o envio antes de começar. Em Atividade, veja os diagnósticos e as tentativas.

Se o atualizador já estiver agendado ao lado da pasta radar usada pelo Chrome, aguarde a consulta horária e reabra a extensão. A versão aparece no topo. A verificação no app lê apenas a versão local. O arquivo atualizacao.txt registra o resultado da consulta ao GitHub. O app não precisa de hospedagem externa.

## Instalação pelo ZIP do GitHub

1. Extraia o ZIP inteiro em uma pasta permanente. Abra general-rato-main e localize a pasta radar que contém manifest.json e general.png.
2. Em chrome://extensions, ative o Modo do desenvolvedor e clique em Carregar sem compactação. Selecione apenas radar. O seletor mostra pastas e pode ocultar arquivos.
3. Se já usa a extensão, preserve a pasta original, copie os arquivos de radar para ela e clique em Recarregar na extensão existente. Evite duas cópias ativas.
4. O ZIP do GitHub traz o código-fonte do atualizador na pasta updater. O executável do pacote Windows deve ficar ao lado da pasta radar, no mesmo diretório que a contém.

## Uso

O pacote inicial para Windows inclui a pasta radar com identidade visual e o atualizador. Mantenha essa pasta em local permanente. Siga o guia LEIA-ME.txt. O envio automático pode publicar na primeira rodada quando o nome do canal e o endereço são confirmados. Para apenas conferir resultados, desative o envio antes de iniciar.

O número de páginas visitadas inclui as páginas sem leitura. O diagnóstico por busca informa quantos cartões foram identificados e os motivos dos descartes. A leitura depende do layout dos sites, da conta e das permissões no navegador. Não há garantia de comissão ou entrega. Respeite as políticas das plataformas. A automação do WhatsApp Web é experimental e pode causar restrições de conta. Login, CAPTCHA e bloqueios de acesso podem interromper a coleta.

## Atualizações

A fonte de distribuição é general-rato/release.json na branch main. Cada pacote contém os arquivos de execução em texto UTF-8, a versão e os resumos SHA-256. O atualizador preserva a imagem general.png da instalação local. O atualizador mantém os dados no perfil do Chrome. O programa consulta a fonte por HTTPS e aceita apenas os nomes previstos e a mesma estrutura do manifesto, exceto a versão. Os resumos verificam a integridade dos arquivos. Quem tiver acesso de escrita à fonte poderá publicar código para os computadores inscritos.

Para publicar, edite os arquivos da pasta radar, incremente version em manifest.json e execute python release.py na raiz. Confira o pacote e publique junto com o código na main. Use a mesma pasta local do Chrome. Um pacote com novas permissões exige revisão e instalação manual. Uma nova versão do atualizador também exige instalação manual.

O programa de atualização do Windows pode ser compilado com Go a partir da pasta updater. Defina GOOS=windows e GOARCH=amd64 no ambiente e use

    go build -trimpath -ldflags="-H windowsgui -s -w -X main.source=https://raw.githubusercontent.com/lvieiram9666/general-rato/main/general-rato/release.json" -o Atualizador.exe

O agendamento só é criado após a confirmação local. Para removê-lo, abra o atualizador de novo e escolha Não. O nome da tarefa é GeneralRato-Atualizar.
