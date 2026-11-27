# Controle de reaproveitamento de bobinas

Aplicação web que acompanha o material desde o recebimento de bobinas até a formação de lotes, as filas de processamento e o inventário final. Inclui uma área para registro de desperdício.

A interface está em [index.html](index.html), com comportamento em [app.js](app.js) e apresentação em [style.css](style.css).

## Executar localmente

Na raiz do projeto, inicie um servidor estático com Python 3:

```sh
python -m http.server 8000
```

Abra http://localhost:8000 no navegador.

## Publicação na Vercel

Importe o repositório, use a raiz como diretório do projeto e selecione o preset **Other**. Deixe o comando de build vazio e use `.` como diretório de saída. O arquivo de entrada é [index.html](index.html).
