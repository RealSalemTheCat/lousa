# Testes manuais de queda (celulares de verdade)

O que a bateria (`tests/net-drop.js`) prova é a lógica do app com um fio falso entre dois celulares simulados.
Só aparelhos reais provam os relays (nostr), o WebRTC e o que o sistema faz com a página no fundo.
Use 1 anfitrião + 2 convidados, de preferência 1 iPhone e 1 Android, e a versão com `Lousa · versão 99` nos Ajustes.

1. **Anfitrião apaga a tela (10 s, 30 s, 60 s)** no meio da Adedonha com 60 s de tempo.
   Esperado: ao desbloquear, o tempo já mostra o valor certo (não parou); se acabou, o STOP acontece na hora; convidados continuam na sala.
2. **Anfitrião troca de app** (responde mensagem, ~20 s) durante o voto do Conexões.
   Esperado: ao voltar, a revelação segue sem ficar presa na mesma carta.
3. **Anfitrião fecha a aba / recarrega** no meio da rodada com tempo.
   Esperado: a sala reabre sozinha, o tempo continua de onde estava (não reinicia, não some), convidados voltam sozinhos.
4. **Convidado apaga a tela por 1 min e por 5 min** com a resposta meio escrita.
   Esperado: aparece "Sem sinal da sala…" no topo enquanto está fora; ao voltar some, aparece "Conexão de volta", o texto digitado está lá e o tempo está certo.
5. **Convidado em modo avião** por 20 s: toca Pronto / vota Vale / envia resposta, depois liga a rede.
   Esperado: o aviso aparece; ao voltar, o voto/resposta chega ao anfitrião (confira no placar/revisão), sem votar duas vezes.
6. **Convidado troca de Wi-Fi para 4G** no meio de uma rodada.
7. **Rabisco Sem Fio**: convidado com a tela apagada durante um desenho de 60 s; ao voltar, a página já fechou ou o tempo bate com o dos outros.
8. **Telão**: anfitrião apaga e acende a tela; o telão deve reconectar sem trocar de código.
9. **Teclado do iPhone** (só o aparelho prova: `tests/iphone.js` imita o tamanho da tela, não a rolagem do sistema).
   Na escrita da Adedonha, com o teclado aberto: rolar a lista pelos campos, pelo título e pelo rodapé; chegar ao fim e continuar
   puxando; ir de campo em campo com "próximo". Esperado: a página nunca anda inteira, e o campo aberto fica sempre à vista.
   Repetir nas sugestões de categoria, na lista do Conexões e no saco preto. Anote o iPhone, o iOS e se é Safari ou tela de início.
10. **A tela que desce no iPhone** (o teste imita o defeito, não o iOS). Abrir pelo ícone da tela de início, escrever num campo, fechar o teclado;
   repetir trocando de app com o teclado aberto, com uma notificação chegando e depois de girar. Esperado: a barra do alto fica no lugar e
   nenhum botão sai da tela. Se descer: print, e copiar o registro em Ajustes › Rede › Teste de rede.

Anote: quanto tempo levou para voltar, e se algum voto ou resposta sumiu.
