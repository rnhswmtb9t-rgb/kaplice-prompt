// Látka na obláčky prachu a kouře: poloprůhledná, bez stínů, tmavne s nocí jako ostatní věci.
import * as THREE from 'three';
export const latkaPrachu = (hex = '#d3b78c', kryti = 0.45) => new THREE.MeshLambertMaterial({ color: hex, transparent: true, opacity: kryti, depthWrite: false, flatShading: true });
