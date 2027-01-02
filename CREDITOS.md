# Créditos

## Móveis

Modelos de [Poly Haven](https://polyhaven.com), licença [CC0](https://polyhaven.com/license) (domínio público: uso comercial liberado, sem obrigação de crédito). Foram reduzidos para o jogo por `tools/modelos.mjs`, `tools/modelos.py` e `tools/relogio.py`.

| Autor | Modelos |
| --- | --- |
| Kirill Sannikov | ArmChair_01, GothicBed_01, ClassicNightstand_01, GothicCommode_01, GothicCabinet_01, painted_wooden_chair_02, painted_wooden_cabinet |
| Fran Calvente | sofa_03 |
| Serhii Khromov | wooden_table_02 |
| Luca B | old_bed_frame |
| Aron Łyczek | dining_table |
| James Ray Cock | dining_chair_02, ornate_mirror_01 |
| Rico Cilliers | vintage_cabinet_01 |
| Ulan Cabanilla | wooden_bookshelf_worn |
| Kuutti Siitonen | electric_stove |
| Gabriel Radić | Television_01 |
| Yann Kervran e James Ray Cock | vintage_grandfather_clock_01 |
| Jorge Camacho | Rockingchair_01 |
| Dario Barresi e Greg Zaal | croissant |
| James Ray Cock, Rico Cilliers e Jurita Burger | tea_set_01 (pratos, xícaras, pires, bule e açucareiro da mesa de jantar) |

## Carro da garagem

Modelo [Fairheaven LT '80](https://sketchfab.com/3d-models/80s-generic-midsize-sedan-low-poly-model-e2678da920cc4be68dbc193727919ffb), de [Daniel Zhabotinsky](https://sketchfab.com/DanielZhabotinsky), licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): uso comercial liberado, com crédito ao autor (está nos créditos do jogo). Na página, ele também autoriza usar o modelo dentro de um produto digital. É um carro de marca inventada. Baixado do acervo público [Objaverse](https://huggingface.co/datasets/allenai/objaverse). Alterações: pintura em bordô, interior clareado para marrom, emblemas retirados, peças juntadas por material, texturas reduzidas. Convertido por `tools/carro.py`.

## Roupas do varal

Modelo [Laundry Clothesline](https://sketchfab.com/3d-models/laundry-clothesline-6f13cc3c463f43888fb5db634cc603aa), de Khoa Nguyen (ngdkh), licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): uso comercial liberado, com crédito ao autor (está nos créditos do jogo). Alterações: só algumas peças foram aproveitadas, convertidas por `tools/roupas.mjs`. As imagens que vinham no arquivo não são usadas, porque eram amostras de bancos de imagens pagos e uma estampa de marca. Os tecidos do jogo são pintados do zero por `tools/roupas.py`.

## Animações

As reações, as quedas, os gestos da abertura, a corrida dos dois, a corrida de quatro e o andar do Ethan vêm da [Mixamo](https://www.mixamo.com), da Adobe: uso livre em jogos, inclusive comerciais, sem obrigação de crédito. Os arquivos originais não podem ser distribuídos soltos e não acompanham o jogo: só o movimento já convertido para os corpos da Ashley e do Ethan, por `tools/mixamo.mjs`, está em `public/modelos/mixamo.bin`.

## Personagens

Ashley e Ethan são adaptados de dois avatares da [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), licença MIT: uso comercial liberado, desde que o aviso abaixo acompanhe o jogo. Foram reduzidos e convertidos pelos programas da pasta `tools/`. Os movimentos (andar, correr, sentar, agachar, rir, falar com as mãos) são gravações com pessoas reais da mesma biblioteca, adaptadas por `tools/movimentos.mjs`. A versão ensanguentada da Ashley e as poses de susto, faca e dutos foram feitas para este jogo.

```
MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Vozes

As falas foram geradas no [ElevenLabs](https://elevenlabs.io).

## Efeitos sonoros

Cortados e ajustados por `tools/corta-sons.py`. Os outros efeitos do jogo foram gerados pelos programas da pasta `tools/`.

| Som no jogo | Origem | O que a página diz sobre o uso |
| --- | --- | --- |
| Sustos (`jumpscare` 1 a 7, `sting` 1 a 4, `impacto`, `boo`) | [Rumore: Cinematic Impacts](https://99sounds.org/rumore-cinematic-impacts/), de Alessandro Alcinesio (HAL9K), 99Sounds | [Licença](https://99sounds.org/license/) livre para uso pessoal e comercial, jogos incluídos. Só não pode redistribuir os sons sozinhos |
| Música da perseguição no trailer (`tr_medo`) | [NO ESCAPE ♪ Horror Terror Chase Music (Royalty Free)](https://www.youtube.com/watch?v=ta7PPkwLZsg), de 2019. O arquivo não diz o nome do canal | “Royalty free”, no título. Confira na página se o canal pede crédito |
| Gritos da Ashley (`scream`, `tr_grito`) | `ashscream1` e `ashscream2`, da pasta do projeto | **Origem desconhecida.** Antes de vender o jogo, anote de onde vieram e se o uso é permitido |
| Passos no andar de cima (`cima`) | [Upstairs Neighbor Stomping Sound Effect](https://www.youtube.com/watch?v=lPiXeZkSX54), de EuroMatrixKung | “Feel free to use this Sound Effect” |
| Passos dentro de casa (`wood`, `tile`, `conc`) | [Footsteps on wood #1](https://www.youtube.com/watch?v=KOkNZmy6uF8), de NE sounds | “Royalty free”, no título. A descrição está vazia |
| Risadas da Ashley (`gargalhada`, `ri`, `risobaixo`, `giggle`, `laugh`) | [Female evil laugh sound effect](https://www.youtube.com/watch?v=W8FfVYohLG8), de Sound Treasures | **Só uso pessoal e edição de vídeo.** Antes de vender o jogo, peça autorização ao canal ou troque a risada |
| Respiração do Ethan (`ofego`) | `heavy-breathing-sound-effect`, da pasta do projeto | **Origem desconhecida.** Antes de vender o jogo, anote de onde veio e se o uso é permitido |
| Porta trancada (`tranca_calma`, `tranca_pressa`) | [Trying to Open Locked Door Sound Effect](https://www.youtube.com/watch?v=KzUlDXT7rO8), de Tim C. | **Nada: a descrição está vazia.** Antes de vender o jogo, peça autorização ao canal ou troque o som |
| Porta aberta com a chave (`chave_gira`, `chave_abre`) | [Door Opening Sound Effect](https://www.youtube.com/watch?v=AeHXs2R6VH0), de Sonic FX Archive | A descrição libera o uso em vídeos, transmissões e jogos (“Video games”) |
| Batidas na parede do quarto de criança (`par_parede`) | [binaural knocking](https://www.youtube.com/watch?v=nDAfnDnT2gA), de 8D KNOCK KNOCK 15 sec for Twitch | O arquivo não traz licença. Antes de vender o jogo, confira na página |
| Ethan batendo de volta (`par_ethan`) | [Punching wall](https://www.youtube.com/watch?v=KAp86iCK0ug), título SOUND EFFECT - (HEADPHONES) | O arquivo não traz licença. Antes de vender o jogo, confira na página |
| Ashley se arrastando nos dutos (`duto1` a `duto6`) | [Something Creepy Is Crawling Through Ventilation Shafts Sound Effect](https://www.youtube.com/watch?v=VdBoG13P87U), de 2020 | O arquivo não traz licença. Antes de vender o jogo, confira na página |
| Interruptor da parede (`luz_liga`, `luz_desliga`) | `onoff`, da pasta do projeto. O arquivo se identifica como “Switch On Off Sound Effect”, “Free Download & No Copyright” | Falta anotar o endereço de onde veio |
| Lanterna ligando e desligando (`lant_liga`, `lant_desliga`) | `flashlight`, da pasta do projeto | **Origem desconhecida.** Antes de vender o jogo, anote de onde veio e se o uso é permitido |

## Quadros

As fotos do casal, os retratos da avó, a foto da casa e as pinturas em `public/fotos/` foram feitos para este jogo, com os personagens e a casa dele.
