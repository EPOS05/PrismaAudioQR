const meSpeak = require("mespeak");
meSpeak.loadConfig(require("mespeak/src/mespeak_config.json"));
meSpeak.loadVoice(require("mespeak/voices/nl.json"));
// geeft een WAV (ArrayBuffer) terug voor een stukje tekst
window.PZSpraak = {
  maak(tekst, opties) {
    return meSpeak.speak(tekst, Object.assign({ rawdata: true, speed: 150, pitch: 50, amplitude: 100, wordgap: 1 }, opties || {}));
  }
};
