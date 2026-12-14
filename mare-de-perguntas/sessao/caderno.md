# Maré — caderno de design (como o jogo é)
Ondas de 6 perguntas. Cada resposta vira especificação de produção.

## Onda 1 · água, câmera, pesca, personagem
1. [ ] Visual da água
2. [ ] Câmera
3. [ ] Como o jogador sente a água
4. [ ] Sistema de pesca
5. [ ] Personagem
6. [ ] Imersão: HUD e ambiente

### Respostas da onda 1
1. Água 3D: ondas volumétricas, espuma, luz do sol se espalhando.
2. Câmera flutuante, sempre à deriva, nunca travada.
3. Um botão: segura para afundar, solta para subir; leitura pela boia e pelo som.
4. Personagem criado em 30 s (chapéu, cor da capa, nome); depois nunca muda.
5. HUD mínimo: linha fina de texto que aparece quando algo muda e some em 4 s.
6. Mundo espelha o jogador: hora real, estação, tempo parado.

### Tensões a resolver no plano
- Água 3D + câmera à deriva = custo alto; decidir fidelidade × alcance (notebook/mobile).
- Câmera que nunca para × precisão de fisgar com um botão só.

### Onda 2 · decisões diretas do autor
- Ciclo próprio do jogo: **20 minutos** para um dia inteiro, transições sempre suaves.
- O jogo tem suas horas (não usa a hora real do computador).

### Correção do autor (importante)
- **Não existe música nem notas no jogo.** Áudio = natureza: mar, vento, madeira, respingos.
- Ciclo de 20 min contínuo, sem marcos/etapas; relógio discreto (momento + hora) no topo.
- A hora muda luz, vento, clareza/profundidade da água e os peixes.
- Ao fechar a aba, o mundo continua; ao voltar, o dia amanheceu/anoiteceu sem você.
- Evento raro: algo enorme cruza o horizonte no pôr do sol.

### Respostas da onda 3
13. Lançar: arrastar e soltar, mirando onde cai. Distância = tipo de água.
14. Mordida: a boia desaparece de uma vez (peixe puxa para o fundo).
15. Segurar: desce e vira risco — mais fundo = mais raro, mais escuro, mais difícil voltar.
16. Peixe decide: dá uma volta na isca e às vezes vai embora sem explicação.
17. Subida: dura o tempo que o peixe quiser (3 s a 40 s).
18. Depois: vai para um aquário no barco (progresso visível).

### Implicação
- O jogo tem risco (profundidade) + recusa (peixe) → precisa de um recurso de risco claro.
- Aquário no barco = a coleção é o barco, não um menu.

### Respostas da onda 4
19. Risco ao descer: o barco pode se danificar; conserto custa peixes.
20. Uso do pescado: troca com pessoas no cais (de madrugada) por iscas e objetos raros.
21. Escopo de peixes: ~40 peixes, variações sobre ~10 arquétipos.
22. Raridade: nenhuma etiqueta — o jogador percebe pela reação da água.
23. Objetivos: missões escritas à mão no cais, aceitas por escolha.
24. Progresso: caderno de bordo (peixes, horas, lugares).

### Novas perguntas que nascem daqui
- Conserto do barco: como se paga sem virar economia de números?
- Cais e NPCs: quem são, quantos, com que frequência.
- Missões: quantas, que tipo, com que tom.
- 40 peixes por variação: risco de "preenchimento" — como evitar.

### Decisão do autor: personagem
- **A pescadora é uma capivara** (chapéu de palha, olho fechado, sentada de perfil).
- Personagens do mundo são **animais** (não humanos).
- Implementado na cena: capivara desenhada em canvas, com sol/lua em arcos opostos.

### Perguntas abertas: quem são os animais do cais, e como o barco se conserta

### Respostas da onda 5
25. Conserto: um castor remenda o barco mastigando madeira; você leva troncos da maré. Remendos ficam visíveis.
26. Cais: 4 bichos fixos, um por hora — castor (manhã), garça (tarde), sapo (noite), tartaruga (primeira luz).
27. Fala: língua inventada + legenda pequena.
28. Missões: 3 tipos — trazer o que caiu na água, ficar até o sol sumir, levar recado ao outro lado.
29. Barco: barquinho de vela remendada e lanterna na proa (o atual).
30. Lenda: uma baleia antiga, com marcas de barcos na pele — e não é peixe.

### Respostas da onda 6
31. Fundo do mar: a capivara não entra; a câmera desce sozinha, como um olho.
32. Emoção: pela orelha que se mexe primeiro e o chapéu que escorrega.
33. Fim de sessão: sempre dá para virar o barco e voltar, sem confirmar nada.
34. Horizonte: um farol apagado, muito longe, que nunca chega mais perto.
35. Casa: uma cabana na margem com lampião e caderno em cima da mesa.
36. Tutorial: um pergaminho ilustrado de mapa de pesca, uma vez só.

### Implementado na cena agora
- Farol apagado no horizonte (com ilhota, torre, telhado, vidro sem luz, reflexo trêmulo).
- Orelhas da capivara reagem (nibble/emoção); `Mar.feel(k)`.
- Sol e lua em arcos opostos; água clara/escura pela hora.

### Correção definitiva do autor
- **O jogo NÃO tem perguntas.** As 200 perguntas são a conversa de design (o briefing).
- Construir a pescaria real: lançar, esperar, mordida, descer, pegar, soltar no aquário.

### Respostas da onda 7 — câmera, navegação, gráficos
43. Câmera muda com a ação: perto ao pescar, alta ao navegar.
44. Navegar: arrastar para um ponto; o barco vai sozinho, devagar.
45. Pontos de pesca: não são visíveis; o que decide é **combinação de lugar + hora** (conhecimento, não mapa).
46. Mundo: arquipélago de 7–8 ilhotas na névoa, cada uma com peixe e bicho.
47. Efeito coração: **névoa com profundidade de campo** — perto nítido, longe dissolvido.
48. O mar reage: balanço do barco + rastro/espuma + círculos — nessa prioridade.

### Respostas da onda 8 — ilhas e bichos
49. 4 ilhas habitadas (uma por bicho) + 4 vazias, só pedra e vento.
50. Segredos: o caderno registra hora e tipo de água; o jogador deduz.
51. Bichos aparecem sempre, mas **dormem** em certas horas (chegar na hora errada = encontrar alguém dormindo).
52. Falar: basta chegar perto; o bicho vem até o barco.
53. Desenho: silhuetas fortes, cada uma com um gesto (rabo do castor, pescoço da garça, papo do sapo, casco da tartaruga).
54. Recompensa: muda o barco ou o mapa (remendo, ponto de pesca, objeto, caminho do peixe antigo).

### Implementado
- `drawCritters` na cena: 4 silhuetas + versão dormindo (vulto com respiração).
- `syncCritters()` no jogo: cada bicho acorda/dorme pela hora do dia.

### Respostas da onda 9
55. Espera: a capivara vive sozinha (cochila, ajusta o chapéu, espanta inseto).
56. Profundidade: o caderno diz em que faixa cada peixe aparece; você consulta.
57. Nada quebra: o risco é perder o peixe, nunca o barco.
58. Coleção: só o caderno — o barco não muda.
59. Farol: acende 1x por dia (a cada 20 min), por 8 segundos, e revela o ponto do peixe antigo.
60. Ilhas: uma delas só existe na maré baixa (e afunda de novo).

### Respostas da onda 10 — a conversa
61. Língua: português arrastado, como se a boca tivesse água ("a-a-água").
62. Legenda: uma linha pequena embaixo, em itálico, só o essencial.
63. O bicho fala quando você pesca algo na frente dele.
64. Castor: um lampião na proa que revela as sombras dos peixes à noite.
65. Tartaruga: uma dica de hora por dia, uma só.
66. O fim da conversa nunca se sabe: falas repetem com variações.

### Respostas da onda 11 — começo e fim
67. Começa de madrugada, no escuro, sem tela de título, sem explicação.
68. Não termina: é um lugar, não uma campanha.
69. Última imagem: uma frase pequena no canto ("o mar continua") e o jogo segue.
70. Fim: os créditos aparecem escritos na água por 3 s e somem com a onda.
71. Aprende: pergaminho ilustrado de quatro desenhos, uma vez só.
72. Sair no meio: o peixe foge, e nada mais se perde.

### Respostas da onda 12 — ritmo, caderno, clima
73. Som é metade da experiência (o pergaminho avisa uma vez).
74. O jogo nunca apressa: nada de cronômetro.
75. Interface: tudo macio — arredondado, sem bordas duras.
76. Caderno: desenhos de contorno à mão, traço trêmulo.
77. Evento: passa um bando de pássaros e tudo silencia por 3 s.
78. O jogador fica melhor: a vara melhora com itens do castor e alcança mais fundo.

### Respostas da onda 13 — vara, risco, presentes
79. 4 varas, cada uma com som e alcance próprios.
80. Sim: soltar e puxar no tempo certo (cabo de guerra) — se errar, o peixe escapa.
81. Sem isca: só lugar + hora.
82. O mar não dá nada de graça.
83. Segredo: o relógio fica dourado nas horas raras.
84. A mordida expira em 9 s, sem exceção.

### Respostas da onda 14 — sensação de controle
85. Barco com peso e inércia: continua andando depois que você solta.
86. Balanço médio (3 px, 2 graus), quase imperceptível.
87. A capivara reage ao jogo: boia, peixe, farol.
88. Ao pegar: segura o peixe com as duas patas, olha, e devolve por cima da borda.
89. O peso atravessa o mundo: vara dobra, capivara inclina, barco cede.
90. Patas com dedinhos visíveis segurando a vara.

### Onda 15 · arte, animação e som (91–96)
Variedade de silhueta, animação da capivara, arte do peixe, som da vara,
trilha ambiente, e o que diferencia visualmente cada hora.

### Respostas da onda 15 — arte, animação, som
91. Cada hora tem assinatura de água (névoa baixa, transparência, bioluminescência).
92. Capivara: 4 loops minúsculos (respiração, orelha, chapéu, olho).
93. Peixes: cada um desenhado como ilustração científica.
94. Cada vara tem som de arremesso próprio.
95. Sem trilha: textura de água processada, sem melodia.
96. Ao sair da água, a câmera desce até o peixe, devagar.

### Respostas da onda 16 — feedback e mundo (97–102)
97. Tudo responde na hora, mas nada pisca.
98. Água vazia: nada acontece e o jogo não avisa nunca.
99. 12 ilhas, reveladas aos poucos (6 visíveis por vez).
100. A capivara resmunga baixinho quando puxa peixe pesado.
101. Caderno cheio = frase no canto + um dia especial no mar.
102. O jogo se adapta sozinho ao sistema (menos animações, alto contraste).

### Respostas da onda 17 — o começo e o fim (103–108)
103. Primeiro minuto: uma mão desenhada arrasta uma vez; se o jogador demorar 40 s, o pergaminho aparece.
104. Abre na água escura com uma única estrela; o barco surge da escuridão.
105. O jogo perdoa alguns erros: água vazia custa tempo, puxar demais custa o peixe.
106. A baleia aparece uma vez, ao completar o caderno.
107. Não existe ganhar: o jogo é um lugar.
108. A frase final é "o mar continua".

### Respostas da onda 18 — caderno, bichos, azar (109–114)
109. Caderno espalhado: cada peixe numa página, como anotação de verdade.
110. As espécies que faltam aparecem como silhueta apagada, sem nome.
111. O caderno só escreve quando você pega algo novo.
112. Cada bicho tem som próprio: castor tamborila, garça estala o bico, sapo coaxa, tartaruga sopra.
113. Não há como "ver" o peixe: pesca no escuro e descobre ao puxar.
114. O azar existe e é real; nada de ajuste escondido.

### Respostas da onda 19 — o jogo inteiro (115–120)
115. O barco muda com as estações (lona no frio, aberto no calor).
116. Peixe repetido é devolvido na hora, com um gesto e um som de água.
117. O jogo nunca pausa: o mundo continua andando sem você.
118. Só o mar existe: nada fora dele.
119. Sessões longas, de cerca de uma hora, com ritmo de travessia.
120. O que mais importa: é bonito de mostrar para alguém.

### Respostas da onda 20 — o cais e o tempo (121–126)
121. Os pedidos ficam em papéis pregados num quadro de madeira no cais.
122. A recompensa muda o barco para sempre (toldo, banco, lampião).
123. Se você nunca cumprir, o pedido muda e o antigo vira registro no caderno.
124. A cabana existe de verdade: dá para entrar, tem cama, mesa e janela.
125. Uma vez a cada 2-3 dias, um pôr do sol de cor impossível; nesse minuto, tudo é raro.
126. O tempo real avança o mar de verdade (cada 20 min fora = 1 dia).

### Respostas da onda 21 — o farol, o som do mar, a história (127–132)
127. Depois dos três primeiros, tartaruga e garça revezam o quadro de pedidos.
128. O facho do farol faz a água ficar transparente num círculo e revela os peixes.
129. A baleia solta uma bolha enorme que sobe e estoura; o barco balança.
130. Cada hora tem seu mar sonoro (madrugada quieta, meio-dia cheio, sol baixo calmo).
131. Existe história escondida: uma página de outra letra no caderno, depois do primeiro antigo.
132. Nenhuma tela além do mar — só o pedido de fones na primeira vez.

### Respostas da onda 22 — device, sessão, silêncio (133–138)
133. Duas composições: deitado e em pé (o horizonte sobe e o barco escala pela largura).
134. O som já vem ligado; o navegador segura até o primeiro toque.
135. O jogo não pede nada: nenhum convite, nenhuma avaliação, nenhuma notificação.
136. Tela cheia com um toque, num botão silencioso.
137. Retomar sessão: volta onde estava e a câmera chega de longe, devagar.
138. Nenhuma estatística: o caderno é a única memória.

### Respostas da onda 23 — bichos, escrita, raridade (139–144)
139. Os bichos mudam de ilha a cada dia do jogo (migram).
140. A capivara escreve uma palavra por noite na areia da cabana, e a legenda aparece de manhã.
141. Não existe fim de jogo: o mar não acaba.
142. O ritmo é fixo: um dia em 20 minutos, sempre.
143. O peixe raro puxa mais forte — a raridade se sente na vara antes de ver o peixe.
144. Nada no jogo é obrigatório de ler.

### Respostas da onda 24 — erro, mistério, estações (145–150)
145. Quando a linha arrebenta: um texto curto e gentil, "ele foi embora".
146. O peixe que fugiu volta como um peixe diferente (só lugar e hora continuam valendo).
147. O jogo nunca explica os mistérios: quem percebe, percebe.
148. O mar escurece quando há um peixe antigo por perto.
149. Quatro estações no mundo, ao longo dos dias de mar (8 dias cada).
150. O valor mais importante: que o jogo dure mais do que a novidade.

### Respostas da onda 25 — câmera isométrica e gráficos (151–156)
151. Câmera isométrica em diagonal (~30°), vendo o topo e duas faces de cada coisa — o mundo vira um diorama.
152. Direção de arte: pintura de guache — massas de cor com bordas macias, luz quente, sombras longas.
153. A água é vista em faixas diagonais suaves, com ondas curtas correndo na diagonal e cintilância devagar.
154. O mar é um mapa isométrico: o barco navega pelo diorama e a câmera acompanha por cima, na diagonal.
155. Ilhas-diorama: cada ilha é um pedestal de barro com camadas, grama, pedras e copas redondas.
156. Barco e capivara arredondados (madeira entalhada, chapéu de aba larga), não blocados.
157. A interface acompanha o guache: botões redondos de madeira, relógio em placa de madeira, textos em creme quente.

### Implementado (onda 25)
- `cena.js` reescrito: projeção isométrica `P(mx,my,mz)` / `invP`; mar em azulejos diagonais; ilhas em prisma octogonal com camadas de barro, halo de água rasa e espuma; cabana, cais e farol isométricos; barco e capivara arredondados com vela de guache; bichos em 3/4 maiores; ordem de desenho por profundidade; em pé a câmera sobe (`KY=0.90`) para o diorama ocupar a tela.
- `index.html`: botões redondos de madeira, placa de relógio em madeira, dica e avisos em creme quente, botão principal de madeira.
