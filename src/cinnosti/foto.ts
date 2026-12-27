// Fotoateliér: hráč si vybere bláznivé pozadí, zapózuje a fotka jde do alba.
import * as THREE from 'three';
import { POZADI } from '../pozadi';
import { cvak } from '../zvuky';
import { vyber, type Vyrobce } from './zakladni';

const S = 960, V = 720;
export const foto: Vyrobce = (m, d) => {
  const nahledy = new Map<string, string>(), platno = (id: string, w: number, h: number) => { const p = document.createElement('canvas'); p.width = w; p.height = h; const c = p.getContext('2d')!; c.scale(w / 320, h / 240); POZADI[id](c); return p; };
  // Plátno v místnosti ukazuje naposledy vybrané pozadí.
  const [px, py, pz, pw] = d.platno as number[], stena = new THREE.Mesh(new THREE.PlaneGeometry(pw, pw * 0.75), new THREE.MeshLambertMaterial()); m.pridej(stena, px, py, pz);
  const napni = (id: string) => { const t = new THREE.CanvasTexture(platno(id, 512, 384)); t.colorSpace = THREE.SRGBColorSpace; stena.material.map?.dispose(); stena.material.map = t; stena.material.needsUpdate = true; }; napni('more');
  const vyfot = (id: string) => {
    const { postava, venku: { kreslic } } = m.s, scena = new THREE.Scene(), cil = new THREE.WebGLRenderTarget(S, V, { samples: 4, colorSpace: THREE.SRGBColorSpace }), oko = new THREE.PerspectiveCamera(30, S / V, 0.1, 40), slunce = new THREE.DirectionalLight('#fff1dc', 2); scena.fog = new THREE.Fog('#fff', 900, 1500);
    const t = new THREE.CanvasTexture(platno(id, S, V)); t.colorSpace = THREE.SRGBColorSpace; scena.background = t;
    // Skutečná postava si na okamžik stoupne před pozadí i se vším, co má na sobě.
    const { telo } = postava, rodic = telo.parent, kde = telo.position.clone(), otoc = telo.rotation.clone(), bod = new THREE.Vector3(d.stoji[id] + Math.random() * 0.2 - 0.1, 0, 0), g = vyber(['mavani', 'tanec', 'placak'] as const); postava.gesto = { typ: g, t: g === 'placak' ? 0.4 : 0.7 + Math.random() }; postava.obnov(0.05, bod, Math.PI + (Math.random() - 0.5) * 0.7, 0, true, 0); postava.zagestikuluj(0.01); scena.add(telo);
    const stin = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2).scale(1.2, 1, 0.5), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, fog: false })); stin.position.set(bod.x, 0.01, 0.05); slunce.position.set(-1.5, 3, 3); scena.add(new THREE.HemisphereLight('#fff', '#cdb79c', 2.1), slunce, stin); oko.position.set(0, 1.45, 4.3); oko.lookAt(0, 1.02, 0); oko.updateMatrixWorld();
    const drive = kreslic.getRenderTarget(), b = new Uint8Array(S * V * 4); kreslic.setRenderTarget(cil); kreslic.clear(); kreslic.render(scena, oko); kreslic.readRenderTargetPixels(cil, 0, 0, S, V, b); kreslic.setRenderTarget(drive);
    postava.gesto = null; rodic?.add(telo); telo.position.copy(kde); telo.rotation.copy(otoc); cil.dispose(); t.dispose(); stin.geometry.dispose(); stin.material.dispose();
    const p = document.createElement('canvas'); p.width = S; p.height = V; const c = p.getContext('2d')!, o = c.createImageData(S, V); for (let y = 0; y < V; y++) o.data.set(b.subarray((V - 1 - y) * S * 4, (V - y) * S * 4), y * S * 4); c.putImageData(o, 0, 0); c.strokeStyle = '#fffaf0'; c.lineWidth = 34; c.strokeRect(0, 0, S, V); return p;
  };
  const ukaz = (id: string) => {
    m.zvuk(cvak); m.s.vibruj(40); napni(id); const p = vyfot(id), { hry } = m.s; hry.obrazkem(vyber(d.nadpisy as string[]), p.toDataURL('image/jpeg', 0.85), d.barva, [
      { text: d.uloz.replace('{kolik}', String(d.cena)), udelej: () => { const { album } = m.s.venku; if (album.plne) { m.hlaska(d.plno, 4); return; } if (!m.zaplat(d.cena)) return; hry.zavri(); p.toBlob((obraz) => { if (!obraz) return; const h = m.s.hodina(); void album.pridej({ id: Date.now(), obraz, kde: d.kde, cas: `${Math.floor(h)}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}` }).then((ok) => m.hlaska(ok ? d.ulozeno : d.docasne, 4)); }, 'image/jpeg', 0.88); m.rekni(d.kdo, d.dik); } },
      { text: d.znovu, udelej: () => ukaz(id) }, { text: d.jine, udelej: () => { hry.zavri(); vyberPozadi(); } }]);
  };
  const vyberPozadi = () => m.vyberZ(d.nadpis, Object.entries(d.pozadi as Record<string, string>).map(([id, jmeno]) => { if (!nahledy.has(id)) nahledy.set(id, platno(id, 160, 120).toDataURL()); return { id, jmeno, obrazek: nahledy.get(id)!, tl: d.vyfotit, udelej: () => { m.zavri(); m.rekni(d.kdo, vyber(d.pokyn as string[])); ukaz(id); } }; }), d.barva);
  return { udelej: vyberPozadi };
};
