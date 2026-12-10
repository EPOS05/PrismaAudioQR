# Prisma Audio QR

[Klik hier om naar de site te gaan](https://epos05.github.io/PrismaAudioQR/)

Maak een QR-kaartje met een vraag en een antwoord. Na het scannen spreekt de telefoon de vraag uit,
vraagt om het fragment te pauzeren, en leest daarna het antwoord voor. Bedoeld voor cliënten die niet
kunnen lezen.

## Mappen en bestanden

```
index.html           de hele site (kaartjes maken en luisteren)
piper.js             de stem-software (Piper)
piper/               onderdelen van Piper (WebAssembly)
stem/stem.onnx       het stemmodel (zelf toevoegen, zie hieronder)
stem/stem.onnx.json  de instellingen van het model
stem/MODEL_CARD      licentie van de stem
piper-entry.js       bron waaruit piper.js is gebouwd
```

## Andere stem kiezen

Download een stem van [Piper voices](https://huggingface.co/rhasspy/piper-voices/tree/main/nl) (`.onnx`
en `.onnx.json`), hernoem ze naar `stem.onnx` en `stem.onnx.json` en zet ze in de map `stem/`.

## Piper opnieuw bouwen

```
npm i onnxruntime-web@1.18.0 @diffusionstudio/piper-wasm@1.0.0 esbuild

npx esbuild piper-entry.js --bundle --minify --platform=browser --format=iife \
  --external:fs --external:path --external:crypto --external:worker_threads --external:os \
  --alias:onnxruntime-web/wasm=./node_modules/onnxruntime-web/dist/cjs/ort.wasm.min.js --outfile=piper.js
```

De bestanden in `piper/` komen uit `node_modules/@diffusionstudio/piper-wasm/build/`
(`piper_phonemize.wasm`, `piper_phonemize.data`) en `node_modules/onnxruntime-web/dist/ort-wasm-simd.wasm`.

## Licentie

Dit project valt onder de [GNU GPL v3.0](LICENSE), omdat de uitspraak-software (eSpeak NG, in `piper/`)
onder de GPL valt. De stem in `stem/` is "pim" (medium, nl_NL) van [Piper voices](https://huggingface.co/rhasspy/piper-voices/tree/main/nl), getraind op CC0-data (zie `stem/MODEL_CARD`).

## Gebruikte onderdelen

- [Piper](https://github.com/rhasspy/piper) (MIT): neurale tekst-naar-spraak.
- [piper-wasm](https://github.com/diffusionstudio/piper-wasm) 1.0.0 (MIT) met eSpeak NG (GPL) voor de uitspraak.
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.18.0 (MIT).
  `piper.js` bevat onnxruntime-web en piper-wasm.
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 (MIT): QR-codes maken, via cdnjs geladen.
