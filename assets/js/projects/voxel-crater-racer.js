(function() {
  const THREE_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

  function ensureThreeLoaded() {
    if (window.THREE) return Promise.resolve(window.THREE);
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${THREE_CDN}"]`);
      if (existing) {
        const poll = setInterval(() => {
          if (window.THREE) {
            clearInterval(poll);
            resolve(window.THREE);
          }
        }, 25);
        setTimeout(() => {
          clearInterval(poll);
          if (window.THREE) resolve(window.THREE);
          else reject(new Error('Three.js load timeout'));
        }, 10000);
        return;
      }
      const script = document.createElement('script');
      script.src = THREE_CDN;
      script.crossOrigin = 'anonymous';
      script.onload = () => resolve(window.THREE);
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  // Clean up any prior instance if re-entered via SPA router
  if (typeof window.__disposeVoxelCraterRacer === 'function') {
    window.__disposeVoxelCraterRacer();
  }

  ensureThreeLoaded().then((THREE) => {
    const container = document.getElementById('racer-canvas-container');
    const viewportShell = document.getElementById('racer-viewport-shell');
    if (!container || !viewportShell) return;
    // Three.js Scene, Exponential Fog & Neon Lighting
    const WORLD_SIZE = 960;
    const HALF_WORLD = WORLD_SIZE * 0.5;
    const SEGMENTS = 220;
    const GRID_STRIDE = SEGMENTS + 1;
    const CELL_SIZE = WORLD_SIZE / SEGMENTS;

    const PALETTE = {
      spaceBg: 0x0b0f19,
      cyan: 0x00f0ff,
      pink: 0xff2a85,
      hullDark: 0x12192b,
      hullMid: 0x1e2942,
      hullLight: 0x33456b
    };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(PALETTE.spaceBg);
    scene.fog = new THREE.FogExp2(PALETTE.spaceBg, 0.0036);

    const initWidth = Math.max(container.clientWidth, 320);
    const initHeight = Math.max(container.clientHeight, 320);

    const camera = new THREE.PerspectiveCamera(62, initWidth / initHeight, 0.25, 950);
    camera.position.set(0, 14, 108);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(initWidth, initHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Ambient + Directional + Dynamic Neon Point Lights
    const ambientLight = new THREE.AmbientLight(0x1f2b4d, 0.85);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x3166a8, 0x090c18, 0.78);
    scene.add(hemiLight);

    const moonDirLight = new THREE.DirectionalLight(0x88f4ff, 0.92);
    moonDirLight.position.set(140, 210, -110);
    scene.add(moonDirLight);

    const pinkRimDirLight = new THREE.DirectionalLight(0xff2a85, 0.42);
    pinkRimDirLight.position.set(-160, 95, 130);
    scene.add(pinkRimDirLight);

    // Dynamic Neon Point Lights hovering across crater basins
    const craterBeacons = [];
    const beaconColors = [
      PALETTE.cyan, PALETTE.pink, PALETTE.cyan,
      PALETTE.pink, PALETTE.cyan, PALETTE.pink
    ];
    for (let i = 0; i < beaconColors.length; i++) {
      const light = new THREE.PointLight(beaconColors[i], 3.4, 290, 1.35);
      scene.add(light);

      const orbGeo = new THREE.OctahedronGeometry(1.7, 0);
      const orbMat = new THREE.MeshBasicMaterial({
        color: beaconColors[i]
      });
      const orbMesh = new THREE.Mesh(orbGeo, orbMat);
      scene.add(orbMesh);

      craterBeacons.push({
        light,
        orbMesh,
        baseX: 0,
        baseY: 22,
        baseZ: 0,
        orbitRadius: 20 + (i % 3) * 10,
        speed: 0.45 + i * 0.11,
        phase: i * 1.05
      });
    }

    // Sky Star & Cyber Dust Field inside WebGL Scene
    const skyParticlesGeo = new THREE.BufferGeometry();
    const starCount = 1400;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 80 + Math.random() * 440;
      starPositions[i * 3] = Math.cos(angle) * dist;
      starPositions[i * 3 + 1] = 38 + Math.random() * 210;
      starPositions[i * 3 + 2] = Math.sin(angle) * dist;

      const pick = Math.random();
      if (pick < 0.35) {
        starColors[i * 3] = 0.0;
        starColors[i * 3 + 1] = 0.94;
        starColors[i * 3 + 2] = 1.0;
      } else if (pick < 0.58) {
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.16;
        starColors[i * 3 + 2] = 0.52;
      } else {
        starColors[i * 3] = 0.82;
        starColors[i * 3 + 1] = 0.91;
        starColors[i * 3 + 2] = 1.0;
      }
    }
    skyParticlesGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    skyParticlesGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const skyParticlesMat = new THREE.PointsMaterial({
      size: 1.65,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      fog: false
    });
    const skyField = new THREE.Points(skyParticlesGeo, skyParticlesMat);
    scene.add(skyField);
    // Procedural Multi-Octave Noise & Radial Crater Heightmap
    let currentSeed = 4096;
    const heightGrid = new Float32Array(GRID_STRIDE * GRID_STRIDE);
    let cratersList = [];
    let terrainMesh = null;
    let terrainWireMesh = null;
    const propsGroup = new THREE.Group();
    scene.add(propsGroup);
    let boostRings = [];

    const CRATER_NAMES = [
      'Central Crater',
      'North Basin',
      'CYBER-TYCHO CRATER',
      'East Rim',
      'Deep Hollow',
      'West Trench',
      'South Bowl',
      'High Ridge',
      'ZERO-DAY IMPACT',
      'Flats'
    ];

    function mulberry32(seed) {
      let t = seed >>> 0;
      return function() {
        t += 0x6D2B79F5;
        let r = Math.imul(t ^ (t >>> 15), 1 | t);
        r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
        return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
      };
    }

    function hash2D(ix, iz, seed) {
      let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
      n = (n ^ (n >>> 13)) >>> 0;
      n = Math.imul(n, 1274126177) >>> 0;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    }

    function smoothstep(t) {
      return t * t * (3 - 2 * t);
    }

    function valueNoise2D(x, z, seed) {
      const ix = Math.floor(x);
      const iz = Math.floor(z);
      const fx = smoothstep(x - ix);
      const fz = smoothstep(z - iz);

      const v00 = hash2D(ix, iz, seed);
      const v10 = hash2D(ix + 1, iz, seed);
      const v01 = hash2D(ix, iz + 1, seed);
      const v11 = hash2D(ix + 1, iz + 1, seed);

      const nx0 = v00 + (v10 - v00) * fx;
      const nx1 = v01 + (v11 - v01) * fx;
      return (nx0 + (nx1 - nx0) * fz) * 2 - 1;
    }

    function fbmNoise(x, z, seed) {
      let sum = 0;
      let amp = 1.0;
      let freq = 1.0;
      let norm = 0;
      for (let octave = 0; octave < 4; octave++) {
        sum += valueNoise2D(x * freq, z * freq, seed + octave * 97) * amp;
        norm += amp;
        amp *= 0.5;
        freq *= 2.12;
      }
      return sum / norm;
    }

    function computeTerrainElevation(x, z, seed, craters) {
      // Multi-octave rugged lunar noise
      const macro = fbmNoise(x * 0.0042, z * 0.0042, seed) * 13.5;
      const ridge = (1 - Math.abs(valueNoise2D(x * 0.0085, z * 0.0085, seed + 311))) * 5.5 - 2.5;
      const detail = valueNoise2D(x * 0.032, z * 0.032, seed + 619) * 1.45;

      let h = macro + ridge + detail;

      // Subtle voxel terrace quantization blend for crisp stepped strata
      const voxelStep = 1.4;
      const quantized = Math.round(h / voxelStep) * voxelStep;
      h = h * 0.74 + quantized * 0.26;

      // Radial distance math for stamping deep rugged craters + raised ejecta rims
      for (let i = 0; i < craters.length; i++) {
        const c = craters[i];
        const dx = x - c.x;
        const dz = z - c.z;
        const distSq = dx * dx + dz * dz;
        if (distSq > c.cutoffSq) continue;

        const dist = Math.sqrt(distSq);
        const theta = Math.atan2(dz, dx);
        const rimWobble = 1 + 0.048 * Math.sin(theta * 5 + c.phase) + 0.03 * Math.cos(theta * 8 - c.phase);
        const r = dist / (c.radius * rimWobble);

        if (r < 1.0) {
          // Deep parabolic impact cavity
          const cavity = Math.pow(1 - r * r, 1.35);
          h -= c.depth * cavity;

          // Rugged crater floor micro-roughness
          h += valueNoise2D(x * 0.055, z * 0.055, seed + i * 37) * 0.85 * cavity;

          // Central rebound peak on major craters
          if (c.centralPeak > 0 && r < 0.34) {
            const p = 1 - (r / 0.34) * (r / 0.34);
            h += c.centralPeak * p * p;
          }
        }

        // Uplifted ejecta rim ramp (great for high-speed jumps)
        if (r > 0.68 && r < 1.52) {
          const rimDelta = (r - 1.03) / 0.18;
          const rimLift = c.rimHeight * Math.exp(-rimDelta * rimDelta);
          h += rimLift;
        }
      }

      // Smooth outer canyon containment rim near map edges
      const edgeDist = Math.max(Math.abs(x), Math.abs(z));
      if (edgeDist > HALF_WORLD - 85) {
        const t = (edgeDist - (HALF_WORLD - 85)) / 85;
        h += t * t * 42;
      }

      return h;
    }

    function clearGroup(group) {
      while (group.children.length > 0) {
        const child = group.children[0];
        group.remove(child);
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
          else child.material.dispose();
        }
      }
    }

    function buildCraterTerrain(seed) {
      currentSeed = seed;
      const rand = mulberry32(seed);
      const seedLabel = document.getElementById('meta-seed-val');
      if (seedLabel) seedLabel.textContent = `#CR-${seed}`;

      // Stamp flagship central singularity crater + surrounding crater field
      cratersList = [{
        x: 0,
        z: 0,
        radius: 96,
        depth: 31,
        rimHeight: 9.2,
        centralPeak: 9.5,
        phase: rand() * Math.PI * 2,
        name: CRATER_NAMES[0],
        cutoffSq: Math.pow(96 * 1.6, 2)
      }];

      const targetCraters = 21;
      let attempts = 0;
      while (cratersList.length < targetCraters && attempts < 220) {
        attempts++;
        const angle = rand() * Math.PI * 2;
        const ringDist = 115 + rand() * 290;
        const cx = Math.cos(angle) * ringDist;
        const cz = Math.sin(angle) * ringDist;
        if (Math.abs(cx) > HALF_WORLD - 95 || Math.abs(cz) > HALF_WORLD - 95) continue;

        // Keep immediate spawn overlook clear of deep pits
        const distSpawn = Math.hypot(cx - 0, cz - 118);
        if (distSpawn < 38) continue;

        const radius = 24 + Math.pow(rand(), 1.35) * 62;
        let tooClose = false;
        for (let k = 0; k < cratersList.length; k++) {
          const other = cratersList[k];
          const d = Math.hypot(cx - other.x, cz - other.z);
          if (d < (radius + other.radius) * 0.62) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const depth = radius * (0.28 + rand() * 0.12);
        const rimHeight = radius * (0.085 + rand() * 0.04);
        const centralPeak = radius > 56 ? depth * 0.28 : 0;

        cratersList.push({
          x: cx,
          z: cz,
          radius,
          depth,
          rimHeight,
          centralPeak,
          phase: rand() * Math.PI * 2,
          name: CRATER_NAMES[cratersList.length % CRATER_NAMES.length],
          cutoffSq: Math.pow(radius * 1.6, 2)
        });
      }

      // Dispose old terrain meshes if regenerating
      if (terrainMesh) {
        scene.remove(terrainMesh);
        terrainMesh.geometry.dispose();
        terrainMesh.material.dispose();
      }
      if (terrainWireMesh) {
        scene.remove(terrainWireMesh);
        terrainWireMesh.geometry.dispose();
        terrainWireMesh.material.dispose();
      }

      const planeGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, SEGMENTS, SEGMENTS);
      planeGeo.rotateX(-Math.PI / 2);

      const posAttr = planeGeo.attributes.position;
      const colors = new Float32Array(posAttr.count * 3);
      const tmpColor = new THREE.Color();

      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        const vy = computeTerrainElevation(vx, vz, seed, cratersList);
        posAttr.setY(i, vy);
        heightGrid[i] = vy;

        // Cyberpunk altitude-driven vertex palette
        if (vy < -16) {
          // Glowing bioluminescent cyan fissure floor
          const t = Math.min(1, (-16 - vy) / 16);
          tmpColor.setRGB(
            0.02 + t * 0.0,
            0.14 + t * 0.34,
            0.26 + t * 0.44
          );
        } else if (vy < -3) {
          const t = (vy + 16) / 13;
          tmpColor.setRGB(
            0.04 + t * 0.04,
            0.09 + t * 0.03,
            0.18 + t * 0.04
          );
        } else if (vy < 7) {
          const t = (vy + 3) / 10;
          tmpColor.setRGB(
            0.07 + t * 0.06,
            0.10 + t * 0.05,
            0.20 + t * 0.09
          );
        } else {
          // High crater ejecta rims tinted cyber-violet / neon-pink
          const t = Math.min(1, (vy - 7) / 14);
          tmpColor.setRGB(
            0.15 + t * 0.34,
            0.11 + t * 0.04,
            0.29 + t * 0.22
          );
        }

        colors[i * 3] = tmpColor.r;
        colors[i * 3 + 1] = tmpColor.g;
        colors[i * 3 + 2] = tmpColor.b;
      }

      planeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      planeGeo.computeVertexNormals();

      const terrainMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        flatShading: true,
        roughness: 0.68,
        metalness: 0.26
      });

      terrainMesh = new THREE.Mesh(planeGeo, terrainMat);
      terrainMesh.receiveShadow = true;
      scene.add(terrainMesh);

      // Subtle Holographic Cyber Grid Overlay on Terrain
      const wireGeo = planeGeo.clone();
      const wireMat = new THREE.MeshBasicMaterial({
        color: PALETTE.cyan,
        wireframe: true,
        transparent: true,
        opacity: 0.065,
        depthWrite: false
      });
      terrainWireMesh = new THREE.Mesh(wireGeo, wireMat);
      terrainWireMesh.position.y = 0.06;
      scene.add(terrainWireMesh);

      // Position Dynamic Neon Crater Point Lights over top craters
      for (let i = 0; i < craterBeacons.length; i++) {
        const c = cratersList[i % cratersList.length];
        const b = craterBeacons[i];
        b.baseX = c.x;
        b.baseZ = c.z;
        b.baseY = sampleTerrainHeight(c.x, c.z) + 22 + (i % 2) * 8;
      }

      buildVoxelLandmarksAndGates(rand);
    }

    // Bilinear height sampling matching the PlaneGeometry grid
    function sampleTerrainHeight(x, z) {
      const clampedX = Math.max(-HALF_WORLD, Math.min(HALF_WORLD - 0.001, x));
      const clampedZ = Math.max(-HALF_WORLD, Math.min(HALF_WORLD - 0.001, z));

      const gx = (clampedX + HALF_WORLD) / CELL_SIZE;
      const gz = (clampedZ + HALF_WORLD) / CELL_SIZE;

      const ix = Math.min(SEGMENTS - 1, Math.max(0, Math.floor(gx)));
      const iz = Math.min(SEGMENTS - 1, Math.max(0, Math.floor(gz)));
      const fx = gx - ix;
      const fz = gz - iz;

      const i00 = iz * GRID_STRIDE + ix;
      const h00 = heightGrid[i00];
      const h10 = heightGrid[i00 + 1];
      const h01 = heightGrid[i00 + GRID_STRIDE];
      const h11 = heightGrid[i00 + GRID_STRIDE + 1];

      const hx0 = h00 + (h10 - h00) * fx;
      const hx1 = h01 + (h11 - h01) * fx;
      return hx0 + (hx1 - hx0) * fz;
    }

    // Populate Voxel Spires & Holographic Boost Rings across Craters
    function buildVoxelLandmarksAndGates(rand) {
      clearGroup(propsGroup);
      boostRings = [];

      // Voxel Crystal Monoliths around crater rims
      const spireGeo = new THREE.BoxGeometry(1, 1, 1);
      const spireDarkMat = new THREE.MeshStandardMaterial({
        color: 0x131b30,
        roughness: 0.45,
        metalness: 0.65
      });
      const spireCyanMat = new THREE.MeshBasicMaterial({
        color: PALETTE.cyan
      });
      const spirePinkMat = new THREE.MeshBasicMaterial({
        color: PALETTE.pink
      });

      for (let i = 0; i < 42; i++) {
        const c = cratersList[i % cratersList.length];
        const ang = rand() * Math.PI * 2;
        const r = c.radius * (1.02 + rand() * 0.22);
        const px = c.x + Math.cos(ang) * r;
        const pz = c.z + Math.sin(ang) * r;
        if (Math.abs(px) > HALF_WORLD - 55 || Math.abs(pz) > HALF_WORLD - 55) continue;
        if (Math.hypot(px, pz - 112) < 22) continue;

        const py = sampleTerrainHeight(px, pz);
        const h = 5 + rand() * 13;
        const w = 1.4 + rand() * 1.8;

        const pillar = new THREE.Mesh(spireGeo, spireDarkMat);
        pillar.scale.set(w, h, w);
        pillar.position.set(px, py + h * 0.45, pz);
        propsGroup.add(pillar);

        const cap = new THREE.Mesh(spireGeo, i % 2 === 0 ? spireCyanMat : spirePinkMat);
        cap.scale.set(w * 0.55, 1.4, w * 0.55);
        cap.position.set(px, py + h * 0.95 + 0.5, pz);
        propsGroup.add(cap);
      }

      // 8 Glowing Plasma Relay Gates arranged in a Crater Circuit (playable in any order)
      const gateWaypoints = [{
          x: 0,
          z: 12
        } // Gate 1: 82m straight ahead inside Singularity Caldera
      ];
      const loopGates = 7;
      for (let g = 0; g < loopGates; g++) {
        // Sweep counter-clockwise around surrounding craters at reachable 135-235m spacing
        const loopAngle = -Math.PI * 0.38 - (g / loopGates) * Math.PI * 1.72;
        const loopDist = 148 + (g % 2) * 58 + rand() * 28;
        let gx = Math.cos(loopAngle) * loopDist;
        let gz = Math.sin(loopAngle) * loopDist;

        // Snap subtly toward a nearby impact crater if one sits near this sector angle
        for (let k = 1; k < cratersList.length; k++) {
          const c = cratersList[k];
          if (Math.hypot(c.x - gx, c.z - gz) < 75) {
            gx = gx * 0.45 + c.x * 0.55;
            gz = gz * 0.45 + c.z * 0.55;
            break;
          }
        }

        // Ensure Gate 1 ahead is always the closest initial target from the (0, 94) launch rim
        const spawnDist = Math.hypot(gx, gz - 94);
        if (spawnDist < 118) {
          const pushScale = 118 / Math.max(1, spawnDist);
          gx *= pushScale;
          gz = 94 + (gz - 94) * pushScale;
        }

        gx = THREE.MathUtils.clamp(gx, -HALF_WORLD + 95, HALF_WORLD - 95);
        gz = THREE.MathUtils.clamp(gz, -HALF_WORLD + 95, HALF_WORLD - 95);
        gateWaypoints.push({
          x: gx,
          z: gz
        });
      }

      for (let i = 0; i < gateWaypoints.length; i++) {
        const wp = gateWaypoints[i];
        const prevWp = i === 0 ? {
          x: 0,
          z: 94
        } : gateWaypoints[i - 1];
        const gy = sampleTerrainHeight(wp.x, wp.z) + (i === 0 ? 7.4 : 5.8);

        const gateGroup = new THREE.Group();
        gateGroup.position.set(wp.x, gy, wp.z);
        gateGroup.rotation.y = Math.atan2(wp.x - prevWp.x, wp.z - prevWp.z);

        const torusGeo = new THREE.TorusGeometry(5.6, 0.34, 8, 24);
        const torusMat = new THREE.MeshBasicMaterial({
          color: PALETTE.cyan
        });
        const torus = new THREE.Mesh(torusGeo, torusMat);
        gateGroup.add(torus);

        const innerGeo = new THREE.TorusGeometry(4.65, 0.15, 6, 24);
        const innerMat = new THREE.MeshBasicMaterial({
          color: PALETTE.pink
        });
        const innerTorus = new THREE.Mesh(innerGeo, innerMat);
        gateGroup.add(innerTorus);

        propsGroup.add(gateGroup);
        boostRings.push({
          index: i + 1,
          group: gateGroup,
          outerMat: torusMat,
          innerMat,
          innerTorus,
          cleared: false,
          x: wp.x,
          y: gy,
          z: wp.z
        });
      }

      updateRingsCounter();
    }

    // 3D Vertical Holographic Beacon Beam highlighting the closest uncleared gate
    const targetGateBeacon = new THREE.Group();
    const beaconBeamGeo = new THREE.CylinderGeometry(0.25, 1.15, 68, 8, 1, true);
    const beaconBeamMat = new THREE.MeshBasicMaterial({
      color: PALETTE.cyan,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const beaconBeamMesh = new THREE.Mesh(beaconBeamGeo, beaconBeamMat);
    beaconBeamMesh.position.y = 36;
    targetGateBeacon.add(beaconBeamMesh);

    const beaconDiamondMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.45, 0),
      new THREE.MeshBasicMaterial({
        color: PALETTE.cyan
      })
    );
    beaconDiamondMesh.position.y = 9.4;
    targetGateBeacon.add(beaconDiamondMesh);
    scene.add(targetGateBeacon);

    function resetGatesCircuit() {
      for (let i = 0; i < boostRings.length; i++) {
        const r = boostRings[i];
        r.cleared = false;
        r.outerMat.color.setHex(PALETTE.cyan);
        r.innerMat.color.setHex(PALETTE.pink);
        r.group.scale.setScalar(1);
      }
      updateRingsCounter();
    }

    function updateRingsCounter() {
      const cleared = boostRings.filter(r => r.cleared).length;
      const el = document.getElementById('stat-rings-cleared');
      if (el) el.textContent = `${cleared} / ${boostRings.length}`;
    }
    // Modular Dual-Engine Podracer Model
    const podracerRoot = new THREE.Group();
    const podracerVisual = new THREE.Group();
    podracerRoot.add(podracerVisual);
    scene.add(podracerRoot);

    const hullDarkMat = new THREE.MeshStandardMaterial({
      color: PALETTE.hullDark,
      roughness: 0.38,
      metalness: 0.78
    });
    const hullMidMat = new THREE.MeshStandardMaterial({
      color: PALETTE.hullMid,
      roughness: 0.32,
      metalness: 0.72
    });
    const cyanGlowMat = new THREE.MeshBasicMaterial({
      color: PALETTE.cyan
    });
    const pinkGlowMat = new THREE.MeshBasicMaterial({
      color: PALETTE.pink
    });
    const flameMatLeft = new THREE.MeshBasicMaterial({
      color: PALETTE.cyan,
      transparent: true,
      opacity: 0.92
    });
    const flameMatRight = new THREE.MeshBasicMaterial({
      color: PALETTE.cyan,
      transparent: true,
      opacity: 0.92
    });

    const turbineRotors = [];
    const enginePods = [];
    const afterburnerCones = [];

    function createCylindricalEngine(sideSign, flameMat) {
      const engGroup = new THREE.Group();
      engGroup.position.set(sideSign * 2.15, 0.15, -3.55);

      // Main cylindrical turbine nacelle (local Z axis)
      const bodyGeo = new THREE.CylinderGeometry(0.56, 0.48, 4.3, 12);
      bodyGeo.rotateX(Math.PI / 2);
      const bodyMesh = new THREE.Mesh(bodyGeo, hullMidMat);
      bodyMesh.castShadow = true;
      engGroup.add(bodyMesh);

      // Voxel armor dorsal & side cowling blocks
      const dorsalGeo = new THREE.BoxGeometry(0.62, 0.32, 2.8);
      const dorsalMesh = new THREE.Mesh(dorsalGeo, hullDarkMat);
      dorsalMesh.position.set(0, 0.48, -0.1);
      engGroup.add(dorsalMesh);

      // Neon-cyan trim strip along outer nacelle
      const stripGeo = new THREE.BoxGeometry(0.1, 0.14, 3.6);
      const stripMesh = new THREE.Mesh(stripGeo, cyanGlowMat);
      stripMesh.position.set(sideSign * 0.56, 0.08, 0);
      engGroup.add(stripMesh);

      // Forward intake ring + spinning turbine blades
      const intakeRingGeo = new THREE.TorusGeometry(0.54, 0.09, 8, 16);
      const intakeRing = new THREE.Mesh(intakeRingGeo, cyanGlowMat);
      intakeRing.position.set(0, 0, -2.16);
      engGroup.add(intakeRing);

      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(0, 0, -2.05);
      const bladeGeo = new THREE.BoxGeometry(0.92, 0.08, 0.06);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(bladeGeo, pinkGlowMat);
        blade.rotation.z = (b * Math.PI) / 3;
        rotorGroup.add(blade);
      }
      engGroup.add(rotorGroup);
      turbineRotors.push(rotorGroup);

      // Three forward S-foil / voxel stabilizer vanes
      const finGeo = new THREE.BoxGeometry(0.65, 0.09, 1.05);
      const fin1 = new THREE.Mesh(finGeo, hullDarkMat);
      fin1.position.set(sideSign * 0.72, 0.25, -1.35);
      fin1.rotation.z = sideSign * 0.35;
      engGroup.add(fin1);

      const fin2 = new THREE.Mesh(finGeo, hullDarkMat);
      fin2.position.set(sideSign * 0.72, -0.25, -1.35);
      fin2.rotation.z = -sideSign * 0.35;
      engGroup.add(fin2);

      // Inner binder emitter pylon
      const pylonGeo = new THREE.BoxGeometry(0.55, 0.18, 0.34);
      const pylon = new THREE.Mesh(pylonGeo, hullDarkMat);
      pylon.position.set(-sideSign * 0.58, 0, -0.4);
      engGroup.add(pylon);

      const emitterNode = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.28), pinkGlowMat);
      emitterNode.position.set(-sideSign * 0.85, 0, -0.4);
      engGroup.add(emitterNode);

      // Rear exhaust nozzle + animated plasma afterburner cone
      const nozzleGeo = new THREE.CylinderGeometry(0.45, 0.36, 0.65, 12);
      nozzleGeo.rotateX(Math.PI / 2);
      const nozzle = new THREE.Mesh(nozzleGeo, hullDarkMat);
      nozzle.position.set(0, 0, 2.32);
      engGroup.add(nozzle);

      const flameGeo = new THREE.ConeGeometry(0.38, 2.5, 10);
      flameGeo.rotateX(Math.PI / 2);
      flameGeo.translate(0, 0, 1.25);
      const flameCone = new THREE.Mesh(flameGeo, flameMat);
      flameCone.position.set(0, 0, 2.55);
      engGroup.add(flameCone);
      afterburnerCones.push(flameCone);

      podracerVisual.add(engGroup);
      enginePods.push(engGroup);
    }

    createCylindricalEngine(-1, flameMatLeft);
    createCylindricalEngine(1, flameMatRight);

    // Crackling Neon-Pink Plasma Energy Binder between twin forward engines
    const binderBeamGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.65, 8);
    binderBeamGeo.rotateZ(Math.PI / 2);
    const binderBeamMat = new THREE.MeshBasicMaterial({
      color: PALETTE.pink,
      transparent: true,
      opacity: 0.92
    });
    const binderBeam = new THREE.Mesh(binderBeamGeo, binderBeamMat);
    binderBeam.position.set(0, 0.15, -3.95);
    podracerVisual.add(binderBeam);

    const binderCoreGeo = new THREE.CylinderGeometry(0.035, 0.035, 2.65, 6);
    binderCoreGeo.rotateZ(Math.PI / 2);
    const binderCore = new THREE.Mesh(
      binderCoreGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffffff
      })
    );
    binderCore.position.copy(binderBeam.position);
    podracerVisual.add(binderCore);

    // Energy Coupling Tethers linking Twin Engines to Trailing Cockpit Pod
    function createPowerTether(sideSign) {
      const start = new THREE.Vector3(sideSign * 1.95, 0.12, -1.35);
      const end = new THREE.Vector3(sideSign * 0.48, 0.08, 1.55);
      const delta = new THREE.Vector3().subVectors(end, start);
      const len = delta.length();

      const tetherGeo = new THREE.CylinderGeometry(0.045, 0.045, len, 6);
      const tetherMat = new THREE.MeshBasicMaterial({
        color: PALETTE.cyan,
        transparent: true,
        opacity: 0.85
      });
      const tether = new THREE.Mesh(tetherGeo, tetherMat);
      tether.position.copy(start).addScaledVector(delta, 0.5);
      tether.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        delta.clone().normalize()
      );
      podracerVisual.add(tether);
    }
    createPowerTether(-1);
    createPowerTether(1);

    // Trailing Voxel-Faceted Cockpit Pod
    const cockpitGroup = new THREE.Group();
    cockpitGroup.position.set(0, 0.05, 2.75);

    const hullMain = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.64, 2.65), hullMidMat);
    hullMain.castShadow = true;
    cockpitGroup.add(hullMain);

    const hullNose = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.46, 1.15), hullDarkMat);
    hullNose.position.set(0, -0.04, -1.65);
    cockpitGroup.add(hullNose);

    // Glowing Neon-Cyan Cockpit Canopy Visor
    const canopyMat = new THREE.MeshStandardMaterial({
      color: PALETTE.cyan,
      emissive: PALETTE.cyan,
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.85
    });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.38, 1.3), canopyMat);
    canopy.position.set(0, 0.36, -0.15);
    cockpitGroup.add(canopy);

    // Twin Rear Stabilizer Tailfins with Neon-Pink Accents
    [-1, 1].forEach((s) => {
      const sponson = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 1.9), hullDarkMat);
      sponson.position.set(s * 0.78, -0.04, 0.2);
      cockpitGroup.add(sponson);

      const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.95), hullMidMat);
      tailFin.position.set(s * 0.74, 0.42, 0.88);
      tailFin.rotation.z = -s * 0.26;
      cockpitGroup.add(tailFin);

      const finTip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.96), pinkGlowMat);
      finTip.position.set(s * 0.83, 0.75, 0.88);
      cockpitGroup.add(finTip);
    });

    // Cockpit Rear Micro-Thruster Glow
    const podThruster = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.16), cyanGlowMat);
    podThruster.position.set(0, 0.04, 1.36);
    cockpitGroup.add(podThruster);

    podracerVisual.add(cockpitGroup);

    // Dynamic Under-Craft Neon Point Light (illuminates crater terrain below podracer)
    const craftGlowLight = new THREE.PointLight(PALETTE.cyan, 2.2, 38, 1.6);
    craftGlowLight.position.set(0, -0.6, -1.2);
    podracerRoot.add(craftGlowLight);

    // Pooled Voxel Exhaust Trail Particles
    const MAX_TRAIL = 90;
    const trailPool = [];
    const trailBoxGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    for (let i = 0; i < MAX_TRAIL; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: PALETTE.cyan,
        transparent: true,
        opacity: 0
      });
      const m = new THREE.Mesh(trailBoxGeo, mat);
      m.visible = false;
      scene.add(m);
      trailPool.push({
        mesh: m,
        mat,
        life: 0,
        maxLife: 0.45,
        vx: 0,
        vy: 0,
        vz: 0
      });
    }
    let trailCursor = 0;

    function spawnExhaustVoxel(worldPos, vx, vy, vz, isOverdrive) {
      const p = trailPool[trailCursor];
      trailCursor = (trailCursor + 1) % MAX_TRAIL;
      p.life = 0.001;
      p.maxLife = isOverdrive ? 0.48 : 0.34;
      p.vx = vx;
      p.vy = vy;
      p.vz = vz;
      p.mesh.position.copy(worldPos);
      p.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      p.mat.color.setHex(isOverdrive && Math.random() < 0.68 ? PALETTE.pink : PALETTE.cyan);
      p.mat.opacity = 0.9;
      p.mesh.scale.setScalar(isOverdrive ? 1.35 : 0.9);
      p.mesh.visible = true;
    }
    // Flight Physics, Controls & Chase Camera State
    const CAMERA_PRESETS = [{
      name: 'Chase Cam',
      dist: 14.5,
      height: 5.4,
      lookAhead: 9.0
    }, {
      name: 'Close Cam',
      dist: 9.2,
      height: 3.3,
      lookAhead: 12.0
    }, {
      name: 'High Cam',
      dist: 24.0,
      height: 11.2,
      lookAhead: 7.0
    }];
    let cameraPresetIdx = 0;

    const inputState = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      boost: false
    };

    const touchState = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      boost: false
    };

    const vehicle = {
      x: 0,
      y: 12,
      z: 112,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      yawRate: 0,
      bank: 0,
      pitch: 0,
      speedKmh: 0,
      peakSpeedKmh: 0,
      maxClearance: 0,
      boostEnergy: 100,
      boostLockout: false,
      isBoosting: false
    };

    const HOVER_CLEARANCE = 2.15;
    const BASE_ACCEL = 64.0;
    const REVERSE_ACCEL = 42.0;
    const BOOST_MULTIPLIER = 1.9;
    const TURN_ACCEL = 24.5;
    const GRAVITY = 28.0;

    function resetPodracer(snapCamera) {
      // If the player already completed all 8 gates, respawning starts a fresh 8-gate circuit
      if (boostRings.length > 0 && boostRings.every((r) => r.cleared)) {
        resetGatesCircuit();
      }

      vehicle.x = 0;
      vehicle.z = 94;
      const groundY = sampleTerrainHeight(vehicle.x, vehicle.z);
      vehicle.y = groundY + HOVER_CLEARANCE + 0.5;
      vehicle.vx = 0;
      vehicle.vy = 0;
      vehicle.vz = 0;
      vehicle.yaw = 0; // Facing -Z straight into the central Singularity Caldera
      vehicle.yawRate = 0;
      vehicle.bank = 0;
      vehicle.pitch = 0;
      vehicle.boostEnergy = 100;
      vehicle.boostLockout = false;
      vehicle.isBoosting = false;

      podracerRoot.position.set(vehicle.x, vehicle.y, vehicle.z);
      podracerRoot.rotation.set(0, vehicle.yaw, 0);

      if (snapCamera) {
        const preset = CAMERA_PRESETS[cameraPresetIdx];
        camera.position.set(vehicle.x, vehicle.y + preset.height + 1.5, vehicle.z + preset.dist);
        camera.lookAt(vehicle.x, vehicle.y, vehicle.z - preset.lookAhead);
      }
    }

    // Initial Terrain Build & Spawn
    buildCraterTerrain(currentSeed);
    resetPodracer(true);
    // Keyboard, Pointer & Ui Deck Controls
    const KEY_MAP = {
      KeyW: 'forward',
      ArrowUp: 'forward',
      KeyS: 'backward',
      ArrowDown: 'backward',
      KeyA: 'left',
      ArrowLeft: 'left',
      KeyD: 'right',
      ArrowRight: 'right',
      Space: 'boost'
    };

    function isTypingInField(target) {
      if (!target) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    }

    function syncKeycapHighlights() {
      const actions = ['forward', 'backward', 'left', 'right', 'boost'];
      for (let i = 0; i < actions.length; i++) {
        const act = actions[i];
        const active = Boolean(inputState[act] || touchState[act]);
        const els = document.querySelectorAll(`[data-key-indicator="${act}"]`);
        els.forEach((el) => el.classList.toggle('is-active', active));
      }
    }

    function onKeyDown(e) {
      if (isTypingInField(e.target)) return;

      const mapped = KEY_MAP[e.code];
      if (mapped) {
        e.preventDefault();
        inputState[mapped] = true;
        syncKeycapHighlights();
        return;
      }

      if (e.code === 'KeyR') {
        resetPodracer(false);
      } else if (e.code === 'KeyC') {
        cycleCameraPreset();
      } else if (e.code === 'KeyG') {
        regenerateCraterSector();
      } else if (e.code === 'KeyF') {
        toggleFullscreenViewport();
      }
    }

    function onKeyUp(e) {
      const mapped = KEY_MAP[e.code];
      if (mapped) {
        inputState[mapped] = false;
        syncKeycapHighlights();
      }
    }

    function onWindowBlur() {
      inputState.forward = false;
      inputState.backward = false;
      inputState.left = false;
      inputState.right = false;
      inputState.boost = false;
      syncKeycapHighlights();
    }

    window.addEventListener('keydown', onKeyDown, {
      passive: false
    });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    // Pointer / Touch Press on HUD Control Pills
    const touchItems = document.querySelectorAll('[data-touch-action]');
    touchItems.forEach((item) => {
      const action = item.getAttribute('data-touch-action');
      const startHold = (ev) => {
        ev.preventDefault();
        touchState[action] = true;
        syncKeycapHighlights();
      };
      const endHold = () => {
        touchState[action] = false;
        syncKeycapHighlights();
      };
      item.addEventListener('pointerdown', startHold);
      item.addEventListener('pointerup', endHold);
      item.addEventListener('pointerleave', endHold);
      item.addEventListener('pointercancel', endHold);
    });

    function cycleCameraPreset() {
      cameraPresetIdx = (cameraPresetIdx + 1) % CAMERA_PRESETS.length;
      const preset = CAMERA_PRESETS[cameraPresetIdx];
      const hudCam = document.getElementById('hud-cam-mode');
      const btnCam = document.getElementById('btn-camera');
      if (hudCam) hudCam.textContent = preset.name;
      if (btnCam) {
        btnCam.innerHTML = `<i class="fas fa-video" aria-hidden="true"></i> ${preset.name}`;
      }
    }

    function regenerateCraterSector() {
      const nextSeed = Math.floor(1000 + Math.random() * 8999);
      buildCraterTerrain(nextSeed);
      resetPodracer(true);
    }

    function toggleFullscreenViewport() {
      const isFull = viewportShell.classList.toggle('is-fullscreen');
      const btnFull = document.getElementById('btn-fullscreen');
      if (btnFull) {
        btnFull.innerHTML = isFull ?
          '<i class="fas fa-compress" aria-hidden="true"></i> Exit Full' :
          '<i class="fas fa-expand" aria-hidden="true"></i> Fullscreen';
      }
      handleResize();
    }

    document.getElementById('btn-respawn')?.addEventListener('click', () => resetPodracer(false));
    document.getElementById('btn-reseed')?.addEventListener('click', regenerateCraterSector);
    document.getElementById('btn-camera')?.addEventListener('click', cycleCameraPreset);
    document.getElementById('btn-fullscreen')?.addEventListener('click', toggleFullscreenViewport);
    // Hud Telemetry & Closest-Goal Guidance Dom References
    const domHudPanel = document.getElementById('cyber-hud-panel');
    const domSpeedVal = document.getElementById('hud-speed-value');
    const domSpeedBar = document.getElementById('hud-speed-bar');
    const domBoostStatus = document.getElementById('hud-booster-status');
    const domBoostFill = document.getElementById('hud-boost-fill');
    const domClearance = document.getElementById('hud-clearance');
    const domHeading = document.getElementById('hud-heading');
    const domElevation = document.getElementById('hud-elevation');
    const domZoneName = document.getElementById('hud-zone-name');
    const domGoalRow = document.getElementById('hud-goal-row');
    const domGoalArrow = document.getElementById('hud-goal-arrow');
    const domGoalText = document.getElementById('hud-goal-text');
    const domWaypoint = document.getElementById('hud-gate-waypoint');
    const domWaypointArrow = document.getElementById('hud-waypoint-arrow');
    const domWaypointLabel = document.getElementById('hud-waypoint-label');
    const domGateToast = document.getElementById('hud-gate-toast');
    const domPeakSpeed = document.getElementById('stat-peak-speed');
    const domCoords = document.getElementById('stat-coords');
    const domMaxAlt = document.getElementById('stat-max-alt');

    const COMPASS_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const tmpWaypointWorld = new THREE.Vector3();
    const tmpViewPos = new THREE.Vector3();
    const tmpNdcPos = new THREE.Vector3();
    let toastTimer = null;

    function showGateToast(message, durationMs = 2200) {
      if (!domGateToast) return;
      domGateToast.textContent = message;
      domGateToast.classList.add('is-visible');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        domGateToast.classList.remove('is-visible');
      }, durationMs);
    }

    domGoalRow?.addEventListener('click', () => {
      resetGatesCircuit();
      showGateToast('Gates reset', 1800);
    });

    function findClosestUnclearedGate() {
      let bestGate = null;
      let bestDist = Infinity;
      for (let i = 0; i < boostRings.length; i++) {
        const r = boostRings[i];
        if (r.cleared) continue;
        const d = Math.hypot(vehicle.x - r.x, vehicle.z - r.z);
        if (d < bestDist) {
          bestDist = d;
          bestGate = r;
        }
      }
      return bestGate ? {
        gate: bestGate,
        dist: bestDist
      } : null;
    }

    function updateGoalGuidanceUI(closestInfo) {
      if (!closestInfo) {
        if (domGoalRow) domGoalRow.classList.add('all-cleared');
        if (domGoalArrow) {
          domGoalArrow.className = 'fas fa-check';
          domGoalArrow.style.transform = 'rotate(0deg)';
        }
        if (domGoalText) domGoalText.textContent = 'All 8 gates cleared (click to reset)';
        if (domWaypoint) domWaypoint.hidden = true;
        return;
      }

      const {
        gate,
        dist
      } = closestInfo;
      const distMeters = Math.round(dist);

      // 1. Update Top-Right Relative Bearing Compass Arrow
      const fwdX = -Math.sin(vehicle.yaw);
      const fwdZ = -Math.cos(vehicle.yaw);
      const rightX = Math.cos(vehicle.yaw);
      const rightZ = -Math.sin(vehicle.yaw);

      const dx = gate.x - vehicle.x;
      const dz = gate.z - vehicle.z;
      const relForward = dx * fwdX + dz * fwdZ;
      const relRight = dx * rightX + dz * rightZ;
      const bearingDeg = (Math.atan2(relRight, relForward) * 180) / Math.PI;

      if (domGoalRow) domGoalRow.classList.remove('all-cleared');
      if (domGoalArrow) {
        domGoalArrow.className = 'fas fa-arrow-up';
        domGoalArrow.style.transform = `rotate(${bearingDeg.toFixed(1)}deg)`;
      }
      if (domGoalText) {
        domGoalText.textContent = `Gate ${gate.index}/${boostRings.length} · ${distMeters} m`;
      }

      // 2. Project 3D Gate Anchor to Viewport or Clamp to Edge with Directional Pointer
      if (!domWaypoint) return;
      const vw = container.clientWidth;
      const vh = container.clientHeight;
      if (vw <= 0 || vh <= 0) return;

      domWaypoint.hidden = false;
      tmpWaypointWorld.set(gate.x, gate.y + 7.5, gate.z);
      tmpViewPos.copy(tmpWaypointWorld).applyMatrix4(camera.matrixWorldInverse);
      tmpNdcPos.copy(tmpWaypointWorld).project(camera);

      const isInFront = tmpViewPos.z < -0.5;
      const isInsideFrustum =
        isInFront &&
        Math.abs(tmpNdcPos.x) <= 0.88 &&
        tmpNdcPos.y >= -0.76 &&
        tmpNdcPos.y <= 0.82;

      let sx = 0;
      let sy = 0;

      if (isInsideFrustum) {
        sx = (tmpNdcPos.x * 0.5 + 0.5) * vw;
        sy = (-tmpNdcPos.y * 0.5 + 0.5) * vh;
        domWaypoint.classList.remove('is-offscreen');
        if (domWaypointLabel) {
          domWaypointLabel.textContent = `Gate ${gate.index} · ${distMeters}m`;
        }
      } else {
        let dirX;
        let dirY;
        if (isInFront) {
          dirX = tmpNdcPos.x;
          dirY = -tmpNdcPos.y;
        } else {
          const bearingRad = (bearingDeg * Math.PI) / 180;
          dirX = Math.sin(bearingRad);
          dirY = Math.max(0.08, -Math.cos(bearingRad));
        }
        const len = Math.hypot(dirX, dirY);
        if (len < 0.0001) {
          dirX = 1;
          dirY = 0;
        } else {
          dirX /= len;
          dirY /= len;
        }

        const cx = vw * 0.5;
        const cy = vh * 0.5;
        const rx = Math.max(80, Math.min(vw * 0.43, vw * 0.5 - 78));
        const ry = Math.max(60, Math.min(vh * 0.34, vh * 0.5 - 84));

        sx = cx + dirX * rx;
        sy = cy + dirY * ry;

        // Keep clear of top-left telemetry HUD and top-right sector badge on desktop viewports
        if (vw > 680 && sx < 360 && sy < 242) {
          sy = 242;
        }
        if (vw > 680 && sx > vw - 260 && sy < 132) {
          sy = 132;
        }

        const arrowDeg = (Math.atan2(dirY, dirX) * 180) / Math.PI;
        domWaypoint.classList.add('is-offscreen');
        if (domWaypointArrow) {
          domWaypointArrow.style.transform = `rotate(${arrowDeg.toFixed(1)}deg)`;
        }
        if (domWaypointLabel) {
          domWaypointLabel.textContent = `Gate ${gate.index} · ${distMeters}m`;
        }
      }

      domWaypoint.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }

    function updateTelemetryUI(closestInfo) {
      const kmh = Math.round(vehicle.speedKmh);
      if (domSpeedVal) domSpeedVal.textContent = String(kmh).padStart(3, '0');

      const speedPct = Math.min(100, (vehicle.speedKmh / 440) * 100);
      if (domSpeedBar) domSpeedBar.style.width = `${speedPct.toFixed(1)}%`;

      const boostPct = Math.max(0, Math.min(100, vehicle.boostEnergy));
      if (domBoostFill) domBoostFill.style.width = `${boostPct.toFixed(1)}%`;

      if (domBoostStatus) {
        if (vehicle.isBoosting) {
          domBoostStatus.textContent = `Boosting ${Math.round(boostPct)}%`;
          domBoostStatus.className = 'status-active';
        } else if (vehicle.boostLockout) {
          domBoostStatus.textContent = `Cooling ${Math.round(boostPct)}%`;
          domBoostStatus.className = 'status-recharge';
        } else {
          domBoostStatus.textContent = `Ready ${Math.round(boostPct)}%`;
          domBoostStatus.className = '';
        }
      }

      domHudPanel?.classList.toggle('hud-overdrive', vehicle.isBoosting);
      viewportShell.classList.toggle('boost-engaged', vehicle.isBoosting);

      const groundY = sampleTerrainHeight(vehicle.x, vehicle.z);
      const clearance = Math.max(0, vehicle.y - groundY);
      if (domClearance) domClearance.textContent = `${clearance.toFixed(1)} m`;
      if (domElevation) {
        const sign = vehicle.y >= 0 ? '+' : '';
        domElevation.textContent = `${sign}${vehicle.y.toFixed(1)} m`;
      }

      // Heading degrees (0 = North / -Z, clockwise)
      const deg = (((-vehicle.yaw * 180) / Math.PI) % 360 + 360) % 360;
      const dirIdx = Math.round(deg / 45) % 8;
      if (domHeading) {
        domHeading.textContent = `${String(Math.round(deg)).padStart(3, '0')}° ${COMPASS_DIRS[dirIdx]}`;
      }

      if (domPeakSpeed) domPeakSpeed.textContent = `${Math.round(vehicle.peakSpeedKmh)} KM/H`;
      if (domCoords) domCoords.textContent = `${Math.round(vehicle.x)}, ${Math.round(vehicle.z)}`;
      if (domMaxAlt) domMaxAlt.textContent = `${vehicle.maxClearance.toFixed(1)} m`;

      // Nearest Crater Zone Label
      let nearestName = 'Outer Flats';
      let bestRatio = 1.65;
      for (let i = 0; i < cratersList.length; i++) {
        const c = cratersList[i];
        const d = Math.hypot(vehicle.x - c.x, vehicle.z - c.z) / c.radius;
        if (d < bestRatio) {
          bestRatio = d;
          nearestName = c.name;
        }
      }
      if (domZoneName) domZoneName.textContent = nearestName;

      updateGoalGuidanceUI(closestInfo);
    }
    // Main Inertial Physics & Chase-Camera Animation Loop
    const clock = new THREE.Clock();
    const camLookCurrent = new THREE.Vector3(0, 10, 96);
    const tmpEngineWorldL = new THREE.Vector3();
    const tmpEngineWorldR = new THREE.Vector3();
    const tmpDesiredCamPos = new THREE.Vector3();
    const tmpDesiredLook = new THREE.Vector3();
    let trailEmitAccum = 0;
    let currentFov = 62;
    let animFrameId = null;
    let disposed = false;

    function stepPhysicsAndVisuals(dt, elapsed) {
      const prevX = vehicle.x;
      const prevY = vehicle.y;
      const prevZ = vehicle.z;

      const throttleFwd = (inputState.forward || touchState.forward) ? 1 : 0;
      const throttleRev = (inputState.backward || touchState.backward) ? 1 : 0;
      const steerLeft = (inputState.left || touchState.left) ? 1 : 0;
      const steerRight = (inputState.right || touchState.right) ? 1 : 0;
      const boostPressed = Boolean(inputState.boost || touchState.boost);

      // Spacebar-triggered booster speed multiplication + capacitor management
      if (boostPressed && !vehicle.boostLockout && vehicle.boostEnergy > 1) {
        vehicle.isBoosting = true;
        vehicle.boostEnergy = Math.max(0, vehicle.boostEnergy - 13.5 * dt);
        if (vehicle.boostEnergy <= 0.5) {
          vehicle.boostLockout = true;
          vehicle.isBoosting = false;
        }
      } else {
        vehicle.isBoosting = false;
        vehicle.boostEnergy = Math.min(100, vehicle.boostEnergy + 24.0 * dt);
        if (vehicle.boostLockout && vehicle.boostEnergy >= 22) {
          vehicle.boostLockout = false;
        }
      }

      // Responsive rotational turning authority + crisp counter-damping on release
      const steerInput = steerLeft - steerRight;
      const turnScale = vehicle.isBoosting ? 0.94 : 1.0;
      vehicle.yawRate += steerInput * TURN_ACCEL * turnScale * dt;
      const yawDamp = steerInput !== 0 ? 0.84 : 0.62;
      vehicle.yawRate *= Math.pow(yawDamp, dt * 60);
      vehicle.yaw += (vehicle.yawRate + steerInput * 0.55) * dt;

      const fwdX = -Math.sin(vehicle.yaw);
      const fwdZ = -Math.cos(vehicle.yaw);
      const rightX = Math.cos(vehicle.yaw);
      const rightZ = -Math.sin(vehicle.yaw);

      // Decompose horizontal velocity & redirect lateral slip into high-traction carving
      const prevHorizSpeed = Math.hypot(vehicle.vx, vehicle.vz);
      let forwardSpeed = vehicle.vx * fwdX + vehicle.vz * fwdZ;
      let lateralSpeed = vehicle.vx * rightX + vehicle.vz * rightZ;

      if (forwardSpeed > 0 && Math.abs(lateralSpeed) > 0.01) {
        const gripFactor = 1 - Math.pow(0.68, dt * 60);
        lateralSpeed *= 1 - gripFactor;
        const carvedMag = Math.hypot(forwardSpeed, lateralSpeed);
        if (carvedMag > 0.001) {
          const retainedSpeed = carvedMag + (prevHorizSpeed - carvedMag) * 0.88;
          forwardSpeed = Math.sqrt(Math.max(0, retainedSpeed * retainedSpeed - lateralSpeed * lateralSpeed));
        }
      } else {
        lateralSpeed *= Math.pow(0.7, dt * 60);
      }

      const mult = vehicle.isBoosting ? BOOST_MULTIPLIER : 1.0;
      if (throttleFwd) {
        forwardSpeed += BASE_ACCEL * mult * dt;
      } else if (vehicle.isBoosting) {
        // Holding Spacebar booster alone also surges forward
        forwardSpeed += BASE_ACCEL * mult * 0.92 * dt;
      }

      if (throttleRev) {
        forwardSpeed -= REVERSE_ACCEL * dt;
      }

      // Aerodynamic & hover friction damping
      const fwdDrag = vehicle.isBoosting ? 0.986 : 0.978;
      forwardSpeed *= Math.pow(fwdDrag, dt * 60);

      vehicle.vx = fwdX * forwardSpeed + rightX * lateralSpeed;
      vehicle.vz = fwdZ * forwardSpeed + rightZ * lateralSpeed;

      vehicle.x += vehicle.vx * dt;
      vehicle.z += vehicle.vz * dt;

      // Soft perimeter containment inside playable crater expanse
      const maxBound = HALF_WORLD - 42;
      if (Math.abs(vehicle.x) > maxBound) {
        vehicle.x = Math.sign(vehicle.x) * maxBound;
        vehicle.vx *= -0.45;
      }
      if (Math.abs(vehicle.z) > maxBound) {
        vehicle.z = Math.sign(vehicle.z) * maxBound;
        vehicle.vz *= -0.45;
      }

      // Hover repulsor suspension + crater rim airtime physics
      const groundY = sampleTerrainHeight(vehicle.x, vehicle.z);
      const hoverBob = Math.sin(elapsed * 4.4) * 0.14;
      const targetHoverY = groundY + HOVER_CLEARANCE + hoverBob;

      if (vehicle.y <= targetHoverY + 1.35) {
        // Repulsor cushion zone
        const heightErr = targetHoverY - vehicle.y;
        vehicle.vy += heightErr * 46.0 * dt;
        vehicle.vy *= Math.pow(0.78, dt * 60);
        vehicle.y += vehicle.vy * dt;
        if (vehicle.y < groundY + 1.05) {
          vehicle.y = groundY + 1.05;
          if (vehicle.vy < 0) vehicle.vy = 0;
        }
      } else {
        // Airborne jump arc off crater rims
        vehicle.vy -= GRAVITY * dt;
        vehicle.y += vehicle.vy * dt;
      }

      const clearance = Math.max(0, vehicle.y - groundY);
      if (clearance > vehicle.maxClearance) {
        vehicle.maxClearance = clearance;
      }

      // Compute live speed in KM/H
      const horizSpeed = Math.hypot(vehicle.vx, vehicle.vz);
      vehicle.speedKmh = horizSpeed * 3.85;
      if (vehicle.speedKmh > vehicle.peakSpeedKmh) {
        vehicle.peakSpeedKmh = vehicle.speedKmh;
      }

      // Terrain slope pitch & banking aesthetics
      const aheadGroundY = sampleTerrainHeight(vehicle.x + fwdX * 4.2, vehicle.z + fwdZ * 4.2);
      const behindGroundY = sampleTerrainHeight(vehicle.x - fwdX * 4.2, vehicle.z - fwdZ * 4.2);
      const terrainSlopePitch = Math.atan2(aheadGroundY - behindGroundY, 8.4);
      const airPitch = THREE.MathUtils.clamp(vehicle.vy * 0.018, -0.35, 0.42);
      const desiredPitch = clearance < 3.8 ? terrainSlopePitch * 0.78 : airPitch;

      const desiredBank = THREE.MathUtils.clamp(
        steerInput * 0.42 + vehicle.yawRate * 0.08, -0.62,
        0.62
      );

      const smoothTilt = 1 - Math.exp(-12 * dt);
      vehicle.pitch += (desiredPitch - vehicle.pitch) * smoothTilt;
      vehicle.bank += (desiredBank - vehicle.bank) * smoothTilt;

      podracerRoot.position.set(vehicle.x, vehicle.y, vehicle.z);
      podracerRoot.rotation.order = 'YXZ';
      podracerRoot.rotation.y = vehicle.yaw;
      podracerRoot.rotation.x = vehicle.pitch;
      podracerVisual.rotation.z = vehicle.bank;

      // Subtle independent articulation of twin engines & trailing cockpit
      enginePods[0].position.y = 0.15 + Math.sin(elapsed * 9.0) * 0.04 - vehicle.bank * 0.22;
      enginePods[1].position.y = 0.15 + Math.cos(elapsed * 9.0) * 0.04 + vehicle.bank * 0.22;
      cockpitGroup.rotation.z = vehicle.bank * 0.35;

      // Spin intake turbines & animate plasma afterburner cones
      const rotorSpin = (8 + horizSpeed * 0.35) * dt;
      turbineRotors[0].rotation.z += rotorSpin;
      turbineRotors[1].rotation.z -= rotorSpin;

      const thrustRatio = Math.min(1.6, (throttleFwd * 0.65 + horizSpeed / 75) * (vehicle.isBoosting ? 1.55 : 1));
      const flameScaleZ = 0.28 + thrustRatio * (0.95 + Math.sin(elapsed * 42) * 0.14);
      const flameRadius = vehicle.isBoosting ? 1.32 : 0.92;
      const activeColor = vehicle.isBoosting ? PALETTE.pink : PALETTE.cyan;

      flameMatLeft.color.setHex(activeColor);
      flameMatRight.color.setHex(activeColor);
      afterburnerCones[0].scale.set(flameRadius, flameRadius, flameScaleZ);
      afterburnerCones[1].scale.set(flameRadius, flameRadius, flameScaleZ);

      // Pulse energy binder & dynamic under-glow point light
      binderBeam.scale.x = 0.8 + Math.sin(elapsed * 36) * 0.28;
      binderBeam.scale.z = 0.8 + Math.cos(elapsed * 31) * 0.28;
      craftGlowLight.color.setHex(vehicle.isBoosting ? PALETTE.pink : PALETTE.cyan);
      craftGlowLight.intensity = vehicle.isBoosting ? 3.8 : 2.1;

      // Emit Voxel Exhaust Particles
      if (horizSpeed > 4 || throttleFwd || vehicle.isBoosting) {
        trailEmitAccum += dt * (vehicle.isBoosting ? 58 : 28);
        while (trailEmitAccum >= 1) {
          trailEmitAccum -= 1;
          enginePods[0].localToWorld(tmpEngineWorldL.set(0, 0, 2.7));
          enginePods[1].localToWorld(tmpEngineWorldR.set(0, 0, 2.7));
          const jitter = 2.4;
          spawnExhaustVoxel(
            tmpEngineWorldL, -fwdX * 12 + (Math.random() - 0.5) * jitter,
            (Math.random() - 0.3) * 1.8, -fwdZ * 12 + (Math.random() - 0.5) * jitter,
            vehicle.isBoosting
          );
          spawnExhaustVoxel(
            tmpEngineWorldR, -fwdX * 12 + (Math.random() - 0.5) * jitter,
            (Math.random() - 0.3) * 1.8, -fwdZ * 12 + (Math.random() - 0.5) * jitter,
            vehicle.isBoosting
          );
        }
      }

      // Update Voxel Exhaust Pool
      for (let i = 0; i < MAX_TRAIL; i++) {
        const p = trailPool[i];
        if (p.life <= 0) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.life = 0;
          p.mesh.visible = false;
          continue;
        }
        const t = 1 - p.life / p.maxLife;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += 5 * dt;
        p.mesh.rotation.y += 5 * dt;
        p.mat.opacity = t * 0.85;
        p.mesh.scale.setScalar(Math.max(0.05, t * (vehicle.isBoosting ? 1.3 : 0.9)));
      }

      // Check Cyber Boost Gates (swept midpoint + endpoint check) & Animate Rings
      const midX = (prevX + vehicle.x) * 0.5;
      const midY = (prevY + vehicle.y) * 0.5;
      const midZ = (prevZ + vehicle.z) * 0.5;

      for (let i = 0; i < boostRings.length; i++) {
        const r = boostRings[i];
        r.innerTorus.rotation.z = elapsed * 1.8 + i;
        if (!r.cleared) {
          const horizNow = Math.hypot(vehicle.x - r.x, vehicle.z - r.z);
          const horizMid = Math.hypot(midX - r.x, midZ - r.z);
          const vertOkNow = Math.abs(vehicle.y - r.y) < 16.0;
          const vertOkMid = Math.abs(midY - r.y) < 16.0;
          if ((horizNow < 8.8 && vertOkNow) || (horizMid < 8.8 && vertOkMid)) {
            r.cleared = true;
            r.outerMat.color.setHex(PALETTE.pink);
            r.innerMat.color.setHex(0xffffff);
            r.group.scale.setScalar(1);
            vehicle.boostEnergy = Math.min(100, vehicle.boostEnergy + 50);
            vehicle.boostLockout = false;
            vehicle.vx += fwdX * 10;
            vehicle.vz += fwdZ * 10;
            updateRingsCounter();

            const clearedTotal = boostRings.filter((g) => g.cleared).length;
            if (clearedTotal === boostRings.length) {
              showGateToast('All 8 gates cleared', 3800);
            } else {
              showGateToast(`Gate ${clearedTotal}/${boostRings.length} cleared, +50% boost`, 2000);
            }
          }
        }
      }

      // Highlight the Closest Uncleared Gate with the 3D Sky Beacon
      const closestInfo = findClosestUnclearedGate();
      if (closestInfo) {
        const cg = closestInfo.gate;
        targetGateBeacon.visible = true;
        targetGateBeacon.position.set(cg.x, cg.y, cg.z);
        beaconDiamondMesh.position.y = 8.4 + Math.sin(elapsed * 4.5) * 0.85;
        beaconDiamondMesh.rotation.y = elapsed * 2.4;
        beaconBeamMat.opacity = 0.16 + Math.sin(elapsed * 3.5) * 0.06;

        for (let i = 0; i < boostRings.length; i++) {
          const r = boostRings[i];
          if (!r.cleared) {
            r.group.scale.setScalar(r === cg ? 1.06 + Math.sin(elapsed * 5.0) * 0.05 : 1.0);
          }
        }
      } else {
        targetGateBeacon.visible = false;
      }

      // Animate Dynamic Crater Neon Point Lights
      for (let i = 0; i < craterBeacons.length; i++) {
        const b = craterBeacons[i];
        const ang = elapsed * b.speed + b.phase;
        const lx = b.baseX + Math.cos(ang) * b.orbitRadius;
        const lz = b.baseZ + Math.sin(ang) * b.orbitRadius;
        const ly = b.baseY + Math.sin(elapsed * 1.4 + b.phase) * 3.5;
        b.light.position.set(lx, ly, lz);
        b.orbMesh.position.set(lx, ly, lz);
        b.orbMesh.rotation.y = elapsed * 1.5;
        b.light.intensity = 2.95 + Math.sin(elapsed * 2.6 + b.phase) * 0.75;
      }

      // Smooth Chase-Camera Follow Mechanic (snappier tracking for agile turns)
      const preset = CAMERA_PRESETS[cameraPresetIdx];
      const boostPullback = vehicle.isBoosting ? 2.4 : 0;
      const desiredDist = preset.dist + boostPullback;

      tmpDesiredCamPos.set(
        vehicle.x - fwdX * desiredDist,
        vehicle.y + preset.height,
        vehicle.z - fwdZ * desiredDist
      );

      // Prevent camera from dipping below crater walls
      const camFloor = sampleTerrainHeight(tmpDesiredCamPos.x, tmpDesiredCamPos.z) + 2.9;
      if (tmpDesiredCamPos.y < camFloor) {
        tmpDesiredCamPos.y = camFloor;
      }

      const camPosAlpha = 1 - Math.exp(-10.5 * dt);
      camera.position.lerp(tmpDesiredCamPos, camPosAlpha);

      // Subtle boost micro-vibration
      if (vehicle.isBoosting) {
        camera.position.x += (Math.random() - 0.5) * 0.09;
        camera.position.y += (Math.random() - 0.5) * 0.09;
      }

      tmpDesiredLook.set(
        vehicle.x + fwdX * preset.lookAhead,
        vehicle.y + 1.0,
        vehicle.z + fwdZ * preset.lookAhead
      );
      camLookCurrent.lerp(tmpDesiredLook, 1 - Math.exp(-15 * dt));
      camera.lookAt(camLookCurrent);

      // Dynamic FOV kick during booster overdrive
      const targetFov = vehicle.isBoosting ? 75 : 62 + Math.min(6, horizSpeed * 0.05);
      if (Math.abs(targetFov - currentFov) > 0.05) {
        currentFov += (targetFov - currentFov) * (1 - Math.exp(-6.5 * dt));
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
      }

      return closestInfo;
    }

    function animate() {
      if (disposed || !container.isConnected) {
        disposeScene();
        return;
      }
      animFrameId = requestAnimationFrame(animate);

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      const closestInfo = stepPhysicsAndVisuals(dt, elapsed);
      renderer.render(scene, camera);
      updateTelemetryUI(closestInfo);
    }
    // Responsive Resize Verification & Cleanup
    function handleResize() {
      if (disposed) return;
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (width <= 0 || height <= 0) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    }

    window.addEventListener('resize', handleResize);
    let resizeObserver = null;
    if ('ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(() => handleResize());
      resizeObserver.observe(container);
    }

    function disposeScene() {
      if (disposed) return;
      disposed = true;
      if (animFrameId !== null) cancelAnimationFrame(animFrameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) resizeObserver.disconnect();
      renderer.dispose();
    }

    window.__disposeVoxelCraterRacer = disposeScene;

    handleResize();
    animate();
  }).catch((err) => {
    console.error('Voxel Crater Racer failed to initialize:', err);
  });
})();
