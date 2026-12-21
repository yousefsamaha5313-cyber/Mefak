/**
 * Reusable 3D Asset Manifest & Optional GLB/GLTF Drop-In Loader
 * ----------------------------------------------------------------
 * Current build runs 100% locally with zero external file / 404 dependencies,
 * using detailed multi-part procedural PBR models in `/src/game/assets/*`.
 *
 * When real licensed GLB/GLTF files are placed under `/public/models/*.glb`,
 * register their paths here and call `tryLoadOptionalGlb(...)` to progressively
 * swap them in while keeping procedural fallbacks for Android offline play.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type AssetSlotId =
  | 'street_building_a'
  | 'street_building_b'
  | 'npc_male_galabeya'
  | 'npc_male_casual'
  | 'vehicle_taxi'
  | 'vehicle_toktok'
  | 'ahwa_chair'
  | 'home_fridge'
  | 'home_stove'
  | 'hero_vintage_radio';

export interface AssetSlotEntry {
  slot: AssetSlotId;
  implementation: 'procedural_pbr';
  optionalGlbPath: string;
  notes: string;
}

export const MEFAK_ASSET_MANIFEST: AssetSlotEntry[] = [
  { slot: 'street_building_a', implementation: 'procedural_pbr', optionalGlbPath: '/models/cairo_building_a.glb', notes: 'Recessed windows, shutters, balconies, AC units, brick top floor, roof tanks & dishes' },
  { slot: 'street_building_b', implementation: 'procedural_pbr', optionalGlbPath: '/models/cairo_building_b.glb', notes: 'Ground shopfronts, roll-up corrugated shutters, awnings, balconies' },
  { slot: 'npc_male_galabeya', implementation: 'procedural_pbr', optionalGlbPath: '/models/egyptian_npc_galabeya.glb', notes: 'Articulated multi-jointed human with face texture, hair/taqiya, galabeya, loafers' },
  { slot: 'npc_male_casual', implementation: 'procedural_pbr', optionalGlbPath: '/models/egyptian_npc_casual.glb', notes: 'Articulated multi-jointed human with collared shirt, trousers, shoes, vest/apron' },
  { slot: 'vehicle_taxi', implementation: 'procedural_pbr', optionalGlbPath: '/models/cairo_taxi.glb', notes: 'Contoured sedan body, sloped glass cabin, alloy wheels, roof beacon, mirrors' },
  { slot: 'vehicle_toktok', implementation: 'procedural_pbr', optionalGlbPath: '/models/egyptian_toktok.glb', notes: '3-wheel rounded canopy frame, fender, handlebar, seats, headlight cowl' },
  { slot: 'ahwa_chair', implementation: 'procedural_pbr', optionalGlbPath: '/models/ahwa_chair.glb', notes: 'Bentwood back, stretchers, woven seat cushion' },
  { slot: 'home_fridge', implementation: 'procedural_pbr', optionalGlbPath: '/models/fridge.glb', notes: 'Double-door top-freezer with interior shelves, dispenser, chrome handles' },
  { slot: 'home_stove', implementation: 'procedural_pbr', optionalGlbPath: '/models/stove.glb', notes: '4-burner cast-iron grates, control panel knobs, oven glass door & handle' },
  { slot: 'hero_vintage_radio', implementation: 'procedural_pbr', optionalGlbPath: '/models/vintage_radio.glb', notes: '13 individually interactive parts with beveled cabinet, ribbed knobs & detailed PCB' },
];

const sharedLoader = new GLTFLoader();

/** Helper ready for future drop-in GLB assets; never auto-invoked so zero 404s occur. */
export async function tryLoadOptionalGlb(path: string): Promise<THREE.Group | null> {
  try {
    const gltf = await sharedLoader.loadAsync(path);
    return gltf.scene;
  } catch {
    return null;
  }
}
