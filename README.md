# General Rato

Extensão local do Chrome para selecionar ofertas de informática e papelaria, gerar links pelo painel de afiliados do Mercado Livre e preparar publicações no canal configurado do WhatsApp Web.

## Controle direto pelo site · 2.7

Abra [General Rato](https://general-rato.netlify.app/) no Chrome com a extensão 2.7 habilitada. Clique em **Iniciar com envio automático**. Para interromper, use **Pausar tudo**. O painel local pode ficar fechado.

Na primeira conexão, o botão **Conectar robô neste Chrome** permite selecionar a pasta radar da extensão e revisar a gravação do pacote antes de confirmar. Recarregue a extensão em chrome://extensions e atualize o site. Para uma instalação nova, use uma pasta vazia chamada radar e carregue-a sem compactação. A nova versão inclui um script do Chrome limitado ao domínio de produção. Essa mudança exige autorização na máquina local. O atualizador do Windows não concede permissões novas.

Use a mesma sessão do Chrome para o site, o Mercado Livre e o WhatsApp Web. Abra o canal Exército das Ofertas | General Rato antes da primeira rodada. O site mostra o endereço identificado. O conector valida a origem dos comandos e restringe as alterações do canal ao painel local.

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
