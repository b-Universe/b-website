import { clamp, forkRng, roundNum } from '../../utils.js';
import { solidMaterial, surfaceMaterial, glassMaterial, emissiveMaterial } from '../../materials/materials.js';
import { addBox, addCylinder, addSignboardUnit, addDoorUnit } from '../../geometry/arch-primitives.js';
import { registerAnchor, registerBuildingFootprint, registerEntranceClearance, registerLaneClearance, registerRoofBound } from '../../core/placement-anchors.js';
import { addHelicalSpiralRampMesh } from './spiral-ramp-mesh.js';

const garageTexCache = new Map();

function tagFloor(obj, floorLevel) {
    if (!obj) return obj;
    obj.traverse((child) => {
        child.userData = {...(child.userData || {}), floorLevel };
    });
    return obj;
}

function garageLightFixtureMaterial(hex = '#fff4d6', intensity = 0.9, lightingTime = 'day') {
    const isNight = lightingTime === 'night' || lightingTime === 'dusk';
    const boost = isNight ? intensity * 1.1 : intensity * 0.4;
    const mat = new THREE.MeshLambertMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: boost
    });
    mat.name = 'garage_light_fixture';
    return mat;
}

function garageWindowGlass(cfg, lit = false) {
    const mat = glassMaterial(cfg.glassColor || '#4e83a6', {
        lit: Boolean(lit),
        lightingTime: cfg.lightingTime || 'day',
        tinted: true
    });
    // Clone when naming so shared cache material is never mutated unexpectedly
    const named = mat.clone();
    named.name = 'garage_window_glass';
    return named;
}

function clearanceStripeMaterial(clearanceMeters, bgHex = '#f2c14e', barW = 5.0, barH = 0.22) {
    const totalInches = Math.round(Number(clearanceMeters) * 39.3701);
    const feet = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    const label = `Max Clearance ${feet}' ${inches}"`;
    const aspectBucket = Math.round(clamp(barW / Math.max(0.12, barH), 6, 36));
    const key = `clr:${label}:${bgHex}:${aspectBucket}`;
    if (garageTexCache.has(key)) return garageTexCache.get(key);
    const ch = 128;
    const cw = clamp(ch * aspectBucket, 768, 2048);
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.fillStyle = bgHex;
        ctx.fillRect(0, 0, cw, ch);
        ctx.fillStyle = '#1b1f24';
        const stripePitch = 96;
        for (let x = -ch; x < cw + ch; x += stripePitch) {
            ctx.beginPath();
            ctx.moveTo(x, ch);
            ctx.lineTo(x + 44, ch);
            ctx.lineTo(x + 44 + ch * 0.7, 0);
            ctx.lineTo(x + ch * 0.7, 0);
            ctx.closePath();
            ctx.fill();
        }
        ctx.font = 'bold 58px Arial';
        const measuredW = Math.max(260, ctx.measureText(label).width || 0);
        const boxW = Math.min(cw * 0.74, measuredW + 88);
        const boxX = (cw - boxW) * 0.5;
        ctx.fillStyle = bgHex;
        ctx.fillRect(boxX, 10, boxW, ch - 20);
        ctx.strokeStyle = '#1b1f24';
        ctx.lineWidth = 8;
        ctx.strokeRect(boxX + 4, 14, boxW - 8, ch - 28);
        ctx.fillStyle = '#11151a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cw * 0.5, ch * 0.52);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    const mat = new THREE.MeshLambertMaterial({ map: tex, color: '#ffffff' });
    mat.name = 'garage_no_night_glow';
    garageTexCache.set(key, mat);
    return mat;
}

function pointInRectXZ(x, z, rect, inset = 0) {
    return x >= rect.minX + inset && x <= rect.maxX - inset && z >= rect.minZ + inset && z <= rect.maxZ - inset;
}

function isRectOnSolidSlab(fl, cx, cz, halfW = 0.2, halfD = 0.2) {
    if (!fl || !Array.isArray(fl.slabPanels) || fl.slabPanels.length === 0) return false;
    for (const co of(fl.cutouts || [])) {
        if (cx + halfW > co.minX + 0.02 && cx - halfW < co.maxX - 0.02 && cz + halfD > co.minZ + 0.02 && cz - halfD < co.maxZ - 0.02) {
            return false;
        }
    }
    const samples = [
        [cx, cz],
        [cx - halfW, cz - halfD],
        [cx + halfW, cz - halfD],
        [cx - halfW, cz + halfD],
        [cx + halfW, cz + halfD]
    ];
    return samples.every(([px, pz]) => fl.slabPanels.some((p) => pointInRectXZ(px, pz, p, 0.02)));
}

function clipHorizontalRunToSolidSlab(fl, xMin, xMax, z, halfD = 0.2) {
    if (!fl || !Array.isArray(fl.slabPanels)) return [];
    const raw = [];
    for (const p of fl.slabPanels) {
        if (p.minZ > z - halfD || p.maxZ < z + halfD) continue;
        const sMin = Math.max(xMin, p.minX + 0.15);
        const sMax = Math.min(xMax, p.maxX - 0.15);
        if (sMax - sMin >= 0.75) raw.push([sMin, sMax]);
    }
    raw.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const seg of raw) {
        if (merged.length && seg[0] <= merged[merged.length - 1][1] + 0.08) {
            merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], seg[1]);
        } else {
            merged.push([...seg]);
        }
    }
    return merged;
}

function garageAsphaltMaterial() {
    const key = 'garage_asphalt_v1';
    if (garageTexCache.has(key)) return garageTexCache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.fillStyle = '#3b3e43';
        ctx.fillRect(0, 0, 256, 256);
        let seed = 181031;
        const rand = () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        };
        for (let i = 0; i < 42; i++) {
            ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.035)';
            ctx.fillRect(Math.floor(rand() * 256), Math.floor(rand() * 256), 12 + Math.floor(rand() * 18), 10 + Math.floor(rand() * 16));
        }
        for (let i = 0; i < 9700; i++) {
            const x = Math.floor(rand() * 256);
            const y = Math.floor(rand() * 256);
            ctx.fillStyle = rand() < 0.53 ? 'rgba(255,255,255,0.065)' : 'rgba(0,0,0,0.135)';
            ctx.fillRect(x, y, 1 + (i % 4 === 0 ? 1 : 0), 1);
        }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    const mat = new THREE.MeshLambertMaterial({ map: tex, color: '#ffffff' });
    mat.name = 'garage_no_night_glow';
    garageTexCache.set(key, mat);
    return mat;
}

function addAsphaltBox(parent, x, y, z, bw, bh, bd, mat, options = {}) {
    if (bw <= 0.001 || bh <= 0.001 || bd <= 0.001) return null;
    const tileMeters = options.tileMeters || 3.2;
    const offX = options.worldOrigin ? 0 : x;
    const offZ = options.worldOrigin ? 0 : z;
    const geo = new THREE.BoxGeometry(bw, bh, bd);
    const posAttr = geo.attributes.position;
    const normAttr = geo.attributes.normal;
    const uvAttr = geo.attributes.uv;
    if (posAttr && normAttr && uvAttr) {
        for (let i = 0; i < posAttr.count; i++) {
            const px = posAttr.getX(i);
            const py = posAttr.getY(i);
            const pz = posAttr.getZ(i);
            const ny = Math.abs(normAttr.getY(i));
            if (ny > 0.5) {
                uvAttr.setXY(i, (px + offX) / tileMeters, (pz + offZ) / tileMeters);
            } else {
                uvAttr.setXY(i, (px + pz) / tileMeters, py / tileMeters);
            }
        }
        uvAttr.needsUpdate = true;
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (options.rotX) mesh.rotation.x = options.rotX;
    if (options.rotY) mesh.rotation.y = options.rotY;
    if (options.rotZ) mesh.rotation.z = options.rotZ;
    mesh.castShadow = options.cast !== false;
    mesh.receiveShadow = options.receive !== false;
    parent.add(mesh);
    return mesh;
}

function addSignSupportPosts(parent, cx, bottomY, signCenterY, signW, signH, zPos, trimMat) {
    const topAnchorY = signCenterY - signH * 0.5 + 0.08;
    const postH = topAnchorY - bottomY;
    if (postH <= 0.15) return;
    const xSpan = signW > 1.2 ? signW * 0.36 : 0;
    const xs = xSpan > 0.2 ? [cx - xSpan, cx + xSpan] : [cx];
    for (const px of xs) {
        addBox(parent, px, bottomY + postH * 0.5, zPos - 0.02, 0.09, postH, 0.09, trimMat);
    }
}

function addRampMesh(parent, rp, slabT, concMat, deckDark, curbMat, trimMat, stripeMat) {
    const g = new THREE.Group();
    g.name = `Ramp_${rp.id}`;
    const [sx, sy, sz] = rp.start;
    const [ex, ey, ez] = rp.end;
    const dx = ex - sx;
    const dy = ey - sy;
    const dz = ez - sz;
    const horizLen = Math.max(0.1, Math.hypot(dx, dz));
    const slopeLen = Math.hypot(dx, dy, dz);
    const pitch = Math.atan2(dy, horizLen);
    const yaw = Math.atan2(dx, dz);
    const cosP = Math.max(0.6, Math.cos(pitch));
    const deckLen = slopeLen + slabT * Math.abs(Math.tan(pitch)) + 0.28;

    g.position.set((sx + ex) * 0.5, (sy + ey) * 0.5 - (slabT * 0.5) / cosP, (sz + ez) * 0.5);
    g.rotation.order = 'YXZ';
    g.rotation.y = yaw;
    g.rotation.x = -pitch;

    // Structural ramp deck and asphalt wearing surface
    addBox(g, 0, 0, 0, rp.width, slabT, deckLen, concMat);
    addAsphaltBox(g, 0, slabT * 0.5 + 0.015, 0, Math.max(1.0, rp.width - 0.36), 0.03, slopeLen + 0.2, deckDark, { cast: false });

    // Edge curbs & optional guardrails
    for (const side of[-1, 1]) {
        const rx = side * (rp.width * 0.5 - 0.09);
        addBox(g, rx, slabT * 0.5 + 0.11, 0, 0.18, 0.22, slopeLen + 0.1, curbMat);
        if (rp.guardrails) {
            addBox(g, rx, slabT * 0.5 + 0.92, 0, 0.07, 0.07, slopeLen + 0.06, trimMat);
            addBox(g, rx, slabT * 0.5 + 0.54, 0, 0.06, 0.06, slopeLen + 0.06, trimMat);
            const postCount = Math.max(2, Math.round(slopeLen / 2.6) + 1);
            for (let p = 0; p < postCount; p++) {
                const pz = -slopeLen * 0.48 + (p / (postCount - 1)) * (slopeLen * 0.96);
                addBox(g, rx, slabT * 0.5 + 0.48, pz, 0.08, 0.96, 0.08, trimMat);
            }
        }
    }

    // Painted center lane dashes along ramp
    const dashCount = Math.max(2, Math.floor(slopeLen / 2.2));
    for (let i = 0; i < dashCount; i++) {
        const pz = -slopeLen * 0.4 + (i / Math.max(1, dashCount - 1)) * (slopeLen * 0.8);
        addBox(g, 0, slabT * 0.5 + 0.032, pz, 0.12, 0.012, 0.85, stripeMat, { cast: false });
    }

    tagFloor(g, rp.isSplit ? rp.fromFloor : Math.min(rp.toFloor, rp.fromFloor + 0.5));
    parent.add(g);

    // Flush transition bridges at start and end slab junctions
    if (Math.abs(dy) > 0.05) {
        const ux = dx / horizLen;
        const uz = dz / horizLen;
        for (const [bx, by, bz, signDir, flTag] of[
                [sx, sy, sz, -1, rp.fromFloor], [ex, ey, ez, 1, rp.toFloor]
            ]) {
            const cap = new THREE.Group();
            const capLen = 0.42;
            cap.position.set(bx + ux * signDir * 0.04, by, bz + uz * signDir * 0.04);
            cap.rotation.y = yaw;
            addBox(cap, 0, -slabT * 0.5, 0, rp.width + 0.04, slabT, capLen, concMat);
            addAsphaltBox(cap, 0, 0.011, 0, Math.max(1.0, rp.width - 0.16), 0.022, capLen, deckDark, { cast: false });
            tagFloor(cap, flTag);
            parent.add(cap);
        }
    }
}

function addStairwellGeometry(parent, st, cfg, layout, mats) {
    const g = new THREE.Group();
    g.name = `Stairwell_${st.id}`;
    const { concMat, trimMat, wallMat, lightMat, exitMat } = mats;
    const levels = layout.dimensions.levels;
    const floorH = layout.dimensions.floorHeight;
    const groundTop = layout.dimensions.groundSlabTop;
    const halfW = st.width * 0.5;
    const halfD = st.depth * 0.5;

    // Individual treads & landings tagged by floor
    for (const fl of st.flights) {
        const fg = new THREE.Group();
        for (const tr of fl.treads) {
            addBox(fg, tr.x, tr.yTop - 0.07, tr.z, tr.w, 0.14, tr.d, trimMat);
        }
        // Handrail along center divider
        const midZ = (fl.startZ + fl.endZ) * 0.5;
        const fLen = Math.abs(fl.endZ - fl.startZ);
        const fRise = fl.y1 - fl.y0;
        const railGroup = new THREE.Group();
        railGroup.position.set(st.cx, (fl.y0 + fl.y1) * 0.5 + 0.88, midZ);
        railGroup.rotation.x = Math.atan2(fRise, fLen) * (fl.endZ > fl.startZ ? -1 : 1);
        addBox(railGroup, 0, 0, 0, 0.06, 0.06, Math.hypot(fLen, fRise), trimMat);
        fg.add(railGroup);
        tagFloor(fg, fl.floor + 0.5);
        g.add(fg);
    }

    for (const ld of st.landings) {
        const lg = new THREE.Group();
        addBox(lg, ld.cx, ld.yTop - 0.08, ld.cz, ld.width, 0.16, ld.depth, concMat);
        tagFloor(lg, Math.floor(ld.floor));
        g.add(lg);
    }

    if (st.enclosed) {
        const towerH = st.towerTopY;
        const sideDoorW = st.sideDoorW || 1.15;
        const sideDoorCz = st.sideDoorCz ? ? (st.cz + halfD - st.wallT - 0.6);
        const inwardSign = st.inwardSideSign ? ? (st.cx >= 0 ? -1 : 1);
        const inwardWallX = st.cx + inwardSign * (halfW - st.wallT * 0.5);
        const outerWallX = st.cx - inwardSign * (halfW - st.wallT * 0.5);

        // Back (-Z) & outer side wall
        addBox(g, st.cx, towerH * 0.5, st.cz - halfD + st.wallT * 0.5, st.width, towerH, st.wallT, wallMat);
        addBox(g, outerWallX, towerH * 0.5, st.cz, st.wallT, towerH, st.depth, wallMat);

        // Inward side wall segmented around interior landing doorway
        const sDoorMinZ = sideDoorCz - sideDoorW * 0.5;
        const sDoorMaxZ = sideDoorCz + sideDoorW * 0.5;
        const rearSpan = sDoorMinZ - (st.cz - halfD);
        const frontSpan = (st.cz + halfD) - sDoorMaxZ;
        if (rearSpan > 0.05) {
            addBox(g, inwardWallX, towerH * 0.5, (st.cz - halfD + sDoorMinZ) * 0.5, st.wallT, towerH, rearSpan, wallMat);
        }
        if (frontSpan > 0.05) {
            addBox(g, inwardWallX, towerH * 0.5, (sDoorMaxZ + st.cz + halfD) * 0.5, st.wallT, towerH, frontSpan, wallMat);
        }

        // Ground floor front doorway; solid wall above
        const sideW = Math.max(0.2, (st.width - st.doorW) * 0.5);
        addBox(g, st.cx - halfW + sideW * 0.5, towerH * 0.5, st.cz + halfD - st.wallT * 0.5, sideW, towerH, st.wallT, wallMat);
        addBox(g, st.cx + halfW - sideW * 0.5, towerH * 0.5, st.cz + halfD - st.wallT * 0.5, sideW, towerH, st.wallT, wallMat);
        addBox(g, st.cx, (groundTop + st.doorH + towerH) * 0.5, st.cz + halfD - st.wallT * 0.5, st.doorW, towerH - (groundTop + st.doorH), st.wallT, wallMat);

        // Doorways, lintels, exit signs, and stairwell lights per level
        const maxAccessible = Math.max(...st.landings.map((l) => Math.floor(l.floor)));
        for (let f = 0; f <= maxAccessible; f++) {
            const fy = groundTop + f * floorH;
            const fg = new THREE.Group();
            const nextTop = f < levels - 1 ? groundTop + (f + 1) * floorH : towerH;
            const lintelBot = fy + st.doorH;
            if (nextTop > lintelBot + 0.05) {
                addBox(fg, inwardWallX, (lintelBot + nextTop) * 0.5, sideDoorCz, st.wallT, nextTop - lintelBot, sideDoorW, wallMat);
            }
            // Inward doorway frame
            addBox(fg, inwardWallX, fy + st.doorH * 0.5, sideDoorCz - sideDoorW * 0.5 + 0.04, 0.24, st.doorH, 0.08, trimMat);
            addBox(fg, inwardWallX, fy + st.doorH * 0.5, sideDoorCz + sideDoorW * 0.5 - 0.04, 0.24, st.doorH, 0.08, trimMat);
            addBox(fg, inwardWallX, fy + st.doorH - 0.04, sideDoorCz, 0.24, 0.08, sideDoorW, trimMat);
            // Ground exterior doorway frame
            if (f === 0) {
                addBox(fg, st.cx - st.doorW * 0.5 + 0.04, fy + st.doorH * 0.5, st.cz + halfD, 0.08, st.doorH, 0.24, trimMat);
                addBox(fg, st.cx + st.doorW * 0.5 - 0.04, fy + st.doorH * 0.5, st.cz + halfD, 0.08, st.doorH, 0.24, trimMat);
                addBox(fg, st.cx, fy + st.doorH - 0.04, st.cz + halfD, st.doorW, 0.08, 0.24, trimMat);
            }

            if (cfg.includeExitSigns !== false) {
                addBox(fg, inwardWallX + inwardSign * 0.12, fy + st.doorH + 0.16, sideDoorCz, 0.06, 0.18, 0.52, exitMat, { cast: false });
            }
            if (cfg.includeStairLighting !== false) {
                addBox(fg, st.cx, fy + floorH - 0.45, st.cz, 0.8, 0.08, 0.22, lightMat, { cast: false });
            }
            tagFloor(fg, f);
            g.add(fg);
        }

        // Tower roof cap & glass vision strip on upper exterior side
        if (!st.roofCappedUnderSlab) {
            addBox(g, st.cx, towerH + 0.14, st.cz, st.width + 0.24, 0.28, st.depth + 0.24, trimMat);
        }
        if (st.id === 'stair_main') {
            const glassMat = garageWindowGlass(cfg, cfg.lightingTime === 'night' || cfg.lightingTime === 'dusk');
            const winH = Math.max(1.8, towerH - 4.2);
            addBox(g, outerWallX - inwardSign * 0.08, towerH * 0.54, st.cz, 0.06, winH, st.depth * 0.36, glassMat, { cast: false });
            const pY = st.roofCappedUnderSlab ?
                Math.min(towerH - 0.65, Math.max(2.6, layout.dimensions.groundSlabTop + 2.95)) :
                Math.min(towerH - 0.85, layout.dimensions.roofY + 1.4);
            addSignboardUnit(g, st.cx, pY, st.cz + halfD + 0.14, 2.2, 0.9, 'P', '#1d4e89', '#ffffff', cfg, { slotId: 'garage-tower-p', slotName: 'Stair tower parking badge' });
        }
    } else {
        // Open steel guardrails on upper landings
        for (let f = 1; f < levels; f++) {
            const fy = groundTop + f * floorH;
            const rg = new THREE.Group();
            addBox(rg, st.cx, fy + 0.96, st.cz - halfD + 0.08, st.width, 0.07, 0.07, trimMat);
            addBox(rg, st.cx - st.inwardSideSign * (halfW - 0.08), fy + 0.96, st.cz, 0.07, 0.07, st.depth, trimMat);
            addBox(rg, st.cx, fy + 0.96, st.cz + halfD - 0.08, st.width, 0.07, 0.07, trimMat);
            tagFloor(rg, f);
            g.add(rg);
        }
    }

    parent.add(g);
}

function makeGarageCanvasMaterial(key, width, height, drawFn, transparent = false) {
    if (garageTexCache.has(key)) return garageTexCache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) drawFn(ctx, width, height);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    const mat = new THREE.MeshLambertMaterial({
        map: tex,
        color: '#ffffff',
        ...(transparent ? { transparent: true, alphaTest: 0.15 } : {})
    });
    mat.name = 'garage_no_night_glow';
    garageTexCache.set(key, mat);
    return mat;
}

function roadStencilMaterial(kind, bgHex, fgHex) {
    return makeGarageCanvasMaterial(`road:${kind}:${fgHex}`, 256, 256, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = fgHex;
        ctx.strokeStyle = fgHex;
        if (kind === 'arrow_straight') {
            ctx.fillRect(110, 88, 36, 136);
            ctx.beginPath();
            ctx.moveTo(128, 22);
            ctx.lineTo(192, 102);
            ctx.lineTo(64, 102);
            ctx.closePath();
            ctx.fill();
        } else if (kind === 'arrow_turn') {
            ctx.fillRect(114, 120, 32, 104);
            ctx.fillRect(114, 90, 74, 32);
            ctx.beginPath();
            ctx.moveTo(222, 106);
            ctx.lineTo(166, 56);
            ctx.lineTo(166, 156);
            ctx.closePath();
            ctx.fill();
        } else if (kind === 'zebra') {
            for (let x = 14; x < w - 14; x += 48) {
                ctx.fillRect(x, 24, 28, h - 48);
            }
        } else {
            ctx.font = 'bold 64px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(kind === 'slow' ? 'Slow' : kind === 'exit' ? 'Exit' : 'Enter', w * 0.5, h * 0.5);
        }
    }, true);
}

function trafficSignFaceMaterial(kind) {
    return makeGarageCanvasMaterial(`tsign:${kind}`, 256, 256, (ctx, w, h) => {
        if (kind === 'stop') {
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 14;
            ctx.strokeRect(12, 12, w - 24, h - 24);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 74px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Stop', w * 0.5, h * 0.52);
        } else if (kind === 'pedestrians') {
            ctx.fillStyle = '#facc15';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 12;
            ctx.strokeRect(10, 10, w - 20, h - 20);
            ctx.fillStyle = '#111827';
            ctx.font = 'bold 46px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Watch', w * 0.5, h * 0.38);
            ctx.fillText('Foot', w * 0.5, h * 0.64);
        } else if (kind === 'do_not_enter') {
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(28, h * 0.41, w - 56, h * 0.18);
            ctx.font = 'bold 34px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Do Not Enter', w * 0.5, h * 0.8);
        } else {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 12;
            ctx.strokeRect(10, 10, w - 20, h - 20);
            ctx.fillStyle = '#1e293b';
            ctx.font = 'bold 40px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Speed', w * 0.5, h * 0.34);
            ctx.font = 'bold 76px Arial';
            ctx.fillText('10', w * 0.5, h * 0.68);
        }
    });
}

function addTrafficSign(parent, x, baseY, z, rotY, kind, trimMat) {
    const g = new THREE.Group();
    g.position.set(x, baseY, z);
    g.rotation.y = rotY;
    // Sign pole behind backing plate
    addCylinder(g, 0, 0.97, -0.055, 0.032, 0.036, 1.94, trimMat, 6);
    addBox(g, 0, 1.94, -0.018, 0.1, 0.14, 0.04, trimMat);
    const w = 0.54;
    const h = kind === 'speed' ? 0.68 : 0.54;
    addBox(g, 0, 1.98, 0.012, w + 0.05, h + 0.05, 0.034, trimMat);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), trafficSignFaceMaterial(kind));
    face.position.set(0, 1.98, 0.032);
    g.add(face);
    parent.add(g);
    return g;
}

function addPayBoothUnit(parent, pb, groundTop, entranceClearance, cfg, mats, addBarrierArm) {
    const { concMat, trimMat, lightMat, bollardMat, stripeMat } = mats;
    const g = new THREE.Group();
    g.name = `PayBooth_${pb.id}`;
    const glassMat = garageWindowGlass(cfg, cfg.lightingTime === 'night' || cfg.lightingTime === 'dusk');

    // Raised island + protective yellow bollards
    const islandTop = groundTop + 0.14;
    addBox(g, pb.cx, islandTop * 0.5, pb.cz, pb.islandWidth, islandTop, pb.islandDepth, concMat);
    addBox(g, pb.cx, islandTop - 0.02, pb.cz, pb.islandWidth + 0.04, 0.05, pb.islandDepth + 0.04, stripeMat);
    for (const dz of[-pb.islandDepth * 0.44, pb.islandDepth * 0.44]) {
        addCylinder(g, pb.cx, islandTop + 0.42, pb.cz + dz, 0.08, 0.09, 0.84, bollardMat, 6);
    }

    // Booth lower body + glazed upper enclosure + counter sill + interior monitor/desk
    const bh = 2.25;
    const lw = pb.boothWidth;
    const ld = pb.boothDepth;
    addBox(g, pb.cx, islandTop + 0.5, pb.cz, lw, 1.0, ld, concMat);
    addBox(g, pb.cx, islandTop + 1.02, pb.cz, lw + 0.14, 0.06, ld + 0.14, trimMat);
    // Corner mullions + interior desk + backlit monitor screen
    for (const sx of[-lw * 0.46, lw * 0.46]) {
        for (const sz of[-ld * 0.46, ld * 0.46]) {
            addBox(g, pb.cx + sx, islandTop + 1.55, pb.cz + sz, 0.09, 1.1, 0.09, trimMat);
        }
    }
    addBox(g, pb.cx, islandTop + 1.55, pb.cz, lw - 0.08, 1.04, ld - 0.08, glassMat, { cast: false });
    addBox(g, pb.cx, islandTop + 1.18, pb.cz - 0.15, 0.44, 0.28, 0.08, lightMat, { cast: false });
    // Roof fascia cap + soffit downlight
    addBox(g, pb.cx, islandTop + bh - 0.08, pb.cz, lw + 0.36, 0.18, ld + 0.36, trimMat);
    addBox(g, pb.cx, islandTop + bh - 0.19, pb.cz, 0.55, 0.04, 0.75, lightMat, { cast: false });
    addSignboardUnit(g, pb.cx, islandTop + bh - 0.05, pb.cz + ld * 0.5 + 0.2, lw + 0.22, 0.28, pb.placement === 'exterior' ? 'Pay Here' : 'Booth', '#16202a', '#22c55e', cfg);

    // Barrier arm
    if (addBarrierArm) {
        const housingX = pb.cx + lw * 0.5 + 0.18;
        const housingZ = pb.cz + 0.2;
        addBox(g, housingX, islandTop + 0.46, housingZ, 0.24, 0.92, 0.24, bollardMat);
        addBox(g, housingX, islandTop + 0.94, housingZ, 0.26, 0.05, 0.26, trimMat);
        const armLen = 2.2;
        const segCount = 6;
        const segLen = armLen / segCount;
        const redArmMat = solidMaterial('#dc2626');
        const whiteArmMat = solidMaterial('#f8fafc');
        for (let s = 0; s < segCount; s++) {
            const sx = housingX + 0.14 + (s + 0.5) * segLen;
            addBox(g, sx, islandTop + 0.86, housingZ, segLen - 0.004, 0.085, 0.06, s % 2 === 0 ? redArmMat : whiteArmMat);
        }
    }

    parent.add(g);
}

function addInteriorPayStation(parent, lobby, cfg, mats) {
    if (!lobby ? .payStationPos) return;
    const { trimMat, lightMat, bollardMat, accessibleMat, evMat, concMat } = mats;
    const [px, py, pz] = lobby.payStationPos;
    const g = new THREE.Group();
    g.name = 'GarageInteriorPayStation';
    g.position.set(px, py, pz);
    g.rotation.y = lobby.payStationRotY || 0;

    // Grounded plinth, bollards, and pay-on-foot card kiosk
    addBox(g, 0, 0.04, 0, 1.05, 0.08, 0.64, concMat);
    addBox(g, 0, 0.82, 0, 0.74, 1.48, 0.44, trimMat);
    addBox(g, 0, 1.42, 0.23, 0.54, 0.32, 0.03, accessibleMat, { cast: false });
    addBox(g, 0, 1.14, 0.23, 0.42, 0.28, 0.025, lightMat, { cast: false });
    addBox(g, 0.18, 0.92, 0.23, 0.14, 0.14, 0.03, evMat, { cast: false });
    addBox(g, -0.14, 0.9, 0.23, 0.18, 0.08, 0.03, solidMaterial('#cbd5e1'));
    addSignboardUnit(g, 0, 1.72, 0.04, 0.82, 0.3, 'Pay On Foot', '#1d3557', '#ffd166', cfg, { slotId: 'garage-pay-station', slotName: 'Interior card pay station' });
    addCylinder(g, -0.58, 0.46, 0.14, 0.07, 0.08, 0.92, bollardMat, 6);
    addCylinder(g, 0.58, 0.46, 0.14, 0.07, 0.08, 0.92, bollardMat, 6);

    tagFloor(g, 0);
    parent.add(g);
}

function addElevatorCoreGeometry(parent, el, cfg, layout, mats) {
    const g = new THREE.Group();
    g.name = `ElevatorCore_${el.id}`;
    const { concMat, trimMat, lightMat } = mats;
    const levels = layout.dimensions.levels;
    const floorH = layout.dimensions.floorHeight;
    const groundTop = layout.dimensions.groundSlabTop;
    const halfW = el.width * 0.5;
    const halfD = el.depth * 0.5;
    const shaftH = el.topY;
    const isGlass = el.mode === 'glass_scenic';
    const shaftMat = isGlass ? garageWindowGlass(cfg, cfg.lightingTime === 'night' || cfg.lightingTime === 'dusk') : concMat;
    const steelMat = solidMaterial('#98a2ad');
    const doorW = Math.min(1.5, el.width - 0.6);
    const doorH = 2.3;
    const sideW = Math.max(0.2, (el.width - doorW) * 0.5);
    const doorSign = el.doorFaceSign ? ? -1;
    const doorZ = el.cz + doorSign * (halfD - 0.1);
    const backZ = el.cz - doorSign * (halfD - 0.1);

    addBox(g, el.cx, shaftH * 0.5, backZ, el.width, shaftH, 0.2, shaftMat, { cast: !isGlass });
    addBox(g, el.cx - halfW + 0.1, shaftH * 0.5, el.cz, 0.2, shaftH, el.depth, shaftMat, { cast: !isGlass });
    addBox(g, el.cx + halfW - 0.1, shaftH * 0.5, el.cz, 0.2, shaftH, el.depth, shaftMat, { cast: !isGlass });
    addBox(g, el.cx - halfW + sideW * 0.5, shaftH * 0.5, doorZ, sideW, shaftH, 0.2, concMat);
    addBox(g, el.cx + halfW - sideW * 0.5, shaftH * 0.5, doorZ, sideW, shaftH, 0.2, concMat);
    const st0 = layout.stairwells[0];
    const integratedWithStair = st0 && !st0.isExternal && Math.abs(el.topY - st0.towerTopY) < 0.08;
    const capH = integratedWithStair ? 0.28 : 0.26;
    const capY = integratedWithStair ? shaftH + 0.14 : shaftH + 0.13;
    // Avoid cap overlap when elevator shaft adjoins stair core
    const flushEastOfElev = integratedWithStair && Math.abs((el.cx + halfW) - (st0.cx - st0.width * 0.5)) < 0.15;
    const flushWestOfElev = integratedWithStair && Math.abs((el.cx - halfW) - (st0.cx + st0.width * 0.5)) < 0.15;
    const capMinX = el.cx - halfW - (flushWestOfElev ? 0 : 0.12);
    const capMaxX = el.cx + halfW + (flushEastOfElev ? 0 : 0.12);
    addBox(g, (capMinX + capMaxX) * 0.5, capY, el.cz, capMaxX - capMinX, capH, el.depth + 0.24, trimMat);

    for (let f = 0; f < levels; f++) {
        const fy = groundTop + f * floorH;
        const hasAnchor = el.floorAnchors.some((a) => a.floor === f);
        const fg = new THREE.Group();
        if (hasAnchor) {
            const lintelBot = fy + doorH;
            const nextTop = f < levels - 1 ? groundTop + (f + 1) * floorH : shaftH;
            if (nextTop > lintelBot + 0.05) {
                addBox(fg, el.cx, (lintelBot + nextTop) * 0.5, doorZ, doorW, nextTop - lintelBot, 0.2, concMat);
            }
            // Bi-parting stainless elevator door leaves + call button facing inward deck
            addBox(fg, el.cx - doorW * 0.25, fy + doorH * 0.5, doorZ - doorSign * 0.04, doorW * 0.48, doorH - 0.04, 0.05, steelMat);
            addBox(fg, el.cx + doorW * 0.25, fy + doorH * 0.5, doorZ - doorSign * 0.04, doorW * 0.48, doorH - 0.04, 0.05, steelMat);
            addBox(fg, el.cx + doorW * 0.5 + 0.14, fy + 1.15, doorZ + doorSign * 0.13, 0.1, 0.22, 0.04, trimMat);
            addBox(fg, el.cx + doorW * 0.5 + 0.14, fy + 1.18, doorZ + doorSign * 0.16, 0.04, 0.04, 0.02, lightMat, { cast: false });
            if (cfg.includeStairLighting !== false) {
                addBox(fg, el.cx, fy + doorH + 0.14, doorZ + doorSign * 0.36, 0.9, 0.06, 0.18, lightMat, { cast: false });
            }
        } else {
            addBox(fg, el.cx, (fy + shaftH) * 0.5, doorZ, doorW, shaftH - fy, 0.2, concMat);
        }
        tagFloor(fg, f);
        g.add(fg);
    }

    parent.add(g);
}

function addParkingSpaceMarkings(parent, sp, cfg, mats) {
    const { stripeMat, accessibleMat, evMat, aerialMat, curbMat, trimMat } = mats;
    const g = new THREE.Group();
    const [sx, sy, sz] = sp.localPositionMeters;
    g.position.set(sx, sy + 0.015, sz);
    g.rotation.y = sp.localRotationY || 0;

    if (sp.classification === 'flying_vehicle') {
        const pw = sp.widthMeters;
        const pl = sp.lengthMeters;
        addBox(g, 0, 0, -pl * 0.46, pw, 0.018, 0.18, aerialMat, { cast: false });
        addBox(g, 0, 0, pl * 0.46, pw, 0.018, 0.18, aerialMat, { cast: false });
        addBox(g, -pw * 0.46, 0, 0, 0.18, 0.018, pl, aerialMat, { cast: false });
        addBox(g, pw * 0.46, 0, 0, 0.18, 0.018, pl, aerialMat, { cast: false });
        // Center landing 'H'
        addBox(g, -0.75, 0.004, 0, 0.22, 0.018, 2.2, aerialMat, { cast: false });
        addBox(g, 0.75, 0.004, 0, 0.22, 0.018, 2.2, aerialMat, { cast: false });
        addBox(g, 0, 0.004, 0, 1.5, 0.018, 0.24, aerialMat, { cast: false });
        tagFloor(g, sp.floor);
        parent.add(g);
        return;
    }

    const sw = sp.widthMeters;
    const sl = sp.lengthMeters;
    const scheme = cfg.parkingStripeColor || 'yellow';
    const baseStripe = scheme === 'white' ?
        solidMaterial('#e2e8f0') :
        scheme === 'high_contrast' ?
        aerialMat :
        stripeMat;
    const lineMat = sp.classification === 'accessible' ?
        accessibleMat :
        sp.classification === 'ev_charging' ?
        evMat :
        sp.classification === 'family' ?
        aerialMat :
        sp.classification === 'delivery' ?
        solidMaterial('#f59e0b') :
        sp.classification === 'vip' ?
        solidMaterial('#eab308') :
        baseStripe;

    if (cfg.includeFloorMarkings !== false) {
        addBox(g, -sw * 0.48, 0, 0, 0.08, 0.016, sl, lineMat, { cast: false });
        addBox(g, sw * 0.48, 0, 0, 0.08, 0.016, sl, lineMat, { cast: false });
        if (sp.classification === 'accessible') {
            addBox(g, 0, 0.002, 0, sw * 0.55, 0.014, sl * 0.35, accessibleMat, { cast: false });
            addBox(g, -sw * 0.48, 0.002, 0, 0.2, 0.016, sl * 0.88, accessibleMat, { cast: false });
        } else if (sp.classification === 'family') {
            addBox(g, 0, 0.002, sl * 0.18, sw * 0.52, 0.014, sw * 0.52, aerialMat, { cast: false });
        } else if (sp.classification === 'delivery') {
            addBox(g, 0, 0.002, 0, sw * 0.62, 0.014, 0.22, lineMat, { cast: false });
            addBox(g, 0, 0.002, sl * 0.25, sw * 0.62, 0.014, 0.22, lineMat, { cast: false });
        } else if (sp.classification === 'vip') {
            addBox(g, 0, 0.002, sl * 0.26, sw * 0.72, 0.014, 0.3, lineMat, { cast: false });
            addBox(g, -sw * 0.4, 0.002, 0, 0.05, 0.016, sl * 0.9, lineMat, { cast: false });
            addBox(g, sw * 0.4, 0.002, 0, 0.05, 0.016, sl * 0.9, lineMat, { cast: false });
        } else if (sp.classification === 'reserved') {
            addBox(g, 0, 0.002, sl * 0.22, sw * 0.65, 0.014, 0.32, lineMat, { cast: false });
        }
    }

    if (cfg.includeWheelStops !== false && (cfg.detailDensity ? ? 0.7) > 0.22 && sp.classification !== 'motorcycle') {
        const stopMat = sp.classification === 'delivery' || sp.classification === 'vip' ? lineMat : curbMat;
        addBox(g, 0, 0.055, -sl * 0.38, sw * 0.62, 0.1, 0.14, stopMat);
    }

    if (sp.classification === 'ev_charging') {
        const pedZ = -sl * 0.48;
        addBox(g, 0, 0.04, pedZ, 0.42, 0.08, 0.32, trimMat);
        addBox(g, 0, 0.68, pedZ, 0.32, 1.32, 0.22, trimMat);
        addBox(g, 0, 0.96, pedZ + 0.125, 0.22, 0.26, 0.025, evMat, { cast: false });
        addBox(g, 0, 1.36, pedZ, 0.26, 0.06, 0.18, evMat, { cast: false });
        addCylinder(g, 0.19, 0.78, pedZ, 0.04, 0.04, 0.36, trimMat, 6);
    } else if (sp.classification === 'accessible' && (cfg.detailDensity ? ? 0.7) > 0.3) {
        addCylinder(g, 0, 0.88, -sl * 0.48, 0.03, 0.03, 1.76, trimMat, 6);
        addBox(g, 0, 1.78, -sl * 0.48, 0.34, 0.4, 0.04, accessibleMat);
    }

    tagFloor(g, sp.floor);
    parent.add(g);
}

function buildPreviewVehicleMesh(space, idx) {
    const g = new THREE.Group();
    const bodyColors = ['#2d5a8a', '#9c3a32', '#6f7c8a', '#3f6b4b', '#d99626', '#3c434a', '#cfd6de'];
    const col = bodyColors[idx % bodyColors.length];
    const bodyMat = solidMaterial(col);
    const darkMat = solidMaterial('#1e2329');
    const glassMat = solidMaterial('#3d5a73');

    const isFly = space.classification === 'flying_vehicle';
    const vw = Math.min(space.maxVehicleDimensionsMeters.width, isFly ? 3.8 : 1.95);
    const vl = Math.min(space.maxVehicleDimensionsMeters.length, isFly ? 4.6 : 4.2);

    if (isFly) {
        addBox(g, 0, 0.62, 0, vw * 0.6, 0.55, vl * 0.82, bodyMat);
        addBox(g, 0, 0.68, 0, vw, 0.2, vl * 0.42, darkMat);
        addBox(g, 0, 0.95, 0.2, vw * 0.48, 0.34, vl * 0.38, glassMat);
        for (const sx of[-1, 1]) {
            for (const sz of[-1, 1]) {
                addCylinder(g, sx * vw * 0.44, 0.68, sz * vl * 0.25, 0.42, 0.42, 0.14, darkMat, 8);
            }
        }
    } else {
        addBox(g, 0, 0.48, 0, vw, 0.54, vl, bodyMat);
        addBox(g, 0, 0.94, -vl * 0.05, vw * 0.86, 0.44, vl * 0.52, bodyMat);
        addBox(g, 0, 0.95, -vl * 0.05, vw * 0.88, 0.3, vl * 0.46, glassMat);
        for (const sx of[-1, 1]) {
            for (const sz of[-1, 1]) {
                addCylinder(g, sx * (vw * 0.48), 0.3, sz * (vl * 0.3), 0.3, 0.3, 0.22, darkMat, 8, { rotZ: Math.PI * 0.5 });
            }
        }
    }
    const [px, py, pz] = space.localPositionMeters;
    g.position.set(px, py + 0.02, pz);
    g.rotation.y = space.localRotationY || 0;
    return g;
}

export function buildParkingGarageGeometry(ctx, layout) {
    const { cfg, mainBuildingGroup, attachedGroup, placementCtx } = ctx;
    const dims = layout.dimensions;
    const w = dims.width;
    const d = dims.depth;
    const floorH = dims.floorHeight;
    const slabT = dims.slabThickness;
    const levels = dims.levels;
    const isNight = cfg.lightingTime === 'night' || cfg.lightingTime === 'dusk';

    const concMat = surfaceMaterial(cfg.exteriorMaterial || 'concrete', cfg.primaryColor, cfg.condition, cfg.seed, 3, Math.max(1, levels - 1));
    const wallMat = surfaceMaterial(cfg.exteriorMaterial || 'concrete', cfg.primaryColor, cfg.condition, cfg.seed + 5, 3, 1);
    const deckDark = garageAsphaltMaterial();
    const spandrelMat = solidMaterial(cfg.secondaryColor || '#b7c0c8');
    const trimMat = solidMaterial(cfg.trimColor || '#2e3842');
    const stripeMat = solidMaterial(cfg.accentColor || '#f2c14e');
    const curbMat = solidMaterial('#9da4ab');
    const accessibleMat = solidMaterial('#2563eb');
    const evMat = solidMaterial('#22c55e');
    const aerialMat = solidMaterial('#38bdf8');
    const lightMat = garageLightFixtureMaterial('#fff4d6', 0.95, cfg.lightingTime);
    const exitMat = garageLightFixtureMaterial('#22c55e', 0.9, cfg.lightingTime);
    const redPipeMat = solidMaterial('#b83227');
    const conduitMat = solidMaterial('#68737d');
    const bollardMat = solidMaterial('#eab308');

    // Floor Slabs (partitioned cleanly around openings) & Ceiling Beams
    for (const fl of layout.floors) {
        const fg = new THREE.Group();
        fg.name = `FloorDeck_${fl.floor}`;
        for (const panel of fl.slabPanels) {
            const pw = panel.maxX - panel.minX;
            const pd = panel.maxZ - panel.minZ;
            const pcx = (panel.minX + panel.maxX) * 0.5;
            const pcz = (panel.minZ + panel.maxZ) * 0.5;
            const pyTop = panel.yTop ? ? fl.yTop;
            const pyBot = panel.yBot ? ? fl.yBot;
            const th = pyTop - pyBot;
            addBox(fg, pcx, pyBot + th * 0.5, pcz, pw, th, pd, concMat);
            // Clip wearing surface to outer deck border
            const dMinX = Math.max(panel.minX, -w * 0.5 + 0.08);
            const dMaxX = Math.min(panel.maxX, w * 0.5 - 0.08);
            const dMinZ = Math.max(panel.minZ, -d * 0.5 + 0.08);
            const dMaxZ = Math.min(panel.maxZ, d * 0.5 - 0.08);
            if (dMaxX - dMinX > 0.15 && dMaxZ - dMinZ > 0.15) {
                addAsphaltBox(fg, (dMinX + dMaxX) * 0.5, pyTop + 0.01, (dMinZ + dMaxZ) * 0.5, dMaxX - dMinX, 0.02, dMaxZ - dMinZ, deckDark, { cast: false });
            }
        }
        for (const cb of(fl.cutoutBarriers || [])) {
            const len = cb.axis === 'x' ? cb.maxX - cb.minX : cb.maxZ - cb.minZ;
            if (len < 0.4) continue;
            const cxB = cb.axis === 'x' ? (cb.minX + cb.maxX) * 0.5 : cb.x;
            const czB = cb.axis === 'x' ? cb.z : (cb.minZ + cb.maxZ) * 0.5;
            const bw = cb.axis === 'x' ? len : 0.2;
            const bd = cb.axis === 'x' ? 0.2 : len;
            const rw = cb.axis === 'x' ? len : 0.07;
            const rd = cb.axis === 'x' ? 0.07 : len;
            addBox(fg, cxB, cb.y + 0.11, czB, bw, 0.22, bd, curbMat);
            addBox(fg, cxB, cb.y + 0.92, czB, rw, 0.07, rd, trimMat);
            addBox(fg, cxB, cb.y + 0.54, czB, Math.max(0.06, rw - 0.01), 0.06, Math.max(0.06, rd - 0.01), trimMat);
            const postCount = Math.max(2, Math.round(len / 2.4) + 1);
            for (let p = 0; p < postCount; p++) {
                const t = postCount === 1 ? 0.5 : p / (postCount - 1);
                const px = cb.axis === 'x' ? (cb.minX + 0.12 + t * Math.max(0.1, len - 0.24)) : cb.x;
                const pz = cb.axis === 'x' ? cb.z : (cb.minZ + 0.12 + t * Math.max(0.1, len - 0.24));
                addBox(fg, px, cb.y + 0.48, pz, 0.08, 0.96, 0.08, trimMat);
            }
        }
        for (const bm of fl.beams) {
            addBox(fg, (bm.minX + bm.maxX) * 0.5, (bm.yBot + bm.yTop) * 0.5, (bm.minZ + bm.maxZ) * 0.5,
                bm.maxX - bm.minX, bm.yTop - bm.yBot, bm.maxZ - bm.minZ, trimMat);
        }

        // Ceiling Light Fixtures on covered floors (mounted flush to solid slab underside)
        if (fl.floor > 0 && cfg.lightingFixtureStyle) {
            const lightCount = Math.max(2, Math.round(w / 7.5));
            const slabUnderY = fl.yBot;
            for (let i = 0; i < lightCount; i++) {
                const lx = -w * 0.34 + (i / Math.max(1, lightCount - 1)) * (w * 0.68);
                const halfSpan = cfg.lightingFixtureStyle === 'industrial_pendant' ? 0.3 : (cfg.lightingFixtureStyle === 'led_bar' ? 1.3 : 0.9);
                if (!isRectOnSolidSlab(fl, lx, layout.aisle.centerZ, halfSpan, 0.25)) continue;
                if (cfg.lightingFixtureStyle === 'industrial_pendant') {
                    const pendTop = slabUnderY - 0.14;
                    addCylinder(fg, lx, slabUnderY - 0.12, layout.aisle.centerZ, 0.03, 0.03, 0.24, trimMat, 6);
                    addCylinder(fg, lx, pendTop - 0.12, layout.aisle.centerZ, 0.22, 0.28, 0.18, trimMat, 8);
                    addBox(fg, lx, pendTop - 0.21, layout.aisle.centerZ, 0.36, 0.05, 0.36, lightMat, { cast: false });
                } else {
                    const barLen = cfg.lightingFixtureStyle === 'led_bar' ? 2.4 : 1.6;
                    addBox(fg, lx, slabUnderY - 0.025, layout.aisle.centerZ, barLen, 0.05, 0.22, trimMat);
                    addBox(fg, lx, slabUnderY - 0.06, layout.aisle.centerZ, barLen - 0.1, 0.03, 0.16, lightMat, { cast: false });
                }
            }
        }

        // Directional aisle lane arrows and road stencils
        if (cfg.includeFloorMarkings !== false && (!fl.isRoof || layout.rooftop.vehicleAccessible)) {
            const arrowMat = roadStencilMaterial('arrow_straight', '#000000', cfg.accentColor || '#f2c14e');
            for (const ax of[-w * 0.22, 0, w * 0.22]) {
                if (!isRectOnSolidSlab(fl, ax, layout.aisle.centerZ, 0.72, 0.55)) continue;
                const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.25), arrowMat);
                m.rotation.x = -Math.PI * 0.5;
                m.rotation.z = ax < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
                m.position.set(ax, fl.yTop + 0.025, layout.aisle.centerZ);
                fg.add(m);
            }
            if (cfg.includeRoadMarkings !== false) {
                const zebraMat = roadStencilMaterial('zebra', '#000000', '#e2e8f0');
                const zebraZ = fl.isGround ? d * 0.5 - 1.2 : layout.aisle.centerZ;
                if (fl.isGround && layout.stairwells[0] && isRectOnSolidSlab(fl, layout.portal.centerX, d * 0.5 - 1.0, 1.4, 0.6)) {
                    const zMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.05), zebraMat);
                    zMesh.rotation.x = -Math.PI * 0.5;
                    zMesh.position.set(layout.portal.centerX, fl.yTop + 0.025, zebraZ);
                    fg.add(zMesh);
                }
                const slowMat = roadStencilMaterial('slow', '#000000', '#f8fafc');
                if (!fl.isRoof && isRectOnSolidSlab(fl, -w * 0.1, layout.aisle.centerZ + 1.0, 0.85, 0.55)) {
                    const sMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), slowMat);
                    sMesh.rotation.x = -Math.PI * 0.5;
                    sMesh.position.set(-w * 0.1, fl.yTop + 0.025, layout.aisle.centerZ + 1.0);
                    fg.add(sMesh);
                }
            }
        }
        if (cfg.includeInteriorWayfinding !== false && fl.floor > 0 && !fl.isRoof) {
            // Ceiling-hung wayfinding signs under solid ceiling panels
            const hangZ = layout.aisle.centerZ;
            if (isRectOnSolidSlab(fl, 0, hangZ, 0.9, 0.25)) {
                const hangY = fl.yBot - 0.52;
                addSignboardUnit(fg, 0, hangY, hangZ, 1.55, 0.36, fl.floor === 1 ? 'Exit / Pay' : `Deck P${fl.floor}`, '#16202a', '#22c55e', cfg, { doubleSided: true });
                for (const hx of[-0.55, 0.55]) {
                    addCylinder(fg, hx, (fl.yBot + hangY + 0.18) * 0.5, hangZ, 0.02, 0.02, Math.max(0.12, fl.yBot - (hangY + 0.18)), trimMat, 6);
                }
            }
        }
        if (cfg.includeFloorSigns !== false && !(fl.isRoof && layout.rooftop.mode === 'closed')) {
            const signSlot = { slotId: `garage-level-${fl.floor}`, slotName: `Level ${fl.label} marker` };
            const st = layout.stairwells[0];
            const el = layout.elevators[0];
            const hasStairHere = st ? .enclosed && st.landings ? .some((l) => Math.floor(l.floor) === fl.floor);
            if (hasStairHere) {
                const inwardSign = st.inwardSideSign ? ? (st.cx >= 0 ? -1 : 1);
                const wallX = st.cx + inwardSign * (st.width * 0.5 - st.wallT * 0.5) + inwardSign * (st.wallT * 0.5 + 0.07);
                const signZ = clamp((st.sideDoorCz ? ? st.cz) - 1.05, st.cz - st.depth * 0.5 + 0.65, st.cz + st.depth * 0.5 - 0.65);
                const signY = Math.min(fl.yTop + 2.05, st.towerTopY - 0.55);
                addSignboardUnit(fg, wallX, signY, signZ, 0.85, 0.4, fl.label, '#1d3557', '#ffd166', cfg, {...signSlot, rotY: inwardSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5 });
            } else if (el && el.mode !== 'glass_scenic') {
                const signY = Math.min(fl.yTop + 2.05, el.topY - 0.55);
                addSignboardUnit(fg, el.cx - el.width * 0.5 + 0.48, signY, el.cz - el.depth * 0.5 - 0.07, 0.78, 0.36, fl.label, '#1d3557', '#ffd166', cfg, {...signSlot, rotY: Math.PI });
            } else if (fl.isRoof) {
                // Inside solid north rooftop parapet, never floating above it
                const solidNorth = layout.perimeterWalls.find((pw) => pw.floor === fl.floor && pw.edge === 'north' && !pw.isBulkhead);
                if (solidNorth) {
                    const sx = clamp(0, solidNorth.box[0] + 0.7, solidNorth.box[3] - 0.7);
                    addSignboardUnit(fg, sx, fl.yTop + 0.62, -d * 0.5 + 0.34, 0.95, 0.38, fl.label, '#1d3557', '#ffd166', cfg, signSlot);
                }
            } else {
                const interiorCol = layout.columns.find((c) => !c.isPerimeter) || layout.columns[0];
                if (interiorCol) {
                    addSignboardUnit(fg, interiorCol.x, fl.yTop + 2.0, interiorCol.z + interiorCol.size * 0.5 + 0.07, Math.min(0.65, interiorCol.size + 0.08), 0.36, fl.label, '#1d3557', '#ffd166', cfg, signSlot);
                }
            }
        }

        tagFloor(fg, fl.floor);
        mainBuildingGroup.add(fg);
    }

    // Structural Columns with Painted Bumper Bases
    const colGroup = new THREE.Group();
    colGroup.name = 'GarageColumns';
    for (const col of layout.columns) {
        for (let f = 0; f < levels - 1; f++) {
            const fy = dims.groundSlabTop + f * floorH;
            const segH = floorH - slabT;
            const cg = new THREE.Group();
            addBox(cg, col.x, fy + segH * 0.5, col.z, col.size, segH, col.size, trimMat);
            addBox(cg, col.x, fy + 0.48, col.z, col.size + 0.04, 0.96, col.size + 0.04, stripeMat);
            tagFloor(cg, f);
            colGroup.add(cg);
        }
    }
    mainBuildingGroup.add(colGroup);

    // Exterior Perimeter Walls & Spandrels & Experimental Connections
    const wallGroup = new THREE.Group();
    wallGroup.name = 'GaragePerimeterWalls';
    for (const pw of layout.perimeterWalls) {
        const [x0, y0, z0, x1, y1, z1] = pw.box;
        const isClosedRoofParapet = pw.floor === levels - 1 && layout.rooftop.mode === 'closed';
        const mat = pw.isBulkhead ? trimMat : (pw.floor === 0 || isClosedRoofParapet) ? wallMat : spandrelMat;
        const m = addBox(wallGroup, (x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5, x1 - x0, y1 - y0, z1 - z0, mat);
        tagFloor(m, pw.floor);
    }

    // Connection doorway frames & lobbies for experimental connections
    for (const conn of layout.connections) {
        const cg = new THREE.Group();
        const [cx, cy, cz] = conn.localPositionMeters;
        const [nx, , nz] = conn.normal;
        const rotY = Math.atan2(nx, nz);
        cg.position.set(cx, cy, cz);
        cg.rotation.y = rotY;
        addBox(cg, -conn.openingWidthMeters * 0.5, conn.openingHeightMeters * 0.5, 0, 0.16, conn.openingHeightMeters, 0.36, trimMat);
        addBox(cg, conn.openingWidthMeters * 0.5, conn.openingHeightMeters * 0.5, 0, 0.16, conn.openingHeightMeters, 0.36, trimMat);
        addBox(cg, 0, conn.openingHeightMeters + 0.08, 0, conn.openingWidthMeters + 0.3, 0.16, 0.36, trimMat);
        if (conn.matched && conn.doorwayType === 'double_glass_airlock') {
            const glassMat = garageWindowGlass(cfg, isNight);
            addBox(cg, -conn.openingWidthMeters * 0.38, conn.openingHeightMeters * 0.5, 0, conn.openingWidthMeters * 0.2, conn.openingHeightMeters - 0.1, 0.06, glassMat);
            addBox(cg, conn.openingWidthMeters * 0.38, conn.openingHeightMeters * 0.5, 0, conn.openingWidthMeters * 0.2, conn.openingHeightMeters - 0.1, 0.06, glassMat);
        }
        tagFloor(cg, conn.floor);
        wallGroup.add(cg);
    }
    mainBuildingGroup.add(wallGroup);

    // Ramps & Continuous Helical Spiral Tower
    for (const rp of layout.ramps) {
        if (rp.isSpiral) continue;
        addRampMesh(attachedGroup, rp, slabT, concMat, deckDark, curbMat, trimMat, stripeMat);
    }
    if (layout.spiralTower) {
        addHelicalSpiralRampMesh(
            attachedGroup,
            layout.spiralTower,
            dims,
            cfg, { concMat, wallMat, spandrelMat, deckDark, curbMat, trimMat, stripeMat },
            lightMat
        );
    }

    // Stairwells & Elevator Cores
    for (const st of layout.stairwells) {
        addStairwellGeometry(attachedGroup, st, cfg, layout, { concMat, trimMat, wallMat, lightMat, exitMat });
    }
    for (const el of layout.elevators) {
        addElevatorCoreGeometry(attachedGroup, el, cfg, layout, { concMat, trimMat, lightMat });
    }

    // Enclosed Ground Retail & Electrical Rooms
    for (const rm of layout.attachedRooms) {
        const rg = new THREE.Group();
        rg.name = `Room_${rm.id}`;
        if (rm.kind === 'retail') {
            const glassMat = garageWindowGlass(cfg, isNight);
            const sideW = (rm.width - rm.doorWidth) * 0.5;
            addBox(rg, rm.cx, dims.groundSlabTop + rm.height * 0.5, rm.cz - rm.depth * 0.5 + 0.1, rm.width, rm.height, 0.2, wallMat);
            addBox(rg, rm.cx - rm.width * 0.5 + 0.1, dims.groundSlabTop + rm.height * 0.5, rm.cz, 0.2, rm.height, rm.depth, wallMat);
            addBox(rg, rm.cx + rm.width * 0.5 - 0.1, dims.groundSlabTop + rm.height * 0.5, rm.cz, 0.2, rm.height, rm.depth, wallMat);
            addBox(rg, rm.cx, dims.groundSlabTop + rm.height - 0.1, rm.cz, rm.width, 0.2, rm.depth, concMat);
            addBox(rg, rm.cx - rm.width * 0.5 + sideW * 0.5, dims.groundSlabTop + rm.height * 0.5, rm.cz + rm.depth * 0.5 - 0.1, sideW, rm.height, 0.2, wallMat);
            addBox(rg, rm.cx + rm.width * 0.5 - sideW * 0.5, dims.groundSlabTop + rm.height * 0.5, rm.cz + rm.depth * 0.5 - 0.1, sideW, rm.height, 0.2, wallMat);
            // Framed storefront window panes recessed into solid front walls
            addBox(rg, rm.cx - rm.width * 0.5 + sideW * 0.5, dims.groundSlabTop + 1.4, rm.cz + rm.depth * 0.5 + 0.02, Math.max(0.6, sideW - 0.4), 1.45, 0.06, glassMat, { cast: false });
            addBox(rg, rm.cx + rm.width * 0.5 - sideW * 0.5, dims.groundSlabTop + 1.4, rm.cz + rm.depth * 0.5 + 0.02, Math.max(0.6, sideW - 0.4), 1.45, 0.06, glassMat, { cast: false });
            addDoorUnit(rg, rm.cx, dims.groundSlabTop, rm.cz + rm.depth * 0.5, rm.doorWidth, 2.3, cfg);
            addBox(rg, rm.cx, dims.groundSlabTop + rm.height - 0.4, rm.cz, rm.width * 0.6, 0.08, 0.25, lightMat, { cast: false });
        } else {
            addBox(rg, rm.cx, dims.groundSlabTop + rm.height * 0.5, rm.cz, rm.width, rm.height, rm.depth, trimMat);
            addBox(rg, rm.cx - rm.width * 0.22, dims.groundSlabTop + 1.15, rm.cz + rm.depth * 0.5 + 0.03, 0.9, 2.0, 0.06, conduitMat);
        }
        tagFloor(rg, 0);
        attachedGroup.add(rg);
    }

    // Ground Entrance Infrastructure (Driveway Ramp, Clearance Bar, Booth, Bollards, Signage)
    const entGroup = new THREE.Group();
    entGroup.name = 'GarageEntranceInfra';
    const portal = layout.portal;
    const frontZ = d * 0.5;

    // Exterior transition apron placed outside FloorDeck_0 (+Z > frontZ)
    if (cfg.includeLot !== false) {
        addAsphaltBox(entGroup, portal.centerX, (dims.groundSlabTop - 0.006) * 0.5, frontZ + 0.45, portal.width + 0.8, dims.groundSlabTop - 0.006, 0.88, deckDark, { cast: false });
        addBox(entGroup, portal.centerX, dims.groundSlabTop + 0.004, frontZ + 0.04, portal.width, 0.008, 0.08, curbMat, { cast: false });
    } else {
        addAsphaltBox(entGroup, portal.centerX, (dims.groundSlabTop - 0.006) * 0.5, frontZ + 0.06, portal.width, dims.groundSlabTop - 0.006, 0.1, deckDark, { cast: false });
    }

    // Suspended clearance bar
    if (cfg.includeClearanceBar !== false) {
        const barY = dims.groundSlabTop + portal.clearanceHeight - 0.16;
        const barW = Math.max(2.6, portal.width - 0.6);
        const barMat = clearanceStripeMaterial(portal.clearanceHeight, cfg.accentColor || '#f2c14e', barW - 0.04, 0.2);
        addBox(entGroup, portal.centerX, barY, frontZ + 0.18, barW, 0.22, 0.16, trimMat);
        for (const faceZ of[0.084, -0.084]) {
            const face = new THREE.Mesh(new THREE.PlaneGeometry(barW - 0.04, 0.2), barMat);
            face.position.set(portal.centerX, barY, frontZ + 0.18 + faceZ);
            if (faceZ < 0) face.rotation.y = Math.PI;
            entGroup.add(face);
        }
        // Suspension chains/rods to header
        const headerBottom = dims.groundSlabTop + portal.clearanceHeight;
        const rodH = Math.max(0.18, (headerBottom - barY) + 0.25);
        for (const side of[-1, 1]) {
            addCylinder(entGroup, portal.centerX + side * (barW * 0.42), barY + rodH * 0.5, frontZ + 0.18, 0.025, 0.025, rodH, trimMat, 6);
        }
    }

    // Entrance Bollards
    if (cfg.includeEntranceBollards !== false) {
        for (const bx of[portal.leftX + 0.18, portal.rightX - 0.18]) {
            addCylinder(entGroup, bx, dims.groundSlabTop + 0.45, frontZ + 0.42, 0.1, 0.11, 0.9, bollardMat, 8);
        }
    }

    // Multi-Lane Pay Booths (interior entry plaza and/or exterior standalone toll canopy)
    const extBooths = (portal.payBooths || []).filter((pb) => pb.placement === 'exterior');
    if (extBooths.length > 0) {
        const firstExt = extBooths[0];
        const plazaCz = firstExt.cz;
        const spanW = firstExt.canopySpanW;
        const canopyY = dims.groundSlabTop + Math.min(portal.clearanceHeight + 0.2, 3.1);
        addAsphaltBox(entGroup, portal.centerX, (dims.groundSlabTop - 0.008) * 0.5, plazaCz, spanW, dims.groundSlabTop - 0.008, firstExt.canopyDepth + 0.5, deckDark, { cast: false });
        addBox(entGroup, portal.centerX, canopyY + 0.14, plazaCz, spanW, 0.28, firstExt.canopyDepth, trimMat);
        addBox(entGroup, portal.centerX, canopyY - 0.01, plazaCz, spanW - 0.8, 0.03, 0.3, lightMat, { cast: false });
        addSignboardUnit(entGroup, portal.centerX, canopyY + 0.42, plazaCz + firstExt.canopyDepth * 0.5 + 0.08, Math.min(4.8, spanW * 0.72), 0.52, 'Toll / Pay Plaza', '#16202a', '#ffd166', cfg);
        for (const sx of[portal.leftX - 0.15, portal.rightX + 0.15]) {
            addBox(entGroup, sx, canopyY * 0.5, plazaCz, 0.24, canopyY, 0.24, trimMat);
        }
    }
    (portal.payBooths || []).forEach((pb) => {
        const addArm = pb.lanesCount > 1;
        addPayBoothUnit(entGroup, pb, dims.groundSlabTop, portal.clearanceHeight, cfg, { concMat, trimMat, lightMat, bollardMat, stripeMat }, addArm);
    });

    if (portal.rideshareZone && cfg.includeLot !== false) {
        const rz = portal.rideshareZone;
        const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(rz.width, rz.depth), roadStencilMaterial('zebra', '#000000', '#38bdf8'));
        rMesh.rotation.x = -Math.PI * 0.5;
        rMesh.position.set(rz.cx, 0.028, rz.cz);
        entGroup.add(rMesh);
        addSignboardUnit(entGroup, rz.cx, 1.85, rz.cz - rz.depth * 0.45, 1.35, 0.46, 'Pickup / Drop', '#0f172a', '#38bdf8', cfg);
        addSignSupportPosts(entGroup, rz.cx, 0, 1.85, 1.35, 0.46, rz.cz - rz.depth * 0.45, trimMat);
    }

    // Signage Slots integrated with Surface Studio / Artwork Library
    const signY = Math.min(floorH + 0.2, dims.groundSlabTop + portal.clearanceHeight + 0.58);
    addSignboardUnit(entGroup, portal.centerX, signY, frontZ + 0.16, Math.min(6.4, portal.width * 0.85), 0.74, cfg.signText || 'Public Parking', '#1d3557', '#ffd166', cfg, { slotId: 'garage-name', slotName: 'Garage main entrance fascia' });

    if (cfg.rateText) {
        const ratesX = clamp(portal.leftX - 1.5, -w * 0.5 + 1.3, portal.leftX - 0.9);
        const ratesY = dims.groundSlabTop + 2.0;
        addSignboardUnit(entGroup, ratesX, ratesY, frontZ + 0.16, 1.5, 0.68, cfg.rateText, '#16202a', '#ffffff', cfg, { slotId: 'garage-rates', slotName: 'Parking rate sign' });
        if ((cfg.groundWallCoverage || 'partial_retaining') !== 'full_enclosed') {
            addSignSupportPosts(entGroup, ratesX, dims.groundSlabTop, ratesY, 1.5, 0.68, frontZ + 0.16, trimMat);
        }
    }
    if (cfg.includeAdPosters !== false) {
        const adX = clamp(portal.rightX + 1.4, portal.rightX + 0.9, w * 0.5 - 4.6);
        const adY = dims.groundSlabTop + 1.85;
        addSignboardUnit(entGroup, adX, adY, frontZ + 0.16, 1.4, 1.8, 'Metro Transit', '#25384d', '#f8fafc', cfg, { slotId: 'garage-ad-1', slotName: 'Exterior wall poster' });
        if ((cfg.groundWallCoverage || 'partial_retaining') !== 'full_enclosed') {
            addSignSupportPosts(entGroup, adX, dims.groundSlabTop, adY, 1.4, 1.8, frontZ + 0.16, trimMat);
        }
    }
    tagFloor(entGroup, 0);
    attachedGroup.add(entGroup);

    // Interior Pay-On-Foot Credit Card Kiosk & Traffic Control Signs
    if (cfg.includeInteriorPayStation !== false && layout.lobby) {
        addInteriorPayStation(attachedGroup, layout.lobby, cfg, { concMat, trimMat, lightMat, bollardMat, accessibleMat, evMat });
    }
    if (cfg.includeTrafficSigns !== false) {
        const tsGroup = new THREE.Group();
        tsGroup.name = 'GarageTrafficSigns';
        const groundFl = layout.floors[0];
        // Stop and speed limit signs
        addTrafficSign(tsGroup, portal.rightX + 0.35, dims.groundSlabTop, frontZ - 0.55, Math.PI, 'stop', trimMat);
        addTrafficSign(tsGroup, portal.leftX - 0.35, dims.groundSlabTop, frontZ - 0.55, 0, 'speed', trimMat);
        for (const fl of layout.floors) {
            if (fl.floor > 0 && !fl.isRoof) {
                const sx = clamp(-w * 0.5 + 1.4, -w * 0.5 + 1.0, w * 0.5 - 1.0);
                const sz = clamp(layout.aisle.centerZ + laneCornerOffset(layout), -d * 0.5 + 1.0, d * 0.5 - 1.0);
                if (isRectOnSolidSlab(fl, sx, sz, 0.35, 0.35)) {
                    const ts = addTrafficSign(tsGroup, sx, fl.yTop, sz, Math.PI * 0.25, fl.floor % 2 === 1 ? 'pedestrians' : 'speed', trimMat);
                    tagFloor(ts, fl.floor);
                }
            }
        }
        attachedGroup.add(tsGroup);
    }

    // Parking Stall Markings & Wheel Stops
    const stallGroup = new THREE.Group();
    stallGroup.name = 'GarageParkingMarkings';
    for (const sp of layout.parkingSpaces) {
        addParkingSpaceMarkings(stallGroup, sp, cfg, { stripeMat, accessibleMat, evMat, aerialMat, curbMat, trimMat });
    }
    mainBuildingGroup.add(stallGroup);

    // Aligned Utilities (Service Risers, Fire Standpipe, Fans)
    const utilGroup = new THREE.Group();
    utilGroup.name = 'GarageUtilities';
    const uDensity = clamp(Number(cfg.utilityDensity) ? ? 0.65, 0, 1);
    if (uDensity > 0.05) {
        const { riserChase, drainageCorner } = layout.utilities;
        if (cfg.includeDrainageRisers !== false) {
            for (let f = 0; f < levels - 1; f++) {
                const fy0 = dims.groundSlabTop + f * floorH;
                const pipeSeg = addCylinder(utilGroup, drainageCorner.x, fy0 + floorH * 0.5, drainageCorner.z, 0.09, 0.09, floorH, conduitMat, 8);
                tagFloor(pipeSeg, f);
            }
            for (let f = 1; f < levels; f++) {
                const fy = dims.groundSlabTop + f * floorH;
                const collar = addBox(utilGroup, drainageCorner.x, fy, drainageCorner.z, 0.34, slabT + 0.06, 0.34, trimMat);
                tagFloor(collar, f);
            }
        }
        if (cfg.includeFireSuppression !== false) {
            for (let f = 0; f < levels - 1; f++) {
                const fy0 = dims.groundSlabTop + f * floorH;
                const standpipeSeg = addCylinder(utilGroup, riserChase.x, fy0 + floorH * 0.5, riserChase.z, 0.075, 0.075, floorH, redPipeMat, 8);
                tagFloor(standpipeSeg, f);
            }
            const pipeZ = riserChase.z + 0.35;
            for (let f = 1; f < levels; f++) {
                const flObj = layout.floors[f];
                const fy = dims.groundSlabTop + f * floorH;
                const headerY = fy - slabT - 0.14;
                const segs = clipHorizontalRunToSolidSlab(flObj, -w * 0.5 + 0.75, w * 0.5 - 0.75, pipeZ, 0.2);
                for (const [sMin, sMax] of segs) {
                    const segLen = sMax - sMin;
                    const segCx = (sMin + sMax) * 0.5;
                    const pipe = addCylinder(utilGroup, segCx, headerY, pipeZ, 0.045, 0.045, segLen, redPipeMat, 6, { rotZ: Math.PI * 0.5 });
                    tagFloor(pipe, f);
                    // Ceiling hanger straps up to slab underside
                    for (const hx of[sMin + 0.35, sMax - 0.35]) {
                        const hanger = addBox(utilGroup, hx, flObj.yBot - 0.07, pipeZ, 0.04, 0.14, 0.04, trimMat);
                        tagFloor(hanger, f);
                    }
                }
            }
        }
        if (cfg.includeVentilationFans !== false) {
            const solidNorthAll = layout.edgeModes ? .north === 'full_wall' || cfg.upperPerimeterStyle === 'full_wall';
            const coreWall = layout.stairwells[0] ? .enclosed ? layout.stairwells[0] : null;
            for (let f = 0; f < levels - 1; f++) {
                const fy = dims.groundSlabTop + f * floorH + floorH * 0.68;
                if (solidNorthAll || (f === 0 && cfg.groundWallCoverage === 'full_enclosed')) {
                    const fan = addBox(utilGroup, -w * 0.25, fy, -d * 0.5 + 0.34, 0.85, 0.85, 0.2, trimMat);
                    tagFloor(fan, f);
                } else if (coreWall && fy < coreWall.towerTopY - 0.6) {
                    const fan = addBox(utilGroup, coreWall.cx, fy, coreWall.cz - coreWall.depth * 0.5 - 0.09, 0.85, 0.85, 0.18, trimMat);
                    tagFloor(fan, f);
                }
            }
        }
    }
    attachedGroup.add(utilGroup);

    // Rooftop Infrastructure (Lights, Utility Compound, Aerial Beacons)
    const roofGroup = new THREE.Group();
    roofGroup.name = 'GarageRooftopInfra';
    const roofY = layout.rooftop.y;
    const roofFloorObj = layout.floors[levels - 1];
    const insideUtilityCompound = (px, pz, pad = 0.5) => layout.rooftop.zones.some((rz) => (
        px >= rz.cx - rz.width * 0.5 - pad && px <= rz.cx + rz.width * 0.5 + pad &&
        pz >= rz.cz - rz.depth * 0.5 - pad && pz <= rz.cz + rz.depth * 0.5 + pad
    ));

    const nearCoreOrLobby = (px, pz, pad = 2.1) => {
        for (const st of layout.stairwells) {
            const r = st.cutoutRect;
            if (r && px >= r.minX - pad && px <= r.maxX + pad && pz >= r.minZ - pad && pz <= r.maxZ + pad) return true;
        }
        for (const el of layout.elevators) {
            const r = el.cutoutRect;
            if (r && px >= r.minX - pad && px <= r.maxX + pad && pz >= r.minZ - pad && pz <= r.maxZ + pad) return true;
        }
        if (layout.lobby) {
            const lb = layout.lobby;
            const minX = (lb.vestibuleMinX ? ? lb.walkwayCenterX - 1.2) - pad;
            const maxX = (lb.vestibuleMaxX ? ? lb.walkwayCenterX + 1.2) + pad;
            const minZ = (lb.vestibuleMinZ ? ? lb.walkwayCenterZ - 1.2) - pad;
            const maxZ = (lb.vestibuleMaxZ ? ? lb.walkwayCenterZ + 1.2) + pad;
            if (px >= minX && px <= maxX && pz >= minZ && pz <= maxZ) return true;
        }
        return false;
    };

    if (cfg.includeRooftopLights !== false && layout.rooftop.mode !== 'closed') {
        const mastTargets = [
            [-w * 0.35, -d * 0.35],
            [w * 0.35, -d * 0.35],
            [-w * 0.35, d * 0.35],
            [w * 0.35, d * 0.35]
        ];
        for (const [cx0, cz0] of mastTargets) {
            const candidates = [
                [cx0, cz0],
                [cx0 * 0.45, cz0],
                [cx0, cz0 > 0 ? 0.4 : -d * 0.14],
                [Math.sign(cx0) * (w * 0.42), cz0 > 0 ? -0.5 : -d * 0.4],
                [0, cz0 > 0 ? d * 0.36 : -d * 0.36]
            ];
            const picked = candidates.find(([mx, mz]) => (
                isRectOnSolidSlab(roofFloorObj, mx, mz, 0.45, 0.45) &&
                !insideUtilityCompound(mx, mz, 0.55) &&
                !nearCoreOrLobby(mx, mz, 2.0)
            ));
            if (picked) {
                addCylinder(roofGroup, picked[0], roofY + 1.85, picked[1], 0.07, 0.09, 3.7, trimMat, 6);
                addBox(roofGroup, picked[0], roofY + 3.72, picked[1], 0.55, 0.12, 0.28, lightMat, { cast: false });
            }
        }
    }
    if (cfg.includeRooftopSign && layout.rooftop.mode !== 'closed') {
        const rSignY = roofY + 1.55;
        addSignboardUnit(roofGroup, 0, rSignY, frontZ - 0.14, 5.2, 0.95, cfg.signText || 'Skyport Parking', '#0f172a', '#38bdf8', cfg, { slotId: 'garage-rooftop', slotName: 'Rooftop identification sign' });
        addSignSupportPosts(roofGroup, 0, roofY, rSignY, 5.2, 0.95, frontZ - 0.14, trimMat);
    }
    for (const rz of layout.rooftop.zones) {
        const unitW1 = Math.min(1.8, rz.width * 0.32);
        const unitD1 = Math.min(1.4, rz.depth * 0.65);
        const unitW2 = Math.min(1.4, rz.width * 0.28);
        const unitD2 = Math.min(1.1, rz.depth * 0.6);
        addBox(roofGroup, rz.cx - rz.width * 0.22, roofY + 0.75, rz.cz, unitW1, 1.5, unitD1, conduitMat);
        addBox(roofGroup, rz.cx + rz.width * 0.2, roofY + 0.95, rz.cz, unitW2, 1.9, unitD2, trimMat);
        addCylinder(roofGroup, rz.cx + rz.width * 0.22, roofY + 2.5, rz.cz - rz.depth * 0.16, 0.05, 0.09, 3.2, trimMat, 6);
        if (rz.fenced) {
            const fh = 1.8;
            const fenceMat = solidMaterial('#6c7680');
            addBox(roofGroup, rz.cx, roofY + fh * 0.5, rz.cz - rz.depth * 0.5, rz.width, fh, 0.06, fenceMat);
            addBox(roofGroup, rz.cx - rz.width * 0.5, roofY + fh * 0.5, rz.cz, 0.06, fh, rz.depth, fenceMat);
            addBox(roofGroup, rz.cx + rz.width * 0.5, roofY + fh * 0.5, rz.cz, 0.06, fh, rz.depth, fenceMat);
        }
    }
    if (layout.rooftop.mode === 'closed') {
        for (const vx of[-w * 0.24, w * 0.12]) {
            const vz = -d * 0.18;
            if (isRectOnSolidSlab(roofFloorObj, vx, vz, 1.35, 0.95)) {
                addBox(roofGroup, vx, roofY + 0.36, vz, 2.3, 0.72, 1.6, concMat);
                addBox(roofGroup, vx, roofY + 0.74, vz, 2.0, 0.08, 1.3, trimMat);
            }
        }
    }
    tagFloor(roofGroup, levels - 1);
    attachedGroup.add(roofGroup);

    // Environmental Details (Mirrors mounted on columns, Cover Cones, Oil Stains on solid slab)
    const detDensity = clamp(Number(cfg.detailDensity) ? ? 0.7, 0, 1);
    if (detDensity > 0.15) {
        const detGroup = new THREE.Group();
        detGroup.name = 'GarageEnvironmentalDetails';
        const stainMat = solidMaterial('#1d2024');
        const coneMat = solidMaterial('#f97316');
        const nwCol = [...layout.columns].sort((a, b) => (a.x + a.z) - (b.x + b.z))[0];
        for (const fl of layout.floors) {
            if (cfg.includeFloorStains !== false && fl.floor < levels - 1) {
                const sx = -w * 0.18;
                const sz = fl.isGround ? d * 0.18 : 0;
                if (isRectOnSolidSlab(fl, sx, sz, 0.75, 1.1)) {
                    const stain = addBox(detGroup, sx, fl.yTop + 0.012, sz, 1.4, 0.008, 2.1, stainMat, { cast: false });
                    tagFloor(stain, fl.floor);
                }
            }
            if (cfg.includeTrafficMirrors !== false && !fl.isRoof && nwCol) {
                const mx = nwCol.x + Math.sign(-nwCol.x || 1) * (nwCol.size * 0.5 + 0.16);
                const mz = nwCol.z + Math.sign(-nwCol.z || 1) * (nwCol.size * 0.5 + 0.16);
                const my = fl.yTop + 2.25;
                const arm = addBox(detGroup, (nwCol.x + mx) * 0.5, my, (nwCol.z + mz) * 0.5, 0.28, 0.06, 0.06, trimMat);
                const mirror = addCylinder(detGroup, mx, my, mz, 0.34, 0.34, 0.08, solidMaterial('#dbeafe'), 10, { rotX: Math.PI * 0.42 });
                tagFloor(arm, fl.floor);
                tagFloor(mirror, fl.floor);
            }
            if (cfg.includeCombatCover && detDensity > 0.45 && fl.floor === 1) {
                const cx = w * 0.35;
                const cz = layout.aisle.centerZ + laneCornerOffset(layout);
                if (isRectOnSolidSlab(fl, cx, cz, 0.25, 0.25)) {
                    const cone = addCylinder(detGroup, cx, fl.yTop + 0.32, cz, 0.06, 0.2, 0.64, coneMat, 6);
                    tagFloor(cone, fl.floor);
                }
            }
        }
        attachedGroup.add(detGroup);
    }

    // Preview vehicles (excluded on export)
    const previewRate = clamp(Number(cfg.previewOccupancy) || 0, 0, 1);
    if (previewRate > 0) {
        const pvGroup = new THREE.Group();
        pvGroup.name = 'PreviewVehiclesOnly';
        pvGroup.userData.previewOnly = true;
        const rng = forkRng((cfg.previewVehicleSeed || 401) >>> 0, 'preview_cars');
        const eligible = layout.parkingSpaces.filter((s) => s.populationEligible || s.classification === 'flying_vehicle');
        const targetCount = Math.round(eligible.length * previewRate);
        const shuffled = [...eligible].sort(() => rng() - 0.5).slice(0, targetCount);
        shuffled.forEach((sp, idx) => {
            const car = buildPreviewVehicleMesh(sp, idx);
            tagFloor(car, sp.floor);
            pvGroup.add(car);
        });
        ctx.root.add(pvGroup);
    }

    // Anchors, Entrances & Footprint Registration for Layer B / Layer C
    ctx.handlesOwnUtilities = true;
    ctx.entrances.push(...layout.entrances);
    for (const ent of layout.entrances) {
        registerEntranceClearance(placementCtx, ent);
    }
    registerLaneClearance(placementCtx, {
        id: 'garage_front_apron_lane',
        kind: 'driveway',
        minX: portal.leftX - 0.5,
        maxX: portal.rightX + 0.5,
        minZ: frontZ + 0.1,
        maxZ: frontZ + 5.5
    });

    if (portal.gateMeta) {
        registerAnchor(placementCtx, {
            id: 'garage_gate_post',
            category: 'sidewalk',
            position: portal.gateMeta.positionMeters,
            surfaceY: 0,
            rotationY: portal.gateMeta.rotationY
        });
        registerAnchor(placementCtx, {
            id: 'garage_kiosk_post',
            category: 'sidewalk',
            position: [clamp(portal.leftX - 0.9, -w * 0.5 + 0.8, portal.leftX - 0.45), 0, frontZ + 1.0],
            surfaceY: 0,
            rotationY: 0
        });
    }

    const mainStair = layout.stairwells[0];
    registerAnchor(placementCtx, {
        id: 'entrance_main',
        category: 'entrance',
        position: [mainStair ? mainStair.cx : portal.centerX, 0, frontZ + 0.9],
        surfaceY: 0,
        rotationY: 0
    });
    registerAnchor(placementCtx, {
        id: 'wall_rear_utility',
        category: 'wall',
        position: [0, 0, -d * 0.5 - 0.08],
        surfaceY: 0,
        rotationY: Math.PI
    });
    registerBuildingFootprint(placementCtx, {
        id: 'parking_garage_body',
        minX: -w * 0.5,
        maxX: w * 0.5,
        minZ: -d * 0.5,
        maxZ: d * 0.5,
        maxY: dims.totalHeight
    });
    if (layout.spiralTower) {
        const st = layout.spiralTower;
        registerBuildingFootprint(placementCtx, {
            id: 'parking_garage_spiral_tower',
            minX: st.cx - st.outerR - 0.8,
            maxX: -w * 0.5,
            minZ: st.cz - st.outerR - 0.8,
            maxZ: st.cz + st.outerR + 0.8,
            maxY: dims.totalHeight
        });
    }
    registerRoofBound(placementCtx, {
        id: 'main_roof',
        minX: -w * 0.44,
        maxX: w * 0.44,
        minZ: -d * 0.44,
        maxZ: d * 0.44,
        y: roofY
    });
    registerAnchor(placementCtx, {
        id: 'roof_main',
        category: 'roof',
        position: [-w * 0.18, roofY, 0],
        surfaceY: roofY,
        rotationY: 0
    });
    registerAnchor(placementCtx, {
        id: 'roof_center',
        category: 'roof',
        position: [0, roofY, 0],
        surfaceY: roofY,
        rotationY: 0
    });

    ctx.roofTopY = roofY;
    ctx.buildingBounds = {
        width: w + (layout.spiralTower ? layout.spiralTower.outerR * 2 + layout.spiralTower.connectorGap + 1.5 : 0.4),
        depth: d + (cfg.rampLayout === 'exterior' ? cfg.rampWidth + 0.8 : 1.0),
        height: dims.totalHeight
    };
    ctx.lotOptions = { rearMargin: 3.6 };
}

function laneCornerOffset(layout) {
    return Math.min(2.6, layout.aisle.width * 0.42);
}

export function planParkingGarageLayerCObjects(ctx, lotLayout, layout) {
    const { cfg } = ctx;
    const specs = [];
    if (layout ? .portal ? .gateMeta) {
        specs.push({
            familyId: 'parking_meter',
            presetId: 'parking_gate_barrier_arm',
            groupKey: 'site_amenities',
            anchorId: 'garage_gate_post',
            localOffset: [0, 0, 0],
            allowInLane: true,
            allowInEntrance: true,
            allowInsideBuilding: true,
            keepInStructure: true,
            overrides: { barrierArmAngle: 12 }
        });
        specs.push({
            familyId: 'parking_meter',
            presetId: 'solar_pay_and_display_kiosk',
            groupKey: 'site_amenities',
            anchorId: 'garage_kiosk_post',
            localOffset: [0, 0, 0],
            allowInLane: true,
            allowInEntrance: true,
            keepInStructure: true
        });
    }
    if (cfg.includeRoofSolar && layout ? .rooftop ? .mode !== 'flying_vehicle') {
        specs.push({
            familyId: 'rooftop_hvac',
            presetId: 'commercial_solar_panel_array',
            groupKey: 'rooftop_mep',
            anchorId: 'roof_main',
            placementLayer: 'roof',
            localOffset: [0, 0, 0]
        });
    }
    if (cfg.includeRoadsideSign && lotLayout ? .enabled) {
        specs.push({
            familyId: 'newspaper_box',
            presetId: 'illuminated_city_ad_totem',
            groupKey: 'signage_lighting',
            anchorId: 'roadside_sign_corner',
            localOffset: [0, 0, 0]
        });
    }
    return specs;
}