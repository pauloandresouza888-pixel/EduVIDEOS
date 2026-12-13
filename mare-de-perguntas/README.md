# Maré de Perguntas

Um jogo de pesca contemplativo. Nenhuma pontuação, nenhum cronômetro:
apenas um barco, um mar noturno e 200 perguntas para responder devagar.

Cada resposta faz um peixinho de luz cruzar a água. O humor do mar
(cor do céu, acorde da ambiência) acompanha o tema da pergunta —
memória aquece tudo em dourado, silêncio escurece para o azul profundo.

## Como abrir

É estático, sem build e sem dependências:

```bash
python3 -m http.server 8000
# http://localhost:8000/mare-de-perguntas/
```

## Arquivos

| arquivo | o que faz |
| --- | --- |
| `index.html` | a página, o fluxo das telas, o áudio e o cartão das perguntas |
| `perguntas.js` | as 200 perguntas (tema + 2 ou 3 respostas cada) |
| `cena.js` | o mar em canvas 2D: céu, lua, reflexos, ondas, barco e peixes |

## Detalhes

- **Sem resposta errada.** Toda opção leva adiante; o jogo não julga.
- **Devagar por desenho.** Entre a escolha e a próxima pergunta há uma pausa
  longa o bastante para a água responder.
- **Retoma sozinho.** O progresso fica no `localStorage`; ao voltar, aparece
  "Continuar da pergunta N".
- **Caderno.** O botão de livro abre a lista de todas as escolhas feitas.
- **Som opcional.** Ondas filtradas + um acorde que muda com o mar; o botão
  de alto-falante silencia tudo. Nada toca antes de você tocar em "Soltar o barco".
- **Teclado.** <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> escolhem, <kbd>N</kbd> abre o caderno,
  <kbd>Esc</kbd> fecha.

Para trocar ou acrescentar perguntas, basta editar `perguntas.js` — a última
entrada do arquivo é sempre a pergunta de encerramento.
