/* Banco de perguntas do É a Sua Cara (modo 'cara'). Carregado só quando o modo abre (caBank, em app.js).
   Cada categoria: [id, nome, cor, ícone, perguntas]. Cada linha: pergunta|título de quem ganha|nível (1 leve, 2 zoeira, 3 picante, 4 para maiores de 18: malícia em tom de piada, nunca explícita).
   Para escrever uma nova: começa com “Quem”, cabe em duas ou três linhas no celular (até 74 letras), serve para qualquer pessoa da mesa
   e não fala de corpo, doença, crença, política ou crime sério, nem de alguém ficar com outra pessoa sem querer. O título tem até 26 letras e não diz se é homem ou mulher.
   Pela cara e Na hora são o quebra-gelo (predefinição “Primeira impressão”): valem para quem acabou de se conhecer. Fale de estilo, expressão e jeito, nunca de corpo,
   idade, origem ou dinheiro; em Na hora, só o que dá para ver ou ouvir ali.
   Conferência: node tests/cara.js banco */
window.CA_BANK = [
['dia', 'Dia a dia', '#ffb629', 'coffee', `Quem demora mais para sair de casa?|Já estou chegando|1
Quem aperta soneca mais de cinco vezes?|Só mais cinco minutos|1
Quem perde a chave de casa pelo menos uma vez por semana?|Cadê minha chave?|1
Quem dorme no meio do filme e jura que viu tudo?|Só descansei os olhos|1
Quem conversa em voz alta sem ninguém por perto?|Conversa de alto nível|1
Quem tem uma gaveta cheia de coisas que nunca vai usar?|Um dia eu uso|1
Quem fica de mau humor antes do café?|Não fale comigo ainda|1
Quem deixa a louça de molho até o dia seguinte?|Tá de molho|1
Quem lembra o aniversário de todo mundo?|Agenda ambulante|1
Quem canta mais alto no chuveiro?|Voz do banheiro|1
Quem entra num cômodo e esquece o que foi fazer?|O que eu vim fazer aqui?|1
Quem conversa com planta, bicho e eletrodoméstico?|A geladeira me entende|1
Quem teria um caderno para organizar os outros cadernos?|Planilha em pessoa|1
Quem some no fim de semana sem avisar ninguém?|Fora da área de cobertura|1
Quem pede só um pedacinho e come metade?|Só um pedacinho|1
Quem chora com comercial de margarina?|Coração mole|1
Quem conta a mesma história como se fosse a primeira vez?|Já contei essa?|2
Quem inventa a desculpa mais elaborada para não sair de casa?|Fábrica de desculpas|2
Quem dá conselho ótimo e não segue nenhum?|Faça o que eu digo|2
Quem responde “tô saindo” ainda debaixo da coberta?|Tô saindo|2
Quem demora uma hora no banheiro sem dar explicação?|Reunião no trono|2
Quem finge que não ouviu para não ter que levantar?|Ouvido seletivo|2
Quem discute com o aplicativo de rotas?|Recalculando|2
Quem usa a mesma roupa dois dias e acha que ninguém viu?|Look repetido|2
Quem compraria briga com um pombo?|Rixa com o pombo|2
Quem ganharia um prêmio por reclamar bem?|Reclamação profissional|2
Quem lê a conversa dos outros no ônibus e ainda ri junto?|Olho comprido|2
Quem já fingiu estar dormindo para não atender visita?|Não tem ninguém em casa|2
Quem anda sem roupa pela casa com a janela aberta?|Cortina pra quê?|3
Quem dorme sem roupa até no frio?|Pijama é opcional|4
Quem tem no quarto uma gaveta que ninguém pode abrir?|Gaveta proibida|4
Quem faz mais barulho na cama e acha que o vizinho não ouve?|Bom dia, vizinhança|4
Quem fala com o celular como se ele tivesse culpa?|A culpa é do celular|1
Quem abre a geladeira a cada dez minutos para ver se tem algo novo?|Nada novo por aqui|1
Quem anota na lista o que já fez, só para poder riscar?|Item riscado|1
Quem some com a tampa de todos os potes?|Pote sem tampa|2
Quem dá bom dia com cara de briga?|Bom dia para quem?|2
Quem tem uma cadeira que virou guarda-roupa?|A cadeira das roupas|2
Quem fica insuportável quando está com sono?|Volte mais tarde|3
Quem diz “tô na esquina” e ainda nem tomou banho?|Já tô na esquina|3
Quem liga a TV só para ter companhia?|TV de companhia|1
Quem lava a roupa e esquece dentro da máquina?|Vai ter que lavar de novo|1
Quem diz “cinco minutinhos” e volta em uma hora?|Minuto elástico|1
Quem passa o dia com a roupa do avesso sem perceber?|Etiqueta para fora|2
Quem briga pela temperatura do ar-condicionado?|Guerra do controle|2
Quem iria à padaria de pijama?|Moda padaria|2
Quem acorda, vê a mensagem da paquera e finge que dormiu mais?|Resposta programada|3
Quem arruma a casa só quando a paquera avisa que vem?|Faxina romântica|3`],
['festa', 'Festas e rolês', '#ff5d8f', 'music', `Quem é a primeira pessoa a chegar na pista de dança?|Abre a pista|1
Quem escolhe a música e não larga o som?|O som é meu|1
Quem vai embora sem se despedir de ninguém?|Saída à francesa|1
Quem demora uma hora se despedindo na porta?|Tchau, mas antes…|1
Quem confirma presença e não aparece?|Presença só no grupo|1
Quem transforma qualquer churrasco em karaokê?|Microfone na mão|1
Quem faz amizade com desconhecidos na fila do banheiro?|Amizade de fila|1
Quem leva pote para guardar o que sobrar da festa?|O pote na bolsa|1
Quem tira mais fotos e nunca manda nenhuma?|Depois eu mando|1
Quem inventa o rolê e não organiza nada?|Vamos marcar|1
Quem sempre propõe o jogo que ninguém pediu?|Bora jogar?|1
Quem seria o melhor DJ de festa de casamento?|DJ do casamento|1
Quem sabe a coreografia inteira de uma música antiga?|Coreografia guardada|1
Quem vai de fantasia quando ninguém mais foi?|Era à fantasia?|2
Quem é capaz de brigar por causa da última empadinha?|A última empadinha|2
Quem puxa o trenzinho no casamento dos outros?|Locomotiva da festa|2
Quem discursa sem ninguém ter pedido?|Só duas palavrinhas|2
Quem dança bem só na própria cabeça?|Gingado imaginário|2
Quem entraria de penetra numa festa e sairia nas fotos?|Convite pra quê?|2
Quem diz “só vou passar rapidinho” e fecha o lugar?|Só passei para dar um oi|2
Quem levaria bronca do segurança na própria festa?|Despejo VIP|2
Quem acordaria com um cone de trânsito no quarto?|De onde veio isso?|3
Quem manda áudio de cinco minutos no fim da festa?|Áudio das três da manhã|3
Quem sobe na mesa para dançar depois da segunda cerveja?|Show de encerramento|3
Quem beberia água jurando que é vodca?|Isso aqui tá forte|3
Quem abraça todo mundo e diz “eu te amo” no fim da noite?|Te considero demais|3
Quem precisa que tirem o celular da mão às três da manhã?|Celular confiscado|3
Quem beijaria alguém só porque tocou a música certa?|Culpa da música|3
Quem perde a vergonha mais rápido numa festa?|Vergonha? Que vergonha?|2
Quem some da festa com alguém e volta com a roupa do avesso?|Camisa do avesso|4
Quem ficaria com duas pessoas na mesma noite?|Noite movimentada|4
Quem toparia um jogo de tirar a roupa?|Uma peça por rodada|4
Quem termina a noite na cama errada?|Bom dia, quem é você?|4
Quem faria um striptease por uma aposta?|Luz baixa, por favor|4
Quem vira a alma da festa sem beber nada?|Animação de fábrica|1
Quem fica na cozinha a festa inteira?|Conselho da cozinha|1
Quem chora no meio da festa por causa de uma música?|É essa música…|2
Quem esquece onde deixou o carro?|O carro sumiu|2
Quem faz promessa às quatro da manhã e não lembra?|Eu prometi isso?|3
Quem sempre acaba beijando a mesma pessoa em toda festa?|Reprise de sucesso|3
Quem termina a noite no sofá de alguém que mal conhece?|Hóspede surpresa|3
Quem dança mais colado quando a luz apaga?|Dança de rosto colado|4
Quem pede a mesma música a noite inteira?|Toca aquela!|1
Quem cuida de todo mundo no fim da noite?|Anjo da guarda|1
Quem conquista o garçom na primeira meia hora?|Bandeja particular|2
Quem chega de mãos vazias e sai com marmita?|Vim só pela comida|2
Quem perde o sapato no meio da festa?|Cadê meu sapato?|2
Quem daria em cima do DJ só para escolher a música?|Pedido musical|3
Quem vai à festa só porque uma certa pessoa confirmou?|Lista de convidados|3
Quem dança coladinho e diz que é só amizade?|Coladinho sem compromisso|3
Quem volta da festa com o casaco de outra pessoa?|Casaco emprestado|3`],
['turma', 'Entre amigos', '#4fb8ff', 'users', `Quem é a mãe do grupo?|Leva um casaco|1
Quem guarda segredo até debaixo de cosquinha?|Cofre humano|1
Quem dá o melhor abraço?|Abraço que resolve|1
Quem você chamaria às três da manhã numa emergência?|Contato de emergência|1
Quem defende os amigos até quando estão errados?|Defesa de plantão|1
Quem ri antes de terminar a própria piada?|Piada interrompida|1
Quem tem a risada mais contagiante?|Risada que pega|1
Quem não deixa a turma se afastar?|Cola do grupo|1
Quem mais merecia um dia inteiro de folga hoje?|Folga merecida|1
Quem dá o presente mais pensado?|Presente certeiro|1
Quem topa qualquer ideia, até as ruins?|Eu vou!|1
Quem seria o melhor vizinho do mundo?|Tem açúcar aí?|1
Quem conhece todo mundo em qualquer lugar?|Oi, quanto tempo!|1
Quem conta fofoca começando com “não espalha”?|Não espalha, mas…|2
Quem não consegue guardar segredo nem por uma hora?|Peneira de segredo|2
Quem perde no jogo e pede revanche até ganhar?|Melhor de quinze|2
Quem rouba no jogo com cara de inocente?|Carta na manga|2
Quem empresta alguma coisa e cobra por dez anos?|Lembra daquele livro?|2
Quem pega emprestado e esquece que não é seu?|Achei que era meu|2
Quem coloca mais lenha quando a discussão já ia acabar?|Gasolina no fogo|2
Quem ganharia um concurso de imitar os outros da mesa?|Cópia autorizada|2
Quem venceria uma guerra de travesseiros?|Travesseiro de aço|2
Quem trocaria a turma por um prato de batata frita?|Amizade tem preço|2
Quem sabe mais podres de todo mundo aqui?|Arquivo confidencial|3
Quem negaria tudo mesmo com foto e vídeo?|Isso é montagem|3
Quem falaria mal de alguém e mandaria a mensagem para essa pessoa?|Mensagem apagada|3
Quem ficaria com ciúme se dois daqui viajassem juntos?|E nem me chamaram|3
Quem já deu nota para os ex de todo mundo da mesa?|Júri dos ex|3
Quem fala de sexo como quem fala do tempo?|Previsão: muito calor|4
Quem dá os melhores conselhos de cama?|Consultoria noturna|4
Quem ficaria com alguém desta mesa sem compromisso?|Amizade colorida|4
Quem tem as histórias mais impróprias da turma?|Proibido para menores|4
Quem lembra do que cada um gosta de comer?|Memória do coração|1
Quem todo mundo queria ter como irmão ou irmã?|Família por escolha|1
Quem conta o final do filme sem perceber?|Ops, contei|2
Quem se ofende primeiro e perdoa por último?|Mágoa com carteirinha|2
Quem mais mudou desde que a turma se conheceu?|Quem é você agora?|2
Quem pegaria o melhor quarto da casa de praia sem falar com ninguém?|Esse aqui é meu|2
Quem a turma defende em público e critica no carro?|Reunião no carro|3
Quem já inventou uma desculpa para não sair com esta turma?|Hoje não vai dar|3
Quem organiza tudo e ainda ouve reclamação?|Cargo sem salário|1
Quem faz piada interna que só uma pessoa entende?|Piada para um|1
Quem marca o encontro e muda o horário cinco vezes?|Nova data, gente|2
Quem chega com a fofoca já resumida?|Edição da noite|2
Quem já esqueceu o aniversário de alguém desta mesa?|Parabéns atrasado|2
Quem formaria o casal mais improvável com alguém desta mesa?|Casal improvável|3`],
['amor', 'Amor e paquera', '#ff6b6b', 'heart', `Quem se apaixona mais rápido?|Paixão em 3 segundos|1
Quem se atrasaria para o próprio casamento?|Atraso em pessoa|1
Quem casaria primeiro num reality de namoro?|Aceito!|1
Quem planeja o casamento desde criança?|Já tem a playlist|1
Quem faria o pedido de casamento mais exagerado?|Com fogos e coral|1
Quem dá o melhor conselho amoroso?|Consultório aberto|1
Quem choraria mais no casamento de um amigo?|Lenço reserva|1
Quem se casaria com o próprio travesseiro?|Relacionamento sério|1
Quem escreveria uma carta de amor à mão hoje em dia?|Romance à moda antiga|1
Quem ainda sentiria frio na barriga no primeiro encontro aos 80?|Borboletas aos 80|1
Quem esquece aniversário de namoro?|Que dia é hoje mesmo?|2
Quem diz que adora a vida de solteiro e reclama no mesmo minuto?|Solteirice convicta|2
Quem leva uma cantada e não percebe?|Era uma cantada?|2
Quem usa a pior cantada e ainda se orgulha?|Cantada de tio|2
Quem adotaria o sotaque da pessoa em uma semana de namoro?|Sotaque novo|2
Quem coloca apelido vergonhoso em quem ama?|Meu docinho de coco|2
Quem some quando o namoro começa a ficar sério?|Saiu para comprar pão|2
Quem stalkeia até a prima do cunhado antes do encontro?|Investigação completa|2
Quem já curtiu uma foto antiga sem querer?|Curtida de 2016|3
Quem responderia a mensagem do ex em menos de um minuto?|Digitando…|3
Quem voltaria com o ex se ele aparecesse na porta agora?|Figurinha repetida|3
Quem daria em cima do garçom ou da garçonete?|A conta e o telefone|3
Quem teria mais conversas abertas no aplicativo de namoro?|Caixa de entrada cheia|3
Quem flerta sem querer e deixa todo mundo confuso?|Charme sem freio|3
Quem é a pessoa mais romântica quando ninguém está vendo?|Romance secreto|3
Quem inventaria um namoro só para a família parar de perguntar?|Cadê o namoro?|3
Quem beijaria alguém desta mesa por um milhão?|Nem precisava do milhão|3
Quem já saiu com alguém só pela comida?|Encontro com jantar|3
Quem termina e volta mais vezes?|Vai e volta|2
Quem bloqueia o ex e desbloqueia no mesmo dia?|Agora é sério|3
Quem tem mais fogo na cama do que aparenta?|Santidade? Nada disso|4
Quem gosta de mandar na cama?|Aqui mando eu|4
Quem tem a fantasia sexual mais inusitada?|Capa e máscara|4
Quem já dormiu com o ex depois de terminar?|Só mais uma vez|4
Quem prefere uma noite boa a um namoro longo?|Sem café da manhã|4
Quem toparia um encontro a três?|Mesa para três|4
Quem teria um ataque de riso na hora H?|Perdi a concentração|4
Quem pegaria no sono no meio da pegação?|Zzz… onde paramos?|4
Quem já disse que a noite foi ótima e era mentira?|Atuação premiada|4
Quem tem a maior lista de ficadas?|Lista em ordem alfabética|4
Quem ficaria com o ex de alguém daqui?|Herança polêmica|4
Quem assiste a filme romântico e finge que não gostou?|Entrou um cisco|1
Quem seria o melhor cupido da turma?|Flecha certeira|1
Quem se declara primeiro?|Falei, pronto|2
Quem demora três dias para responder de propósito?|Charme calculado|2
Quem se apaixona por quem não presta?|Dedo podre|3
Quem sentiria mais ciúme e juraria que não?|Ciúme, eu?|3
Quem já ficou com alguém só para esquecer outra pessoa?|Remédio caseiro|3
Quem promete muito na paquera e entrega pouco na cama?|Muita propaganda|4
Quem pergunta o signo antes do nome?|Qual é o seu signo?|1
Quem pede ajuda à turma para responder à paquera?|Mensagem em comitê|1
Quem vai ao primeiro encontro e já escolhe o nome dos filhos?|Lista de nomes pronta|2
Quem já apresentou um namoro que durou uma semana?|Durou até domingo|2
Quem apaga todas as fotos do casal no dia do término?|Faxina no perfil|2
Quem já disse “eu te amo” e ouviu “obrigado”?|Obrigado, viu?|3
Quem ensaia o término e sai de lá com viagem marcada?|Terminou em Porto Seguro|3
Quem se faz de difícil por exatos cinco minutos?|Difícil por cinco minutos|3
Quem dá em cima até quando só pede informação?|Informação com charme|3`],
['futuro', 'Daqui a dez anos', '#8f7bff', 'rocket', `Quem vai ficar famoso primeiro?|Tapete vermelho|1
Quem vai morar num sítio cheio de bichos?|Arca particular|1
Quem vai envelhecer com mais estilo?|Terceira idade fashion|1
Quem vai ter a casa onde todo mundo se encontra?|A casa é nossa|1
Quem vai escrever um livro?|Best-seller da turma|1
Quem vai largar tudo e abrir uma pousada na praia?|Pousada Pé na Areia|1
Quem vai trocar de profissão três vezes?|Currículo de três páginas|1
Quem vai virar presidente de alguma coisa?|Discurso de posse|1
Quem vai ter a casa mais cheia de filhos, plantas e gatos?|Família numerosa|1
Quem vai morar em outro país e voltar com sotaque?|Sotaque importado|1
Quem vai viralizar por acidente?|Viral sem querer|1
Quem vai fazer cem anos e ainda dançar na festa?|Cem anos de gingado|1
Quem vai ser a primeira pessoa daqui a conhecer o espaço?|Rumo à Lua|1
Quem vai ter a vida contada num documentário?|Baseado em fatos reais|1
Quem vai continuar do mesmo jeito daqui a dez anos?|Edição de colecionador|1
Quem vai estar contando esta noite daqui a dez anos?|Memória da turma|1
Quem vai dizer “no meu tempo” antes dos quarenta?|No meu tempo…|2
Quem vai ser o vizinho que reclama do barulho?|Síndico por vocação|2
Quem vai fazer uma festa de aniversário para o cachorro?|Buffet canino|2
Quem vai montar um negócio e contratar a mesa inteira?|Chefia da turma|2
Quem vai virar meme sem nunca saber?|Figurinha do grupo|2
Quem vai ter uma estátua com o nome escrito errado?|Homenagem torta|2
Quem vai ficar rico e fingir que não conhece ninguém?|Quem são vocês?|2
Quem vai ganhar uma fortuna e torrar tudo em uma semana?|Fortuna de 7 dias|2
Quem vai casar três vezes com a mesma pessoa?|Vale a pena ver de novo|3
Quem vai adotar um nome artístico e exigir que todos usem?|Com vocês, a estrela|2
Quem vai aparecer num programa de fofoca?|Exclusivo!|3
Quem vai precisar mudar de cidade por causa de uma fofoca?|Nova identidade|3
Quem vai viver um romance digno de novela?|Capítulo inédito|3
Quem vai frequentar praia de nudismo aos setenta?|Bronzeado completo|4
Quem vai aprender um instrumento e atormentar os vizinhos?|Concerto às sete|1
Quem vai ganhar um prêmio e esquecer de agradecer?|Faltou agradecer|1
Quem vai ter um quarto só para uma coleção estranha?|Museu particular|2
Quem vai jurar que nunca pintou o cabelo?|É natural|2
Quem vai virar a pessoa mais certinha da turma?|Quem te viu, quem te vê|2
Quem vai casar escondido e avisar depois?|Casei, gente|3
Quem vai reatar com alguém que jurou esquecer?|Nunca diga nunca|3
Quem vai namorar alguém com metade da idade?|Diferença de gerações|3
Quem vai ter a mesma foto de perfil daqui a dez anos?|Foto eterna|1
Quem vai ter um canal só sobre plantas?|Folha por folha|1
Quem vai reunir a turma toda daqui a vinte anos?|Reencontro marcado|1
Quem vai casar na praia e reclamar do vento?|Areia no bolo|1
Quem vai dar ao cachorro o nome de alguém daqui?|Homenagem canina|2
Quem vai contar aos netos uma versão melhorada desta noite?|Versão para os netos|2`],
['mico', 'Micos e gafes', '#ff8a3d', 'wink', `Quem tropeça em lugar plano?|Chão traiçoeiro|1
Quem acena de volta para quem não estava acenando?|Não era comigo|1
Quem empurra a porta que diz “puxe”?|Puxe, não empurre|1
Quem chama a professora de mãe?|Mãe? Quer dizer…|1
Quem ri na hora mais séria?|Riso fora de hora|1
Quem esquece o nome da pessoa no meio da conversa?|Oi… você!|1
Quem cai da cadeira só de se ajeitar?|Pouso forçado|1
Quem canta a letra errada com toda a confiança?|Letra alternativa|1
Quem tem mais chance de quebrar um copo ainda hoje?|Era só um copo|1
Quem sairia de casa com sapatos diferentes?|Par exclusivo|1
Quem fala com a boca cheia justo quando perguntam algo?|Só um minutinho|1
Quem derruba comida na roupa clara?|Branco nunca mais|1
Quem fala mal de alguém que está bem atrás?|Tá atrás de mim, né?|2
Quem erra o nome do noivo no brinde?|Felicidades, Ricardo!|2
Quem manda mensagem no grupo errado?|Grupo errado|2
Quem deixa o microfone aberto na reunião?|Seu microfone tá aberto|2
Quem responderia “você também” para o garçom que disse “bom apetite”?|Você também|2
Quem entraria no carro errado e ainda colocaria o cinto?|Carro errado|2
Quem ficaria dando voltas numa porta giratória sem conseguir sair?|Mais uma volta|2
Quem daria os parabéns num velório?|Meus parab… pêsames|2
Quem se ajeitaria no vidro de um carro com gente dentro?|Vidro espelhado|2
Quem cairia numa pegadinha feita para criança?|Pegadinha de primeira|2
Quem compartilharia a tela com a aba errada aberta?|Não olhem essa aba|3
Quem mandaria um áudio cantando para o chefe?|Chefe, desconsidera|3
Quem pagaria mico em rede nacional e pediria para repetir?|Pode ser de novo?|3
Quem chamaria o par atual pelo nome do ex?|Nome trocado|3
Quem mandaria foto constrangedora para o grupo da família?|Apaga, apaga!|3
Quem dançaria no elevador sem lembrar que tem câmera?|Show no elevador|2
Quem seria pego namorando dentro do carro?|Vidro embaçado|4
Quem gritaria o nome errado na hora H?|Quem é Fernanda?|4
Quem deixaria o áudio íntimo tocar na caixa de som?|Conectado ao Bluetooth|4
Quem pisa no único buraco da rua?|Buraco certeiro|1
Quem dá tchau e segue na mesma direção?|Tchau de novo|1
Quem cutuca alguém na rua achando que é outra pessoa?|Achei que era outra|1
Quem ficaria com papel higiênico preso no sapato?|Rastro de papel|2
Quem soltaria um pum e olharia para o lado?|Não olhem para mim|2
Quem perguntaria “de quantos meses?” a quem não está grávida?|Melhor não perguntar|3
Quem curtiria sem querer a foto do atual do ex?|Dedo escorregadio|3
Quem abriria a porta do quarto e flagraria um casal?|Desculpa, já saí|4
Quem cantaria parabéns com o nome errado?|Parabéns para quem?|1
Quem daria oi para um manequim de loja?|Conversa de vitrine|1
Quem ensaiaria um discurso e esqueceria tudo na hora?|Deu branco|1
Quem chutaria a bola e mandaria o sapato junto?|Gol de sapato|1
Quem entraria no banheiro errado e só notaria depois?|Porta trocada|2
Quem sairia de zíper aberto numa foto importante?|Zíper aberto|2
Quem fecharia os olhos para o beijo e levaria um abraço?|Era só um abraço|3
Quem acenaria para a paquera que estava acenando para outra pessoa?|Aceno sem dono|3`],
['ese', 'E se…', '#2fc7b5', 'ufo', `Quem sobreviveria mais tempo numa ilha deserta?|Sobrevivência pura|1
Quem seria a primeira pessoa a gritar num filme de terror?|Grito de estreia|1
Quem faria amizade com um alienígena?|Embaixada da Terra|1
Quem ganharia um programa de culinária?|Prato principal|1
Quem salvaria a turma num apocalipse zumbi?|Líder da sobrevivência|1
Quem seria o vilão mais carismático?|Vilania com charme|1
Quem trocaria um superpoder por um sanduíche?|Superpoder: fome|1
Quem descobriria um tesouro sem querer?|Sorte pura|1
Quem ficaria invisível só para pregar peças?|Quem mexeu aqui?|1
Quem a turma deixaria pilotar uma nave espacial?|Rumo às estrelas|1
Quem teria o melhor grito de guerra?|Ao ataque!|1
Quem domaria um dragão com petiscos?|Dragão de estimação|1
Quem venceria uma corrida de saco?|Saco de ouro|1
Quem viajaria no tempo só para comer algo que não existe mais?|Saudade de um biscoito|1
Quem abriria a porta que o filme inteiro mandou não abrir?|Vou só dar uma olhada|2
Quem voltaria para buscar o carregador com os zumbis na porta?|Voltou pelo carregador|2
Quem entregaria a turma ao vilão por um travesseiro melhor?|Traição confortável|2
Quem se perderia num shopping com mapa na mão?|Você está aqui|2
Quem daria uma palestra se o elevador parasse entre dois andares?|Palestra no elevador|2
Quem brigaria com um robô e perderia?|Placar: robô 1 a 0|2
Quem sairia no primeiro dia de um reality?|Eliminação relâmpago|2
Quem escaparia de todos os paredões num reality?|Paredão eterno|2
Quem fundaria um reino e criaria leis absurdas?|Majestade maluca|2
Quem usaria uma máquina do tempo para apagar uma mensagem?|Apagar para todos|2
Quem formaria casal na primeira semana de um reality?|Casal do edredom|3
Quem sairia do reality com três romances e dois processos?|Temporada polêmica|3
Quem confessaria tudo no primeiro minuto do interrogatório?|Eu conto tudo!|2
Quem leria mentes só para descobrir quem gosta de quem?|Mente curiosa|3
Quem faria um filme adulto se ninguém ficasse sabendo?|Nome artístico secreto|4
Quem sobreviveria menos tempo sem sexo?|Contagem regressiva|4
Quem leiloaria um beijo e lucraria mais?|Quem dá mais?|3
Quem os bichos escolheriam para mandar na floresta?|Coroa da selva|1
Quem faria amizade com um coco numa ilha deserta?|Conversa com o coco|1
Quem ganharia uma olimpíada de preguiça?|Ouro sem levantar|1
Quem seria a última pessoa a perceber o fim do mundo?|O que eu perdi?|2
Quem acharia um tesouro com a turma e fugiria com tudo?|Fugi com o baú|2
Quem assumiria a culpa por um amigo num interrogatório?|Fui eu, doutor|2
Quem ficaria invisível para ouvir o que falam pelas costas?|Escuta invisível|3
Quem trocaria de corpo com alguém daqui por uma noite?|Só por uma noite|3
Quem gastaria um dos três desejos com comida?|Um pastel, por favor|1
Quem seria o mascote de um time de futebol?|Mascote oficial|1
Quem ganharia uma guerra de bexigas de água?|Mira molhada|1
Quem pararia o tempo só para dormir mais?|Pausa no mundo|1
Quem moraria com um fantasma e cobraria aluguel dele?|Aluguel atrasado|2
Quem seria o detetive que sempre acusa a pessoa errada?|Caso quase encerrado|2
Quem faria o gênio da lâmpada pedir demissão?|Gênio esgotado|2
Quem usaria uma máquina do tempo só para evitar um ex?|De volta ao erro|3
Quem usaria o poder de parar o tempo para roubar um beijo de novela?|Tempo congelado|3`],
['grana', 'Trabalho e dinheiro', '#5ecf6a', 'brief', `Quem trabalha até de férias?|Só vou ver um e-mail|1
Quem negocia desconto até em máquina de refrigerante?|Faz por menos?|1
Quem sabe o preço de tudo em todos os mercados?|Pesquisa de preço|1
Quem economiza o ano inteiro e gasta tudo num dia?|Cofrinho quebrado|1
Quem compra coisa inútil só porque estava em promoção?|Estava barato|1
Quem seria o melhor chefe?|Chefia dos sonhos|1
Quem viaja de graça com pontos do cartão e conta para todo mundo?|Milhas acumuladas|1
Quem resolve em cinco minutos o que levaria uma semana?|Eficiência assustadora|1
Quem deixa tudo para o último minuto e ainda dá certo?|Prazo é sugestão|1
Quem guarda nota fiscal de 2012?|Arquivo histórico|1
Quem pediria demissão com bolo e discurso?|Demissão em grande estilo|1
Quem dividiria a conta até os centavos?|Deu 13,47 para cada|2
Quem esquece a carteira justo na hora da conta?|Carteira tímida|2
Quem cochilaria numa reunião de câmera ligada?|Reunião dos sonhos|2
Quem ganharia na loteria e perderia o bilhete?|Bilhete na máquina|2
Quem venderia gelo para um pinguim?|Vende até a mãe|2
Quem responde “estou vendo isso” sem nem ter aberto o e-mail?|Estou verificando|2
Quem compraria um barco sem morar perto da água?|Barco na garagem|2
Quem inventaria uma avó doente para faltar?|A quinta avó|2
Quem ficaria com o troco a mais sem dizer nada?|Troco silencioso|2
Quem gastaria o salário todo antes do dia dez?|Fim do mês no dia dez|2
Quem cairia no golpe do príncipe estrangeiro?|Herança do príncipe|2
Quem pediria aumento e sairia só com mais trabalho?|Promoção sem aumento|2
Quem levaria o grampeador do escritório para casa?|Lembrança da firma|2
Quem aceitaria um emprego só por causa do lanche?|Contratação pelo lanche|1
Quem casaria por uma casa na praia?|Amor com vista para o mar|3
Quem namoraria alguém do trabalho achando que ninguém sabe?|Todo mundo já sabe|3
Quem falaria umas verdades para o chefe na festa da firma?|Sinceridade corporativa|3
Quem venderia foto do pé na internet?|Pé de meia|3
Quem já dormiu com alguém do trabalho?|Hora extra|4
Quem namoraria na sala de reunião depois do expediente?|Reunião a portas fechadas|4
Quem abriria um negócio só pelo nome engraçado?|Marca registrada|1
Quem calcula a gorjeta de cabeça?|Calculadora humana|1
Quem some quando chega a hora de rachar a conta?|Fui ao banheiro|2
Quem compra pela internet às duas da manhã?|Pedido confirmado|2
Quem pede emprestado para emprestar a outro?|Banco paralelo|2
Quem casaria por dinheiro e admitiria na festa?|Amor à primeira conta|3
Quem finge que está sem dinheiro?|Chora de barriga cheia|3
Quem falaria mal do chefe com o chefe na chamada?|Chefe? Você tá aí?|3
Quem conseguiria um aumento só na conversa?|Lábia premiada|1
Quem jura que se acha na bagunça da própria mesa?|Caos organizado|1
Quem pechincha por um real e depois deixa gorjeta?|Questão de honra|1
Quem paga dez assinaturas e não usa nenhuma?|Cobrança automática|2
Quem parcela até pão de queijo?|Em doze vezes|2
Quem manda mensagem de trabalho no domingo?|Só uma coisinha rápida|2
Quem puxa reunião só para ver a paquera do trabalho?|Pauta: nós dois|3
Quem daria presente caro para a paquera e comeria miojo o mês todo?|Amor parcelado|3`],
['tela', 'Celular e internet', '#5f8dff', 'phone', `Quem não vive uma hora sem o celular?|Bateria: 1%|1
Quem responde mensagem três dias depois?|Desculpa a demora|1
Quem tem mais de dez mil e-mails não lidos?|Caixa postal lotada|1
Quem manda figurinha para tudo?|Responde em figurinha|1
Quem assiste a mais uma série sem terminar a outra?|Só mais um episódio|1
Quem vive com a bateria no vermelho?|Alguém tem carregador?|1
Quem fotografa a comida antes de comer?|O celular come primeiro|1
Quem sabe todos os memes antes de todo mundo?|Museu do meme|1
Quem liga em vez de mandar mensagem?|Atende aí!|1
Quem esquece a própria senha toda semana?|Esqueci minha senha|1
Quem ouve áudio no viva-voz no meio da rua?|Podcast da rua|1
Quem ganharia fama na internet ensinando algo inútil?|Tutorial de tudo|1
Quem visualiza e não responde?|Visto às 14h02|2
Quem manda áudio de sete minutos e pede resumo dos outros?|Podcast particular|2
Quem escreve um texto enorme nos comentários?|Textão|2
Quem acredita em notícia de corrente?|Encaminhada com frequência|2
Quem usa filtro até em foto de documento?|Filtro oficial|2
Quem tira quarenta fotos para postar uma?|Agora de outro ângulo|2
Quem posta indireta e jura que não é para ninguém?|A carapuça serviu|2
Quem sai do grupo e pede para voltar?|Entrou usando o convite|2
Quem deixa o celular do outro cheio de foto engraçada?|Quinze fotos do teto|2
Quem pesquisa os sintomas e já escolhe o epitáfio?|Diagnóstico da internet|2
Quem teria o histórico de busca mais estranho?|Janela anônima|3
Quem fingiria estar sem sinal para não falar com alguém?|Tá cortando…|2
Quem tem uma conta secreta para ver os outros?|Conta fantasma|3
Quem mais tem prints guardados de todo mundo?|Tenho provas|3
Quem entraria em pânico se todos vissem a galeria de fotos?|Não mexe na galeria!|3
Quem já postou e apagou em menos de um minuto?|Post relâmpago|3
Quem já mandou um nude?|Enviado com sucesso|4
Quem mandaria um nude para a pessoa errada?|Não era pra você|4
Quem troca mensagem picante com cara de quem lê e-mail?|Digitando com seriedade|4
Quem tem mais fotos comprometedoras numa pasta escondida?|Pasta “Documentos 2”|4
Quem diz “por favor” para o assistente de voz?|Por favor e obrigado|1
Quem ainda escreve mensagem com ponto final?|Tudo bem.|1
Quem digita por dez minutos e manda só “ok”?|Ok|2
Quem lê tudo no grupo e nunca responde?|Olhos do grupo|2
Quem manda mensagem e apaga antes de lerem?|Mensagem misteriosa|2
Quem arquivou a conversa de alguém daqui para não responder?|Conversa arquivada|3
Quem fica conferindo quem viu o próprio story?|Lista de suspeitos|3
Quem troca mensagem até tarde com quem não devia?|Visto por último às 3h|3
Quem salva mil receitas em vídeo e nunca faz nenhuma?|Receita salva|1
Quem dorme e deixa o celular cair na cara?|Celular na testa|1
Quem pede a senha do wi-fi antes de dar oi?|Qual é a senha?|1
Quem faz chamada de vídeo mostrando só a testa?|Câmera no teto|1
Quem corrige o português dos outros no grupo?|Corretor humano|2
Quem tem mais grupos silenciados?|Silenciado para sempre|2
Quem mandaria o print da conversa para a pessoa do print?|Print no lugar errado|3
Quem muda a foto do perfil e espera uma curtida específica?|Curtida encomendada|3
Quem ouve o áudio da paquera três vezes antes de responder?|Repete esse trecho|3`],
['comida', 'Comes e bebes', '#ff9f43', 'pizza', `Quem come pizza fria no café da manhã?|Pizza de ontem|1
Quem pensa no jantar durante o almoço?|Próxima refeição|1
Quem repete o prato três vezes e ainda pede sobremesa?|Sempre cabe um doce|1
Quem demora meia hora para escolher no cardápio?|Volta em cinco minutos|1
Quem pede o mesmo prato em todo lugar?|O de sempre|1
Quem esconde chocolate da própria família?|Estoque secreto|1
Quem faz o melhor prato da turma?|Mão de chef|1
Quem queimaria até água?|Alarme de incêndio|1
Quem põe ketchup em tudo?|Ketchup é molho nobre|1
Quem defende a combinação de comida mais estranha?|Você tem que provar|1
Quem come escondido na cozinha durante a festa?|Controle de qualidade|1
Quem nunca aceita dividir a batata frita?|A batata é minha|1
Quem conhece a melhor comida de rua da cidade?|Guia gastronômico|1
Quem faz dieta que começa sempre na segunda?|Segunda eu começo|2
Quem diz “não quero nada” e come do seu prato?|Só vou beliscar|2
Quem comeria algo do chão contando até cinco?|Regra dos 5 segundos|2
Quem faria cena por causa do ponto da carne?|Eu pedi ao ponto|2
Quem pede pimenta e chora no primeiro garfo?|Nem arde tanto|2
Quem pegaria o último pedaço sem perguntar?|Alguém vai querer? Não.|2
Quem devoraria a ceia antes da hora?|Beliscada pré-ceia|2
Quem levaria marmita para um rodízio?|Rodízio para viagem|2
Quem trocaria um amigo por um brigadeiro?|Por dois, então…|2
Quem provaria tudo num mercado de comida exótica?|Estômago corajoso|1
Quem é capaz de brigar por causa de coentro?|Time do coentro|2
Quem inventaria um drinque que derruba a mesa toda?|Receita perigosa|3
Quem sempre diz “hoje eu não bebo” e brinda primeiro?|Hoje eu não bebo|3
Quem dormiria no sofá abraçando um pacote de salgadinho?|Amor crocante|2
Quem ligaria para o ex depois da segunda taça de vinho?|Taça com saudade|3
Quem levaria chantili para o quarto?|Sobremesa no quarto|4
Quem trocaria sexo por uma pizza?|Pizza primeiro|4
Quem provaria a comida da panela com o dedo?|Prova de qualidade|1
Quem leva lanche até para velório?|Lanche estratégico|1
Quem defende abacaxi na pizza sem vergonha?|Time do abacaxi|1
Quem diz que está de dieta com a boca cheia?|Dieta do disfarce|2
Quem come a sobremesa dos outros e nega?|Bigode de chocolate|2
Quem cozinharia algo que ninguém teria coragem de provar?|Receita experimental|2
Quem solta verdades demais depois do terceiro copo de cerveja?|Verdade líquida|3
Quem beijaria alguém em troca de um rodízio de pizza?|Beijo com borda|3
Quem defende feijão por cima do arroz como lei?|Feijão por cima|1
Quem discutiria a noite toda se é biscoito ou bolacha?|Biscoito ou bolacha?|1
Quem ataca a geladeira às três da manhã?|Assalto à geladeira|1
Quem põe a culpa na receita quando o bolo murcha?|A receita estava errada|1
Quem prova todos os sabores de sorvete e pede chocolate?|Só uma provinha|1
Quem pede salada e ataca o prato dos outros?|Salada de fachada|2
Quem divide a sobremesa só com quem quer beijar?|Duas colheres, por favor|3
Quem pediria alho no jantar só para fugir do beijo?|Alho de proteção|3`],
['viagem', 'Viagens', '#34c2e8', 'planet', `Quem leva a casa inteira na mala para dois dias?|Só o essencial|1
Quem esquece o mais importante em casa?|Ficou na bancada|1
Quem faz amizade com a pessoa do assento ao lado?|Poltrona da amizade|1
Quem faria o roteiro com horário para ir ao banheiro?|Roteiro cronometrado|1
Quem dorme no carro antes de sair da garagem?|Soneca no carona|1
Quem escolhe a melhor música da estrada?|Trilha da estrada|1
Quem pergunta “já chegamos?” a cada dez minutos?|Já chegamos?|1
Quem viajaria amanhã sem saber para onde?|Mala sempre pronta|1
Quem se vira em qualquer idioma só com gestos?|Fluente em mímica|1
Quem compra lembrancinha para todo mundo?|Ímã de geladeira|1
Quem acampa e reclama dos mosquitos a noite toda?|Repelente humano|1
Quem se perde com o mapa aberto?|Confia em mim|1
Quem chega cinco horas antes no aeroporto?|Primeira pessoa da fila|1
Quem perderia o voo comendo na praça de alimentação?|Última chamada|2
Quem voltaria da praia da cor de um camarão?|Esqueci o protetor|2
Quem entraria na excursão errada e gostaria mais?|Excursão trocada|2
Quem discutiria com o guia turístico?|Na verdade, não foi assim|2
Quem traria sabonete de hotel para usar o ano inteiro?|Coleção de sabonetes|2
Quem gastaria todo o dinheiro no primeiro dia?|Orçamento de um dia|2
Quem ronca e acorda o quarto inteiro?|Motor ligado|2
Quem faria a turma toda andar dez quilômetros “ali pertinho”?|É logo ali|2
Quem faria o carro parar em todo posto para ir ao banheiro?|Mais uma parada|2
Quem tiraria cochilo no museu mais famoso do mundo?|Obra em repouso|2
Quem teria um romance de verão e outro de inverno?|Romance de temporada|3
Quem mudaria de país por alguém que conheceu na viagem?|Passagem só de ida|3
Quem voltaria com uma tatuagem que não estava nos planos?|Parecia boa ideia|3
Quem nadaria sem roupa com a turma se ninguém contasse?|A água tá ótima|3
Quem voltaria de viagem escondendo metade do que aconteceu?|Essa parte eu pulo|3
Quem ficaria com alguém no banheiro do avião?|Clube das alturas|4
Quem pediria um hotel com espelho no teto?|Decoração interessante|4
Quem namoraria na barraca com os amigos na barraca ao lado?|Barraca agitada|4
Quem tira foto de placa em toda viagem?|Álbum de placas|1
Quem fala “no Brasil é melhor” no segundo dia?|Saudade do feijão|1
Quem reserva o hotel para a data errada?|Reserva para ontem|2
Quem leva dez livros e não abre nenhum?|Livro passeador|2
Quem brigaria com a turma no terceiro dia?|Terceiro dia, primeira DR|3
Quem some a noite inteira na viagem e volta sem explicar?|Não perguntem nada|3
Quem contaria um nome falso para a paquera da viagem?|Prazer, Roberto|3
Quem ouviria os vizinhos de quarto com um copo na parede?|Parede fina|4
Quem atrasa a turma inteira por causa de uma foto?|Só mais uma foto|1
Quem leva uma farmácia na mochila?|Farmácia ambulante|1
Quem dirige a viagem toda e não deixa ninguém ajudar?|O volante é meu|1
Quem choraria no aeroporto por uma viagem de três dias?|Despedida de novela|1
Quem inventaria a história de cada monumento?|Guia de mentirinha|2
Quem só sairia do hotel para tomar café da manhã?|Turismo de cama|2
Quem esqueceria a mala, mas não a roupa de sair à noite?|Mala bem-intencionada|3
Quem trocaria o passeio da turma por um encontro?|Passeio particular|3`],
['ano', 'Fim de ano', '#e8584f', 'gift', `Quem monta a árvore de Natal em outubro?|Natal em outubro|1
Quem compra os presentes na véspera?|Shopping lotado|1
Quem chora na hora da virada?|Lágrimas da virada|1
Quem pula mais ondas para garantir?|Pulou nove, por garantia|1
Quem se vestiria de Papai Noel sem ninguém pedir?|Ho, ho, ho|1
Quem faz lista de metas com vinte itens?|Vinte metas|1
Quem dá o melhor presente de amigo secreto?|Queria ter tirado você|1
Quem dorme antes da meia-noite no Ano-Novo?|Feliz ano… zzz|1
Quem defende a uva-passa no arroz com a própria vida?|Uva-passa sim!|1
Quem solta “é pavê ou pacumê” todo ano?|É pavê?|1
Quem puxa a contagem regressiva no segundo errado?|Três, dois… já foi|1
Quem agradece por tudo num discurso na ceia?|Oração de meia hora|1
Quem guarda papel de presente para usar de novo?|Não rasga o papel!|1
Quem cumpriu as metas deste ano?|Meta cumprida|1
Quem teve o ano mais cheio de histórias?|Retrospectiva do ano|1
Quem mais merece um ano novo tranquilo?|Paz para esta pessoa|1
Quem abandona a academia em janeiro?|Academia até dia oito|2
Quem descobre quem tirou no amigo secreto e espalha?|Amigo nada secreto|2
Quem daria o presente que ganhou no ano passado?|Presente reciclado|2
Quem faz cara de “adorei” para o pior presente?|Nossa, adorei…|2
Quem gasta além do combinado no amigo secreto e joga na cara?|Era só até cinquenta|2
Quem come a ceia escondido antes da foto?|Faltou uma coxa|2
Quem acende os fogos e sai correndo primeiro?|Corre, corre, corre!|2
Quem manda mensagem de Ano-Novo igual para todo mundo?|Feliz ano novo, [nome]|2
Quem promete parar de beber no Ano-Novo e volta no dia dois?|Promessa até dia dois|2
Quem mandaria “feliz ano novo” para o ex à meia-noite?|Mensagem da meia-noite|3
Quem beijaria a primeira pessoa que visse na virada?|Beijo da virada|3
Quem contaria um segredo da família no meio da ceia?|Passa o arroz e o segredo|3
Quem escolhe a roupa de baixo da virada pela cor da paixão?|Vermelho da sorte|3
Quem começaria o ano na cama de outra pessoa?|Ano novo, cama nova|4
Quem ficaria com alguém na festa da firma?|Confraternização completa|4
Quem enfeita até o cachorro no Natal?|Rena de estimação|1
Quem canta a música de Natal com mais vontade?|Coral sem coral|1
Quem é mais fácil de presentear?|Qualquer coisa serve|1
Quem põe neve de algodão na árvore com quarenta graus lá fora?|Neve de algodão|2
Quem teria que cortar mais cenas da retrospectiva do ano?|Censura na retrospectiva|3
Quem mais trocou de paixão neste ano?|Temporada de recomeços|3
Quem mais precisa pular onda para se livrar deste ano?|Onda purificadora|3
Quem acaba o ano devendo desculpas a alguém daqui?|Última chance do ano|3
Quem guarda o panetone até a Páscoa?|Panetone de abril|1
Quem escreve o ano errado até março?|Ainda é ano passado|1
Quem não aceita foto de Natal sem repetir dez vezes?|Todo mundo olhando!|1
Quem diz “ano que vem eu começo” desde 2015?|Ano que vem eu vou|2
Quem faria o amigo secreto terminar em confusão?|Inimigo secreto|2
Quem mancha a roupa branca antes da meia-noite?|Branco só até as onze|2
Quem ficaria debaixo do enfeite de Natal esperando um beijo?|Plantão do beijo|3
Quem promete todo ano que não volta para a mesma pessoa?|Meta adiada|3`],
['clima', 'Climão', '#ec6a8a', 'cloud', `Quem fala a verdade mesmo quando ninguém perguntou?|Falei mesmo|1
Quem percebe primeiro quando o clima pesa?|Radar de climão|1
Quem faz piada na hora mais tensa?|Quebra-gelo oficial|1
Quem pede desculpa até sem ter culpa?|Desculpa qualquer coisa|1
Quem seria juiz das brigas da turma?|Ordem no tribunal|1
Quem muda de assunto quando a conversa esquenta?|E esse calor, hein?|1
Quem faz as pazes mais rápido?|Bandeira branca|1
Quem diz “não foi nada” com cara de que foi tudo?|Não foi nada|1
Quem tem algo entalado para dizer a alguém desta mesa?|Precisamos conversar|2
Quem deve dinheiro para alguém daqui e finge que esqueceu?|Te pago na sexta|2
Quem reclama do grupo no privado?|Vem cá no privado|2
Quem se faz de vítima com mais talento?|E o prêmio vai para…|2
Quem joga a indireta e sai de fininho?|Se a carapuça servir|2
Quem começa a fofoca e termina como testemunha?|Só ouvi dizer|2
Quem lembra de uma briga de dez anos atrás?|Em 2016 você disse…|2
Quem nunca admite que errou?|Errar? Nunca vi|2
Quem finge gostar de alguém que não suporta?|Sorriso amarelo|2
Quem chega depois da confusão que causou?|O que aconteceu aqui?|2
Quem já falou mal de alguém daqui para outra pessoa daqui?|Você não ouviu de mim|3
Quem trairia a turma por dez mil reais?|Pix na hora|3
Quem tem mais inveja e disfarça com elogio?|Que bom pra você|3
Quem contaria um segredo desta mesa hoje mesmo?|Boletim extraordinário|3
Quem é pura falsidade quando quer alguma coisa?|Interesse disfarçado|3
Quem está num grupo de mensagens que deixou alguém daqui de fora?|O outro grupo|3
Quem daria um tempo na amizade por causa de um ciúme bobo?|Amizade em pausa|3
Quem manteria amizade com o ex de alguém da turma?|Mudou de time|3
Quem tem mais histórias mal contadas nesta mesa?|Eu posso explicar|3
Quem não aguentaria ouvir a verdade sobre si?|Prefiro não saber|3
Quem trairia e contaria chorando?|Preciso te contar|4
Quem perdoaria uma traição em troca de uma viagem?|Vamos conversar|4
Quem esconderia da turma um caso com alguém daqui?|Ninguém desconfia|4
Quem responde “tá bom” quando não está nada bom?|Tá bom, então|1
Quem ficaria de mal por causa de um jogo?|Nunca mais jogo|2
Quem conta o segredo e pede segredo do segredo?|Só entre nós dez|2
Quem é a última pessoa a saber das fofocas?|Ninguém me conta nada|2
Quem aqui seria mais difícil de perdoar?|Pedido negado|3
Quem você não deixaria sozinho com o seu par?|Olho vivo|3
Quem sairia do grupo se lesse todas as conversas?|Saiu do grupo|3
Quem teria um caso só pela emoção de esconder?|Perigo com charme|4
Quem acaba com uma briga levando comida?|Paz com coxinha|1
Quem assiste à briga dos outros comendo pipoca?|Camarote da briga|2
Quem pergunta “vocês brigaram?” na frente dos dois?|Pergunta sem filtro|2
Quem ameaça sair do grupo e nunca sai?|Dessa vez eu saio|2
Quem pede conselho e briga com a resposta?|Não era essa a resposta|2
Quem usaria este jogo para mandar um recado a alguém daqui?|Recado dado|3
Quem falaria o nome do ex no brinde do casamento?|Brinde interrompido|3
Quem perguntaria “vocês ainda estão juntos?” na frente do casal?|Silêncio na mesa|3`],
['conf', 'Confissões', '#b56cff', 'eye', `Quem já chorou com desenho animado depois de adulto?|Era só um desenho|1
Quem já cochilou na aula fingindo prestar atenção?|Olho aberto, mente longe|1
Quem já riu de uma piada que não entendeu?|Hahaha, não entendi|1
Quem já comeu um pote inteiro de sorvete sem ajuda?|Pote de respeito|1
Quem já ensaiou uma conversa na frente do espelho?|Ensaio geral|1
Quem já fingiu conhecer uma música para não ficar de fora?|Mexe a boca e vai|1
Quem já perdeu o celular com o celular na mão?|Cadê meu celular?|1
Quem já se escondeu para não cumprimentar um conhecido?|Atrás da prateleira|1
Quem já mentiu a idade?|Vinte e nove de novo|2
Quem já inventou que estava doente para ficar em casa?|Cof, cof, chefe|2
Quem já passou adiante um presente que ganhou de alguém daqui?|Esse eu já conheço|2
Quem já soltou um pum e culpou o cachorro?|Foi o cachorro|2
Quem já fingiu uma ligação para fugir de alguém?|Alô? Tá me ouvindo?|2
Quem já leu a mensagem de outra pessoa por cima do ombro?|Leitura dinâmica|2
Quem já quebrou algo numa casa alheia e não contou?|Já estava assim|2
Quem já disse “eu ia te ligar agora” sem nem pensar nisso?|Ia te ligar agora|2
Quem já aumentou uma história até virar outra?|Baseado em fatos|2
Quem já usou a escova de dentes dos outros sem avisar?|Era a azul, né?|2
Quem já ficou com alguém e escondeu da turma?|Isso ninguém sabia|3
Quem já olhou o celular do par escondido?|Só ia ver a hora|3
Quem já mandou mensagem para o ex e culpou a bebida?|Foi a caipirinha|3
Quem já teve uma queda por alguém desta mesa?|Paixão recolhida|3
Quem já fugiu de um encontro no meio?|Vou ali e já volto|3
Quem já saiu com duas pessoas na mesma semana?|Agenda cheia|3
Quem já esqueceu o nome de quem beijou?|Como era mesmo?|3
Quem já terminou um namoro por mensagem?|Não é você, sou eu|3
Quem já saiu de uma festa e não lembra como chegou em casa?|Piloto automático|3
Quem já contou a mesma mentira tantas vezes que acredita?|Verdade por insistência|3
Quem já ficou com alguém só por carência?|Era domingo à noite|4
Quem já levou um flagra na cama porque esqueceu de trancar a porta?|Bate antes de entrar!|4
Quem já passou do ponto no amasso em lugar público?|Vista privilegiada|4
Quem já fingiu dormir para escapar de uma noite quente?|Dor de cabeça|4
Quem já teve um sonho quente com alguém daqui?|Sonhei com você|4
Quem já falou sozinho em público e fingiu ser ligação?|Tô no telefone|1
Quem já chorou no banheiro de uma festa?|Pausa dramática|2
Quem já fuçou o armário do banheiro dos outros?|Inspeção do armário|2
Quem já riu num momento muito sério?|Desculpa, foi nervoso|1
Quem já escondeu da família uma compra cara?|Isso aqui é velho|2
Quem já stalkeou alguém daqui antes de se conhecerem?|Pesquisa prévia|3
Quem já beijou alguém e se arrependeu no meio?|Onde é a saída?|3
Quem já usou um aplicativo de namoro escondido?|Perfil secreto|4
Quem já marcou “li os termos” sem ler nada?|Li e concordo|1
Quem já cantou alto com fone e esqueceu que tinha gente perto?|Show com fone|1
Quem já entrou numa loja, viu o preço e fingiu receber ligação?|Só estou olhando|1
Quem já viu o episódio antes do combinado e fingiu surpresa?|Traição de episódio|2
Quem já provou ração por curiosidade?|Nem é tão ruim|2
Quem já beijou alguém da família de um ex?|Tudo em família|3
Quem já decorou a rotina da paquera para esbarrar sem querer?|Que coincidência!|3
Quem já fingiu frio só para ganhar um abraço?|Frio de mentira|3`],
['fam', 'Família', '#3fc48f', 'bear', `Quem é a pessoa preferida da avó?|Xodó da vovó|1
Quem herdou a mania mais engraçada dos pais?|Puxou à família|1
Quem conhece todos os primos até o quinto grau?|Árvore genealógica|1
Quem seria o tio do churrasco?|Quem quer coração?|1
Quem ainda liga para a mãe antes de decidir qualquer coisa?|Mãe, uma dúvida|1
Quem foi a criança que mais aprontou?|Peste de carteirinha|1
Quem tem as melhores histórias de infância?|Na minha rua…|1
Quem sabe a receita da família e não conta?|Receita trancada|1
Quem leva comida da casa dos pais para a semana toda?|Marmita da mamãe|1
Quem seria a melhor companhia para as crianças?|Recreação infantil|1
Quem se senta na mesa das crianças por vontade própria?|Mesa das crianças|1
Quem repete as frases que jurou nunca dizer?|Falei igual à minha mãe|1
Quem jogava com o controle desligado e nem sabia?|Controle sem pilha|1
Quem ainda dorme com um bicho de pelúcia?|Pelúcia de estimação|1
Quem colocava a culpa nos irmãos?|Não fui eu, foi ele|2
Quem foge da louça depois do almoço de domingo?|Fuga do domingo|2
Quem manda corrente de bom dia no grupo da família?|Bom dia com flores|2
Quem discute com criança e perde?|Cinco anos venceu|2
Quem esconderia o controle da TV dos parentes?|O controle sumiu|2
Quem os pais dos amigos adotariam na hora?|Filhote adotivo|2
Quem dá ao sobrinho o brinquedo mais barulhento?|Com carinho, a corneta|2
Quem responde “e os namoradinhos?” com outra pergunta?|E o seu colesterol?|2
Quem levaria bronca da mãe ainda hoje?|Nome completo e bronca|2
Quem inventa compromisso para sair cedo do almoço?|Tenho uma coisa às três|2
Quem já fugiu pela janela para ir a uma festa?|Janela dos fundos|3
Quem tem um segredo que a mãe não pode saber?|Mãe, não leia|3
Quem apresentaria um namoro novo a cada Natal?|Edição deste ano|3
Quem brigaria pela herança de uma panela?|A panela é minha|3
Quem guarda todos os desenhos de infância?|Galeria da infância|1
Quem ensinaria palavrão para o papagaio da avó?|Aula de papagaio|2
Quem aparece em todas as fotos antigas de olho fechado?|Olhos fechados desde 95|1
Quem ainda deita no colo da avó para ganhar cafuné?|Colo garantido|1
Quem tem o apelido de infância mais vergonhoso?|Apelido proibido|2
Quem teria medo de apresentar esta turma aos pais?|Se comportem, por favor|2
Quem contaria tudo para a mãe de alguém daqui?|Oi, tia, sabia que…|3
Quem já levou alguém escondido para casa dos pais?|Pelos fundos, sem barulho|4
Quem imita os próprios pais melhor do que ninguém?|Cópia dos pais|1
Quem tem os parentes mais barulhentos?|Almoço em alto volume|1
Quem vai ao almoço de família só pela sobremesa?|Vim pelo pudim|1
Quem vivia na sala da direção da escola?|Cadeira cativa|2
Quem conta à família só a parte comportada da vida?|Versão para a família|2
Quem chamaria a mãe para resolver uma briga de adulto?|Vou contar para a mãe|2`],
['jeito', 'Jeito de ser', '#a5c93b', 'smile', `Quem fala pouco e solta a melhor frase da noite?|Poucas e boas|1
Quem percebe tudo e só comenta em casa?|Olho de coruja|1
Quem precisa de um dia sozinho depois de cada festa?|Recarregando|1
Quem mantém a calma quando todo mundo surta?|Calma, gente|1
Quem pensa dez vezes antes de mandar uma mensagem?|Rascunho eterno|1
Quem pergunta como você está e espera a resposta?|Escuta de verdade|1
Quem lê as regras do jogo antes de começar?|Manual na mão|1
Quem chega dez minutos antes e espera no carro?|Pontualidade total|1
Quem troca qualquer festa por sofá e cobertor?|Sofá, meu amor|1
Quem faz a melhor piada sem mudar de expressão?|Humor seco|1
Quem desconfia de qualquer promoção boa demais?|Tem pegadinha aí|1
Quem lembra até da roupa que você usou há cinco anos?|Memória de elefante|1
Quem pede licença até para a porta automática?|Educação de sobra|1
Quem vê o lado bom até de pneu furado?|Copo meio cheio|1
Quem tem um plano B, um plano C e um plano D?|Alfabeto de planos|1
Quem levanta cedo no domingo por vontade própria?|Galo da turma|1
Quem fica sem jeito com qualquer elogio?|Para com isso|1
Quem finge que não liga e se importa mais que todos?|Coração disfarçado|2
Quem defende o contrário só pelo gosto do debate?|Do contra|2
Quem responde tudo com “depende”?|Depende de quê?|2
Quem julga em silêncio só com a sobrancelha?|Sobrancelha falante|2
Quem muda de opinião três vezes na mesma conversa?|Depende do minuto|2
Quem não pede ajuda nem com o sofá nas costas?|Eu me viro|2
Quem leva toda brincadeira ao pé da letra?|Era brincadeira|2
Quem erra o caminho e morre dizendo que está certo?|Teimosia de carteirinha|2
Quem comemora quando o rolê é cancelado?|Oba, cancelaram!|2
Quem assusta no começo e depois vira a melhor amizade?|Só na casca|2
Quem parece a pessoa mais comportada e é quem mais apronta?|Cara de anjo|3
Quem fala pouco porque sabe demais?|Arquivo lacrado|3
Quem esconde um lado que ninguém desta mesa conhece?|Vida dupla|3
Quem só explode uma vez por ano, mas assusta todo mundo?|Vulcão adormecido|3
Quem ficaria em silêncio numa briga e venceria com uma frase?|Uma frase e tchau|1
Quem ouve a fofoca toda sem piscar e não passa adiante?|A fofoca morre aqui|1
Quem explica a mesma coisa dez vezes sem perder a paciência?|Paciência infinita|1
Quem pede desculpa para a cadeira em que esbarrou?|Perdão, cadeira|1
Quem finge atender o celular para fugir de conversa fiada?|Ligação importante|2
Quem planeja a vingança perfeita e desiste por preguiça?|Vingança adiada|2
Quem mostra calma por fora e pega fogo por dentro?|Incêndio controlado|2
Quem solta a bomba na conversa e vai buscar água?|Só vim pegar água|2
Quem ganharia um debate defendendo que a Lua é de queijo?|Advocacia do absurdo|2
Quem sabe exatamente o que falar para tirar cada um do sério?|Sabe onde apertar|3
Quem usaria a fama de gente boa para sair impune?|Acima de suspeita|3
Quem ri por dentro quando a mesa começa a brigar?|Eu só observo|3
Quem conhece o ponto fraco de cada pessoa daqui?|Dossiê completo|3
Quem fica sem palavras quando a paquera chega perto?|Fala travada|3
Quem organiza até a própria vida amorosa em etapas?|Cronograma do amor|3`],
['paixao', 'Talentos e paixões', '#ee70c8', 'trophy', `Quem sabe a escalação do time de vinte anos atrás?|Comentarista de mesa|1
Quem grita com o juiz pela televisão?|Cartão para o juiz|1
Quem joga videogame até o dia clarear?|Só mais uma fase|1
Quem lê três livros ao mesmo tempo?|Estante ambulante|1
Quem desenha no guardanapo enquanto conversa?|Arte de guardanapo|1
Quem treina até debaixo de chuva?|Nem chuva segura|1
Quem batuca em qualquer mesa?|Bateria sem bateria|1
Quem responde antes do participante no programa de perguntas?|Enciclopédia viva|1
Quem trata o bicho de estimação como filho?|Família de quatro patas|1
Quem pararia o carro para fazer carinho num cachorro?|Ímã de cachorro|1
Quem faz reviver até planta seca?|Dedo verde|1
Quem ouve uma banda que só mais três pessoas conhecem?|Antes da fama|1
Quem tem a roupa certa para cada ocasião?|Sempre no estilo|1
Quem aprenderia crochê, xadrez e surfe no mesmo mês?|Passatempo da semana|1
Quem descobre o assassino na metade do filme?|Caso encerrado|1
Quem canta bem de verdade e esconde o jogo?|Voz escondida|1
Quem vira outra pessoa quando o time joga?|Sangue de torcida|2
Quem explica o filme inteiro para quem só queria assistir?|Aula de cinema|2
Quem ganha no baralho e ninguém percebe o blefe?|Cara de blefe|2
Quem dirige como se estivesse numa corrida?|Largada autorizada|2
Quem se acha craque por causa de um gol de 2009?|Craque de um gol só|2
Quem filosofa sobre a vida na beira da churrasqueira?|Filosofia na brasa|2
Quem fala do treino mais do que treina?|Atleta de conversa|2
Quem joga só para se divertir, desde que ganhe?|Só vale ganhar|2
Quem reclama do filme porque leu o livro?|O livro é melhor|2
Quem terminaria um namoro por causa do time?|Amor à camisa|3
Quem vai à academia mais para paquerar do que para treinar?|Série de olhares|3
Quem deixaria o par falando sozinho no meio da partida online?|Não dá para pausar|3
Quem trocaria o rolê por uma maratona de série?|Temporada completa|1
Quem faz a melhor playlist de viagem, festa e faxina?|Trilha da vida|1
Quem ensina um jogo novo com toda a paciência?|Aprende comigo|1
Quem coleciona algo e sabe a história de cada peça?|Visita guiada|1
Quem viraria o jogo no último segundo?|Gol nos acréscimos|1
Quem gastaria o aluguel num ingresso de show?|Pista premium|2
Quem viraria o tabuleiro ao perder uma partida?|Tabuleiro voador|2
Quem mandaria o melhor amigo comprar quatro cartas sem dó?|Compra quatro|2
Quem joga a pelada de domingo como se fosse final de Copa?|Final de Copa|2
Quem sairia para comprar pão e voltaria com um gato?|O pão ficou para depois|2
Quem cantaria para a paquera sem ninguém ter pedido?|Serenata surpresa|3
Quem já fingiu gostar de um esporte para impressionar alguém?|Torcida de ocasião|3
Quem apostaria a dignidade numa partida de sinuca?|Tudo na caçapa|3
Quem já fez uma música ou um poema para alguém e escondeu?|Obra não publicada|3`],
['mao', 'Mão na massa', '#d39a62', 'tool', `Quem conserta qualquer coisa com fita adesiva?|Fita resolve|1
Quem tem a ferramenta certa no porta-malas?|Oficina ambulante|1
Quem passa o sábado ajudando na mudança dos outros?|Força na mudança|1
Quem lê o contrato até a última linha?|Letras miúdas|1
Quem guarda dinheiro todo mês sem falhar?|Cofrinho cheio|1
Quem sabe onde está cada documento da casa?|Pasta em ordem|1
Quem vai jantar na casa dos outros e lava a louça?|Visita nota dez|1
Quem resolveria um vazamento às duas da manhã?|Plantão da casa|1
Quem sempre tem guarda-chuva, carregador e um lanche?|Bolsa sem fundo|1
Quem deixa todo mundo em casa antes de ir embora?|Carona oficial|1
Quem sabe dobrar lençol de elástico?|Dobra perfeita|1
Quem escolhe o restaurante quando ninguém se decide?|Voto de Minerva|1
Quem assumiria o comando se a luz acabasse agora?|Lanterna da turma|1
Quem diz “deixa que eu faço” e faz mesmo?|Deixa comigo|1
Quem cuida dos filhos dos outros como se fossem seus?|Colo para todos|1
Quem mostra foto dos filhos, sobrinhos ou bichos em dois minutos?|Álbum na mão|1
Quem dividiria o último pedaço sem ninguém pedir?|Metade é sua|1
Quem monta móvel sem olhar o manual?|Sobrou parafuso|2
Quem limpa a casa antes do dia da faxina?|Faxina da faxina|2
Quem troca uma lâmpada e dá aula sobre o assunto?|Aula grátis|2
Quem refaz o que o outro fez porque faz melhor?|Dá licença, eu faço|2
Quem põe os convidados para trabalhar na própria festa?|Gerente da festa|2
Quem cobra a vaquinha com planilha e prazo?|Cobrança amiga|2
Quem conserta uma coisa e quebra outras duas?|Quase consertei|2
Quem manda a turma levar o casaco?|Leva o casaco|2
Quem faz a lista de compras na ordem dos corredores?|Corredor por corredor|2
Quem manda em casa e deixa o par achar que é o contrário?|Você decide, amor|3
Quem se enche de trabalho para não pensar na paquera?|Sem vaga na agenda|3
Quem já consertou algo quebrado só para impressionar alguém?|Conserto com intenção|3
Quem carrega todas as sacolas numa viagem só?|Uma viagem só|1
Quem salvaria a festa se a comida queimasse?|Plano de resgate|1
Quem já foi buscar alguém no meio da madrugada sem reclamar?|Resgate na madrugada|1
Quem guarda parafuso, elástico e sacola porque um dia usa?|Estoque eterno|1
Quem acalmaria um bebê, um cachorro e um bêbado ao mesmo tempo?|Domínio total|1
Quem usaria uma faca de cozinha como chave de fenda?|Faca multiuso|2
Quem consertaria o chuveiro e deixaria o prédio sem luz?|Apagão geral|2
Quem seguiria um tutorial e terminaria com três peças sobrando?|Era para sobrar?|2
Quem invadiria um castelo com planilha e pausa para o café?|Invasão com cronograma|2
Quem daria tarefa até para o convidado de honra?|Todo mundo ajuda|2
Quem resolve o problema dos outros para fugir dos próprios?|E o seu, quando?|3
Quem limparia a cena da bagunça antes de alguém perguntar?|Não vi nada aqui|3
Quem ajuda na mudança só porque a paquera vai estar lá?|Frete do amor|3
Quem ofereceria carona para o lado oposto só pela companhia?|É caminho, sim|3`],
['pcara', 'Pela cara', '#f5a3c7', 'mask', `Quem tem cara de que já foi expulso da sala de aula?|Direto para a diretoria|1
Quem seria o vilão da novela?|Vilania das nove|1
Quem seria a pessoa boazinha da novela?|Sofre até o último bloco|1
Quem tem cara de que acorda de bom humor?|Bom dia, flor do dia|1
Quem tem cara de que já perdeu um voo?|Portão encerrado|1
Quem tem cara de que lê o manual antes de ligar o aparelho?|Página um do manual|1
Quem tem cara de que chora em casamento?|Lenço na mão|1
Quem tem cara de que dança muito bem?|Passo ensaiado|1
Quem tem cara de que cozinha bem?|Tempero no olhar|1
Quem tem cara de que queima até miojo?|Chamem os bombeiros|1
Quem parece que dá os melhores conselhos?|Sofá de terapia|1
Quem parece que tem a risada mais contagiante?|Riso que pega|1
Quem parece ter dormido menos esta noite?|Movido a café|1
Quem tem cara de que já ganhou uma medalha na escola?|Orgulho da professora|1
Quem tem cara de que sentava no fundo da sala?|Turma do fundão|1
Quem tem cara de que emprestava a lição de casa?|Pode copiar, mas muda|1
Quem tem cara de que toca algum instrumento?|Banda de garagem|1
Quem tem cara de que fala com todo bicho que encontra na rua?|Oi, neném|1
Quem tem cara de que já caiu da bicicleta tentando se exibir?|Olha, sem as mãos|1
Quem seria a primeira pessoa a fazer amizade no elevador?|Papo de elevador|1
Quem seria o guia turístico mais animado?|Por aqui, pessoal|1
Quem seria detetive num filme de mistério?|O caso está encerrado|1
Quem daria um bom apresentador de programa de auditório?|Aplausos, plateia|1
Quem seria a primeira pessoa a sumir num filme de terror?|Que barulho foi esse?|1
Quem sobreviveria até o fim do filme de terror?|Cena depois dos créditos|1
Quem você escolheria primeiro para o seu time sem saber nada?|Primeira escolha|1
Quem você chamaria para ajudar a abrir um pote?|Força-tarefa do pote|1
Quem tem cara de que guarda segredo muito bem?|Boca de túmulo|1
Quem tem cara de que já inventou uma palavra e usa até hoje?|Dicionário próprio|1
Quem parece ter o nome mais difícil de esquecer?|Nome de artista|1
Quem tem cara de que passa sinal amarelo e comemora?|Foi no amarelo|2
Quem tem cara de que já foi ao shopping e esqueceu onde parou?|Piso G3 ou G4?|2
Quem tem cara de que finge entender de vinho?|Notas de madeira|2
Quem tem cara de que discute com o juiz pela televisão?|Foi pênalti|2
Quem tem cara de que já riu num velório?|Riso de nervoso|2
Quem tem cara de que já mentiu no currículo?|Inglês fluente|2
Quem tem cara de que fura fila e diz que só ia perguntar?|É só uma informação|2
Quem tem cara de que cobra até dois reais no Pix?|Segue a minha chave|2
Quem tem cara de que manda figurinha em assunto sério?|Figurinha fora de hora|2
Quem parece anjo, mas aprontou muito na escola?|Auréola emprestada|2
Quem tem cara de que discute nos comentários até de madrugada?|Mais um comentário só|2
Quem venderia areia no deserto?|Leve três, pague dois|2
Quem seria o cérebro de um assalto de filme?|O plano é perfeito|2
Quem estragaria o assalto do filme esquecendo a chave do carro?|Cadê a chave do carro?|2
Quem seria uma pessoa famosa viajando com nome falso?|Óculos escuros à noite|2
Quem tem cara de que já teve uma fase de que se arrepende?|Apaguem aquelas fotos|2
Quem tem cara de que já imitou alguém e a pessoa estava atrás?|Está atrás de mim, né?|2
Quem tem cara de que ronca e nega?|Era o vizinho|2
Quem daria o pior espião do mundo?|Agente nada secreto|2
Quem parece que vai dar mais trabalho até o fim da noite?|A noite promete|2
Quem tem cara de que ainda usa o nome do ex como senha?|Troca essa senha|2
Quem tem cara de que beija no primeiro encontro?|Sem período de teste|3
Quem tem cara de que já partiu mais corações?|Rastro de corações|3
Quem tem cara de que já namorou escondido?|Encontro clandestino|3
Quem parece tímido, mas paquera melhor que todo mundo?|Timidez estratégica|3
Quem tem cara de que já mandou mensagem de amor para a pessoa errada?|Destinatário errado|3
Quem tem cara de que some depois do terceiro encontro?|Visto pela última vez|3
Quem tem cara de que se apaixona antes da sobremesa?|Amor de entrada|3
Quem tem cara de que já beijou alguém sem saber o nome?|E você se chama…|3
Quem tem cara de que tem um contatinho em cada cidade?|Contatinho estadual|3
Quem tem o olhar mais perigoso desta mesa?|Olhar 43|3`],
['nhora', 'Na hora', '#7fd6a8', 'clock', `Quem riu mais até agora?|Riso frouxo|1
Quem está mais arrumado hoje?|Traje de gala|1
Quem está com a roupa mais confortável?|Conforto em primeiro lugar|1
Quem está com a roupa mais colorida?|Paleta completa|1
Quem está com o calçado mais estiloso?|Pé na moda|1
Quem está usando mais acessórios?|Vitrine ambulante|1
Quem chegou com mais animação hoje?|Chegou chegando|1
Quem falou menos até agora?|Só observando|1
Quem falou mais até agora?|Com a palavra|1
Quem sentou no melhor lugar?|Camarote|1
Quem está com a melhor postura neste momento?|Coluna de balé|1
Quem está mais largado na cadeira?|Modo sofá|1
Quem parece com mais fome agora?|Cadê a comida?|1
Quem está com mais cara de sono agora?|Bateria em 2%|1
Quem leu esta pergunta mais rápido?|Li e já votei|1
Quem demorou mais para entender este jogo?|Explica de novo?|1
Quem sorriu primeiro nesta rodada?|Sorriso fácil|1
Quem está com o celular mais perto de descarregar?|Últimos 3%|1
Quem tem a voz mais marcante daqui?|Voz de rádio|1
Quem tem a risada mais diferente daqui?|Risada registrada|1
Quem você gostaria de conhecer melhor depois deste jogo?|Puxa uma cadeira|1
Quem parece mais à vontade aqui?|Já é de casa|1
Quem já aprendeu o nome de todo mundo daqui?|Lista de chamada|1
Quem ainda não sabe o nome de alguém daqui?|Como é mesmo seu nome?|1
Quem fez a melhor piada até agora?|Humor da noite|1
Quem faria a melhor careta agora?|Careta profissional|1
Quem ganharia agora um concurso de ficar sem piscar?|Olho seco|1
Quem ganharia agora um concurso de ficar sem rir?|Nem um músculo|1
Quem está mais concentrado neste jogo?|Foco total|1
Quem está querendo ganhar mais do que todo mundo?|Sangue nos olhos|1
Quem olhou mais para o celular até agora?|De olho na telinha|2
Quem está rindo agora para disfarçar o nervosismo?|Riso de disfarce|2
Quem está torcendo para não sair nesta foto?|Foto não, por favor|2
Quem já está pensando na desculpa para ir embora cedo?|Amanhã acordo cedo|2
Quem fez a melhor cara quando esta pergunta apareceu?|Reação da noite|2
Quem está votando sem ler as perguntas?|Votei e nem li|2
Quem vai reclamar do resultado desta votação?|Quero recontagem|2
Quem está olhando em volta sem saber em quem votar?|Voto indeciso|2
Quem está de olho no voto de quem está ao lado?|Cola na votação|2
Quem interrompeu mais gente até agora?|Rapidinho, só um detalhe|2
Quem vai sair daqui com mais histórias para contar?|Amanhã eu conto|2
Quem levou este jogo a sério demais?|Final de campeonato|2
Quem está guardando a melhor história da noite?|Conta logo|2
Quem finge calma, mas está competindo com todo mundo?|O importante é ganhar|2
Quem está precisando de um elogio agora?|Aceita elogios|2
Quem caprichou mais no perfume hoje?|Chega antes da pessoa|2
Quem está jogando mais charme hoje?|Charme ligado|3
Quem já trocou olhares com alguém daqui hoje?|Olhou, disfarçou|3
Quem caprichou no visual pensando em alguém daqui?|Produção com destino|3
Quem ficou com vergonha só de ler as picantes?|Rosto pegando fogo|3
Quem vai sair daqui com um número novo no celular?|Contato salvo|3
Quem faria a melhor cantada agora, sem ensaiar?|Cantada de improviso|3`]
];

/* Temas que só saem com pimenta: [id, nome, cor, ícone, perguntas, nível]. Nunca entram no sorteio comum, então quem pede pimenta recebe algo que a mesa
   não veria de outro jeito. Cada linha: pergunta|título. A última lista é a da carta 18+ (junto com as de nível 4 dos temas comuns). */
window.CA_HOT = [
['ex', 'Ex e recaída', '#ff6b8a', 'ghost', `Quem voltaria para o ex hoje se ele mandasse “oi, saudade”?|Só uma recaidinha
Quem ainda sabe o número do ex de cor?|Discagem automática
Quem ainda olha o perfil do ex toda semana?|Visita guiada ao passado
Quem iria ao casamento do ex só para aparecer?|Presença confirmada
Quem ficaria com o ex e contaria para a turma um mês depois?|Eu ia contar
Quem chama de “amizade” o que todo mundo sabe que é recaída?|Somos só amigos
Quem teria mais ex reunidos na mesma festa?|Convenção de ex
Quem ainda guarda presente de ex e diz que é útil?|É só um moletom
Quem já chorou por ex ouvindo música triste no banho?|Clipe no banheiro
Quem fala do ex até quando ninguém perguntou?|Assunto preferido
Quem terminaria e pediria para voltar no mesmo dia?|Término relâmpago
Quem daria mais trabalho como ex?|Ex do ano
Quem faria as pazes com o ex só por ciúme do novo par dele?|Agora eu quero
Quem tem o ex que a turma mais detestou?|Ex sem defensores
Quem deve um pedido de desculpas a um ex?|Conversa atrasada
Quem convidaria o ex para esta mesa só para ver o clima?|Convite perigoso
Quem ainda usa a senha do streaming do ex?|Perfil emprestado
Quem compara todo mundo com o mesmo ex?|Régua de ex
Quem já foi “buscar as coisas” no ex e só voltou no outro dia?|Fui buscar um casaco
Quem terminaria o namoro atual se o ex certo ligasse hoje?|Linha direta
Quem ainda tem foto comprometedora de ex guardada?|Arquivo do passado
Quem postaria o par novo só para o ex ver?|Vitrine de namoro
Quem já levou o par novo ao mesmo lugar romântico do ex?|Roteiro reciclado
Quem trata o ex melhor agora do que durante o namoro?|Tarde demais
Quem jura que superou e muda de cara ao ouvir o nome do ex?|Superou nada
Quem tem um ex que ainda acha que tem chance?|Esperança alheia
Quem mais mentiu sobre o motivo do último término?|Versão oficial
Quem terminou por orgulho e se arrependeu no mesmo dia?|Orgulho caro
Quem ficaria com o ex se os dois viajassem para o mesmo lugar?|Coincidência nenhuma
Quem ainda responde ao ex com “kkk” e segundas intenções?|Kkk perigoso
Quem tem um ex que até hoje espalha fofoca do namoro?|Fama espalhada
Quem superou o ex com academia, terapia e zero recaída?|Volta por cima
Quem casaria de novo com o mesmo par sem pensar?|Bis garantido
Quem está há tanto tempo sem ninguém que esqueceu como paquera?|Fora de forma
Quem ainda passa na rua do ex “porque é caminho”?|Rota sentimental
Quem comemoraria o término do ex com uma festa?|Open bar do término
Quem descobriria pelo ex que ainda é assunto?|Assunto recorrente
Quem ligaria para o ex só para pedir uma receita?|Receita de saudade`, 3],
['beijo', 'Beijo na boca', '#ff4f6d', 'heart', `Quem desta mesa parece beijar melhor?|Beijo cinco estrelas
Quem beijaria mais gente daqui se ninguém ficasse sabendo?|Beijo secreto
Quem já beijou alguém que está nesta sala?|A sala inteira sabe
Quem beijaria primeiro e perguntaria o nome depois?|Prazer, quem é?
Quem já beijou mais de três pessoas na mesma noite?|Noite produtiva
Quem beijaria alguém daqui numa aposta de dez reais?|Barato demais
Quem seria o melhor beijo e o pior namoro?|Só de vez em quando
Quem faz mais charme antes do primeiro beijo?|Quase, quase
Quem beijaria a pessoa errada no escuro?|Foi o escuro
Quem já deu um beijo só para provocar alguém?|Beijo com plateia
Quem daria o beijo mais demorado da virada?|Dez, nove, oito, já
Quem ficaria sem graça se beijasse alguém daqui?|Bochecha vermelha
Quem beija de olho aberto?|Vigilância no beijo
Quem desta mesa mais precisa de um beijo hoje?|Caso urgente
Quem já beijou alguém comprometido?|Eu não sabia, juro
Quem pararia um beijo no meio para dar uma opinião?|Pausa técnica
Quem já treinou beijo no espelho ou na mão?|Treino sério
Quem daria um beijo só para acabar com uma discussão?|Assunto encerrado
Quem já ficou com duas pessoas da mesma família?|Almoço constrangedor
Quem daqui daria o beijo mais difícil de esquecer?|Beijo com sequela
Quem deixaria marca no pescoço de propósito?|Assinatura no pescoço
Quem beija bem e faz questão de avisar?|Modéstia à parte
Quem escolheria alguém desta mesa para um beijo de novela?|Beijo de último capítulo
Quem parece a calma em pessoa, mas beija feito um furacão?|Furacão silencioso
Quem passa a noite ensaiando o beijo e vai para casa sem ele?|Ficou no ensaio
Quem desta mesa tem mais cara de quem beija mal?|Precisa de treino
Quem é a pessoa mais desejada desta mesa?|Fila de espera
Quem beijaria a pessoa à sua direita sem pensar duas vezes?|Olha para o lado
Quem já beijou alguém e fingiu que nunca aconteceu?|Beijo? Que beijo?
Quem daria um beijo em segredo e se entregaria na cara?|Boca de culpa
Quem mais se arrepende de um beijo que não deu?|Faltou coragem
Quem tem mais vergonha de beijar na frente dos outros?|Beijo só em casa
Quem namora há anos e ainda beija como no começo?|Lua de mel sem fim
Quem analisaria o beijo como comentarista de futebol?|Replay do beijo
Quem interromperia um beijo para rir?|Crise de riso
Quem daria um beijo no rosto mirando outro lugar?|Erro de mira
Quem beijaria alguém só para provar que beija bem?|Demonstração grátis
Quem já ganhou uma discussão com um beijo?|Argumento final`, 3],
['treta', 'Treta na mesa', '#ff8a2b', 'bolt', `Quem fala mal da turma no caminho de volta?|Relatório do carro
Quem irrita a mesa inteira e nem percebe?|Sem noção oficial
Quem a mesa tiraria do grupo por uma semana?|Suspensão merecida
Quem começaria uma briga e sairia como vítima?|Eu não fiz nada
Quem guarda mágoa de alguém daqui e finge que já passou?|Passou nada
Quem critica todo mundo pelas costas e se cala na frente?|Valentia de grupo
Quem daria o pior conselho com a maior certeza?|Pode ir, é seguro
Quem some da turma toda vez que começa a namorar?|Volto quando terminar
Quem dá razão aos dois lados da mesma briga?|Você também tem razão
Quem dá mais indireta em vez de falar na cara?|Quem leu, entendeu
Quem aqui tem mais dívida de favor com a turma?|Fico te devendo
Quem se acha a pessoa mais certa desta mesa?|A razão em pessoa
Quem brigaria por causa deste jogo?|Isso é perseguição
Quem convida por educação e torce para a pessoa não ir?|Que pena, hein
Quem tem um print que acabaria com uma amizade daqui?|Arquivo bomba
Quem sabe quem falou mal de quem nesta mesa?|Dossiê da mesa
Quem desta mesa dá mais vontade de silenciar?|Modo silencioso
Quem já ficou de mal com metade desta turma?|Rodízio de brigas
Quem a turma só atura por causa de outra pessoa?|Veio no pacote
Quem seria o primeiro nome cortado da próxima viagem?|Fora da lista
Quem já torceu para o namoro de alguém daqui acabar?|Torcida organizada
Quem ficou insuportável depois que começou a namorar?|Saudade da fase solteira
Quem avisa “sem querer ofender” e ofende todo mundo?|Sem querer ofender
Quem se cala na discussão e conta tudo para o par em casa?|Relatório completo
Quem sorri para alguém daqui e depois revira os olhos?|Sorriso de fachada
Quem finge gostar de todo mundo e acha que ninguém percebe?|Todo mundo sabe
Quem posa de exemplo e tem o rabo preso?|Auréola torta
Quem jogaria alguém daqui na fogueira para se salvar?|Foi aquela pessoa ali
Quem fala de todo mundo, mas não aceita uma crítica?|Só vale para os outros
Quem ficaria do lado errado da briga só pela fofoca?|Agente infiltrado
Quem seria o assunto se saísse da mesa agora?|Não levante agora
Quem fica fora de toda briga e sabe de quem é a culpa?|Só vi, não falei
Quem carrega esta turma nas costas e um dia vai jogar na cara?|A conta vai chegar
Quem corrige todo mundo e odeia quando corrigem de volta?|Só aceito elogio
Quem colocaria lenha na briga e iria buscar pipoca?|Lenha e pipoca
Quem lembra uma briga de cinco anos atrás com data e hora?|Ata da briga
Quem daria nota baixa para esta turma na internet?|Uma estrela
Quem pediria desculpas e começaria outra briga na mesma frase?|Desculpa, mas…`, 3],
['abre', 'Abre o jogo', '#b978ff', 'key', `Quem está gostando de alguém e escondendo da turma?|Ninguém pode saber
Quem mentiu hoje para alguém desta mesa?|Mentira fresquinha
Quem tem um segredo que mudaria o clima desta noite?|Melhor nem perguntar
Quem já contou vantagem de algo que não aconteceu?|História melhorada
Quem está saindo com alguém e não contou?|Tem gente nova aí
Quem já fez algo que jurou nunca fazer?|Paguei a língua
Quem inventou uma desculpa para chegar mais tarde hoje?|Foi o trânsito
Quem já se arrependeu de ficar com alguém no dia seguinte?|Sol, que susto
Quem tem mais histórias que começam com “jura que não conta”?|Jura que não conta
Quem já deu em cima de alguém só para ganhar bebida de graça?|Charme com interesse
Quem já fugiu sem se despedir depois de uma noite?|Fui comprar pão
Quem já se apaixonou pela pessoa mais improvável?|Nem eu entendi
Quem já usou o nome de alguém daqui numa mentira?|Você confirma, tá?
Quem está mentindo neste jogo desde a primeira pergunta?|Juro que é verdade
Quem mudaria de cidade se o diário vazasse?|Diário explosivo
Quem gosta mais de alguém daqui do que demonstra?|Gosto, mas disfarço
Quem já combinou uma mentira com alguém desta mesa?|Versão combinada
Quem já quis ir embora hoje e não falou nada?|Quase de saída
Quem já disse “com essa pessoa, nunca” e ficou?|Paguei com juros
Quem levou um fora e contou que foi quem deu?|Fora de quem?
Quem ficaria com alguém daqui se tivesse certeza do sim?|Só falta coragem
Quem já fingiu não conhecer alguém com quem ficou?|Nunca vi na vida
Quem já foi o segredo de alguém?|Segredo ambulante
Quem ouviu as confissões da mesa toda e nunca contou uma?|Confessionário
Quem tem a vida amorosa mais agitada do que a turma imagina?|Agenda secreta
Quem já desejou alguém que não podia nem pensar em desejar?|Desejo proibido
Quem conta metade da história e deixa a pior parte de fora?|Falta um detalhe
Quem já teve uma recaída que a turma nem imagina?|Capítulo escondido
Quem está torcendo para a próxima pergunta não ser sobre si?|Suando frio
Quem já escolheu tão mal que a turma comenta até hoje?|Escolha histórica
Quem tem um nome que não pode ser dito nesta mesa?|Nome proibido
Quem tem coração romântico e disfarça com piada?|Romance disfarçado
Quem está feliz sem namorar e cansou de explicar isso?|Só e bem
Quem já desistiu de alguém porque teve vergonha de falar?|Amor não declarado
Quem já teve um amor platônico que durou mais de um ano?|Amor em silêncio
Quem já disse que estava bem e chorou no banheiro da festa?|Maquiagem retocada
Quem já deixou alguém esperando por medo de gostar demais?|Medo de gostar
Quem ficou nervoso agora achando que era a próxima foto?|Consciência pesada`, 3],
['flagra', 'Pego no flagra', '#ffc233', 'camera', `Quem seria pego saindo escondido da casa de alguém?|Sapato na mão
Quem já foi pego mentindo com a prova na mão?|Isso não é meu
Quem seria flagrado com alguém que ninguém esperava?|Casal surpresa
Quem já se escondeu para não encontrar um ficante?|Atrás do cardápio
Quem apareceria aos beijos no fundo da foto dos outros?|Olha quem está ali
Quem já mandou para o grupo o que era só para uma pessoa?|Apaga, apaga, apaga
Quem seria pego dando em cima de duas pessoas na mesma festa?|Agenda dupla
Quem disse que ia dormir e apareceu no story de alguém?|Boa noite, gente
Quem disfarça pior quando é pego olhando para alguém?|Estava vendo a parede
Quem já foi pego beijando alguém no lugar errado?|Corredor movimentado
Quem voltaria com marca de batom e juraria que não foi nada?|Prova na gola
Quem já disse que estava em casa e deu de cara com a pessoa na rua?|Que coincidência, né?
Quem inventaria a pior desculpa ao ser pego?|Não é o que parece
Quem já entrou numa festa sem convite por uma paquera?|Conheço a dona da casa
Quem seria desmascarado pela localização do celular?|O mapa entregou
Quem seria pego ensaiando uma cantada no espelho?|Ensaio da cantada
Quem já teve que se esconder no armário ou no banheiro?|Silêncio no armário
Quem seria pego vendo as fotos antigas da paquera?|Lá em 2014
Quem já se vestiu correndo porque chegou alguém?|Botão na casa errada
Quem já foi pego de toalha por quem não devia?|Toalha curta
Quem já ligou sem querer para a pessoa de quem estava falando mal?|Ligação acidental
Quem já saiu pelos fundos para fugir dos pais de alguém?|Saída de emergência
Quem seria pego no provador da loja com companhia?|Provador para dois
Quem apagaria as provas e esqueceria a mais óbvia?|Crime imperfeito
Quem seria pego aos beijos na cozinha durante a festa?|Receita a dois
Quem seria pego trocando olhares nesta mesa agora?|Troca de olhares
Quem já mandou a turma mentir para encobrir uma ficada?|Álibi coletivo
Quem já voltou para casa com a roupa de outra pessoa?|Essa camisa não é sua
Quem seria traído pelo próprio sorriso num interrogatório?|Riso culpado
Quem já inventou hora extra para encontrar alguém?|Reunião até tarde
Quem já saiu na ponta do pé com o sapato na mão?|Ponta do pé
Quem usaria o cachorro como desculpa para encontrar alguém?|Passeio suspeito
Quem trancaria a porta para namorar escondido dos filhos?|Silêncio, crianças
Quem diria que ia treinar e estaria na casa de alguém?|Treino particular
Quem seria pego cheirando a camisa de alguém?|Amostra de perfume
Quem seria pego fingindo que já conhecia o porteiro?|Visita frequente
Quem já disfarçou um beijo fingindo procurar a chave?|Achou a chave?
Quem daria de cara com a sogra no corredor de madrugada?|Água às três da manhã`, 3],
['celu', 'Celular na mesa', '#38c6f0', 'phone', `Quem não deixaria ninguém desta mesa abrir a galeria?|Galeria blindada
Quem vira a tela para baixo quando chega mensagem?|Tela para baixo
Quem apagaria dez conversas antes de emprestar o celular?|Faxina de conversas
Quem tem contato salvo com nome falso?|Pizzaria do amor
Quem está paquerando por mensagem neste exato momento?|Digitando agora
Quem mandaria a mesma cantada para cinco pessoas?|Cantada em série
Quem tem mais gente bloqueada por motivo amoroso?|Lista de bloqueio
Quem já curtiu foto de alguém daqui às três da manhã?|Curtida da madrugada
Quem manda “chegou bem?” com segundas intenções?|Só para saber
Quem morreria de vergonha se lessem a última conversa em voz alta?|Leitura cancelada
Quem puxa conversa com paquera antiga quando bate a carência?|Oi, lembrei de você
Quem já criou um perfil falso para investigar alguém?|Detetive de plantão
Quem tem o áudio mais comprometedor guardado?|Guarda esse áudio
Quem posta indireta e diz que é só uma música?|É só a letra
Quem troca o nome do contato para “Não atender” depois do fim?|Contato rebatizado
Quem manda mensagem de madrugada e apaga de manhã?|Mensagem arrependida
Quem não entregaria o celular desbloqueado à pessoa do lado?|Só com advogado
Quem tem mais de uma paquera fixada no topo das conversas?|Fixados do coração
Quem tira trinta fotos ousadas para mandar uma só?|Sessão de fotos
Quem esconde story de alguém que está aqui?|Oculto para você
Quem manda a mesma foto matadora para toda paquera?|Foto de campanha
Quem já arrumou briga por curtir foto de biquíni ou sunga?|Curtida na praia
Quem relê conversa picante antiga para matar a saudade?|Vale a releitura
Quem sorri para a tela e diz que era só um meme?|Era só um meme
Quem escreve a declaração inteira no celular e nunca manda?|Não enviado
Quem perderia o namoro se atendesse o celular no viva-voz?|Tira do viva-voz
Quem tem uma conversa arquivada que ninguém pode descobrir?|Arquivo suspeito
Quem manda “sonhei com você” e nem dormiu?|Sonho acordado
Quem responde uma paquera enquanto conversa com outra?|Atendimento simultâneo
Quem tem uma foto que derrubaria a própria reputação?|Reputação em risco
Quem já deu match com alguém que conhecia e fingiu engano?|Foi sem querer, juro
Quem usa o videogame como desculpa para não responder o par?|Tô em partida
Quem pede opinião da turma antes de curtir uma foto?|Reunião da curtida
Quem demora uma semana para puxar assunto e manda “oi”?|Oi, sumi
Quem silencia a paquera para não parecer com pressa?|Pressa no silencioso
Quem escreve “oi, sumida” ou “oi, sumido” toda sexta à noite?|Sexta do sumiço
Quem grava um áudio sedutor e regrava dez vezes?|Décima tomada
Quem já mandou foto ousada e errou a conversa?|Foto na vitrine`, 3],
['ciume', 'Ciúme e traição', '#e0457b', 'flame', `Quem faria cena de ciúme e diria que está tudo ótimo?|Está tudo ótimo
Quem já revirou o celular do par e achou o que não queria?|Quem procura, acha
Quem descobriria uma traição em menos de uma hora?|Investigação relâmpago
Quem perdoaria uma traição e lembraria todo dia?|Perdoei, mas anotei
Quem sentiria ciúme até de amizade antiga?|E quem é essa pessoa?
Quem daria trabalho num namoro à distância?|Me liga por vídeo
Quem já ficou com duas pessoas que se conheciam?|Mundo pequeno
Quem flerta na frente do par e jura que é simpatia?|É meu jeito
Quem se vingaria de um chifre com mais criatividade?|Vingança premiada
Quem já descobriu tarde demais que a pessoa era comprometida?|Capítulo surpresa
Quem quebraria a regra de não ficar com ex de amizade?|A regra era clara
Quem pediria a alguém para dar em cima do próprio par, só de teste?|Era só um teste
Quem aqui não aguentaria um relacionamento aberto?|Fechado para balanço
Quem ficaria de olho em alguém comprometido?|Olhar não tira pedaço
Quem terminaria um namoro antes de ser terminado?|Eu terminei primeiro
Quem já ficou de mal por causa de uma curtida?|Curtida suspeita
Quem pede a localização do par em tempo real?|Onde você está?
Quem pergunta “quem é?” a cada mensagem que o par recebe?|Quem é? Quem é?
Quem já foi conferir de longe se o par estava onde disse?|Espionagem amadora
Quem faria amizade com o ex do par só para saber mais?|Fonte confiável
Quem daria corda para alguém só para o par sentir ciúme?|Ciúme encomendado
Quem acharia um fio de cabelo e abriria uma investigação?|Perícia completa
Quem mentiria para o par sobre quantas pessoas já beijou?|Número arredondado
Quem diz que não sente ciúme e já sabe o nome de todo mundo?|Ficha completa
Quem cala, observa e guarda a prova para a briga certa?|Prova arquivada
Quem perdoaria a traição, mas nunca a mentira mal contada?|Minta direito
Quem devolveria um chifre na mesma semana?|Troco em dobro
Quem já teve uma “amizade” que deixou o par sem dormir?|Só amizade, claro
Quem trairia no pensamento umas três vezes por dia?|Pensar não conta
Quem apagaria as mensagens e esqueceria a notificação?|Prova na tela
Quem seria a última pessoa a perceber o próprio chifre?|Todo mundo já sabia
Quem teria ciúme até do videogame, do time ou do trabalho?|Rivalidade com a tela
Quem sonha com outra pessoa e acorda com culpa?|Fidelidade total
Quem montaria uma planilha para provar uma traição?|Planilha do chifre
Quem decoraria a placa do carro da suspeita?|Placa anotada
Quem chegaria de surpresa só para ver a reação?|Surpresa com segunda via
Quem perguntaria “quem curtiu sua foto?” já sabendo a resposta?|Pergunta retórica
Quem diria “pode ir” querendo dizer “nem pense”?|Pode ir, vai`, 3],
['terc', 'Depois de beber', '#48cf8c', 'drop', `Quem fica atrás de beijo depois da terceira dose?|Carência destilada
Quem confessaria uma paixão antiga hoje se bebesse?|Declaração alcoólica
Quem já fez as pazes bebendo e esqueceu no dia seguinte?|Que pazes?
Quem bebe e dá em cima até do poste?|Oi, você vem sempre aqui?
Quem já acordou de ressaca com a camisa de outra pessoa?|Camisa misteriosa
Quem precisa de babá quando bebe?|Quem trouxe, cuida
Quem conta os podres da mesa quando bebe?|Boca livre
Quem tem a lista mais longa de “nunca mais eu bebo”?|Dessa vez é sério
Quem bebe e sobe para dançar em cima de qualquer coisa?|O palco é meu
Quem já bebeu e pediu alguém em casamento?|Aceita ou não?
Quem só toma coragem para paquerar depois de beber?|Coragem em dose dupla
Quem já terminou a noite chorando no meio-fio?|Meio-fio terapêutico
Quem some no meio da festa e volta com o telefone de alguém?|Colheita da noite
Quem acorda de ressaca pedindo desculpas sem lembrar por quê?|Desculpa por tudo
Quem tem a ressaca mais dramática da turma?|Adeus, mundo cruel
Quem não levanta mais da cadeira depois da terceira cerveja?|A cadeira me segura
Quem bebe e acha que fala outra língua?|Fluência de bar
Quem bebe e paga uma rodada para a mesa inteira?|Essa é por minha conta
Quem bebe e confessa com quem ficaria nesta mesa?|Soro da verdade
Quem bebe e começa a tirar a roupa?|Esquentou aqui, né?
Quem já acordou ao lado de alguém e tentou lembrar o nome?|Bom dia… você
Quem já mandou áudio na bebedeira e nunca teve coragem de ouvir?|Áudio lacrado
Quem bebe e beija a pessoa que jurou evitar a noite toda?|Plano por água abaixo
Quem fica sem beber só para lembrar de tudo amanhã?|Memória da noite
Quem bebe em silêncio e de repente conta a vida inteira?|Rolha solta
Quem vira outra pessoa depois do segundo copo?|Segunda versão
Quem bebe e revela o segredo dos outros antes do próprio?|Garganta solta
Quem já usou a bebida como desculpa e estava com zero álcool?|Era só refrigerante
Quem bebe e fica encarando a mesma pessoa a noite toda?|Olhar de fim de festa
Quem bebe e faz proposta que ninguém deveria ouvir?|Proposta indecente
Quem precisa beber para dizer o que sente por alguém daqui?|Verdade engarrafada
Quem bebe e liga para a mãe dizendo que ama?|Te amo, mãe
Quem bebe e resolve dar aula de filosofia ou futebol?|Aula inaugural
Quem não bebe e ainda assim faz a maior vergonha da noite?|Vergonha sem álcool
Quem bebe e vira cupido da festa inteira?|Cupido alcoolizado
Quem bebe e chama o segurança de melhor amigo?|Amizade de portaria
Quem bebe e apresenta a mesma pessoa três vezes?|Já se conhecem?
Quem bebe e jura que consegue andar em linha reta?|Linha quase reta`, 3],
['x18', 'Só para maiores', '#d23bff', 'moon', `Quem parece que manda melhor na cama?|Fama merecida
Quem faria barulho na cama e diria que era a televisão?|Era a TV
Quem tem mais brinquedo na gaveta do quarto?|Loja particular
Quem já teve a hora H interrompida pelo cachorro ou pelo gato?|Plateia de quatro patas
Quem iria para a cama no primeiro encontro sem pensar duas vezes?|Para que esperar?
Quem já inventou uma desculpa para ir embora antes de amanhecer?|Acordo cedo amanhã
Quem tem uma playlist só para noites quentes?|Aumenta essa
Quem já usou a frase “é só para dormir junto”?|Só dormir mesmo
Quem tem o fetiche que ninguém aqui imagina?|Surpresa da turma
Quem já namorou no carro e saiu com dor nas costas?|Culpa do câmbio
Quem já recebeu um nude na pior hora?|Vira essa tela
Quem mais conta vantagem sobre a vida sexual?|Só gogó
Quem já ficou com alguém pensando em outra pessoa?|Cabeça longe
Quem pediria uma nota pelo desempenho na cama?|E aí, foi quanto?
Quem namora de manhã cedo e acorda a casa inteira?|Despertador humano
Quem já escolheu um filme sem intenção de assistir?|Filme? Que filme?
Quem vira para o lado e dorme logo depois da hora H?|Boa noite, foi ótimo
Quem já quebrou a cama e pôs a culpa na madeira?|Madeira fraca
Quem provoca o dia inteiro por mensagem e cumpre à noite?|Promessa é dívida
Quem teria fôlego para um segundo tempo?|Prorrogação
Quem já usou fantasia na cama sem ser Carnaval?|Carnaval fora de época
Quem prefere a luz acesa e um espelho na frente?|Visão completa
Quem já estreou o quarto de hóspedes da casa dos outros?|Hospedagem completa
Quem já perdeu a roupa de baixo e nunca mais achou?|Peça desaparecida
Quem fala pouco na mesa e surpreende no quarto?|Surpresa da noite
Quem planeja até o horário de uma noite de sexo?|Cronograma quente
Quem fala muito de sexo e pratica pouco?|Muita teoria
Quem já ficou com alguém num lugar onde podia chegar gente?|Adrenalina pura
Quem toparia repetir a melhor noite com a pior pessoa?|Valeu a noite
Quem deixaria arranhão nas costas e pediria desculpa?|Foi o gato
Quem tem segredo de cama que chocaria esta mesa?|Censurado
Quem perderia primeiro uma aposta de um mês sem sexo?|Não passa da sexta-feira
Quem já fingiu prazer e merecia um Oscar?|Discurso de vitória
Quem acorda alguém às três da manhã com más intenções?|Insônia criativa
Quem parece viver na biblioteca, mas só pensa em motel?|Leitura proibida
Quem ainda teria fôlego na cama depois de um dia de trabalho?|Hora extra na cama
Quem trocaria a balada inteira por uma noite boa em casa a dois?|Festa particular
Quem fica sem graça só de ouvir falar de sexo?|Bochecha quente
Quem já fez silêncio de ninja para não acordar a casa?|Operação silêncio
Quem comenta o desempenho com a turma no dia seguinte?|Mesa-redonda
Quem levaria uma malinha misteriosa para o fim de semana a dois?|Bagagem de mão
Quem já trancou a porta e esqueceu a janela aberta?|Plateia na vizinhança
Quem aceitaria um “vem ver meu gato” sabendo que não há gato?|Cadê o gato?
Quem pausaria a hora H para atender o entregador?|Pedido na portaria`, 4]
];
