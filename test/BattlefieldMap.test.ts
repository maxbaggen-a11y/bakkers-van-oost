import { createBattlefieldMap } from '../BattlefieldMap';
import * as THREE from 'three';
import assert from 'assert';

console.log('--- Starting BattlefieldMap Automated Test Suite ---');

// 1. Factory Function Execution
const map = createBattlefieldMap({ mapSize: 100, segments: 64 });

assert.ok(map.root instanceof THREE.Group, 'map.root must be a THREE.Group');
assert.ok(map.terrain instanceof THREE.Mesh, 'map.terrain must be a THREE.Mesh');
assert.strictEqual(typeof map.heightAt, 'function', 'map.heightAt must be a function');
assert.ok(map.pathCurve instanceof THREE.CatmullRomCurve3, 'map.pathCurve must be a CatmullRomCurve3');
assert.strictEqual(typeof map.canBuildTower, 'function', 'map.canBuildTower must be a function');
assert.strictEqual(typeof map.getPathCurve, 'function', 'map.getPathCurve must be a function');
assert.strictEqual(typeof map.getPointAt, 'function', 'map.getPointAt must be a function');
assert.strictEqual(typeof map.getTangentAt, 'function', 'map.getTangentAt must be a function');
assert.strictEqual(typeof map.update, 'function', 'map.update must be a function');

console.log('✓ Factory function return interface verified.');

// 2. Exact Height Matching Test
const terrainGeo = map.terrain.geometry as THREE.BufferGeometry;
const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
let maxDelta = 0;

for (let i = 0; i < posAttr.count; i += 10) {
  const vx = posAttr.getX(i);
  const vy = posAttr.getY(i);
  const vz = posAttr.getZ(i);

  const expectedY = map.heightAt(vx, vz);
  const delta = Math.abs(vy - expectedY);
  if (delta > maxDelta) maxDelta = delta;

  assert.ok(delta < 0.001, `Height mismatch at (${vx}, ${vz}): mesh=${vy}, calculated=${expectedY}`);
}
console.log(`✓ Terrain mesh Y positions match heightAt(x, z) exactly (max delta: ${maxDelta.toFixed(6)}).`);

// 3. Pathing API Test
const pStart = map.getPointAt(0);
const pMid = map.getPointAt(0.5);
const pEnd = map.getPointAt(1);

assert.ok(pStart instanceof THREE.Vector3, 'getPointAt(0) returns Vector3');
assert.ok(pMid instanceof THREE.Vector3, 'getPointAt(0.5) returns Vector3');
assert.ok(pEnd instanceof THREE.Vector3, 'getPointAt(1) returns Vector3');

assert.strictEqual(pStart.y, map.heightAt(pStart.x, pStart.z), 'Point Y matches heightAt at t=0');
assert.strictEqual(pMid.y, map.heightAt(pMid.x, pMid.z), 'Point Y matches heightAt at t=0.5');

const tanStart = map.getTangentAt(0);
assert.ok(Math.abs(tanStart.length() - 1.0) < 0.01, 'getTangentAt returns normalized vector');

console.log('✓ Pathing API getPathCurve(), getPointAt(), getTangentAt() verified.');

// 4. Build Validation Test (canBuildTower)
// Cannot build directly on path
const canBuildOnPath = map.canBuildTower(-42, -42, 2.0);
assert.strictEqual(canBuildOnPath, false, 'canBuildTower should return false on convoy path');

// Cannot build inside bunker footprint
const canBuildOnBunker = map.canBuildTower(36, -40, 2.0);
assert.strictEqual(canBuildOnBunker, false, 'canBuildTower should return false on bunker site');

// Cannot build inside bomb crater
const canBuildInCrater = map.canBuildTower(-18, 20, 2.0);
assert.strictEqual(canBuildInCrater, false, 'canBuildTower should return false inside crater');

// Cannot build out of bounds
const canBuildOutOfBounds = map.canBuildTower(55, 55, 2.0);
assert.strictEqual(canBuildOutOfBounds, false, 'canBuildTower should return false out of bounds');

// CAN build on designated build platform
const canBuildOnPlatform = map.canBuildTower(-35, -10, 1.5);
assert.strictEqual(canBuildOnPlatform, true, 'canBuildTower should return true on build platform');

console.log('✓ Build validation logic canBuildTower() verified.');

// 5. Update Loop Test
assert.doesNotThrow(() => {
  for (let step = 0; step < 60; step++) {
    map.update(0.016, step * 0.016);
  }
}, 'map.update() should run without errors');

console.log('✓ Update loop animation iterations executed cleanly.');
console.log('--- ALL TESTS PASSED SUCCESSFULLY! ---');
