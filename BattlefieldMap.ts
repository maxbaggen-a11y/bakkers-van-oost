import * as THREE from 'three';

export interface BattlefieldMapOptions {
  mapSize?: number;
  segments?: number;
}

export interface BattlefieldMap {
  root: THREE.Group;
  terrain: THREE.Mesh;
  heightAt: (x: number, z: number) => number;
  pathCurve: THREE.CatmullRomCurve3;
  canBuildTower: (x: number, z: number, radius?: number) => boolean;
  getPathCurve: () => THREE.CatmullRomCurve3;
  getPointAt: (t: number) => THREE.Vector3;
  getTangentAt: (t: number) => THREE.Vector3;
  update: (dt: number, elapsed: number) => void;
}

interface CraterDef {
  x: number;
  z: number;
  radius: number;
  depth: number;
}

interface HillDef {
  x: number;
  z: number;
  radius: number;
  height: number;
}

interface BuildPlatformDef {
  x: number;
  z: number;
  radius: number;
}

/**
  * Factory function to create the complete "Era of Warfare" Battlefield Map.
  * 100% Procedural Three.js implementation with no external asset dependencies.
  */
export function createBattlefieldMap(options: BattlefieldMapOptions = {}): BattlefieldMap {
  const mapSize = options.mapSize ?? 100;
  const segments = options.segments ?? 128;
  const halfSize = mapSize / 2;

  const root = new THREE.Group();
  root.name = 'BattlefieldMap';

  // ---------------------------------------------------------------------------
  // 1. WAYPOINT PATH DEFINITION (CatmullRomCurve3)
  // ---------------------------------------------------------------------------
  // 8 Tactical Waypoints across the map
  const waypoints = [
    new THREE.Vector3(-42, 0, -42), // Start: Enemy Staging Point
    new THREE.Vector3(-28, 0, -20), // Turn around NW Hill
    new THREE.Vector3(-12, 0, 10),  // Entry into sunken trench geul
    new THREE.Vector3(2, 0, 24),    // Sunken muddy trench bottom
    new THREE.Vector3(18, 0, 12),   // Chokepoint between dragon's teeth
    new THREE.Vector3(28, 0, -10),  // Turn around SE Hill / Ridge
    new THREE.Vector3(14, 0, -32),  // Final approach corridor
    new THREE.Vector3(36, 0, -40),  // Terminus: Player Command Bunker
  ];

  const pathCurve = new THREE.CatmullRomCurve3(waypoints, false, 'centripetal', 0.5);

  // Pre-sample points along path for fast distance checking
  const PATH_SAMPLES_COUNT = 200;
  const pathSamplePoints: THREE.Vector3[] = pathCurve.getPoints(PATH_SAMPLES_COUNT);

  // Helper to find minimum distance from (x, z) to path curve in XZ plane
  function distanceToPathXZ(x: number, z: number): number {
    let minDistSq = Infinity;
    for (let i = 0; i <= PATH_SAMPLES_COUNT; i++) {
      const p = pathSamplePoints[i];
      const dx = x - p.x;
      const dz = z - p.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDistSq) {
        minDistSq = distSq;
      }
    }
    return Math.sqrt(minDistSq);
  }

  // ---------------------------------------------------------------------------
  // 2. TERRAIN FEATURES DEFINITION
  // ---------------------------------------------------------------------------
  const hills: HillDef[] = [
    { x: -28, z: -5, radius: 18, height: 4.8 },  // NW Hill Overlook
    { x: 32, z: 12, radius: 20, height: 5.2 },   // East High Ridge
    { x: -34, z: 28, radius: 16, height: 3.8 },  // SW Bluff
    { x: -8, z: -35, radius: 15, height: 3.5 },  // North Ridge
    { x: 38, z: 32, radius: 14, height: 3.2 },   // SE Outcrop
  ];

  const craters: CraterDef[] = [
    { x: -18, z: 20, radius: 4.5, depth: 1.8 },  // Bomb Crater 1 (Trench side)
    { x: 10, z: -18, radius: 5.5, depth: 2.2 },  // Bomb Crater 2 (Center Field)
    { x: 6, z: 38, radius: 3.8, depth: 1.5 },   // Bomb Crater 3 (South Field)
    { x: -32, z: -28, radius: 4.0, depth: 1.6 }, // Bomb Crater 4 (NW Field)
  ];

  const bunkerCenter = new THREE.Vector3(36, 0, -40);
  const bunkerRadius = 7.5;

  const buildPlatforms: BuildPlatformDef[] = [
    { x: -35, z: -10, radius: 3.0 }, // Platform 1: NW Hill Top
    { x: -18, z: -5, radius: 2.5 },  // Platform 2: Trench Entrance Overlook
    { x: -12, z: 25, radius: 2.5 },  // Platform 3: Trench West Ridge
    { x: 12, z: 30, radius: 2.5 },   // Platform 4: South Curve Overlook
    { x: 26, z: 22, radius: 3.0 },   // Platform 5: Chokepoint Ridge
    { x: 34, z: -2, radius: 3.0 },   // Platform 6: East Hill Ridge
    { x: 2, z: -25, radius: 2.5 },    // Platform 7: Central High Ground
    { x: 22, z: -38, radius: 3.0 },  // Platform 8: Bunker Guard Post
  ];

  // ---------------------------------------------------------------------------
  // 3. MATHEMATICAL HEIGHT FUNCTION heightAt(x, z)
  // ---------------------------------------------------------------------------
  function heightAt(x: number, z: number): number {
    // Ambient rolling hills background
    let h = Math.sin(x * 0.07) * Math.cos(z * 0.07) * 0.7 +
            Math.sin(x * 0.03 + z * 0.04) * 1.1;

    // Hills elevation
    for (let i = 0; i < hills.length; i++) {
      const hill = hills[i];
      const dx = x - hill.x;
      const dz = z - hill.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < hill.radius) {
        // Smooth gaussian-like curve
        const factor = 0.5 * (1 + Math.cos((dist / hill.radius) * Math.PI));
        h += hill.height * factor;
      }
    }

    // Path Carving & Sunken Mud Road
    const distPath = distanceToPathXZ(x, z);
    const roadWidth = 4.0;
    if (distPath < roadWidth + 3.0) {
      const tPath = Math.max(0, 1 - distPath / (roadWidth + 3.0));
      const smoothFactor = tPath * tPath * (3 - 2 * tPath);
      // Depress path by up to 0.6m
      h -= 0.6 * smoothFactor;

      // Extra depression in deep trench section (around waypoint 2 to 3)
      const distTrenchCenter = Math.hypot(x - 0, z - 20);
      if (distTrenchCenter < 15) {
        const trenchFactor = Math.max(0, 1 - distTrenchCenter / 15);
        h -= 0.8 * trenchFactor * (1 - Math.min(1, distPath / 3.0));
      }

      // Tank tread grooves (two narrow channels)
      if (distPath > 0.6 && distPath < 1.4) {
        const grooveFactor = Math.sin((distPath - 0.6) / 0.8 * Math.PI);
        h -= 0.15 * grooveFactor;
      }
    }

    // Bomb Craters depression
    for (let i = 0; i < craters.length; i++) {
      const crater = craters[i];
      const dx = x - crater.x;
      const dz = z - crater.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < crater.radius) {
        const factor = 0.5 * (1 + Math.cos((dist / crater.radius) * Math.PI));
        h -= crater.depth * factor;
      } else if (dist < crater.radius + 1.5) {
        // Crater rim raised lip
        const rimDist = dist - crater.radius;
        const rimFactor = Math.sin((rimDist / 1.5) * Math.PI);
        h += 0.35 * rimFactor;
      }
    }

    // Bunker Raised Slab Platform
    const dxB = x - bunkerCenter.x;
    const dzB = z - bunkerCenter.z;
    const distBunker = Math.sqrt(dxB * dxB + dzB * dzB);
    if (distBunker < bunkerRadius + 4.0) {
      if (distBunker < bunkerRadius) {
        h += 1.2;
      } else {
        const falloff = (distBunker - bunkerRadius) / 4.0;
        h += 1.2 * (1 - falloff * falloff * (3 - 2 * falloff));
      }
    }

    return h;
  }

  // ---------------------------------------------------------------------------
  // 4. BUILD VALIDATION FUNCTION canBuildTower(x, z, radius)
  // ---------------------------------------------------------------------------
  function canBuildTower(x: number, z: number, radius: number = 2.0): boolean {
    // 1. Map boundaries check
    if (Math.abs(x) > halfSize - 4.0 || Math.abs(z) > halfSize - 4.0) {
      return false;
    }

    // 2. Safe distance to path curve (min road clearance 3.2m + tower radius)
    const distPath = distanceToPathXZ(x, z);
    if (distPath < 3.2 + radius) {
      return false;
    }

    // 3. Distance to craters
    for (let i = 0; i < craters.length; i++) {
      const crater = craters[i];
      const dist = Math.hypot(x - crater.x, z - crater.z);
      if (dist < crater.radius + radius + 0.5) {
        return false;
      }
    }

    // 4. Distance to bunker
    const distBunker = Math.hypot(x - bunkerCenter.x, z - bunkerCenter.z);
    if (distBunker < bunkerRadius + radius) {
      return false;
    }

    // 5. Steep slope check (gradient calculation)
    const delta = 0.5;
    const hCenter = heightAt(x, z);
    const hX = heightAt(x + delta, z);
    const hZ = heightAt(x, z + delta);
    const slopeX = Math.abs((hX - hCenter) / delta);
    const slopeZ = Math.abs((hZ - hCenter) / delta);
    if (slopeX > 0.65 || slopeZ > 0.65) {
      return false;
    }

    return true;
  }

  // ---------------------------------------------------------------------------
  // 5. TERRAIN MESH GEOMETRY & VERTEX COLORING
  // ---------------------------------------------------------------------------
  const planeGeo = new THREE.PlaneGeometry(mapSize, mapSize, segments, segments);
  planeGeo.rotateX(-Math.PI / 2); // Orient horizontal in XZ plane

  const posAttr = planeGeo.attributes.position as THREE.BufferAttribute;
  const count = posAttr.count;
  const colors = new Float32Array(count * 3);

  // Palette colors for procedural terrain
  const colorGrassBase = new THREE.Color(0x485935);
  const colorGrassHigh = new THREE.Color(0x5a6d41);
  const colorMudPath = new THREE.Color(0x4a3728);
  const colorMudDeep = new THREE.Color(0x2f1f14);
  const colorRock = new THREE.Color(0x5c5449);
  const colorCraterEarth = new THREE.Color(0x2b2119);

  const tempColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);

    // Calculate exact mathematical Y height matching heightAt(x, z)
    const vy = heightAt(vx, vz);
    posAttr.setY(i, vy);

    // Determine vertex color based on features
    const distPath = distanceToPathXZ(vx, vz);

    // Check crater proximity
    let inCrater = false;
    for (let c = 0; c < craters.length; c++) {
      const cr = craters[c];
      if (Math.hypot(vx - cr.x, vz - cr.z) < cr.radius) {
        inCrater = true;
        break;
      }
    }

    if (distPath < 2.2) {
      // Core mud road
      const t = distPath / 2.2;
      tempColor.copy(colorMudDeep).lerp(colorMudPath, t);
    } else if (distPath < 4.2) {
      // Blend mud to grass
      const t = (distPath - 2.2) / 2.0;
      tempColor.copy(colorMudPath).lerp(colorGrassBase, t);
    } else if (inCrater) {
      tempColor.copy(colorCraterEarth);
    } else if (vy > 3.0) {
      // High rocky peaks
      const t = Math.min(1.0, (vy - 3.0) / 2.5);
      tempColor.copy(colorGrassHigh).lerp(colorRock, t);
    } else {
      // Grass fields with subtle height variation
      const noise = (Math.sin(vx * 0.4) * Math.cos(vz * 0.4) + 1) * 0.5;
      tempColor.copy(colorGrassBase).lerp(colorGrassHigh, noise * 0.4);
    }

    colors[i * 3] = tempColor.r;
    colors[i * 3 + 1] = tempColor.g;
    colors[i * 3 + 2] = tempColor.b;
  }

  planeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  planeGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.1,
    flatShading: false,
  });

  const terrain = new THREE.Mesh(planeGeo, terrainMat);
  terrain.name = 'TerrainMesh';
  terrain.receiveShadow = true;
  terrain.castShadow = true;
  root.add(terrain);

  // ---------------------------------------------------------------------------
  // 6. PROCEDURAL PROPS & FORTIFICATIONS
  // ---------------------------------------------------------------------------

  // Material cache
  const matConcrete = new THREE.MeshStandardMaterial({ color: 0x6e706e, roughness: 0.9, metalness: 0.1 });
  const matDarkMetal = new THREE.MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.5, metalness: 0.8 });
  const matWood = new THREE.MeshStandardMaterial({ color: 0x54402b, roughness: 0.8, metalness: 0.05 });
  const matSandbag = new THREE.MeshStandardMaterial({ color: 0x948261, roughness: 0.95, metalness: 0.05 });
  const matWater = new THREE.MeshStandardMaterial({
    color: 0x232b20,
    roughness: 0.1,
    metalness: 0.7,
    transparent: true,
    opacity: 0.85,
  });
  const matCharredWood = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.95, metalness: 0.05 });
  const matSmoke = new THREE.MeshStandardMaterial({
    color: 0x555555,
    transparent: true,
    opacity: 0.4,
    roughness: 1.0,
  });

  // Dynamic animation reference lists
  const craterWaterMeshes: THREE.Mesh[] = [];
  const smokeParticles: { mesh: THREE.Mesh; initialY: number; speed: number; phase: number }[] = [];
  let bunkerBeaconLight: THREE.PointLight | null = null;
  let bunkerBeaconMesh: THREE.Mesh | null = null;
  let flagMesh: THREE.Mesh | null = null;
  const flagOriginalPositions: Float32Array | null = null;

  // --- A. COMMAND BUNKER ---
  function buildCommandBunker() {
    const bunkerGroup = new THREE.Group();
    bunkerGroup.position.copy(bunkerCenter);
    bunkerGroup.position.y = heightAt(bunkerCenter.x, bunkerCenter.z);

    // Main Bunker Concrete Core (Octagonal bunker)
    const bunkerBodyGeo = new THREE.CylinderGeometry(5.5, 6.2, 3.2, 8);
    const bunkerBody = new THREE.Mesh(bunkerBodyGeo, matConcrete);
    bunkerBody.position.y = 1.6;
    bunkerBody.castShadow = true;
    bunkerBody.receiveShadow = true;
    bunkerGroup.add(bunkerBody);

    // Reinforced Roof Slab
    const roofGeo = new THREE.CylinderGeometry(6.5, 6.5, 0.6, 8);
    const roof = new THREE.Mesh(roofGeo, matConcrete);
    roof.position.y = 3.5;
    roof.castShadow = true;
    roofGroup(bunkerGroup, roof);

    // Armored Blast Door
    const doorGeo = new THREE.BoxGeometry(1.6, 2.2, 0.4);
    const door = new THREE.Mesh(doorGeo, matDarkMetal);
    door.position.set(0, 1.1, 5.8);
    door.castShadow = true;
    bunkerGroup.add(door);

    // Vision Slits (Dark metallic recesses)
    const slitGeo = new THREE.BoxGeometry(1.2, 0.3, 0.5);
    const slitPositions = [
      new THREE.Vector3(-3.5, 2.3, 3.5),
      new THREE.Vector3(3.5, 2.3, 3.5),
      new THREE.Vector3(-4.8, 2.3, 0),
      new THREE.Vector3(4.8, 2.3, 0),
    ];
    slitPositions.forEach(pos => {
      const slit = new THREE.Mesh(slitGeo, matDarkMetal);
      slit.position.copy(pos);
      slit.lookAt(bunkerGroup.position.clone().add(pos.clone().multiplyScalar(2)));
      bunkerGroup.add(slit);
    });

    // Sandbag Ring on Roof
    const sandbagRingGroup = new THREE.Group();
    sandbagRingGroup.position.y = 4.0;
    const countBags = 16;
    const bagGeo = new THREE.BoxGeometry(0.8, 0.35, 0.5);
    for (let i = 0; i < countBags; i++) {
      const angle = (i / countBags) * Math.PI * 2;
      const bag = new THREE.Mesh(bagGeo, matSandbag);
      bag.position.set(Math.cos(angle) * 5.2, 0, Math.sin(angle) * 5.2);
      bag.rotation.y = -angle;
      bag.castShadow = true;
      sandbagRingGroup.add(bag);
    }
    bunkerGroup.add(sandbagRingGroup);

    // Communication Antenna Dish
    const dishMastGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.0);
    const dishMast = new THREE.Mesh(dishMastGeo, matDarkMetal);
    dishMast.position.set(-3.0, 5.2, -2.0);
    bunkerGroup.add(dishMast);

    const dishGeo = new THREE.CylinderGeometry(1.2, 0.2, 0.3, 12, 1, true);
    const dish = new THREE.Mesh(dishGeo, matDarkMetal);
    dish.position.set(-3.0, 6.4, -2.0);
    dish.rotation.x = Math.PI * 0.3;
    bunkerGroup.add(dish);

    // Warning Beacon Tower & Light
    const beaconBaseGeo = new THREE.CylinderGeometry(0.3, 0.4, 0.8, 8);
    const beaconBase = new THREE.Mesh(beaconBaseGeo, matDarkMetal);
    beaconBase.position.set(2.8, 4.2, 2.8);
    bunkerGroup.add(beaconBase);

    const beaconGlassGeo = new THREE.SphereGeometry(0.35, 12, 12);
    const matBeaconGlass = new THREE.MeshStandardMaterial({
      color: 0xff1100,
      emissive: 0xff1100,
      emissiveIntensity: 1.5,
      roughness: 0.1,
    });
    bunkerBeaconMesh = new THREE.Mesh(beaconGlassGeo, matBeaconGlass);
    bunkerBeaconMesh.position.set(2.8, 4.7, 2.8);
    bunkerGroup.add(bunkerBeaconMesh);

    bunkerBeaconLight = new THREE.PointLight(0xff2200, 3.0, 15);
    bunkerBeaconLight.position.set(2.8, 4.9, 2.8);
    bunkerGroup.add(bunkerBeaconLight);

    // Waving Military Flag
    const flagPoleGeo = new THREE.CylinderGeometry(0.06, 0.06, 4.5);
    const flagPole = new THREE.Mesh(flagPoleGeo, matDarkMetal);
    flagPole.position.set(0, 6.0, 0);
    bunkerGroup.add(flagPole);

    const flagGeo = new THREE.PlaneGeometry(1.8, 1.1, 8, 4);
    flagGeo.translate(0.9, 0, 0); // Origin at pole hinge
    const flagMat = new THREE.MeshStandardMaterial({
      color: 0xc73b2c, // Military red banner
      side: THREE.DoubleSide,
      roughness: 0.7,
    });
    flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(0, 7.6, 0);
    flagMesh.castShadow = true;
    bunkerGroup.add(flagMesh);

    root.add(bunkerGroup);
  }

  function roofGroup(parent: THREE.Group, mesh: THREE.Mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }

  buildCommandBunker();

  // --- B. DUGOUT TRENCHES & WOODEN DUCKBOARDS ---
  function buildTrenchesAndDuckboards() {
    const trenchGroup = new THREE.Group();
    trenchGroup.name = 'Trenches';

    // Duckboards along sunken path between waypoints 2 and 4
    const curvePoints = pathCurve.getSpacedPoints(60);
    const plankGeo = new THREE.BoxGeometry(2.4, 0.1, 0.35);

    for (let i = 15; i < 35; i++) {
      const pt = curvePoints[i];
      const nextPt = curvePoints[i + 1] || pt;
      const tangent = new THREE.Vector3().subVectors(nextPt, pt).normalize();
      const angle = Math.atan2(tangent.x, tangent.z);

      // Duckboard frame plank
      const board = new THREE.Mesh(plankGeo, matWood);
      const groundY = heightAt(pt.x, pt.z);
      board.position.set(pt.x, groundY + 0.05, pt.z);
      board.rotation.y = angle + Math.PI / 2;
      board.receiveShadow = true;
      trenchGroup.add(board);
    }

    root.add(trenchGroup);
  }
  buildTrenchesAndDuckboards();

  // --- C. CONCRETE DRAGON'S TEETH (CHOKEPOINT) ---
  function buildDragonsTeeth() {
    const teethGroup = new THREE.Group();
    teethGroup.name = 'DragonsTeethChokepoint';

    // Chokepoint area around (18, 0, 12)
    const chokepointCenter = new THREE.Vector3(18, 0, 12);
    const pyramidGeo = new THREE.ConeGeometry(1.2, 1.8, 4); // 4-faced pyramid
    pyramidGeo.rotateY(Math.PI / 4);

    const rows = 2;
    const teethPerRow = 6;
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < teethPerRow; i++) {
        // Leave central gap of 5m for convoy track
        const offsetSide = i < 3 ? -5.5 - i * 1.8 : 5.5 + (i - 3) * 1.8;
        const x = chokepointCenter.x + offsetSide;
        const z = chokepointCenter.z + (r - 0.5) * 3.0;
        const y = heightAt(x, z) + 0.9;

        const tooth = new THREE.Mesh(pyramidGeo, matConcrete);
        tooth.position.set(x, y, z);
        tooth.rotation.y = (i * 0.3) + (r * 0.5);
        tooth.castShadow = true;
        tooth.receiveShadow = true;
        teethGroup.add(tooth);
      }
    }

    root.add(teethGroup);
  }
  buildDragonsTeeth();

  // --- D. BARBED WIRE OBSTACLES ---
  function buildBarbedWire() {
    const wireGroup = new THREE.Group();
    wireGroup.name = 'BarbedWireObstacles';

    const stakeGeo = new THREE.BoxGeometry(0.12, 1.6, 0.12);
    const coilGeo = new THREE.TorusGeometry(0.6, 0.04, 6, 16);

    // Locations along flank ridges
    const obstacleLocations = [
      { x: -5, z: 2, count: 5, dirX: 1, dirZ: 0 },
      { x: 22, z: 24, count: 6, dirX: 0, dirZ: 1 },
      { x: -22, z: -12, count: 4, dirX: 0.7, dirZ: 0.7 },
    ];

    obstacleLocations.forEach(loc => {
      for (let i = 0; i < loc.count; i++) {
        const px = loc.x + i * loc.dirX * 2.2;
        const pz = loc.z + i * loc.dirZ * 2.2;
        const py = heightAt(px, pz);

        // X-Stakes
        const stake1 = new THREE.Mesh(stakeGeo, matWood);
        stake1.position.set(px, py + 0.7, pz);
        stake1.rotation.z = 0.35;
        stake1.castShadow = true;

        const stake2 = new THREE.Mesh(stakeGeo, matWood);
        stake2.position.set(px, py + 0.7, pz);
        stake2.rotation.z = -0.35;
        stake2.castShadow = true;

        wireGroup.add(stake1);
        wireGroup.add(stake2);

        // Coil of barbed wire
        const coil = new THREE.Mesh(coilGeo, matDarkMetal);
        coil.position.set(px, py + 0.6, pz);
        coil.rotation.y = Math.atan2(loc.dirZ, loc.dirX);
        wireGroup.add(coil);
      }
    });

    root.add(wireGroup);
  }
  buildBarbedWire();

  // --- E. BOMB CRATERS WITH MUDDY WATER ---
  function buildCratersWater() {
    const craterGroup = new THREE.Group();
    craterGroup.name = 'BombCraters';

    craters.forEach(c => {
      const waterRadius = c.radius * 0.65;
      const waterGeo = new THREE.CircleGeometry(waterRadius, 24);
      waterGeo.rotateX(-Math.PI / 2);

      const waterMesh = new THREE.Mesh(waterGeo, matWater.clone());
      const waterY = heightAt(c.x, c.z) + 0.15;
      waterMesh.position.set(c.x, waterY, c.z);
      waterMesh.receiveShadow = true;

      craterGroup.add(waterMesh);
      craterWaterMeshes.push(waterMesh);
    });

    root.add(craterGroup);
  }
  buildCratersWater();

  // --- F. CHARRED TREES & SMOKING WRECKAGE ---
  function buildPerimeterDetails() {
    const detailsGroup = new THREE.Group();
    detailsGroup.name = 'CharredTreesAndWreckage';

    // Charred burnt tree stumps
    const treePositions = [
      { x: -44, z: 15 }, { x: -38, z: -35 }, { x: -42, z: 38 },
      { x: 42, z: 42 }, { x: 44, z: -20 }, { x: -10, z: 44 },
    ];

    const trunkGeo = new THREE.CylinderGeometry(0.3, 0.45, 3.5, 7);
    const branchGeo = new THREE.CylinderGeometry(0.08, 0.15, 1.8, 5);

    treePositions.forEach((pos, idx) => {
      const tree = new THREE.Group();
      const groundY = heightAt(pos.x, pos.z);
      tree.position.set(pos.x, groundY, pos.z);

      const trunk = new THREE.Mesh(trunkGeo, matCharredWood);
      trunk.position.y = 1.75;
      trunk.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.15;
      trunk.castShadow = true;
      tree.add(trunk);

      // Broken branches
      const branch1 = new THREE.Mesh(branchGeo, matCharredWood);
      branch1.position.set(0.2, 2.5, 0);
      branch1.rotation.z = -0.8;
      branch1.castShadow = true;
      tree.add(branch1);

      detailsGroup.add(tree);

      // Add smoke rising from 2 burned trees
      if (idx < 2) {
        for (let s = 0; s < 3; s++) {
          const smokeGeo = new THREE.DodecahedronGeometry(0.4 + s * 0.25);
          const smoke = new THREE.Mesh(smokeGeo, matSmoke);
          const sy = groundY + 3.0 + s * 0.8;
          smoke.position.set(pos.x + (Math.random() - 0.5) * 0.4, sy, pos.z + (Math.random() - 0.5) * 0.4);
          detailsGroup.add(smoke);
          smokeParticles.push({
            mesh: smoke,
            initialY: sy,
            speed: 0.6 + s * 0.2,
            phase: s * 1.5 + idx,
          });
        }
      }
    });

    // Destroyed Tank Wreckage Hull at crater 2
    const wreckGroup = new THREE.Group();
    const wreckPos = new THREE.Vector3(12, heightAt(12, -16), -16);
    wreckGroup.position.copy(wreckPos);
    wreckGroup.rotation.y = 0.8;
    wreckGroup.rotation.z = 0.25; // Tilted into crater

    const wreckBodyGeo = new THREE.BoxGeometry(3.2, 1.2, 2.0);
    const wreckBody = new THREE.Mesh(wreckBodyGeo, matCharredWood);
    wreckBody.castShadow = true;
    wreckGroup.add(wreckBody);

    const wreckTurretGeo = new THREE.CylinderGeometry(0.9, 1.1, 0.8, 8);
    const wreckTurret = new THREE.Mesh(wreckTurretGeo, matCharredWood);
    wreckTurret.position.set(-0.3, 0.9, 0);
    wreckTurret.castShadow = true;
    wreckGroup.add(wreckTurret);

    const wreckBarrelGeo = new THREE.CylinderGeometry(0.12, 0.12, 2.2);
    wreckBarrelGeo.rotateZ(Math.PI / 2);
    const wreckBarrel = new THREE.Mesh(wreckBarrelGeo, matCharredWood);
    wreckBarrel.position.set(1.1, 0.9, 0);
    wreckBarrel.castShadow = true;
    wreckGroup.add(wreckBarrel);

    detailsGroup.add(wreckGroup);

    // Smoke rising from tank wreckage
    for (let s = 0; s < 4; s++) {
      const smokeGeo = new THREE.DodecahedronGeometry(0.5 + s * 0.3);
      const smoke = new THREE.Mesh(smokeGeo, matSmoke);
      const sy = wreckPos.y + 1.5 + s * 0.9;
      smoke.position.set(wreckPos.x + (Math.random() - 0.5) * 0.5, sy, wreckPos.z + (Math.random() - 0.5) * 0.5);
      detailsGroup.add(smoke);
      smokeParticles.push({
        mesh: smoke,
        initialY: sy,
        speed: 0.8,
        phase: s * 1.2,
      });
    }

    root.add(detailsGroup);
  }
  buildPerimeterDetails();

  // --- G. REINFORCED BUILD PLATFORMS ---
  function buildPlatformsVisuals() {
    const platformGroup = new THREE.Group();
    platformGroup.name = 'BuildPlatforms';

    const slabGeo = new THREE.CylinderGeometry(1.0, 1.0, 0.15, 12);
    const ringGeo = new THREE.RingGeometry(0.95, 1.15, 16);
    ringGeo.rotateX(-Math.PI / 2);

    const matRing = new THREE.MeshStandardMaterial({
      color: 0xda9100, // Tactical yellow marker
      emissive: 0x442a00,
      roughness: 0.4,
      side: THREE.DoubleSide,
    });

    buildPlatforms.forEach(p => {
      const pY = heightAt(p.x, p.z);

      const slab = new THREE.Mesh(slabGeo, matConcrete);
      slab.position.set(p.x, pY + 0.05, p.z);
      slab.scale.set(p.radius, 1.0, p.radius);
      slab.receiveShadow = true;
      platformGroup.add(slab);

      const ring = new THREE.Mesh(ringGeo, matRing);
      ring.position.set(p.x, pY + 0.14, p.z);
      ring.scale.set(p.radius, p.radius, 1.0);
      platformGroup.add(ring);
    });

    root.add(platformGroup);
  }
  buildPlatformsVisuals();

  // ---------------------------------------------------------------------------
  // 7. PATHING FUNCTIONS & UPDATE LOOP
  // ---------------------------------------------------------------------------
  function getPathCurve(): THREE.CatmullRomCurve3 {
    return pathCurve;
  }

  function getPointAt(t: number): THREE.Vector3 {
    const clampedT = Math.max(0, Math.min(1, t));
    const pt = pathCurve.getPointAt(clampedT);
    // Align point Y with heightAt
    pt.y = heightAt(pt.x, pt.z);
    return pt;
  }

  function getTangentAt(t: number): THREE.Vector3 {
    const clampedT = Math.max(0, Math.min(1, t));
    return pathCurve.getTangentAt(clampedT);
  }

  function update(_dt: number, elapsed: number): void {
    // 1. Bunker Flashing Red Warning Beacon
    if (bunkerBeaconLight && bunkerBeaconMesh) {
      const pulse = Math.sin(elapsed * 7.0) * 0.5 + 0.5;
      bunkerBeaconLight.intensity = 1.0 + pulse * 4.0;

      const mat = bunkerBeaconMesh.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.emissiveIntensity = 0.8 + pulse * 2.2;
      }
    }

    // 2. Waving Flag Animation
    if (flagMesh) {
      const pos = flagMesh.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        // Wave displacement increases along width of flag
        const wave = Math.sin(elapsed * 5.0 - x * 3.0) * 0.15 * x;
        pos.setZ(i, wave);
      }
      pos.needsUpdate = true;
    }

    // 3. Water Ripple Animation in Craters
    craterWaterMeshes.forEach((wMesh, idx) => {
      const mat = wMesh.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.opacity = 0.8 + Math.sin(elapsed * 2.0 + idx) * 0.08;
      }
    });

    // 4. Smoke Particle Updates
    smokeParticles.forEach(sp => {
      const heightOffset = ((elapsed * sp.speed + sp.phase) % 4.0);
      sp.mesh.position.y = sp.initialY + heightOffset;
      const scale = 1.0 + heightOffset * 0.4;
      sp.mesh.scale.set(scale, scale, scale);

      const mat = sp.mesh.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.opacity = Math.max(0, 0.45 * (1.0 - heightOffset / 4.0));
      }
    });
  }

  return {
    root,
    terrain,
    heightAt,
    pathCurve,
    canBuildTower,
    getPathCurve,
    getPointAt,
    getTangentAt,
    update,
  };
}
