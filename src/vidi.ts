// Co je za zády kamery, se nemusí kreslit. Společné pro chodce, zaparkovaná auta a drobnosti.
import * as THREE from 'three';

export const pohled = { x: 0, z: 0, sx: 0, sz: -1, mez: -1, zmena: 0 };      // kde je kamera, kam kouká a kosinus poloviny záběru (s rezervou); zmena = kolikrát se pohled znatelně pohnul
const smer = new THREE.Vector3(), posledni = { x: 1e9, z: 0, u: 0 };
export function nastavPohled(oko: THREE.PerspectiveCamera) {
  oko.getWorldDirection(smer); const d = Math.hypot(smer.x, smer.z) || 1, svisle = Math.tan(oko.fov * Math.PI / 360), roh = Math.atan(Math.hypot(svisle, svisle * oko.aspect));
  pohled.x = oko.position.x; pohled.z = oko.position.z; pohled.sx = smer.x / d; pohled.sz = smer.z / d; pohled.mez = Math.abs(smer.y) > 0.75 ? -1 : Math.cos(Math.min(3, roh + 0.3));
  const u = Math.atan2(pohled.sx, pohled.sz), o = u - posledni.u; if (Math.hypot(pohled.x - posledni.x, pohled.z - posledni.z) > 2 || Math.abs(Math.atan2(Math.sin(o), Math.cos(o))) > 0.12) { posledni.x = pohled.x; posledni.z = pohled.z; posledni.u = u; pohled.zmena++; }
}
// Je místo v záběru? Do vzdálenosti „vzdy“ platí ano i za zády (kvůli stínům).
export function vidi(x: number, z: number, vzdy = 14) { const dx = x - pohled.x, dz = z - pohled.z, d = Math.hypot(dx, dz); return d < vzdy || dx * pohled.sx + dz * pohled.sz > d * pohled.mez; }
