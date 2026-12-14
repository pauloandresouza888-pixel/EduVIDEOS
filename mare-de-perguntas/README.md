# Maré

Um jogo de pesca contemplativo: **uma capivara**, um barco e um mar que tem
horas próprias — um dia inteiro passa a cada **20 minutos**, sempre em
transição suave, sem etapas.

Não há perguntas no jogo. Ele é feito só de gestos: lançar, esperar, descer,
pegar e soltar.

## Como abrir

Estático, sem build e sem dependências:

```bash
python3 -m http.server 8000
# http://localhost:8000/mare-de-perguntas/
```

## Como se joga

| gesto | o que faz |
| --- | --- |
| arrastar e soltar | lança a linha; mais longe = água mais funda |
| esperar | a boia afunda em dois toques quando o peixe chega |
| segurar | desce até o fundo (e acende a água) |
| segurar de novo | puxa o peixe até o barco |
| `N` / botão de livro | abre o caderno de bordo com tudo o que já viu |

## O que já está construído

- **O mar com horas próprias.** Arco de sol e lua em oposição, oito climas
  atravessados em degradê contínuo, luz que muda a clareza e a profundidade
  da água, vento que muda de intensidade com a hora.
- **A capivara.** Desenhada em canvas: de perfil, chapéu de palha, olho
  fechado, orelhas que reagem antes dela.
- **O farol apagado.** Sempre no mesmo ponto do horizonte, sempre longe,
  com o vidro ainda morno e o reflexo trêmulo na água.
- **Pesca completa.** Lançamento com arco, espera, mordida, descida até o
  fundo com feixes de luz e bolhas, peixe trazido à superfície, mordida que
  pode soltar se você demorar demais.
- **40 peixes.** Dez corpos × quatro estados de vida (comum, brilhante,
  enorme, antigo) — cada um com nome próprio e uma frase de caderno.
- **Caderno de bordo** com desenho de cada peixe, progresso salvo em
  `localStorage` e o dia do jogo retomado de onde parou.
- **Áudio só de natureza.** Mar, vento, respingos e a madeira do barco.
  Nenhuma música, nenhuma nota.
- **Tutorial** em pergaminho, uma vez só, com quatro desenhos.

## Arquivos

| arquivo | o que faz |
| --- | --- |
| `index.html` | telas, painel, caderno e o pergaminho do tutorial |
| `cena.js` | o mar em canvas: céu, sol, lua, água, barco, capivara, farol, peixes |
| `jogo.js` | a pescaria: gestos, espécies, sorteio por profundidade e hora, save |
| `sessao/caderno.md` | o caderno do design, com todas as decisões tomadas |

## Abrir e instalar como app

O jogo é um site estático (sem build, sem dependências). Para jogar local:

```bash
python3 -m http.server 4173 --bind 0.0.0.0 --directory mare-de-perguntas
```

E abrir `http://localhost:4173/`.

**Instalar como app:**

- **Chrome / Edge (desktop e Android):** abra o link → ícone de instalar na barra de endereço (ou menu ⋮ → "Instalar Maré" / "Instalar aplicativo"). Em seguida, "Criar atalho" na área de trabalho, se quiser o ícone fora do navegador.
- **Safari (macOS):** Arquivo → "Adicionar ao Dock".
- **Safari (iPhone/iPad):** Compartilhar → "Adicionar à Tela de Início".
- **Qualquer navegador, sem instalar:** abra o link → menu do navegador → "Criar atalho" / "Salvar como atalho na área de trabalho".

O app abre em tela cheia, com ícone e nome próprios (`manifest.webmanifest` + ícones PNG).

Atalhos prontos na pasta do jogo: `mare.bat` (Windows), `abrir-rodar.sh` (Linux/macOS) e `atalho-mare.url` (atalho de internet com ícone). A página `link.html` mostra o link atual e o botão de instalar.
