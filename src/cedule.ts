// Vtipné cedule na silnicích, které vedou ven z herního světa.
import * as THREE from 'three';
import texty from '../data/texty.json';
import type { Mapa } from './mapa';

function obrazek(text: string) {
  const p = document.createElement('canvas'); p.width = 512; p.height = 320;
  const c = p.getContext('2d')!;
  c.fillStyle = '#f7f3e6'; c.fillRect(0, 0, 512, 320); c.strokeStyle = '#1d1d1d'; c.lineWidth = 12; c.strokeRect(14, 14, 484, 292);
  c.fillStyle = '#1d1d1d'; c.textAlign = 'center'; c.font = '800 84px system-ui, sans-serif'; c.fillText('KAPLICE', 256, 140);
  c.font = '600 36px system-ui, sans-serif'; c.fillText(text, 256, 252, 450);
  c.strokeStyle = '#c62f2a'; c.lineWidth = 16; c.beginPath(); c.moveTo(50, 176); c.lineTo(462, 56); c.stroke();
  const t = new THREE.CanvasTexture(p); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function postavCedule(mapa: Mapa): THREE.Group {
  const g = new THREE.Group(), mista = mapa.h.cedule, m = new THREE.Object3D();
  const sloupky = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 3, 0.1), new THREE.MeshLambertMaterial({ color: '#8b8f92' }), mista.length * 2);
  texty.cedule.forEach((text, t) => {
    const moje = mista.map((c, i) => ({ c, i })).filter(({ i }) => i % texty.cedule.length === t);
    const deska = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 1.5, 0.06), new THREE.MeshLambertMaterial({ map: obrazek(text) }), moje.length);
    moje.forEach(({ c, i }, k) => {
      // smer = kam silnice vede ven; cedule stojí vpravo a dívá se zpátky do města
      const x = c.x + Math.sin(c.smer) * c.bok, z = -(c.y - Math.cos(c.smer) * c.bok), y = mapa.vyska(x, z);
      m.rotation.set(0, c.smer - Math.PI / 2, 0); m.position.set(x, y + 2.1, z); m.updateMatrix(); deska.setMatrixAt(k, m.matrix);
      for (const s of [-1, 1]) {
        m.position.set(x + Math.cos(m.rotation.y) * s * 0.9, y + 1.3, z - Math.sin(m.rotation.y) * s * 0.9);
        m.position.x -= Math.sin(m.rotation.y) * 0.09; m.position.z -= Math.cos(m.rotation.y) * 0.09;
        m.updateMatrix(); sloupky.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), m.matrix);
      }
    });
    g.add(deska);
  });
  g.add(sloupky); return g;
}
