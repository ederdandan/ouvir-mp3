# Ouvir MP3

**v1.0 — paridade com o aplicativo Android.** A música é enviada pra nossa nuvem, que separa os instrumentos (voz e violão / voz, violão e viola / banda completa), reconhece a letra e gera a cifra pelo motor novo; tom, BPM e batidas são detectados no navegador. Mixer com volume/mudo/solo e presets, cifra com letra sincronizada (simplificada/completa, copiar, dupla conferência), compassos, diagramas, metrônomo clicando nas batidas reais da música, instrumentos e vozes gerados, projetos salvos no navegador e exportar/importar `.ouvirmp3` (compatível com o app).

**Teste aqui:** https://ederdandan.github.io/ouvir-mp3/

![Biblioteca do simulador v0.4](assets/print-biblioteca.png)

## Como testar

1. Toque em **ou testar com a música de demonstração** (C – Am – F – G a 96 BPM) e confira se ele acerta tom, BPM e acordes.
2. Depois toque em **Adicionar** e suba uma música que você já sabe a cifra de cor — ou **Gravar** um trecho pelo microfone. A música analisada fica salva na biblioteca do aparelho, pra abrir de novo sem reanalisar.
3. Toque num acorde da linha do tempo para ouvir daquele ponto; a bolinha indica a confiança (verde alta, amarela média, vermelha confira de ouvido). Acorde errado dá para corrigir na própria tela.
4. Use 0,5× / 0,75× para tirar de ouvido sem mudar o tom, e o loop A–B para repetir um trecho.

## Estado (v0.7)

- **Fase 1 — funcionando:** tom provável (com relativo maior/menor), BPM, grade de batidas e acordes com confiança (inclusive baixo trocado, tipo Cm/Eb), em quatro visões — **Mixer** (trilhas + estudo com velocidade e loop A–B), **Cifra** (transposição e letra colada encaixada sob os acordes), **Compassos** (grade de 4 tempos por compasso) e **Diagramas** (acorde atual e próximo no violão, correção manual e progressão). Transporte fixo e **metrônomo inteligente** (volume, L&R, subdivisão 0,5×/1×/2×, ajuste de BPM e voltar ao original). Motor clássico de análise de sinal (croma + baixo + pulso), rodando 100% no navegador. **PWA instalável** (tela cheia, offline depois da primeira abertura) com Ajustes de tamanho de letra, tema e buscar atualização. Tela inicial é a **biblioteca** (Gravar/Adicionar, busca, lista com tom/BPM/duração, mini-player), com as análises salvas no aparelho. **Capa da música:** extraída do próprio MP3 (metadados ID3: título, artista e imagem) ou buscada pelo nome ao tocar em “Capa” na biblioteca (base pública iTunes/MusicBrainz; tocar de novo troca para o próximo resultado).
- **Fase 2 — letra: funcionando.** Whisper no aparelho (modelos Rápido ~40 MB, Equilibrado ~80 MB ou Preciso ~250 MB, baixados uma vez e guardados em cache), letra com tempos na Cifra e nos Compassos, salva na biblioteca e editável mantendo os tempos. Testado num trecho cantado real em português.
- **Fase 3 — separação: funcionando.** HTDemucs de 6 trilhas (voz, bateria, baixo, guitarra, piano, outros) no aparelho, modelo de 136 MB baixado uma vez e guardado em cache, WebGPU quando há e processador como reserva. Mixer com volume, mudo e solo por trilha, atalhos Karaokê/Só a voz/Tudo e download de cada trilha em WAV. Escopo de 1 minuto pra testar rápido ou música toda. Provado num trecho real: soma das trilhas reconstrói o original (correlação 0,9987).
- **Tom e andamento no som:** transpor muda a cifra e o áudio (voz e instrumentos) e o BPM do metrônomo puxa o andamento da música, via SoundTouch em tempo real (`soundtouch-processor.js`, do SoundTouchJS, MPL-2.0).

As abas Letra e Instrumentos na tela são maquete das fases 2 e 3, ainda sem reconhecimento.

## Privacidade

A música é enviada pra nuvem do próprio projeto só pra separar, reconhecer a letra e cifrar; os projetos ficam salvos no navegador. Ferramenta pessoal, sem uso comercial.
