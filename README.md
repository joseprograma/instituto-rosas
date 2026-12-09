# Site do Instituto Rosas

Site institucional do **Instituto Rosas** — “Sozinhas somos pétalas, unidas somos rosas”.

- Página única (`index.html`) + `politica-de-privacidade.html`, `termos-de-uso.html` e `404.html`.
- Sem programas para instalar: HTML, CSS e JavaScript puros.
- Textos tirados da apresentação da marca e do folder do Instituto. Fotos e vídeos enviados pelo Instituto.
- Cores e fonte (Elegance Signature) da identidade visual do Instituto.

## Onde mudar

- **WhatsApp:** `assets/js/main.js` (constante `WHATS`) e os textos “(98) 98202-1697” no `index.html`.
- **Galeria:** lista `photos` no `assets/js/main.js` (fotos em `assets/img/galeria` e `assets/img/thumbs`).
- **Fotos que trocam na flor do topo:** atributo `data-fotos` de cada pétala no `index.html` (as fotos vêm de `assets/img/thumbs` e aparecem inteiras).
- **Endereço do site:** https://www.institutorosasma.com.br (domínio no Registro.br, titular = CNPJ do Instituto; DNS na Vercel). O endereço antigo instituto-rosas.vercel.app continua funcionando.

## Área das Rosas (/admin)

Painel para a diretoria colocar e tirar fotos e vídeos sem mexer no código (funciona no celular e no computador).

- **Adicionar:** fotos (várias de uma vez, o tamanho é ajustado sozinho, sem cortar) e vídeos de até 60 MB (a capa é criada sozinha).
- **Apagar:** o que foi adicionado pelo painel é apagado de vez.
- **Tirar do site:** as fotos e os vídeos que vieram com o site (lista em `assets/js/acervo.js`) só ficam escondidos e podem voltar com "Voltar pro site".
- Os arquivos ficam no Vercel Blob (pasta `midia/`) e a lista em `midia/lista.json`. O site lê essa lista em `/api/midia`.

Para ativar na Vercel (feito pelo responsável, nunca no código):
1. Storage → Create → Blob (acesso público) → conectar ao projeto (cria `BLOB_READ_WRITE_TOKEN`).
2. Settings → Environment Variables → `ADMIN_SENHA` (mínimo de 10 caracteres).
3. Fazer um novo deploy.

A senha não fica no GitHub. Sem `ADMIN_SENHA`, o painel fica desligado.
