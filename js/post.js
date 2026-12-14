// Bildeffekte: Umgebungsverschattung (GTAO), Leuchten (Bloom), Tonemapping und Farbabstimmung mit Vignette.
// Je Szene einstellbar, je Qualitaetsstufe abschaltbar.
import * as THREE from '../vendor/three.module.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

export const STANDARD = {
  belichtung: 1.0,
  bloom: { staerke: 0.45, radius: 0.55, schwelle: 0.82 },
  ao: { an: true, radius: 0.45, staerke: 1.0, dicke: 1.0 },
  farbe: { saettigung: 1.05, kontrast: 1.06, waerme: 0.03, schattenTon: [0.0, 0.01, 0.03], lichterTon: [0.03, 0.015, 0.0], vignette: 0.3, koernung: 0.025, anheben: 0.0 },
};

const GradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    saettigung: { value: 1 }, kontrast: { value: 1 }, waerme: { value: 0 },
    schattenTon: { value: new THREE.Vector3() }, lichterTon: { value: new THREE.Vector3() },
    vignette: { value: 0.3 }, koernung: { value: 0.02 }, anheben: { value: 0 }, zeit: { value: 0 }, seite: { value: 1.7 },
  },
  vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float saettigung, kontrast, waerme, vignette, koernung, zeit, seite, anheben;
    uniform vec3 schattenTon, lichterTon; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + zeit) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 f = c.rgb;
      float l = dot(f, vec3(0.2126,0.7152,0.0722));
      // Schatten und Lichter getrennt toenen
      f += schattenTon * (1.0 - smoothstep(0.0, 0.5, l)) + lichterTon * smoothstep(0.5, 1.0, l);
      // Waerme: Rot rauf, Blau runter
      f.r += waerme * 0.6; f.b -= waerme * 0.6;
      // Saettigung und Kontrast um Mittelgrau
      f = mix(vec3(l), f, saettigung);
      f = (f - 0.5) * kontrast + 0.5;
      // Schwarzwert anheben, damit dunkle Bereiche lesbar bleiben
      f = f * (1.0 - anheben) + anheben * vec3(0.55, 0.5, 0.48);
      // Vignette (Seitenverhaeltnis beruecksichtigt)
      vec2 d = (vUv - 0.5) * vec2(seite, 1.0);
      f *= 1.0 - vignette * smoothstep(0.35, 1.05, length(d) * 1.15);
      // feines Filmkorn gegen Banding
      f += (hash(vUv * 1000.0) - 0.5) * koernung;
      gl_FragColor = vec4(clamp(f, 0.0, 1.0), c.a);
    }`,
};

export class Post {
  constructor(renderer, scene, camera) {
    this.r = renderer; this.scene = scene; this.camera = camera;
    this.einst = structuredClone(STANDARD);
    this.stufe = 'hoch';
    this.baue();
  }
  baue() {
    const r = this.r, size = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio();
    const w = Math.max(1, Math.floor(size.x * pr)), h = Math.max(1, Math.floor(size.y * pr));
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.stufe === 'hoch' ? 4 : 0 });
    this.composer?.dispose?.();
    this.composer = new EffectComposer(r, rt);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.gtao = null;
    if (this.stufe === 'hoch') {
      this.gtao = new GTAOPass(this.scene, this.camera, w, h);
      this.gtao.output = GTAOPass.OUTPUT.Default;
      this.composer.addPass(this.gtao);
      const orig = this.gtao.render.bind(this.gtao);
      this.gtao.render = (...a) => {
        const liste = this.transparente();
        for (const o of liste) o.visible = false;
        try { orig(...a); } finally { for (const o of liste) o.visible = true; }
      };
    }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.4, 0.5, 0.85);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grading = new ShaderPass(GradingShader);
    this.composer.addPass(this.grading);
    this.anwenden(this.einst);
  }
  setzeStufe(stufe) {
    if (stufe === this.stufe) return;
    this.stufe = stufe;
    if (stufe !== 'aus') this.baue();
  }
  // Sprites, Partikel und transparente Flaechen stoeren die Verschattung: fuer den AO-Durchgang ausblenden
  transparente() {
    const jetzt = performance.now();
    if (this._tl && jetzt - this._tlZeit < 1000 && this._tlSzene === this.scene) return this._tl;
    const l = [];
    this.scene.traverse((o) => { if (o.visible && (o.isSprite || o.isPoints || o.isLine || (o.material && !Array.isArray(o.material) && (o.material.transparent || o.material.side === THREE.BackSide)))) l.push(o); });
    this._tl = l; this._tlZeit = jetzt; this._tlSzene = this.scene;
    return l;
  }
  setzeSzene(scene, camera) {
    this.scene = scene; this.camera = camera;
    this.renderPass.scene = scene; this.renderPass.camera = camera;
    if (this.gtao) { this.gtao.scene = scene; this.gtao.camera = camera; }
  }
  // Einstellungen zusammenfuehren (Szene ueberschreibt Standard)
  anwenden(e = {}) {
    const s = this.einst = {
      belichtung: e.belichtung ?? STANDARD.belichtung,
      bloom: { ...STANDARD.bloom, ...(e.bloom || {}) },
      ao: { ...STANDARD.ao, ...(e.ao || {}) },
      farbe: { ...STANDARD.farbe, ...(e.farbe || {}) },
    };
    this.r.toneMappingExposure = s.belichtung;
    if (!this.composer) return;
    this.bloom.strength = s.bloom.staerke; this.bloom.radius = s.bloom.radius; this.bloom.threshold = s.bloom.schwelle;
    if (this.gtao) {
      this.gtao.enabled = s.ao.an;
      this.gtao.blendIntensity = s.ao.staerke;
      this.gtao.updateGtaoMaterial({ radius: s.ao.radius, distanceExponent: 1.5, thickness: s.ao.dicke, scale: 1, samples: 12 });
      this.gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    }
    const u = this.grading.uniforms, f = s.farbe;
    u.saettigung.value = f.saettigung; u.kontrast.value = f.kontrast; u.waerme.value = f.waerme;
    u.schattenTon.value.set(...f.schattenTon); u.lichterTon.value.set(...f.lichterTon);
    u.vignette.value = f.vignette; u.koernung.value = f.koernung; u.anheben.value = f.anheben || 0;
  }
  setSize(w, h) {
    if (!this.composer) return;
    this.composer.setPixelRatio(this.r.getPixelRatio());
    this.composer.setSize(w, h);
    this.grading.uniforms.seite.value = w / h;
  }
  render(dt) {
    if (this.stufe === 'aus') { this.r.render(this.scene, this.camera); return; }
    this.grading.uniforms.zeit.value = (this.grading.uniforms.zeit.value + dt * 7.3) % 100;
    this.composer.render(dt);
  }
}
