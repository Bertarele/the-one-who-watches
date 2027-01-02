// O roteiro do modo história: falas, bilhetes, mensagens, objetos e chaves.
// Mudou uma fala? Rode de novo: node tools/falas.mjs <pasta> e tools/falas.ps1, tools/sons2.py (ver README).

// id: [quem, voz em inglês, legenda, efeito]
// quem: E Ethan, A Ashley, O a outra, P policial, R Ryan. efeito: n no cômodo, t telefone, s sussurro, v voz de dentro da cabeça
// em cima de um barril, no pé da escada do porão
export const LANTERNA = { x: 12.9, y: -2.06, z: 11.36 };
export const FALAS = {
  // abertura
  pr1: ['E', 'The house was her grandmother\'s. Too big for two people.', 'A casa era da avó dela. Grande demais pra duas pessoas.', 'v'],
  pr2: ['E', 'The first months were so boring. So I invented a game.', 'Os primeiros meses foram um tédio. Então eu inventei uma brincadeira.', 'v'],
  pr3: ['E', 'I would hide. She would scream. And we would laugh.', 'Eu me escondia. Ela gritava. E a gente ria.', 'v'],
  pr7: ['A', 'You almost gave me a heart attack! Look what you did!', 'Você quase me matou do coração! Olha só o que você fez!', 'n'],
  pr4: ['E', 'I loved that scream. I never got tired of it.', 'Eu adorava aquele grito. Nunca enjoei.', 'v'],
  pr5: ['E', 'I just didn\'t notice when she stopped laughing.', 'Só não reparei quando ela parou de rir.', 'v'],
  pr6: ['E', 'And I didn\'t notice when she learned how to play.', 'E eu não percebi quando ela começou a brincar.', 'v'],
  // capítulo 1
  bu: ['E', 'Boo!', 'BU!', 'v'],
  n1a: ['A', 'I\'m thirsty. I\'m going down to get some water. Do you want anything?', 'Que sede. Vou descer pra pegar água. Quer alguma coisa?', 'n'],
  n1b: ['E', 'No, I\'m good.', 'Não, tô bem.', 'v'],
  n1c: ['E', 'Oh, this is going to be good.', 'Ah, essa vai ser boa.', 'v'],
  n1h: ['E', 'I need to hide somewhere.', 'Eu preciso me esconder em algum lugar.', 'v'],
  n1j: ['E', 'Not down there. She\'ll see me.', 'Lá embaixo não. Ela vai me ver.', 'v'],
  n1k: ['E', 'The closet in the hallway. That\'ll work.', 'O armário do corredor. Ali dá.', 'v'],
  n1l: ['E', 'If I go down now, I\'ll ruin the scare.', 'Se eu descer agora, estrago o susto.', 'v'],
  n1m: ['E', 'Come on, Ethan. Hide first.', 'Anda, Ethan. Primeiro se esconde.', 'v'],
  n1v1: ['A', 'I can see you, honey.', 'Tô te vendo, amor.', 'n'],
  n1v2: ['A', 'Really, Ethan? Right there?', 'Sério, Ethan? Aí?', 'n'],
  n1v3: ['A', 'Nice try. Not tonight.', 'Boa tentativa. Hoje não.', 'n'],
  n1s: ['A', 'Jesus, Ethan... You scared me to death!', 'Meu Deus, Ethan... Você me matou de susto!', 'n'],
  n1r: ['E', 'You should have seen your face!', 'Você precisava ver a sua cara!', 'v'],
  n1i: ['A', 'You idiot!', 'Seu idiota!', 'n'],
  n1f: ['A', 'One day, I\'m going to get you back.', 'Um dia eu vou te dar o troco.', 'n'],
  n1g: ['A', 'I\'m going to brush my teeth. Stay away from me.', 'Vou escovar os dentes. E você fica longe de mim.', 'n'],
  n2a: ['E', 'She\'s brushing her teeth. With her back to the door.', 'Ela tá escovando os dentes. De costas pra porta.', 'v'],
  n2v: ['A', 'I heard you, Ethan. Go to bed.', 'Eu te ouvi, Ethan. Vai dormir.', 'n'],
  n2s: ['A', 'Stop it, Ethan! It\'s not funny!', 'PARA, Ethan! Não tem graça!', 'n'],
  n2h: ['E', 'She\'s up here. In the bathroom.', 'Ela tá aqui em cima. No banheiro.', 'v'],
  n2i: ['E', 'No. One more scare first.', 'Não. Primeiro, mais um susto.', 'v'],
  n2b: ['E', 'Come on. It was just a joke.', 'Ah, vai. Foi só uma brincadeira.', 'v'],
  n2c: ['A', 'It\'s only a game when both people are laughing.', 'Só é brincadeira quando os dois riem.', 'n'],
  n2d: ['A', 'I asked you to stop. I asked you so many times.', 'Eu pedi pra você parar. Eu pedi tantas vezes.', 'n'],
  n2j: ['E', 'You should have seen your face!', 'Você precisava ver a sua cara!', 'v'], /* rindo, atrás dela, a caminho do quarto */
  n2e: ['A', 'You\'re sleeping on the couch tonight.', 'Hoje você dorme no sofá.', 'n'],
  n3a: ['E', 'One last time. The best one. Then I\'ll stop.', 'Só mais uma. A melhor de todas. Depois eu paro.', 'v'],
  n3b: ['E', 'The breaker box is in the basement, in the boiler room.', 'O quadro de luz fica no porão, na sala da caldeira.', 'v'],
  n3c: ['A', 'Ethan? Did the power go out?', 'Ethan? Acabou a luz?', 'n'],
  n3d: ['A', 'I don\'t like the dark. Ethan, please, answer me.', 'Eu não gosto do escuro. Ethan, responde, por favor.', 'n'],
  n3e: ['A', 'I know you\'re down here.', 'Eu sei que você tá aqui embaixo.', 'n'],
  n3f: ['A', 'Is that all?', 'Só isso?', 'n'],
  n3h: ['E', 'Ash? Ash, that\'s not funny.', 'Ash? Ash, não tem graça.', 'v'],
  // capítulo 2
  c2a: ['A', 'Hi, honey. Guess where I am.', 'Oi, amor. Adivinha onde eu tô.', 't'],
  c2b: ['E', 'Ash, you scared me. You can come out now.', 'Ash, você me assustou. Já pode aparecer.', 'v'],
  c2c: ['A', 'Not yet. It\'s my turn, remember? Go look at the fridge.', 'Ainda não. É a minha vez, lembra? Vai olhar a geladeira.', 't'],
  c2d: ['A', 'Boo!', 'BU!', 'n'],
  c2e: ['A', 'You should have seen your face!', 'Você precisava ver a sua cara!', 'n', 1], /* o 1 no fim: só a voz, sem legenda */
  c2f: ['A', 'Come on! Keep looking for me!', 'Vem! Continua me procurando!', 'n'],
  c2l: ['E', 'That wasn\'t funny, Ash!', 'Não teve graça, Ash!', 'v'],
  // a ligação em que ele procura por ela e ouve a mesma voz duas vezes: no aparelho e dentro do guarda-roupa
  e1: ['A', 'Don\'t hang up. I\'m hiding up here.', 'Não desliga. Eu tô escondida aqui em cima.', 't'],
  e2: ['E', 'I can\'t see you, Ash.', 'Não tô te vendo, Ash.', 'v'],
  e3: ['A', 'Then listen. I\'ll tell you if you\'re warm.', 'Então escuta. Eu digo se tá esquentando.', 't'],
  e4: ['A', 'Cold.', 'Frio.', 't'],
  e5: ['A', 'Colder.', 'Mais frio.', 't'],
  e6: ['A', 'Warm.', 'Morno.', 't'],
  e7: ['A', 'Warmer. I can hear your footsteps.', 'Esquentou. Eu tô ouvindo os seus passos.', 't'],
  e8: ['A', 'Hot. So hot. I can hear you breathing, Ethan.', 'Quente. Muito quente. Dá pra ouvir você respirando, Ethan.', 't'],
  e9: ['E', 'Wait. I\'m hearing you twice.', 'Espera. Eu tô te ouvindo duas vezes.', 'v'],
  e10: ['A', 'Of course you are. I\'m right here.', 'Claro que tá. Eu tô bem aqui.', 't'],
  e11: ['A', 'I\'m where we sleep, silly.', 'Eu tô onde a gente dorme, bobo.', 't'],
  e12: ['A', 'You found me!', 'Me achou!', 't'],
  e13: ['A', 'You\'re no fun. I\'m going to hide somewhere else.', 'Você não tem graça. Vou me esconder em outro lugar.', 't'],
  c2g: ['A', 'Cold. So cold. Now look up.', 'Frio. Tá muito frio. Agora olha pra cima.', 't'],
  c2h: ['E', 'All right, Ash. You win. I give up.', 'Tá bom, Ash. Você venceu. Eu desisto.', 'v'],
  c2i: ['A', 'Nobody gives up. That was your rule.', 'Ninguém desiste. A regra era sua.', 't'],
  c2k: ['E', 'There were three mannequins in here.', 'Tinha três manequins aqui.', 'v'],
  // capítulo 3
  c3a: ['O', 'Don\'t look back.', 'Não olhe para trás.', 's'],
  c3b: ['A', 'Hide, Ethan. I\'ll count to ten.', 'Se esconde, Ethan. Eu vou contar até dez.', 'n'],
  ct1: ['A', 'One.', 'Um.', 'n'],
  ct2: ['A', 'Two.', 'Dois.', 'n'],
  ct3: ['A', 'Three.', 'Três.', 'n'],
  ct3b: ['A', 'I can see you.', 'Eu tô te vendo! Hahaha!', 'n'],
  ct3c: ['A', 'That closet doesn\'t count. It\'s way too easy.', 'Dentro desse armário aí não vale, tá muito fácil. Hahaha!', 'n'],
  ct4: ['A', 'Four.', 'Quatro.', 'n'],
  ct5: ['A', 'Five.', 'Cinco.', 'n'],
  ct6: ['A', 'Six.', 'Seis.', 'n'],
  ct7: ['A', 'Seven.', 'Sete.', 'n'],
  ct7b: ['A', 'In there, honey? I always look in there first.', 'Aí dentro, amor? É o primeiro lugar que eu olho. Hahaha!', 'n'],
  ct7c: ['A', 'You\'re still out there. I can hear your feet.', 'Você ainda tá aí fora. Eu tô ouvindo os seus pés. Hahaha!', 'n'],
  ct8: ['O', 'Eight.', 'Oito.', 'n'],
  ct9: ['O', 'Nine.', 'Nove.', 'n'],
  ct10: ['O', 'Ten!', 'DEZ!', 'n'],
  ct11: ['O', 'I\'ll let you win this one.', 'Essa eu deixo você ganhar.', 'n'],
  c3c: ['E', 'Ashley! What is wrong with you?', 'Ashley! O que deu em você?', 'v'],
  c3f: ['E', 'That smile. That wasn\'t her smile.', 'Aquele sorriso. Aquele sorriso não era dela.', 'v'],
  c3d: ['E', 'It\'s locked. Where are the keys?', 'Trancada. Cadê as chaves?', 'v'],
  c3g: ['E', 'The police. I have to call the police.', 'A polícia. Eu preciso ligar pra polícia.', 'v'],
  // capítulo 4
  po1: ['P', 'Emergency services. What is your emergency?', '190, emergência. Qual é a ocorrência?', 't'],
  po2: ['E', 'It\'s my girlfriend. She locked me inside the house. She\'s not well.', 'É a minha namorada. Ela me trancou em casa. Ela não tá bem.', 'v'],
  po3: ['P', 'Stay calm, sir. Are you hurt?', 'Fique calmo, senhor. O senhor está ferido?', 't'],
  po4: ['E', 'No. Not yet.', 'Não. Ainda não.', 'v'],
  po5: ['P', 'Is she carrying a weapon?', 'Ela está armada?', 't'],
  po6: ['E', 'I don\'t know. I can hear her walking upstairs.', 'Eu não sei. Tô ouvindo ela andar lá em cima.', 'v'],
  po6b: ['E', 'I don\'t know. I can hear her walking downstairs.', 'Eu não sei. Tô ouvindo ela andar lá embaixo.', 'v'], /* quando é ele que está em cima */
  po7: ['P', 'A car is on its way. Stay where you are, and keep talking to me.', 'Uma viatura já está a caminho. Fique onde está e continue falando comigo.', 't'],
  po8: ['P', 'Is the front door locked?', 'A porta da frente está trancada?', 't'],
  po9: ['E', 'Yes. She hid the keys.', 'Tá. Ela escondeu as chaves.', 'v'],
  po10: ['P', 'And did you look for them properly, Ethan?', 'E você procurou direito, Ethan?', 't'],
  po11: ['E', 'I didn\'t tell you my name.', 'Eu não falei o meu nome.', 'v'],
  po12: ['A', 'Yes, you did, honey.', 'Falou sim, amor.', 't'],
  po13: ['O', 'A police car, Ethan! You really believed it!', 'Uma viatura, Ethan! Você acreditou!', 't'],
  po14: ['O', 'Nobody is coming. It\'s just the two of us.', 'Não vem ninguém. É só nós dois.', 't'],
  po15: ['O', 'Now, lights out.', 'Agora, apaga a luz.', 't'],
  c4a: ['E', 'She cut the power. I have to get to the basement.', 'Ela cortou a luz. Eu preciso chegar no porão.', 'v'],
  c4b: ['E', 'There\'s a knife missing.', 'Tá faltando uma faca.', 'v'],
  // capítulo 5
  k1: ['O', 'Found you.', 'Achei você.', 'n'],
  k3: ['O', 'Don\'t stop now. It\'s getting fun.', 'Não para agora. Tá ficando divertido.', 'n'],
  k4: ['O', 'Where are you hiding?', 'Onde você se escondeu?', 'n'],
  k5: ['O', 'I can hear you breathing.', 'Eu tô ouvindo você respirar.', 'n'],
  k6: ['O', 'You always hide in the same places.', 'Você sempre se esconde nos mesmos lugares.', 'n'],
  k7: ['O', 'Come out, come out, honey.', 'Sai daí, amor. Sai.', 'n'],
  k8: ['O', 'Tired already?', 'Já cansou?', 'n'],
  k9: ['O', 'I\'m only playing.', 'Eu só tô brincando.', 'n'],
  k10: ['O', 'You\'re no fun.', 'Você é tão sem graça.', 'n'],
  k11: ['O', 'Now you\'re the one who hides.', 'Hahaha! Agora quem se esconde é você.', 'n'],
  k13: ['O', 'One, two, three, four, five, six, seven, eight, nine, ten!', 'Um, dois, três, quatro, cinco, seis, sete, oito, nove, dez!', 'n'],
  k12: ['O', 'Not in here.', 'Aqui não.', 'n'],
  // a batida na porta. A voz é de homem
  me2: ['E', 'Who... who are you?', 'Quem... quem é você?', 'v'],
  me1: ['C', 'I\'m scared... Please, help me.', 'Eu tô com medo... Me ajuda, por favor.', 'n'],
  me3: ['E', 'There\'s no one here.', 'Não tem ninguém aqui.', 'v'],
  pa1: ['E', 'Ash? Is that you?', 'Ash? É você?', 'v'],
  pm1: ['M', 'Police! Is anybody home?', 'Polícia! Alguém em casa?', 'p'],
  pm4: ['E', 'Where did they go?', 'Pra onde eles foram?', 'v'],
  g1: ['A', 'Ethan? Please, don\'t go.', 'Ethan? Por favor, não vai embora.', 't'],
  g2: ['A', 'It\'s me. It\'s really me. I\'m in the attic.', 'Sou eu. Sou eu de verdade. Eu tô no sótão.', 't'],
  g3: ['A', 'She won\'t let me out. Three things. Please.', 'Ela não me deixa sair. Três coisas. Por favor.', 't'],
  g4: ['E', 'I taught her this game.', 'Fui eu que ensinei essa brincadeira pra ela.', 'v'],
  // capítulo 6
  t1: ['E', 'The board. It was up here the whole time.', 'O tabuleiro. Estava aqui em cima o tempo todo.', 'v'],
  t3: ['O', 'What are you looking for, honey?', 'Tá procurando o quê, amor?', 'n'],
  t4: ['O', 'Cold.', 'Frio.', 's'],
  t5: ['O', 'Warm. So warm.', 'Quente. Tá quente.', 's'],
  // final em que ela volta
  // cega depois de se ver no espelho, e correndo atrás dele em seguida
  x1: ['O', 'I\'m going to get you, you filthy pig!', 'Eu vou pegar você, seu porco imundo!', 'n'],
  x2: ['O', 'Where are you, you bastard? Running from me like a little bitch!', 'Cadê você, seu maldito? Parece uma putinha fugindo de mim!', 'n'],
  x3: ['O', 'My eyes! What did you do to my eyes, you piece of shit?', 'Os meus olhos! O que você fez com os meus olhos, seu merda?', 'n'],
  x4: ['O', 'I\'m going to gut you, you coward!', 'Eu vou abrir você ao meio, seu covarde!', 'n'],
  x5: ['O', 'I can smell you, you disgusting rat!', 'Eu sinto o seu fedor, seu rato nojento!', 'n'],
  x6: ['O', 'Come out, you pathetic little shit!', 'Sai daí, seu merdinha patético!', 'n'],
  x7: ['O', 'Hide, pig! Hide! I know every hole in this house!', 'Se esconde, porco! Se esconde! Eu conheço cada buraco desta casa!', 'n'],
  x8: ['O', 'You\'re going to die crying for her, you miserable bastard!', 'Você vai morrer chorando por ela, seu desgraçado!', 'n'],
  f0: ['O', 'No! It\'s still my turn!', 'NÃO! Ainda é a minha vez!', 'n'],
  f1: ['A', 'Ethan? What time is it?', 'Ethan? Que horas são?', 'n'],
  f2: ['E', 'It\'s over, Ash. I\'m here.', 'Acabou, Ash. Eu tô aqui.', 'v'],
  f3: ['A', 'I had a horrible dream.', 'Eu tive um sonho horrível.', 'n'],
  f4: ['E', 'I\'m sorry. I\'ll never scare you again.', 'Me desculpa. Eu nunca mais vou te assustar.', 'v'],
  f5: ['A', 'Do you promise?', 'Promete?', 'n'],
  f6: ['E', 'I promise.', 'Prometo.', 'v'],
  // final em que ela vence
  b1: ['A', 'Ethan. It hurts. Help me.', 'Ethan... tá doendo. Me ajuda.', 'n'],
  b2: ['E', 'It\'s over, Ash. It\'s over.', 'Acabou, Ash. Acabou.', 'v'],
  b3: ['O', 'You really thought it was over?', 'Você achou mesmo que tinha acabado?', 'n'],
  b4: ['O', 'You are so stupid, Ethan.', 'Você é muito burro, Ethan.', 'n'],
  b5: ['O', 'You thought you could beat me. At your own game.', 'Achou que ia ganhar de mim. Na sua própria brincadeira.', 'n'],
  b6: ['O', 'My turn.', 'Minha vez.', 'n'],
  // final da fuga
  u1: ['E', 'I ran until I couldn\'t hear her anymore.', 'Eu corri até não ouvir mais a voz dela.', 'v'],
  u2: ['E', 'I never went back. Nobody ever found Ashley.', 'Nunca mais voltei. Ninguém nunca encontrou a Ashley.', 'v'],
  // a lanterna falhando e o que ele resmunga sozinho
  la1: ['E', 'Ah... not now. Come on.', 'Ah... agora não. Vai.', 'v'],
  la2: ['E', 'Please, don\'t stop working now.', 'Por favor, não para de funcionar agora.', 'v'],
  la3: ['E', 'If you don\'t show up now, everything between us is over.', 'Se você não aparecer agora, tudo entre nós está acabado.', 'v'],
  re1: ['E', 'Please, God, get me out of here.', 'Por favor, meu Deus, me tira daqui.', 'v'],
  // a ligação de Ryan (amigo.js)
  ry1: ['R', 'Ethan! Bro! Where are you guys? This party is insane!', 'Ethan! Cara! Cadê vocês? Essa festa tá insana!', 't'],
  ra1: ['E', 'Ryan? Ryan, keep your voice down.', 'Ryan? Ryan, fala baixo.', 'v'],
  ry2: ['R', 'What? I can\'t hear you, man! Where\'s Ash? Put her on!', 'Quê? Não tô te ouvindo, cara! Cadê a Ash? Passa pra ela!', 't'],
  ra2: ['E', 'Listen to me. Something\'s wrong with Ash. She\'s trying to kill me.', 'Me escuta. Tem alguma coisa errada com a Ash. Ela tá tentando me matar.', 'v'],
  ry3: ['R', 'Okay, okay. Good one. What is it this time? Another prank?', 'Tá, tá. Essa foi boa. O que é dessa vez? Outra pegadinha?', 't'],
  ra3: ['E', 'It\'s not a prank. She has a knife. I\'m hiding, and she\'s looking for me.', 'Não é pegadinha. Ela tá com uma faca. Eu tô escondido, e ela tá me procurando.', 'v'],
  ry4: ['R', 'Wait. Are you serious? Hold on, I\'m going outside.', 'Peraí. É sério? Espera, eu vou lá pra fora.', 't'],
  ry5: ['R', 'Okay. Talk to me. Did you call the police?', 'Pronto. Fala comigo. Você ligou pra polícia?', 't'],
  ra4: ['E', 'I tried. She was the one who answered.', 'Eu tentei. Quem atendeu foi ela.', 'v'],
  ry6: ['R', 'What? Ethan, that doesn\'t make any sense.', 'Quê? Ethan, isso não faz sentido nenhum.', 't'],
  ra5: ['E', 'I know it doesn\'t. But that\'s not her anymore.', 'Eu sei que não faz. Mas aquela não é mais ela.', 'v'],
  ry7: ['R', 'Stay where you are. I\'m coming over.', 'Fica onde você está. Eu tô indo praí.', 't'],
  ra6: ['E', 'No! Don\'t come alone. It\'s too dangerous.', 'Não! Não vem sozinho. É perigoso demais.', 'v'],
  ry8: ['R', 'Then I won\'t be alone. I have two friends here with me. All three of us are coming.', 'Então eu não vou sozinho. Tem dois amigos aqui comigo. Vamos nós três.', 't'],
  ra7: ['E', 'Please, hurry. And Ryan... if she opens the door, don\'t believe her. Even if she\'s smiling.', 'Por favor, vem rápido. E, Ryan... se ela abrir a porta, não acredita nela. Nem se ela estiver sorrindo.', 'v'],
  ry9: ['R', 'Just stay alive, man. We\'re on our way.', 'Só fica vivo, cara. A gente tá a caminho.', 't'],
  ra8: ['E', 'She\'s here. I have to go.', 'Ela tá aqui. Eu preciso desligar.', 'v'],
  ra9: ['A', 'Who were you talking to, honey?', 'Com quem você tava falando, amor?', 'n'],
  // ------------------------------------------------------------ o que ele pensa alto pela casa
  so1: ['E', 'This house used to feel smaller.', 'Essa casa parecia menor.', 'v'],
  so2: ['E', 'I never liked these paintings.', 'Eu nunca gostei desses quadros.', 'v'],
  so3: ['E', 'Why is it so cold in here?', 'Por que tá tão frio aqui?', 'v'],
  so4: ['E', 'It\'s just an old house. Old houses make noise.', 'É só uma casa velha. Casa velha faz barulho.', 'v'],
  so5: ['E', 'Breathe, Ethan. Just breathe.', 'Respira, Ethan. Só respira.', 'v'],
  so6: ['E', 'I don\'t remember leaving that open.', 'Eu não lembro de ter deixado isso aberto.', 'v'],
  so7: ['E', 'I did this. I made her like this.', 'Fui eu. Eu deixei ela assim.', 'v'],
  so8: ['E', 'I just wanted to make her laugh.', 'Eu só queria fazer ela rir.', 'v'],
  ba1: ['E', 'What was that?', 'O que foi isso?', 'v'],
  ba2: ['E', 'Ash? Was that you?', 'Ash? Foi você?', 'v'],
  ba3: ['E', 'That came from upstairs.', 'Isso veio lá de cima.', 'v'],
  ba4: ['E', 'That came from downstairs.', 'Isso veio lá de baixo.', 'v'],
  es1: ['E', 'Don\'t breathe. Don\'t move.', 'Não respira. Não se mexe.', 'v'],
  es2: ['E', 'Please walk past. Please walk past.', 'Passa direto. Por favor, passa direto.', 'v'],
  es3: ['E', 'Is she gone?', 'Ela já foi?', 'v'],
  es4: ['E', 'I think I lost her.', 'Acho que eu despistei ela.', 'v'],
  es5: ['E', 'Since when is she so fast?', 'Desde quando ela é tão rápida?', 'v'],
  ch1: ['E', 'Locked. Of course it\'s locked.', 'Trancada. Claro que tá trancada.', 'v'],
  ch2: ['E', 'Finally. A key.', 'Até que enfim. Uma chave.', 'v'],
  ch3: ['E', 'Okay, think. Where would she hide it?', 'Tá, pensa. Onde ela esconderia?', 'v'],
  ch4: ['E', 'My hands are full. I have to leave something behind.', 'Minhas mãos estão cheias. Vou ter que deixar alguma coisa.', 'v'],
  // ------------------------------------------------------------ com o jogo em pausa
  ps1: ['A', 'Let\'s keep playing our game. You still haven\'t found me.', 'Vamos continuar nosso jogo. Você ainda não me encontrou.', 's'],
  ps2: ['A', 'Why did you stop, Ethan? I\'m still hiding.', 'Por que você parou, Ethan? Eu ainda tô escondida.', 's'],
  ps3: ['A', 'You can\'t pause me.', 'Você não pode me pausar.', 's'],
  ps4: ['A', 'I can wait, honey. I have all night.', 'Eu espero, amor. Eu tenho a noite toda.', 's'],
  ps5: ['A', 'Come back. It\'s my turn.', 'Volta. É a minha vez.', 's'],
  ps6: ['A', 'I\'m right behind you.', 'Eu tô bem atrás de você.', 's'],
  u3: ['O', 'Ready or not, here I come.', 'Pronto ou não, lá vou eu.', 't'],
};

// Bilhetes na ordem em que aparecem. d: 1 = pode levar um desenho no canto. ~~riscado~~ dá para ler, ##apagado## não dá.
// Só alguns levam marca de caneta (8, 10, 12, 14 e 15): os outros ficam limpos.
// caneta: 'teste' = ela testou a caneta antes; 'risco' = um risco de ponta a ponta. livre: capítulo em que passa a existir, sem ser obrigatório.
export const BILHETES = [
  { id: 1, d: 1, x: 5.6, y: 1.36, z: 0.79, parede: 0, t: 'Minha vez!\n\nEu me escondo,\nvocê procura.\n\nComeça onde tudo entra\nsujo e sai limpinho.\n\nMenos você.  — Ash', o: 'Descubra de que lugar ela está falando.' },
  { id: 2, d: 1, x: 11.05, y: 0.88, z: 0.59, gira: 0.1, t: 'Você grita mais\nfino do que eu.\n\nE nem terminou\no seu pão.\n\nTão mal-educado.', o: 'Procure o que ela escondeu.' },
  { id: 3, d: 1, x: 11.0, y: 4.18, z: 5.08, parede: 0, t: 'Quase! Você pisa\ntão pesado.\n\nO baú só abre com\no nome que você usa\nquando quer que\neu te perdoe.', o: 'Use as chaves do andar de cima.' },
  { id: 4, d: 0, x: 19.4, y: 3.848, z: 0.615, virado: 1, grande: 1, lado: 0.2, t: 'NÃO OLHE\nPARA TRÁS', o: '' },
  { id: 5, d: 1, x: 7.62, y: 1.5, z: 11.86, parede: 2, t: 'Escondi as chaves.\nTodas.\n\nVocê me assustou\ntrês vezes hoje.\nEu contei.\n\nSe você parar de\nprocurar, eu começo.', o: '' },
  { id: 6, d: 1, x: 9.62, y: -1.15, z: 5.25, parede: 1, t: 'Regra 3: quem apaga\na luz é quem manda.\n\nPode acender.\nEu apago de novo.\n\nAntes de subir,\nesquenta a mão.', o: 'Abra a garagem.' },
  { id: 7, d: 1, x: 19.82, y: 0.916, z: 10.05, capo: 1, t: 'Ia embora de carro?\nSem se despedir?\n\nQue engraçado.\nEu também ia.\n\nA outra chave mora\nna menor casa\nque a gente tem.', o: 'Escute. Tem alguém tocando.' },
  { id: 8, d: 1, x: 14.75, y: 1.22, z: 6.9, t: 'Toquei de novo hoje.\n\n3   2   1   2\n##3##   ##3##   ##3##\n\nO fim eu risquei.\nVocê nunca ficou\nacordado pra ouvir.', o: 'Abra a biblioteca.' },
  { id: 9, d: 1, x: -2.0, y: 0.78, z: 5.5, t: 'Eu parei o relógio\nna hora em que gritei\npela primeira vez.\n\nPra você foi só\numa sexta-feira.\n\nPra mim ainda são\nessas horas.', o: 'Saia pela porta da frente.' },
  { id: 10, d: 0, x: 4.55, y: 6.4, z: 9.72, tremida: 1, cor: 'azul', t: 'Ethan, ela dorme\nquando ri. Sou eu.\n\nO tabuleiro quer três\ncoisas minhas. Não\nposso dizer quais: ela\nlê ##tudo## por cima de\nmim. Se você errar,\neu não volto.', o: '' },
  // desabafos: não pedem nada, só contam o que houve com ela
  { id: 12, livre: 2, x: 11.4, y: 4.5, z: 4.86, parede: 2, caneta: 'risco', cor: 'rosa', t: 'Agora eu escovo os\ndentes com a porta\naberta.\n\nPra te ver chegando.\n\nVocê nem notou.' },
  { id: 15, livre: 4, x: 14.35, y: 1.45, z: 6.41, parede: 2, cor: 'verde', t: 'Comprar:\n\npão\npilha pra lanterna\n~~presente do Ethan~~\ncorrente e cadeado\n~~faca~~ (já tem)' },
  { id: 16, livre: 2, x: 17.9, y: 0.636, z: -9.13, cor: 'rosa', t: 'Esse sabe brincar.\n\nFica quieto.\nNão ri de mim.\nNão vai embora.\n\nSó falta respirar.' },
];

// Os enigmas: cada um abre algo que a história precisa. A ajuda vem aos poucos, com erros ou com o tempo.
// a chave geral da casa: um botão só, no quadro da sala da caldeira
export const QUADRO = { x: 9.72, y: -1.55, z: 4.6 };
export const ENIGMAS = {
  bau: {
    tipo: 'rodas', visual: 'latao', rodas: ['ELMAINST', 'ORSATHLU', 'NAHEYOTI'], certo: ['ASH'], x: 11.0, y: 3.31, z: 5.67, usa: 'Ver o cadeado do baú', t: 'O cadeado do baú', q: 'Três letras.', abre: 'gaveta', chave: 'cima',
    o: 'Abra o baú de Ashley.',
  },
  piano: {
    tipo: 'piano', visual: 'madeira', certo: '3212333', x: 14.4, y: 0.76, z: 7.12, usa: 'Tocar o piano', t: 'A música dela', q: 'Toque até o fim.', abre: 'gaveta', chave: 'biblioteca',
    o: 'Toque a música de Ashley até o fim.',
  },
  cofre: {
    tipo: 'rodas', visual: 'aco', rodas: ['0123456789', '0123456789', '0123456789', '0123456789'], certo: ['2340', '1140'], x: -2.72, y: 0.93, z: 5.55, usa: 'Ver o cofre', t: 'O cofre da vovó', q: 'Quatro números.', abre: 'destranca', chave: 'frente',
    o: 'Abra o cofre da avó dela.',
  },
};

// longe: segundos até a seta aparecer. As quatro primeiras são a busca do capítulo 2: cada quarto guarda a chave do próximo
// em: a gaveta ou o armário em que está guardada (gavetas.js); x, y, z valem com a gaveta aberta
export const CHAVES = {
  escritorio: { n: 'Chave do escritório', abre: ['escritorio', 'ligacao'], x: 12.5, y: 0.805, z: 8.86 },
  infancia: { n: 'Chave do quarto de criança', abre: ['infancia', 'ligacao2'], x: 0.93, y: 3.536, z: 3.6, em: 'escritorio_escrivaninha_2' },
  cima: { n: 'Chaves do andar de cima', abre: ['varanda', 'hospedes', 'atelie'], x: 11.0, y: 3.115, z: 5.42 },
  passagem: { n: 'Chave da porta entre os quartos', abre: ['ligacao3'], atalho: 1, x: 20.8, y: 3.014, z: 3.95 }, // cai do bolso dela no ateliê. Não é obrigatória: abre um atalho, bem na hora da contagem
  garagem: { n: 'Chave da garagem', abre: ['garagem'], x: 14.8, y: -2.33, z: 2.7, prego: 0 },
  oficina: { n: 'Chave da oficina', abre: ['oficina'], x: 15.19, y: 3.124, z: 6.3 },
  biblioteca: { n: 'Chave da biblioteca', abre: ['biblioteca'], x: 14.9, y: 0.67, z: 7.3 },
  frente: { n: 'Chave da porta da frente', abre: ['frente', 'fundos'], x: -2.74, y: 0.803, z: 5.47 },
  sotao: { n: 'Chave do sótão', abre: ['sotao'], x: 7.72, y: 1.28, z: 12.12, prego: 2 },
};
export const ALICATE = { x: 19.92, y: 0.93, z: 0.53 };

// Coisas da casa que Ethan pode carregar, três de cada vez. Três delas, sorteadas, são as do ritual.
export const OBJETOS = {
  urso: 'Urso de pelúcia', boneca: 'Boneca de pano', piao: 'Pião de madeira', bola: 'Bola de futebol', musica: 'Caixinha de música', perfume: 'Frasco de perfume', retrato: 'Porta-retrato',
  relogio: 'Relógio de bolso', lupa: 'Lupa', xicara: 'Xícara de porcelana', sino: 'Sino de latão', geleia: 'Pote de geleia', ferro: 'Ferro de passar', pregadores: 'Cesto de pregadores',
  escova: 'Escova de cabelo', tesoura: 'Tesoura de costura', sapatilha: 'Sapatilha de balé', lamparina: 'Lamparina', regador: 'Regador de lata',
};
// Onde cada uma pode estar: sempre num cômodo que combina com ela. y é a altura da superfície. O quarto valor é a gaveta ou o armário em que está guardada.
export const LUGARES = {
  urso: [[15.3, 3.535, 10.2], [12.95, 3.012, 9.0]], boneca: [[14.6, 3.002, 7.35], [1.6, -2.418, 11.62]], piao: [[12.5, 3.002, 10.0], [14.1, 3.014, 9.0]], bola: [[16.6, 1.02, 9.6], [-8.7, -0.015, -1.6], [12.4, 0.46, 15.4]],
  musica: [[4.75, 4.002, 6.36], [17.2, 4.002, 5.85]], perfume: [[0.36, 3.58, 10.35], [4.55, 3.73, 6.62, 'quarto_comoda_g2']], retrato: [[1.95, 0.422, 8.95], [6.74, 0.818, 4.95]], relogio: [[1.95, 0.459, 8.3], [0.6, 3.393, 10.35, 'quarto_criado2_0']], lupa: [[-1.785, 0.536, 5.88, 'biblioteca_escrivaninha_2'], [1.95, 0.459, 8.3]],
  xicara: [[3.55, 0.762, 3.6], [1.45, 1.438, 0.33, 'cozinha_armarioAereo_2']], sino: [[12.9, 0.786, 9.9], [15.6, 0.102, 9.216, 'jantar_cristaleira_p1']], geleia: [[14.05, 0.98, 3.75], [4.85, 1.438, 0.33, 'cozinha_armarioAereo2_1']], ferro: [[10.3, 0.872, 0.42]], pregadores: [[11.95, 0.002, 3.05], [12.3, 0.002, 1.25]],
  escova: [[11.2, 3.022, 4.58, 'banheiro2_pia_1'], [14.24, 0.852, 0.36]], tesoura: [[17.58, 3.79, 6.13, 'hospedes_comoda_gD'], [19.05, 3.831, 0.5]], sapatilha: [[21.9, 3.568, 10.5], [17.0, 3.15, 5.88, 'hospedes_comoda_pE']], lamparina: [[12.2, -2.138, 11.5], [3.6, -2.238, 4.2]], regador: [[18.1, 0.932, -10.55], [20.6, 3.002, 13.1]],
};

// falas que entram sozinhas, desde que o áudio exista. QUEIXAS: a lanterna piscando, ou apagada. RESMUNGOS: escondido e sozinho, ou logo depois de um susto. NA_PAUSA: as que Ashley sussurra com o jogo parado; tarde, só do capítulo 3 em diante
export const QUEIXAS = { pisca: ['la2'], apagou: ['la1'] };
export const RESMUNGOS = { escondido: ['re1'], depois: ['re1'] };
// PENSA: o que ele pensa alto. anda: andando com a casa quieta. algo, cima, baixo: depois de um barulho. junto: escondido com ela perto. foi: escondido, quando ela se afasta. fugiu: depois de escapar de uma perseguição
export const PENSA = { anda: ['so1', 'so2', 'so3', 'so5', 'so7', 'so8'], calma: ['so4', 'so5'], algo: ['ba1', 'ba2'], cima: ['ba3'], baixo: ['ba4'], junto: ['es1', 'es2'], foi: ['es3'], fugiu: ['es4', 'es5'] };
export const NA_PAUSA = { dela: ['ps1', 'ps2', 'ps3', 'ps4', 'ps5', 'ps6'], tarde: ['k4', 'k7', 'k5'] };

// quartos que a história tranca no capítulo 2, até Ethan achar cada chave
export const BUSCA = ['escritorio', 'infancia'];

export const CAPITULOS = [
  { id: 1, n: 'A brincadeira', d: 'Você sempre gostou de assustar Ashley.' },
  { id: 2, n: 'A vez dela', d: 'Agora é ela quem se esconde.' },
  { id: 3, n: 'Não olhe para trás', d: 'O bilhete no ateliê.' },
  { id: 4, n: '190', d: 'Alguém precisa saber que você está aqui.' },
  { id: 5, n: 'A faca', d: 'As chaves estão pela casa. Ela também.' },
  { id: 6, n: 'O tabuleiro', d: 'Três coisas dela. Nenhum erro.' },
];

export const FINAIS = {
  volta: { n: 'Prometo', t: 'Você prometeu.', s: 'Ashley voltou. A brincadeira acabou.' },
  vence: { n: 'Minha vez', t: 'Ela venceu.', s: 'Agora vocês vão brincar para sempre.' },
  fuga: { n: 'Sem se despedir', t: 'Você foi embora.', s: 'E deixou Ashley lá dentro.' },
};

// Frases depois de morrer
export const MORTES = ['Você sempre gostou de brincar.', 'De novo, amor. De novo.', 'Ela contou só até sete.', 'Dessa vez quem gritou foi você.', 'Você precisava ver a sua cara.'];
