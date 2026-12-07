import { addBox, addCylinder } from '../../geometry/arch-primitives.js';

function tagSpiralFloor(obj, floorLevel) {
    if (!obj) return obj;
    obj.traverse((child) => {
        child.userData = {...(child.userData || {}), floorLevel };
    });
    return obj;
}

function pushSpiralQuad(pos, norm, uv, a, b, c, d, hintN, uvA = [0, 0], uvB = [1, 0], uvC = [1, 1], uvD = [0, 1]) {
    const e1x = b[0] - a[0];
    const e1y = b[1] - a[1];
    const e1z = b[2] - a[2];
    const e2x = c[0] - a[0];
    const e2y = c[1] - a[1];
    const e2z = c[2] - a[2];
    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;

    const dot = nx * hintN[0] + ny * hintN[1] + nz * hintN[2];
    const flip = dot < 0;
    if (flip) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
    }

    const verts = flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d];
    const uvs = flip ? [uvA, uvC, uvB, uvA, uvD, uvC] : [uvA, uvB, uvC, uvA, uvC, uvD];
    for (let i = 0; i < 6; i++) {
        pos.push(verts[i][0], verts[i][1], verts[i][2]);
        norm.push(nx, ny, nz);
        uv.push(uvs[i][0], uvs[i][1]);
    }
}

function finalizeSpiralGeometry(pos, norm, uv) {
    if (pos.length === 0) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return geo;
}

function buildHelicalRibbonSegment(st, rInner, rOuter, kFrom, kTo, yBotFn, yTopFn, options = {}) {
    const {
        flatTopOnly = false,
            skipStepFn = null,
            skipEndCaps = false,
            uvScale = 0.25
    } = options;
    const pos = [];
    const norm = [];
    const uv = [];
    const { cx, cz, dir, subdivsPerTurn } = st;
    const stepAngle = (Math.PI * 2) / subdivsPerTurn;
    const arcStepLen = ((rInner + rOuter) * 0.5) * stepAngle;

    let prevActive = false;
    for (let k = kFrom; k < kTo; k++) {
        const active = !skipStepFn || !skipStepFn(k);
        if (!active) {
            if (prevActive && !flatTopOnly && !skipEndCaps) {
                const uEnd = k / subdivsPerTurn;
                const th = dir * uEnd * Math.PI * 2;
                const cosT = Math.cos(th);
                const sinT = Math.sin(th);
                const yB = yBotFn(evaluateSpiralElevation(uEnd, st), k);
                const yT = yTopFn(evaluateSpiralElevation(uEnd, st), k);
                const iB = [cx + cosT * rInner, yB, cz + sinT * rInner];
                const iT = [cx + cosT * rInner, yT, cz + sinT * rInner];
                const oB = [cx + cosT * rOuter, yB, cz + sinT * rOuter];
                const oT = [cx + cosT * rOuter, yT, cz + sinT * rOuter];
                pushSpiralQuad(pos, norm, uv, iB, oB, oT, iT, [-dir * sinT, 0, dir * cosT]);
            }
            prevActive = false;
            continue;
        }

        const u0 = k / subdivsPerTurn;
        const u1 = (k + 1) / subdivsPerTurn;
        const uMid = (k + 0.5) / subdivsPerTurn;
        const th0 = dir * u0 * Math.PI * 2;
        const th1 = dir * u1 * Math.PI * 2;
        const thMid = dir * uMid * Math.PI * 2;

        const c0 = Math.cos(th0);
        const s0 = Math.sin(th0);
        const c1 = Math.cos(th1);
        const s1 = Math.sin(th1);
        const cM = Math.cos(thMid);
        const sM = Math.sin(thMid);

        const e0 = evaluateSpiralElevation(u0, st);
        const e1 = evaluateSpiralElevation(u1, st);
        const y0T = yTopFn(e0, k);
        const y1T = yTopFn(e1, k + 1);
        const v0 = k * arcStepLen * uvScale;
        const v1 = (k + 1) * arcStepLen * uvScale;
        const uW = (rOuter - rInner) * uvScale;

        const i0T = [cx + c0 * rInner, y0T, cz + s0 * rInner];
        const o0T = [cx + c0 * rOuter, y0T, cz + s0 * rOuter];
        const i1T = [cx + c1 * rInner, y1T, cz + s1 * rInner];
        const o1T = [cx + c1 * rOuter, y1T, cz + s1 * rOuter];

        pushSpiralQuad(pos, norm, uv, i0T, o0T, o1T, i1T, [0, 1, 0], [0, v0], [uW, v0], [uW, v1], [0, v1]);

        if (!flatTopOnly) {
            const y0B = yBotFn(e0, k);
            const y1B = yBotFn(e1, k + 1);
            const i0B = [cx + c0 * rInner, y0B, cz + s0 * rInner];
            const o0B = [cx + c0 * rOuter, y0B, cz + s0 * rOuter];
            const i1B = [cx + c1 * rInner, y1B, cz + s1 * rInner];
            const o1B = [cx + c1 * rOuter, y1B, cz + s1 * rOuter];

            if (!prevActive && !skipEndCaps) {
                pushSpiralQuad(pos, norm, uv, i0B, o0B, o0T, i0T, [dir * s0, 0, -dir * c0]);
            }
            pushSpiralQuad(pos, norm, uv, o0B, i0B, i1B, o1B, [0, -1, 0], [0, v0], [uW, v0], [uW, v1], [0, v1]);
            pushSpiralQuad(pos, norm, uv, i0B, i0T, i1T, i1B, [-cM, 0, -sM], [v0, 0], [v0, 1], [v1, 1], [v1, 0]);
            pushSpiralQuad(pos, norm, uv, o0B, o0T, o1T, o1B, [cM, 0, sM], [v0, 0], [v0, 1], [v1, 1], [v1, 0]);
        }
        prevActive = true;
    }

    if (prevActive && !flatTopOnly && !skipEndCaps) {
        const uEnd = kTo / subdivsPerTurn;
        const th = dir * uEnd * Math.PI * 2;
        const cosT = Math.cos(th);
        const sinT = Math.sin(th);
        const yB = yBotFn(evaluateSpiralElevation(uEnd, st), kTo);
        const yT = yTopFn(evaluateSpiralElevation(uEnd, st), kTo);
        const iB = [cx + cosT * rInner, yB, cz + sinT * rInner];
        const iT = [cx + cosT * rInner, yT, cz + sinT * rInner];
        const oB = [cx + cosT * rOuter, yB, cz + sinT * rOuter];
        const oT = [cx + cosT * rOuter, yT, cz + sinT * rOuter];
        pushSpiralQuad(pos, norm, uv, iB, oB, oT, iT, [-dir * sinT, 0, dir * cosT]);
    }

    return finalizeSpiralGeometry(pos, norm, uv);
}

function buildBridgeSectorGeometry(st, yF, slabT, zSignStart, zSignEnd, wallX) {
    const posSlab = [];
    const normSlab = [];
    const uvSlab = [];
    const posDeck = [];
    const normDeck = [];
    const uvDeck = [];

    const { cx, cz, dir, subdivsPerTurn, landingSubdivs, roadOuterR, outerWallT } = st;
    const halfFlat = Math.floor(landingSubdivs / 2);
    const stepAngle = (Math.PI * 2) / subdivsPerTurn;
    const halfAngle = halfFlat * stepAngle;
    const yBot = yF - slabT;
    const wallOuterZPlus = cz + roadOuterR * Math.sin(halfAngle);
    const wallOuterZMinus = cz - roadOuterR * Math.sin(halfAngle);

    for (let i = -halfFlat; i < halfFlat; i++) {
        const a0 = dir * (i * stepAngle);
        const a1 = dir * ((i + 1) * stepAngle);
        const xArc0 = cx + Math.cos(a0) * roadOuterR;
        const zArc0 = cz + Math.sin(a0) * roadOuterR;
        const xArc1 = cx + Math.cos(a1) * roadOuterR;
        const zArc1 = cz + Math.sin(a1) * roadOuterR;

        const aTop0 = [xArc0, yF, zArc0];
        const aTop1 = [xArc1, yF, zArc1];
        const wTop0 = [wallX, yF, zArc0];
        const wTop1 = [wallX, yF, zArc1];

        const aBot0 = [xArc0, yBot, zArc0];
        const aBot1 = [xArc1, yBot, zArc1];
        const wBot0 = [wallX, yBot, zArc0];
        const wBot1 = [wallX, yBot, zArc1];

        pushSpiralQuad(posSlab, normSlab, uvSlab, aTop0, aTop1, wTop1, wTop0, [0, 1, 0]);
        pushSpiralQuad(posSlab, normSlab, uvSlab, aBot0, wBot0, wBot1, aBot1, [0, -1, 0]);

        const dY = yF + 0.012;
        const sc = 1 / 3.2;
        pushSpiralQuad(
            posDeck, normDeck, uvDeck, [xArc0, dY, zArc0], [xArc1, dY, zArc1], [wallX, dY, zArc1], [wallX, dY, zArc0], [0, 1, 0], [xArc0 * sc, zArc0 * sc], [xArc1 * sc, zArc1 * sc], [wallX * sc, zArc1 * sc], [wallX * sc, zArc0 * sc]
        );
    }

    const minZ = Math.min(wallOuterZMinus, wallOuterZPlus);
    const maxZ = Math.max(wallOuterZMinus, wallOuterZPlus);
    const xMinEdge = cx + Math.cos(halfAngle) * roadOuterR;
    pushSpiralQuad(posSlab, normSlab, uvSlab, [xMinEdge, yBot, maxZ], [xMinEdge, yTop(yF), maxZ], [wallX, yTop(yF), maxZ], [wallX, yBot, maxZ], [0, 0, 1]);
    pushSpiralQuad(posSlab, normSlab, uvSlab, [xMinEdge, yBot, minZ], [wallX, yBot, minZ], [wallX, yTop(yF), minZ], [xMinEdge, yTop(yF), minZ], [0, 0, -1]);

    return {
        slabGeo: finalizeSpiralGeometry(posSlab, normSlab, uvSlab),
        deckGeo: finalizeSpiralGeometry(posDeck, normDeck, uvDeck),
        parapetXMin: cx + Math.cos(halfAngle) * roadOuterR,
        parapetXMax: wallX,
        zMinus: minZ - outerWallT * 0.5,
        zPlus: maxZ + outerWallT * 0.5
    };
}

function yTop(y) {
    return y;
}

export function addHelicalSpiralRampMesh(parent, st, dims, cfg, mats, lightMat) {
    const { concMat, wallMat, spandrelMat, deckDark, curbMat, trimMat, stripeMat } = mats;
    const g = new THREE.Group();
    g.name = 'SpiralHelixTower';

    const {
        cx,
        cz,
        innerR,
        roadInnerR,
        roadOuterR,
        outerR,
        midR,
        innerCurbW,
        outerWallT,
        dir,
        subdivsPerTurn,
        landingSubdivs,
        maxVehFloor,
        floorH,
        slabThickness,
        groundTop
    } = st;

    const halfFlat = Math.floor(landingSubdivs / 2);
    const kStart = -halfFlat;
    const kEnd = maxVehFloor * subdivsPerTurn + halfFlat;
    const mainWallX = -dims.width * 0.5 + 0.04;
    const barrierMat = wallMat || spandrelMat || concMat;

    const isInBridgeOpening = (k) => {
        const uMid = (k + 0.5) / subdivsPerTurn;
        const fNear = Math.round(uMid);
        return fNear >= 0 && fNear <= maxVehFloor && Math.abs(uMid - fNear) <= (halfFlat / subdivsPerTurn) + 0.002;
    };

    for (let f = 0; f <= maxVehFloor; f++) {
        const segStart = Math.max(kStart, f * subdivsPerTurn - halfFlat);
        const segEnd = Math.min(kEnd, f === maxVehFloor ? kEnd : (f + 1) * subdivsPerTurn - halfFlat);
        if (segEnd <= segStart) continue;
        const flTag = f === maxVehFloor ? maxVehFloor : f + 0.5;
        const chunkGroup = new THREE.Group();
        chunkGroup.name = `SpiralTurn_${f}`;

        // Concrete structural slab
        const slabGeo = buildHelicalRibbonSegment(st, innerR, outerR, segStart, segEnd,
            (y) => Math.max(0, y - slabThickness),
            (y) => y, { skipEndCaps: f > 0 && f < maxVehFloor }
        );
        if (slabGeo) {
            const m = new THREE.Mesh(slabGeo, concMat);
            m.name = `SpiralHelixSlab_${f}`;
            m.castShadow = true;
            m.receiveShadow = true;
            chunkGroup.add(m);
        }

        // Asphalt wearing deck
        const deckGeo = buildHelicalRibbonSegment(st, roadInnerR, roadOuterR, segStart, segEnd,
            (y) => y + 0.012,
            (y) => y + 0.012, { flatTopOnly: true, uvScale: 1 / 3.2 }
        );
        if (deckGeo) {
            const m = new THREE.Mesh(deckGeo, deckDark);
            m.name = `SpiralHelixDeck_${f}`;
            m.receiveShadow = true;
            chunkGroup.add(m);
        }

        // Roadway markings
        const centerDashGeo = buildHelicalRibbonSegment(st, midR - 0.09, midR + 0.09, segStart, segEnd,
            (y) => y + 0.022,
            (y) => y + 0.022, { flatTopOnly: true, skipStepFn: (k) => (Math.abs(k) % 4) >= 2 }
        );
        if (centerDashGeo) {
            const m = new THREE.Mesh(centerDashGeo, stripeMat);
            m.name = `SpiralHelixCenterMarkings_${f}`;
            chunkGroup.add(m);
        }

        const innerLineGeo = buildHelicalRibbonSegment(st, roadInnerR + 0.14, roadInnerR + 0.22, segStart, segEnd,
            (y) => y + 0.021,
            (y) => y + 0.021, { flatTopOnly: true }
        );
        if (innerLineGeo) {
            chunkGroup.add(new THREE.Mesh(innerLineGeo, stripeMat));
        }

        const outerLineGeo = buildHelicalRibbonSegment(st, roadOuterR - 0.22, roadOuterR - 0.14, segStart, segEnd,
            (y) => y + 0.021,
            (y) => y + 0.021, { flatTopOnly: true, skipStepFn: isInBridgeOpening }
        );
        if (outerLineGeo) {
            chunkGroup.add(new THREE.Mesh(outerLineGeo, stripeMat));
        }

        // Inner curb and safety rails
        const curbGeo = buildHelicalRibbonSegment(st, innerR, roadInnerR, segStart, segEnd,
            (y) => y,
            (y) => y + 0.24, { skipEndCaps: true }
        );
        if (curbGeo) {
            const m = new THREE.Mesh(curbGeo, curbMat);
            m.name = `SpiralHelixInnerCurb_${f}`;
            m.castShadow = true;
            chunkGroup.add(m);
        }

        const innerRailR = innerR + innerCurbW * 0.5;
        for (const railY of[0.6, 0.98]) {
            const rGeo = buildHelicalRibbonSegment(st, innerRailR - 0.035, innerRailR + 0.035, segStart, segEnd,
                (y) => y + railY - 0.035,
                (y) => y + railY + 0.035
            );
            if (rGeo) {
                const rm = new THREE.Mesh(rGeo, trimMat);
                rm.castShadow = true;
                chunkGroup.add(rm);
            }
        }
        for (let k = segStart; k <= segEnd; k += 3) {
            const u = k / subdivsPerTurn;
            const th = dir * u * Math.PI * 2;
            const y = evaluateSpiralElevation(u, st);
            addBox(chunkGroup, cx + Math.cos(th) * innerRailR, y + 0.62, cz + Math.sin(th) * innerRailR, 0.07, 0.8, 0.07, trimMat);
        }

        // Outer concrete barrier and top rail
        const wallGeo = buildHelicalRibbonSegment(st, roadOuterR, outerR, segStart, segEnd,
            (y) => y,
            (y) => y + 1.02, { skipStepFn: isInBridgeOpening }
        );
        if (wallGeo) {
            const wm = new THREE.Mesh(wallGeo, barrierMat);
            wm.name = `SpiralHelixOuterBarrier_${f}`;
            wm.castShadow = true;
            wm.receiveShadow = true;
            chunkGroup.add(wm);
        }

        const outerRailR = roadOuterR + outerWallT * 0.5;
        const topRailGeo = buildHelicalRibbonSegment(st, outerRailR - 0.04, outerRailR + 0.04, segStart, segEnd,
            (y) => y + 1.15,
            (y) => y + 1.22, { skipStepFn: isInBridgeOpening }
        );
        if (topRailGeo) {
            const trm = new THREE.Mesh(topRailGeo, trimMat);
            trm.castShadow = true;
            chunkGroup.add(trm);
        }
        for (let k = segStart; k < segEnd; k += 3) {
            if (isInBridgeOpening(k)) continue;
            const u = (k + 0.5) / subdivsPerTurn;
            const th = dir * u * Math.PI * 2;
            const y = evaluateSpiralElevation(u, st);
            addBox(chunkGroup, cx + Math.cos(th) * outerRailR, y + 1.1, cz + Math.sin(th) * outerRailR, 0.07, 0.18, 0.07, trimMat);
        }

        // Ceiling light strips
        if (f < maxVehFloor && lightMat && cfg.lightingFixtureStyle !== 'none') {
            for (let k = segStart + 8; k < segEnd - 6; k += 12) {
                if (k + subdivsPerTurn >= kEnd - 2) continue;
                const uAbove = (k + 0.5 + subdivsPerTurn) / subdivsPerTurn;
                const th = dir * (uAbove - 1) * Math.PI * 2;
                const yUnder = evaluateSpiralElevation(uAbove, st) - slabThickness - 0.025;
                addBox(chunkGroup, cx + Math.cos(th) * midR, yUnder, cz + Math.sin(th) * midR, 1.2, 0.05, 0.2, lightMat, { rotY: -th, cast: false });
            }
        }

        tagSpiralFloor(chunkGroup, flTag);
        g.add(chunkGroup);
    }

    // Terminal end-stop walls
    for (const [endK, flTag] of[[kStart, 0], [kEnd, maxVehFloor]]) {
        const uEnd = endK / subdivsPerTurn;
        const thEnd = dir * uEnd * Math.PI * 2;
        const yEnd = evaluateSpiralElevation(uEnd, st);
        const stopWall = addBox(
            g,
            cx + Math.cos(thEnd) * midR,
            yEnd + 0.52,
            cz + Math.sin(thEnd) * midR,
            outerR - innerR,
            1.04,
            0.3,
            barrierMat, { rotY: -thEnd }
        );
        tagSpiralFloor(stopWall, flTag);
    }

    // Floor bridges and parapets
    for (let f = 0; f <= maxVehFloor; f++) {
        const fy = groundTop + f * floorH;
        const bg = new THREE.Group();
        bg.name = `SpiralFloorBridge_${f}`;
        const bGeo = buildBridgeSectorGeometry(st, fy, slabThickness, -1, 1, mainWallX);
        if (bGeo.slabGeo) {
            const bm = new THREE.Mesh(bGeo.slabGeo, concMat);
            bm.castShadow = true;
            bm.receiveShadow = true;
            bg.add(bm);
        }
        if (bGeo.deckGeo) {
            const dm = new THREE.Mesh(bGeo.deckGeo, deckDark);
            dm.receiveShadow = true;
            bg.add(dm);
        }
        const stripeLen = Math.max(0.4, mainWallX - (cx + roadOuterR));
        if (stripeLen > 0.35) {
            addBox(bg, (cx + roadOuterR + mainWallX) * 0.5, fy + 0.022, cz, stripeLen, 0.014, 0.16, stripeMat, { cast: false });
        }
        const pLen = Math.max(0.4, bGeo.parapetXMax - bGeo.parapetXMin);
        const pCx = (bGeo.parapetXMin + bGeo.parapetXMax) * 0.5;
        for (const pz of[bGeo.zMinus, bGeo.zPlus]) {
            addBox(bg, pCx, fy + 0.51, pz, pLen, 1.02, outerWallT, barrierMat);
            addBox(bg, pCx, fy + 1.18, pz, pLen, 0.07, 0.08, trimMat);
            addBox(bg, pCx, fy + 1.09, pz, 0.07, 0.16, 0.07, trimMat);
        }
        tagSpiralFloor(bg, f);
        g.add(bg);
    }

    // Central core and perimeter columns
    const roofY = groundTop + maxVehFloor * floorH;
    const coreH = roofY + 1.65;
    const coreGroup = new THREE.Group();
    coreGroup.name = 'SpiralBrutalistCore';
    const coreDrum = addCylinder(coreGroup, cx, coreH * 0.5, cz, innerR + 0.02, innerR + 0.02, coreH, concMat, 48);
    tagSpiralFloor(coreDrum, 0);
    const coreCap = addCylinder(coreGroup, cx, coreH + 0.18, cz, innerR + 0.36, innerR + 0.18, 0.36, trimMat, 48);
    tagSpiralFloor(coreCap, maxVehFloor);
    const crownBand = addCylinder(coreGroup, cx, roofY + 1.32, cz, innerR + 0.16, innerR + 0.16, 0.24, barrierMat, 48);
    tagSpiralFloor(crownBand, maxVehFloor);
    const plinthH = Math.max(0.06, groundTop - 0.015);
    const basePlinth = addCylinder(coreGroup, cx, plinthH * 0.5, cz, outerR + 0.08, outerR + 0.14, plinthH, concMat, 48);
    tagSpiralFloor(basePlinth, 0);

    const colTotal = 8;
    const colOrbitR = outerR + 0.24;
    const pilasterH = roofY + 1.12;
    for (let i = 0; i < colTotal; i++) {
        const a = (i / colTotal) * Math.PI * 2;
        const normA = Math.atan2(Math.sin(a), Math.cos(a));
        if (Math.abs(normA) < 0.62) continue;
        const colX = cx + Math.cos(a) * colOrbitR;
        const colZ = cz + Math.sin(a) * colOrbitR;
        const colMesh = addBox(coreGroup, colX, pilasterH * 0.5, colZ, 0.54, pilasterH, 0.54, concMat, { rotY: -a });
        tagSpiralFloor(colMesh, 0);
    }
    g.add(coreGroup);

    parent.add(g);
    return g;
}