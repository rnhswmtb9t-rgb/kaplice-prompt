// Úvodní prolet: z mraků podél Malše, kolem kostelů a přes střechy na náměstí, až za záda postavy.
import * as THREE from 'three';

type Bod = [cas: number, kde: [number, number, number], kam: [number, number, number]];
const TRASA: Bod[] = [
  [0, [1450, 430, 330], [500, 120, 0]], [2, [1080, 185, 130], [560, 0, 40]], [3.8, [710, 62, 80], [350, 0, 0]], [5.4, [470, 38, 24], [228, 10, 42]],
  [7.4, [310, 36, 86], [205, 14, 38]], [9.4, [185, 33, 88], [60, 6, 12]], [11.4, [84, 30, 36], [4, 2, 6]], [13.2, [23, 12.5, 14], [-3, 2, 14]], [15, [-3, 4.6, 24.2], [-3, 2, 14]],
];
const DELKA = 15;

export class Prolet {
  bezi = false; t = 0; delka = DELKA; private trasa = TRASA;
  private p = new THREE.Vector3(); private c = new THREE.Vector3(); private q = new THREE.Quaternion(); private m = new THREE.Matrix4(); private nahoru = new THREE.Vector3(0, 1, 0);

  // cely = přes město na náměstí; jinak krátké klesnutí z mraků k hráči
  priprav(cely: boolean, h: THREE.Vector3) {
    this.t = 0; this.delka = cely ? DELKA : 5;
    this.trasa = cely ? TRASA : [[0, [h.x + 160, h.y + 420, h.z + 330], [h.x, h.y, h.z]], [3.2, [h.x + 12, h.y + 60, h.z + 40], [h.x, h.y, h.z]], [5, [h.x, h.y + 9, h.z + 8], [h.x, h.y, h.z]]];
  }
  private krivka(k: 1 | 2, t: number, ven: THREE.Vector3) {
    const T = this.trasa; let i = 0; while (i < T.length - 2 && T[i + 1][0] < t) i++;
    const a = T[i], b = T[i + 1], dt = b[0] - a[0], s = Math.min(1, (t - a[0]) / dt), z = T[i - 1] ?? a, d = T[i + 2] ?? b;
    const bod = (o: 0 | 1 | 2) => {        // hladká křivka procházející všemi body
      const m0 = (b[k][o] - z[k][o]) / (b[0] - z[0]) * dt, m1 = d === b ? 0 : (d[k][o] - a[k][o]) / (d[0] - a[0]) * dt,   // na konci zabrzdí
         s2 = s * s, s3 = s2 * s;
      return (2 * s3 - 3 * s2 + 1) * a[k][o] + (s3 - 2 * s2 + s) * m0 + (3 * s2 - 2 * s3) * b[k][o] + (s3 - s2) * m1;
    };
    return ven.set(bod(0), bod(1), bod(2));
  }
  // Kamera hry už stojí za postavou; na konci do ní prolet plynule přejde.
  obnov(dt: number, oko: THREE.PerspectiveCamera) {
    if (this.bezi) this.t += dt;
    const t = this.bezi ? this.t : Math.sin(performance.now() / 5000) * 0.05 + 0.05;
    this.krivka(1, t, this.p); this.krivka(2, t, this.c);
    this.q.setFromRotationMatrix(this.m.lookAt(this.p, this.c, this.nahoru));
    const od = this.delka - 2, k = Math.max(0, Math.min(1, (t - od) / (this.delka - od))), s = k * k * k * (k * (k * 6 - 15) + 10);
    oko.position.lerpVectors(this.p, oko.position, s); oko.quaternion.slerpQuaternions(this.q, oko.quaternion.clone(), s);
    return this.bezi && this.t >= this.delka;
  }
}
