// 소리: 형광등 윙 소리(소리 단계에 따라 커짐)와 선택 클릭. 설정에서 켤 때만.
(function (BR) {
  'use strict';
  let ctx = null, hum = null, gain = null, lfo = null;
  const Audio = {
    on: false,
    enable(v) {
      this.on = !!v;
      if (!this.on) { if (gain) gain.gain.value = 0; return; }
      try {
        if (!ctx) {
          ctx = new (window.AudioContext || window.webkitAudioContext)();
          hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 120;
          const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
          gain = ctx.createGain(); gain.gain.value = 0;
          lfo = ctx.createOscillator(); lfo.frequency.value = 0.3;
          const lg = ctx.createGain(); lg.gain.value = 0.004; lfo.connect(lg); lg.connect(gain.gain);
          hum.connect(lp); lp.connect(gain); gain.connect(ctx.destination);
          hum.start(); lfo.start();
        }
        if (ctx.state === 'suspended') ctx.resume();
      } catch (e) { this.on = false; }
    },
    level(sound, dark) {
      if (!this.on || !gain) return;
      const v = dark ? 0.002 : 0.012 + sound * 0.008;
      gain.gain.setTargetAtTime(v, ctx.currentTime, 0.4);
    },
    blip(danger) {
      if (!this.on || !ctx) return;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = danger ? 180 : 660; o.type = 'square';
      g.gain.value = 0.03; g.gain.setTargetAtTime(0, ctx.currentTime + 0.03, 0.03);
      o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.2);
    },
  };
  BR.Audio = Audio;
})(window.BR);
