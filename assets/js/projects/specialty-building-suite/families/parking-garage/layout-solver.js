import { clamp, roundNum } from '../../utils.js';

function degToRad(deg) {
    return (Number(deg) * Math.PI) / 180;
}

function radToDeg(rad) {
    return (Number(rad) * 180) / Math.PI;
}

function obbAxes(cx, cz, width, length, rotY) {
    const c = Math.cos(rotY || 0);
    const s = Math.sin(rotY || 0);
    return {
        cx,
        cz,
        ux: c,
        uz: -s,
        vx: s,
        vz: c,
        hw: width * 0.5,
        hl: length * 0.5
    };
}

function obbOverlaps(a, b, pad = 0.04) {
    const dx = b.cx - a.cx;
    const dz = b.cz - a.cz;
    const axes = [
        [a.ux, a.uz],
        [a.vx, a.vz],
        [b.ux, b.uz],
        [b.vx, b.vz]
    ];
    for (const [ax, az] of axes) {
        const dist = Math.abs(dx * ax + dz * az);
        const projA = a.hw * Math.abs(a.ux * ax + a.uz * az) + a.hl * Math.abs(a.vx * ax + a.vz * az);
        const projB = b.hw * Math.abs(b.ux * ax + b.uz * az) + b.hl * Math.abs(b.vx * ax + b.vz * az);
        if (dist >= projA + projB - pad) return false;
    }
    return true;
}

function boxOverlaps2D(a, b, pad = 0.05) {
    return (
        a.minX < b.maxX - pad &&
        a.maxX > b.minX + pad &&
        a.minZ < b.maxZ - pad &&
        a.maxZ > b.minZ + pad
    );
}

function subtractRectangles(baseRect, cutouts) {
    let pieces = [{...baseRect }];
    for (const hole of cutouts) {
        if (!hole || hole.maxX <= hole.minX || hole.maxZ <= hole.minZ) continue;
        const next = [];
        for (const p of pieces) {
            const lx = Math.max(p.minX, Math.min(p.maxX, hole.minX));
            const rx = Math.max(p.minX, Math.min(p.maxX, hole.maxX));
            const fz = Math.max(p.minZ, Math.min(p.maxZ, hole.minZ));
            const bz = Math.max(p.minZ, Math.min(p.maxZ, hole.maxZ));
            if (rx <= lx + 0.01 || bz <= fz + 0.01) {
                next.push(p);
                continue;
            }
            if (lx - p.minX > 0.04) next.push({ minX: p.minX, maxX: lx, minZ: p.minZ, maxZ: p.maxZ });
            if (p.maxX - rx > 0.04) next.push({ minX: rx, maxX: p.maxX, minZ: p.minZ, maxZ: p.maxZ });
            if (fz - p.minZ > 0.04) next.push({ minX: lx, maxX: rx, minZ: p.minZ, maxZ: fz });
            if (p.maxZ - bz > 0.04) next.push({ minX: lx, maxX: rx, minZ: bz, maxZ: p.maxZ });
        }
        pieces = next;
    }
    return pieces;
}

function makeCenteredBox(cx, cz, bottomY, width, depth, height) {
    return [
        roundNum(cx - width * 0.5, 4),
        roundNum(bottomY, 4),
        roundNum(cz - depth * 0.5, 4),
        roundNum(cx + width * 0.5, 4),
        roundNum(bottomY + height, 4),
        roundNum(cz + depth * 0.5, 4)
    ];
}

function makeMinMaxBox(minX, minY, minZ, maxX, maxY, maxZ) {
    return [
        roundNum(Math.min(minX, maxX), 4),
        roundNum(Math.min(minY, maxY), 4),
        roundNum(Math.min(minZ, maxZ), 4),
        roundNum(Math.max(minX, maxX), 4),
        roundNum(Math.max(minY, maxY), 4),
        roundNum(Math.max(minZ, maxZ), 4)
    ];
}

function resolveCorePosition(corner, w, d, coreW, coreD, edgeModes) {
    const flushN = edgeModes.north === 'flush_attachment';
    const flushS = edgeModes.south === 'flush_attachment';
    const flushE = edgeModes.east === 'flush_attachment';
    const flushW = edgeModes.west === 'flush_attachment';
    const isLeft = corner === 'front_left' || corner === 'rear_left';
    const isRear = corner === 'rear_left' || corner === 'rear_right';
    const padX = isLeft ? (flushW ? 0 : -0.1) : (flushE ? 0 : 0.1);
    const padZ = isRear ? (flushN ? 0 : -0.1) : (flushS ? 0 : 0.1);
    const cx = isLeft ? -w * 0.5 + coreW * 0.5 + padX : w * 0.5 - coreW * 0.5 + padX;
    const cz = isRear ? -d * 0.5 + coreD * 0.5 + padZ : d * 0.5 - coreD * 0.5 + padZ;
    return { cx: roundNum(cx, 3), cz: roundNum(cz, 3), isLeft, isRear };
}

function buildRampSegmentData(spec, slabThickness, rampClearance, floorHeight) {
    const {
        id,
        fromFloor,
        toFloor,
        startX,
        startZ,
        endX,
        endZ,
        yStart,
        yEnd,
        width,
        guardrails,
        isSplit = false
    } = spec;

    const dx = endX - startX;
    const dz = endZ - startZ;
    const horizLen = Math.hypot(dx, dz);
    const rise = yEnd - yStart;
    const slopeAngle = Math.atan2(rise, Math.max(0.01, horizLen));
    const inclineDeg = roundNum(radToDeg(slopeAngle), 2);
    const yaw = Math.atan2(dx, dz);

    const steps = Math.max(8, Math.ceil(Math.abs(rise) / 0.13));
    const collisionBoxes = [];
    for (let i = 0; i < steps; i++) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const tm = (t0 + t1) * 0.5;
        const stepTop = yStart + t1 * rise;
        const stepBot = Math.max(0, stepTop - slabThickness);
        const sx0 = startX + t0 * dx;
        const sz0 = startZ + t0 * dz;
        const sx1 = startX + t1 * dx;
        const sz1 = startZ + t1 * dz;
        const absCos = Math.abs(Math.cos(yaw));
        const absSin = Math.abs(Math.sin(yaw));
        const segLen = horizLen / steps + 0.04;
        const halfSpanX = (width * absCos + segLen * absSin) * 0.5;
        const halfSpanZ = (width * absSin + segLen * absCos) * 0.5;
        const cx = (sx0 + sx1) * 0.5;
        const cz = (sz0 + sz1) * 0.5;
        collisionBoxes.push(makeMinMaxBox(
            cx - halfSpanX,
            stepBot,
            cz - halfSpanZ,
            cx + halfSpanX,
            stepTop,
            cz + halfSpanZ
        ));

        if (guardrails && (i % 2 === 0 || i === steps - 1)) {
            const railH = 0.95;
            const nx = Math.cos(yaw);
            const nz = -Math.sin(yaw);
            for (const side of[-1, 1]) {
                const rx = cx + nx * side * (width * 0.5 - 0.1);
                const rz = cz + nz * side * (width * 0.5 - 0.1);
                const railR = 0.1;
                collisionBoxes.push(makeCenteredBox(rx, rz, stepTop, railR * 2, railR * 2, railH));
            }
        }
        void tm;
    }

    // Ramp opening bounds in upper floor slab
    const usableRise = Math.max(0.1, Math.abs(rise));
    const openStartT = clamp(1 - (slabThickness + rampClearance) / usableRise, 0, 0.9);
    const ux = dx / Math.max(0.01, horizLen);
    const uz = dz / Math.max(0.01, horizLen);
    const ox0 = startX + openStartT * dx - ux * 0.14;
    const oz0 = startZ + openStartT * dz - uz * 0.14;
    const absCos = Math.abs(Math.cos(yaw));
    const absSin = Math.abs(Math.sin(yaw));
    const padW = width * 0.5 + 0.02;
    const minOX = Math.min(ox0, endX) - padW * absCos;
    const maxOX = Math.max(ox0, endX) + padW * absCos;
    const minOZ = Math.min(oz0, endZ) - padW * absSin;
    const maxOZ = Math.max(oz0, endZ) + padW * absSin;

    const fullMinX = Math.min(startX, endX) - (padW * absCos + 0.35 * absSin);
    const fullMaxX = Math.max(startX, endX) + (padW * absCos + 0.35 * absSin);
    const fullMinZ = Math.min(startZ, endZ) - (padW * absSin + 0.35 * absCos);
    const fullMaxZ = Math.max(startZ, endZ) + (padW * absSin + 0.35 * absCos);

    const actualClearance = floorHeight - slabThickness;
    return {
        id,
        fromFloor,
        toFloor,
        start: [roundNum(startX, 3), roundNum(yStart, 3), roundNum(startZ, 3)],
        end: [roundNum(endX, 3), roundNum(yEnd, 3), roundNum(endZ, 3)],
        horizLen: roundNum(horizLen, 3),
        rise: roundNum(rise, 3),
        inclineDeg,
        yaw: roundNum(yaw, 4),
        width: roundNum(width, 3),
        guardrails,
        isSplit,
        actualClearance: roundNum(actualClearance, 3),
        openingRect: {
            minX: roundNum(minOX, 3),
            maxX: roundNum(maxOX, 3),
            minZ: roundNum(minOZ, 3),
            maxZ: roundNum(maxOZ, 3)
        },
        footprintRect: {
            minX: roundNum(fullMinX, 3),
            maxX: roundNum(fullMaxX, 3),
            minZ: roundNum(fullMinZ, 3),
            maxZ: roundNum(fullMaxZ, 3)
        },
        collisionBoxes
    };
}

export function evaluateSpiralElevation(u, spec) {
    const { maxVehFloor, groundTop, floorH, landingSubdivs, subdivsPerTurn } = spec;
    const halfFlat = landingSubdivs / (2 * subdivsPerTurn);
    const clampedU = clamp(u, 0, maxVehFloor);
    const nearestF = Math.round(clampedU);
    if (Math.abs(clampedU - nearestF) <= halfFlat) {
        return groundTop + nearestF * floorH;
    }
    const f0 = clamp(Math.floor(clampedU), 0, Math.max(0, maxVehFloor - 1));
    const uStart = f0 + halfFlat;
    const uEnd = f0 + 1 - halfFlat;
    const t = clamp((clampedU - uStart) / Math.max(1e-5, uEnd - uStart), 0, 1);
    const ease = 0.1;
    const kScale = 1 / (1 - ease);
    let s;
    if (t < ease) {
        s = 0.5 * kScale * ((t * t) / ease);
    } else if (t <= 1 - ease) {
        s = kScale * (t - 0.5 * ease);
    } else {
        const rem = 1 - t;
        s = 1 - 0.5 * kScale * ((rem * rem) / ease);
    }
    return groundTop + (f0 + s) * floorH;
}

function buildSpiralRamps(cfg, levels, maxVehFloor, groundTop, floorH, slabThickness, rampClearance, w, d) {
    const subdivsPerTurn = 60;
    const landingSubdivs = 8;
    const halfFlatSteps = Math.floor(landingSubdivs / 2);
    const halfFlatU = landingSubdivs / (2 * subdivsPerTurn);
    const stepAngle = (Math.PI * 2) / subdivsPerTurn;
    const landingHalfAngle = halfFlatSteps * stepAngle;
    const dir = cfg.rampDirection === 'clockwise' ? 1 : -1;

    const roadWidth = clamp(Number(cfg.rampWidth) || 4.8, 4.2, 6.4);
    const innerCurbW = 0.28;
    const outerWallT = 0.34;
    const totalAnnulusW = roadWidth + innerCurbW + outerWallT;

    // Expand inner radius when floor height or target gradient requires a wider helix
    const targetDeg = clamp(Number(cfg.rampInclineDeg) || 8.5, 5.5, 10.5);
    const climbSpanRad = Math.PI * 2 - 2 * landingHalfAngle;
    const minMidRBySlope = (floorH * 1.111) / (climbSpanRad * Math.tan(degToRad(targetDeg)));
    const minInnerRHard = Math.max(2.6, (floorH * 1.111) / (climbSpanRad * Math.tan(degToRad(14.5))));
    const reqCoreR = clamp(Number(cfg.spiralCoreRadius) || 2.8, 2.2, 6.0);

    const innerR = roundNum(Math.max(reqCoreR, minInnerRHard, minMidRBySlope - innerCurbW - roadWidth * 0.5), 3);
    const roadInnerR = roundNum(innerR + innerCurbW, 3);
    const roadOuterR = roundNum(roadInnerR + roadWidth, 3);
    const outerR = roundNum(roadOuterR + outerWallT, 3);
    const midR = roundNum((roadInnerR + roadOuterR) * 0.5, 3);

    const connectorGap = 1.1;
    const cx = roundNum(-w * 0.5 - outerR - connectorGap, 3);
    const cz = 0;
    const bridgeHalfZ = roundNum(roadOuterR * Math.sin(landingHalfAngle), 3);
    const roofY = groundTop + (levels - 1) * floorH;

    const evalSpec = { maxVehFloor, groundTop, floorH, landingSubdivs, subdivsPerTurn };
    const kStart = -halfFlatSteps;
    const kEnd = maxVehFloor * subdivsPerTurn + halfFlatSteps;

    const centerlineSamples = [];
    let maxCenterInclineDeg = 0;
    for (let k = kStart; k <= kEnd; k++) {
        const u = k / subdivsPerTurn;
        const theta = dir * u * Math.PI * 2;
        const y = evaluateSpiralElevation(u, evalSpec);
        const epsU = 0.002;
        const yNext = evaluateSpiralElevation(Math.min(maxVehFloor, u + epsU), evalSpec);
        const yPrev = evaluateSpiralElevation(Math.max(0, u - epsU), evalSpec);
        const duSpan = (Math.min(maxVehFloor, u + epsU) - Math.max(0, u - epsU));
        const ds = Math.max(0.01, duSpan * Math.PI * 2 * midR);
        const dyDs = duSpan > 0 ? (yNext - yPrev) / ds : 0;
        const gradeDeg = roundNum(radToDeg(Math.atan2(Math.abs(dyDs), 1)), 2);
        if (gradeDeg > maxCenterInclineDeg) maxCenterInclineDeg = gradeDeg;

        const tx = -dir * Math.sin(theta);
        const tz = dir * Math.cos(theta);
        const tNorm = Math.hypot(tx, dyDs, tz) || 1;
        centerlineSamples.push({
            step: k,
            turn: roundNum(u, 4),
            angleRad: roundNum(theta, 4),
            positionMeters: [roundNum(cx + Math.cos(theta) * midR, 3), roundNum(y, 3), roundNum(cz + Math.sin(theta) * midR, 3)],
            tangent: [roundNum(tx / tNorm, 4), roundNum(dyDs / tNorm, 4), roundNum(tz / tNorm, 4)],
            gradeDeg
        });
    }

    const floorConnections = [];
    for (let f = 0; f <= maxVehFloor; f++) {
        const fy = roundNum(groundTop + f * floorH, 3);
        floorConnections.push({
            floor: f,
            bridgeEntryMeters: [roundNum(-w * 0.5, 3), fy, cz],
            spiralNodeMeters: [roundNum(cx + midR, 3), fy, cz],
            clearWidthMeters: roundNum(bridgeHalfZ * 2, 3),
            clearHeightMeters: roundNum(floorH - slabThickness, 3)
        });
    }

    // Spiral collision geometry
    const collisionBoxes = [];
    const radRings = 4;
    const tileHalf = clamp(((roadOuterR - roadInnerR) / radRings) * 0.62, 0.56, 0.72);
    const rSpanMin = roadInnerR + tileHalf + 0.04;
    const rSpanMax = roadOuterR - tileHalf - 0.04;
    for (let k = kStart; k < kEnd; k++) {
        const uMid = (k + 0.5) / subdivsPerTurn;
        const thetaMid = dir * uMid * Math.PI * 2;
        const yMid = evaluateSpiralElevation(uMid, evalSpec);
        const yBot = Math.max(0, yMid - slabThickness);
        for (let jr = 0; jr < radRings; jr++) {
            const r = rSpanMin + (jr / Math.max(1, radRings - 1)) * (rSpanMax - rSpanMin);
            const px = cx + Math.cos(thetaMid) * r;
            const pz = cz + Math.sin(thetaMid) * r;
            collisionBoxes.push(makeMinMaxBox(
                px - tileHalf,
                yBot,
                pz - tileHalf,
                px + tileHalf,
                yMid,
                pz + tileHalf
            ));
        }

        // Outer barrier collision along climbing arcs only (interrupted at floor bridges)
        const nearestF = Math.round(uMid);
        const inBridgeOpening = nearestF >= 0 && nearestF <= maxVehFloor && Math.abs(uMid - nearestF) <= halfFlatU + 0.002;
        if (!inBridgeOpening) {
            const br = roadOuterR + outerWallT * 0.5;
            const bx = cx + Math.cos(thetaMid) * br;
            const bz = cz + Math.sin(thetaMid) * br;
            const wallHalf = outerWallT * 0.45;
            collisionBoxes.push(makeMinMaxBox(
                bx - wallHalf,
                yMid,
                bz - wallHalf,
                bx + wallHalf,
                yMid + 1.02,
                bz + wallHalf
            ));
        }
    }

    // Cylindrical central core collision prism stack
    const coreColR = Math.max(0.8, innerR - 0.06);
    const coreH = roofY + 1.6;
    collisionBoxes.push(makeCenteredBox(cx, cz, 0, coreColR * 1.84, coreColR * 0.76, coreH));
    collisionBoxes.push(makeCenteredBox(cx, cz, 0, coreColR * 0.76, coreColR * 1.84, coreH));
    collisionBoxes.push(makeCenteredBox(cx, cz, 0, coreColR * 1.4, coreColR * 1.4, coreH));

    // Floor bridges and parapets
    for (let f = 0; f <= maxVehFloor; f++) {
        const fy = roundNum(groundTop + f * floorH, 3);
        const bMinX = cx + roadOuterR - 0.65;
        const bMaxX = -w * 0.5 + 0.3;
        collisionBoxes.push(makeMinMaxBox(
            bMinX,
            Math.max(0, fy - slabThickness),
            cz - bridgeHalfZ,
            bMaxX,
            fy,
            cz + bridgeHalfZ
        ));
        const paraMinX = cx + outerR * Math.cos(landingHalfAngle);
        for (const sideSign of[-1, 1]) {
            const pMinZ = sideSign < 0 ? cz - bridgeHalfZ - outerWallT - 0.02 : cz + bridgeHalfZ + 0.02;
            const pMaxZ = sideSign < 0 ? cz - bridgeHalfZ - 0.02 : cz + bridgeHalfZ + outerWallT + 0.02;
            collisionBoxes.push(makeMinMaxBox(paraMinX, fy, pMinZ, -w * 0.5, fy + 1.04, pMaxZ));
        }
    }

    // Terminal end-stop walls
    for (const endK of[kStart, kEnd]) {
        const uEnd = endK / subdivsPerTurn;
        const thEnd = dir * uEnd * Math.PI * 2;
        const yEnd = evaluateSpiralElevation(uEnd, evalSpec);
        for (let jr = 0; jr < 4; jr++) {
            const r = roadInnerR + ((jr + 0.5) / 4) * roadWidth;
            const sx = cx + Math.cos(thEnd) * r;
            const sz = cz + Math.sin(thEnd) * r;
            collisionBoxes.push(makeCenteredBox(sx, sz, yEnd, 0.55, 0.55, 1.04));
        }
    }

    const towerFootprint = {
        cx,
        cz,
        innerR,
        roadInnerR,
        roadOuterR,
        outerR,
        midR,
        roadWidth: roundNum(roadWidth, 3),
        innerCurbW,
        outerWallT,
        connectorGap,
        dir,
        subdivsPerTurn,
        landingSubdivs,
        landingHalfAngle: roundNum(landingHalfAngle, 4),
        bridgeHalfZ,
        maxVehFloor,
        groundTop,
        floorH,
        slabThickness,
        clearHeadroomMeters: roundNum(floorH - slabThickness, 3),
        maxCenterInclineDeg: roundNum(maxCenterInclineDeg, 2),
        floorConnections,
        centerlineSamples
    };

    const ramps = [];
    const footprintRect = { minX: cx - outerR, maxX: -w * 0.5, minZ: cz - outerR, maxZ: cz + outerR };
    for (let f = 0; f < maxVehFloor; f++) {
        const y0 = roundNum(groundTop + f * floorH, 3);
        const y1 = roundNum(groundTop + (f + 1) * floorH, 3);
        ramps.push({
            id: `ramp_spiral_${f}`,
            kind: 'spiral_helix',
            isSpiral: true,
            fromFloor: f,
            toFloor: f + 1,
            start: [roundNum(cx + midR, 3), y0, cz],
            end: [roundNum(cx + midR, 3), y1, cz],
            horizLen: roundNum(climbSpanRad * midR, 3),
            rise: roundNum(y1 - y0, 3),
            inclineDeg: roundNum(radToDeg(Math.atan2(y1 - y0, climbSpanRad * midR)), 2),
            yaw: dir < 0 ? 0 : Math.PI,
            width: roadWidth,
            guardrails: true,
            openingRect: null,
            footprintRect,
            collisionBoxes: f === 0 ? collisionBoxes : []
        });
    }

    return { ramps, towerFootprint };
}

function buildStairwellData(id, cx, cz, levels, groundTop, floorH, slabThickness, enclosed, isExternal, doorFace, roofCapY = null) {
    const coreW = 3.2;
    const coreD = 5.2;
    const halfW = coreW * 0.5;
    const halfD = coreD * 0.5;
    const wallT = 0.18;
    const topRoofY = groundTop + (levels - 1) * floorH;
    const roofCappedUnderSlab = roofCapY !== null;
    const towerTopY = roofCappedUnderSlab ? roundNum(roofCapY, 3) : roundNum(topRoofY + (enclosed ? 3.1 : 1.3), 3);

    const flights = [];
    const landings = [];
    const collisionBoxes = [];

    // Two flights per floor: lower half goes -Z -> +Z on left (-X) lane, upper half returns +Z -> -Z on right (+X) lane
    const laneW = (coreW - wallT * 2 - 0.16) * 0.5;
    const leftX = cx - laneW * 0.5 - 0.06;
    const rightX = cx + laneW * 0.5 + 0.06;
    const landingD = 1.45;
    const runZ = coreD - landingD * 2 - wallT * 2;
    const zNear = cz + halfD - wallT - landingD;
    const zFar = cz - halfD + wallT + landingD;

    // Entry threshold on front (+Z) or side
    for (let f = 0; f < levels - 1; f++) {
        const y0 = groundTop + f * floorH;
        const yMid = y0 + floorH * 0.5;
        const y1 = y0 + floorH;

        // Floor landing at entry (+Z end of core)
        landings.push({
            id: `${id}_landing_${f}`,
            floor: f,
            cx,
            cz: cz + halfD - wallT - landingD * 0.5,
            width: coreW - wallT * 2,
            depth: landingD,
            yTop: roundNum(y0, 3)
        });

        // Mid-level turnaround landing (-Z end of core)
        landings.push({
            id: `${id}_mid_${f}`,
            floor: f + 0.5,
            cx,
            cz: cz - halfD + wallT + landingD * 0.5,
            width: coreW - wallT * 2,
            depth: landingD,
            yTop: roundNum(yMid, 3)
        });
        collisionBoxes.push(makeCenteredBox(
            cx,
            cz - halfD + wallT + landingD * 0.5,
            yMid - 0.16,
            coreW - wallT * 2,
            landingD,
            0.16
        ));

        // Floor landing plate inside core on elevated decks (connects stair exit to doorway)
        if (f > 0) {
            collisionBoxes.push(makeCenteredBox(
                cx,
                cz + halfD - wallT - landingD * 0.5,
                y0 - 0.16,
                coreW - wallT * 2,
                landingD,
                0.16
            ));
        }

        const stepsHalf = Math.max(8, Math.ceil((floorH * 0.5) / 0.175));
        const stepRise = (floorH * 0.5) / stepsHalf;
        const stepRun = runZ / stepsHalf;

        // Flight A: up from zNear -> zFar along leftX
        const treadsA = [];
        for (let s = 0; s < stepsHalf; s++) {
            const ty = y0 + (s + 1) * stepRise;
            const tz = zNear - (s + 0.5) * stepRun;
            treadsA.push({ x: roundNum(leftX, 3), yTop: roundNum(ty, 3), z: roundNum(tz, 3), w: laneW, d: stepRun + 0.03, h: stepRise });
            collisionBoxes.push(makeCenteredBox(leftX, tz, ty - 0.14, laneW, stepRun + 0.03, 0.14));
        }
        flights.push({ id: `${id}_f${f}_a`, floor: f, x: leftX, y0, y1: yMid, startZ: zNear, endZ: zFar, treads: treadsA });

        // Flight B: up from zFar -> zNear along rightX
        const treadsB = [];
        for (let s = 0; s < stepsHalf; s++) {
            const ty = yMid + (s + 1) * stepRise;
            const tz = zFar + (s + 0.5) * stepRun;
            treadsB.push({ x: roundNum(rightX, 3), yTop: roundNum(ty, 3), z: roundNum(tz, 3), w: laneW, d: stepRun + 0.03, h: stepRise });
            collisionBoxes.push(makeCenteredBox(rightX, tz, ty - 0.14, laneW, stepRun + 0.03, 0.14));
        }
        flights.push({ id: `${id}_f${f}_b`, floor: f, x: rightX, y0: yMid, y1, startZ: zFar, endZ: zNear, treads: treadsB });
    }

    // Top landing on rooftop level
    landings.push({
        id: `${id}_landing_${levels - 1}`,
        floor: levels - 1,
        cx,
        cz: cz + halfD - wallT - landingD * 0.5,
        width: coreW - wallT * 2,
        depth: landingD,
        yTop: roundNum(topRoofY, 3)
    });
    collisionBoxes.push(makeCenteredBox(
        cx,
        cz + halfD - wallT - landingD * 0.5,
        topRoofY - 0.16,
        coreW - wallT * 2,
        landingD,
        0.16
    ));

    // Stairwell perimeter walls
    const doorW = 1.4;
    const sideDoorW = Math.min(1.15, landingD - 0.28);
    const sideDoorCz = cz + halfD - wallT - 0.92;
    const inwardSideSign = cx >= 0 ? -1 : 1;
    const inwardWallX = cx + inwardSideSign * (halfW - wallT * 0.5);
    const outerWallX = cx - inwardSideSign * (halfW - wallT * 0.5);
    const doorH = 2.35;
    const wallH = enclosed ? towerTopY : topRoofY + 1.1;
    if (enclosed) {
        // Solid back wall (-Z) and outer side wall
        collisionBoxes.push(makeCenteredBox(cx, cz - halfD + wallT * 0.5, 0, coreW, wallT, wallH));
        collisionBoxes.push(makeCenteredBox(outerWallX, cz, 0, wallT, coreD, wallH));
        // Inward side wall segmented around the +Z floor landing doorway on each floor
        const sDoorMinZ = sideDoorCz - sideDoorW * 0.5;
        const sDoorMaxZ = sideDoorCz + sideDoorW * 0.5;
        const rearSpan = sDoorMinZ - (cz - halfD);
        const frontSpan = (cz + halfD) - sDoorMaxZ;
        if (rearSpan > 0.05) {
            collisionBoxes.push(makeCenteredBox(inwardWallX, (cz - halfD + sDoorMinZ) * 0.5, 0, wallT, rearSpan, wallH));
        }
        if (frontSpan > 0.05) {
            collisionBoxes.push(makeCenteredBox(inwardWallX, (sDoorMaxZ + cz + halfD) * 0.5, 0, wallT, frontSpan, wallH));
        }
        // Front (+Z) wall: doorway on ground floor (f=0) only; solid wall above ground floor
        const doorLeftW = Math.max(0.2, (coreW - doorW) * 0.5);
        collisionBoxes.push(makeCenteredBox(cx - halfW + doorLeftW * 0.5, cz + halfD - wallT * 0.5, 0, doorLeftW, wallT, wallH));
        collisionBoxes.push(makeCenteredBox(cx + halfW - doorLeftW * 0.5, cz + halfD - wallT * 0.5, 0, doorLeftW, wallT, wallH));
        collisionBoxes.push(makeCenteredBox(cx, cz + halfD - wallT * 0.5, groundTop + doorH, doorW, wallT, wallH - (groundTop + doorH)));
        for (let f = 0; f < levels; f++) {
            const fy = groundTop + f * floorH;
            const lintelBottom = fy + doorH;
            const nextTop = f < levels - 1 ? groundTop + (f + 1) * floorH : wallH;
            if (nextTop > lintelBottom + 0.05) {
                collisionBoxes.push(makeCenteredBox(inwardWallX, sideDoorCz, lintelBottom, wallT, sideDoorW, nextTop - lintelBottom));
            }
        }
        // Enclosed stairwell roof cap (omitted when capped directly under a closed roof slab)
        if (!roofCappedUnderSlab) {
            collisionBoxes.push(makeCenteredBox(cx, cz, wallH, coreW + 0.24, coreD + 0.24, 0.28));
        }
    } else {
        // Open steel guardrails on upper landings
        for (let f = 1; f < levels; f++) {
            const fy = groundTop + f * floorH;
            collisionBoxes.push(makeCenteredBox(cx, cz - halfD + 0.08, fy, coreW, 0.14, 1.0));
            collisionBoxes.push(makeCenteredBox(outerWallX, cz, fy, 0.14, coreD, 1.0));
            collisionBoxes.push(makeCenteredBox(cx, cz + halfD - 0.08, fy, coreW, 0.14, 1.0));
        }
    }

    return {
        id,
        cx: roundNum(cx, 3),
        cz: roundNum(cz, 3),
        width: coreW,
        depth: coreD,
        wallT,
        enclosed,
        isExternal,
        doorFace,
        doorW,
        sideDoorW,
        sideDoorCz: roundNum(sideDoorCz, 3),
        inwardSideSign,
        doorH,
        roofCappedUnderSlab,
        towerTopY: roundNum(wallH, 3),
        cutoutRect: {
            minX: roundNum(cx - halfW, 3),
            maxX: roundNum(cx + halfW, 3),
            minZ: roundNum(cz - halfD, 3),
            maxZ: roundNum(cz + halfD, 3)
        },
        flights,
        landings,
        collisionBoxes
    };
}

export function solveParkingGarageLayout(cfg) {
    const warnings = [];
    const w = clamp(Number(cfg.width) || 24, 14, 56);
    const d = clamp(Number(cfg.depth) || 18, 12, 42);
    const levels = clamp(Math.round(Number(cfg.deckLevels) || 4), 2, 8);
    const floorH = clamp(Number(cfg.floorHeight) || 3.8, 3.2, 6.2);
    const slabT = clamp(Number(cfg.slabThickness) || 0.28, 0.2, 0.5);
    const beamD = clamp(Number(cfg.beamDepth) || 0.34, 0.16, 0.65);
    const groundTop = 0.14;
    const clearUnderBeam = floorH - slabT - beamD;
    const entranceClearance = clamp(Number(cfg.entranceClearance) || 2.8, 2.2, Math.max(2.2, floorH - slabT - 0.2));
    const rampClearance = clamp(Number(cfg.rampClearance) || 2.7, 2.2, Math.max(2.2, floorH - slabT - 0.15));
    const colSpacing = clamp(Number(cfg.columnSpacing) || 7.5, 5.5, 12.0);
    const laneW = clamp(Number(cfg.laneWidth) || 6.0, 3.6, 8.0);
    const stallW = clamp(Number(cfg.stallWidth) || 2.65, 2.3, 3.6);
    const stallL = clamp(Number(cfg.stallLength) || 5.2, 4.4, 7.0);

    if (clearUnderBeam < 2.3) {
        warnings.push({
            code: 'low_ceiling_clearance',
            severity: 'warning',
            message: `Clear ceiling height (${roundNum(clearUnderBeam, 2)}m) is below 2.3m. Increase floorHeight or reduce beamDepth.`
        });
    }

    const edgeModes = {
        north: cfg.edgeNorth || 'open_perimeter',
        south: cfg.edgeSouth || 'open_perimeter',
        east: cfg.edgeEast || 'open_perimeter',
        west: cfg.edgeWest || 'open_perimeter'
    };

    const rooftopMode = cfg.rooftopMode || 'open_parking';
    const roofVehicleAccessible = rooftopMode === 'open_parking' || rooftopMode === 'mixed';
    const roofPedestrianAccessible = rooftopMode !== 'closed';
    const maxVehFloor = roofVehicleAccessible ? levels - 1 : Math.max(0, levels - 2);
    const roofY = roundNum(groundTop + (levels - 1) * floorH, 3);

    // Stairwells & Elevator Core
    const stairwellMode = cfg.stairwellMode || 'enclosed_concrete';
    const elevatorMode = cfg.elevatorMode || 'ready_shaft';
    const coreCorner = cfg.coreCorner || 'front_right';
    const rampLayout = cfg.rampLayout || 'side_mounted';
    const hasRearRamp = ['side_mounted', 'straight_internal', 'alternating_switchback', 'parallel_dual'].includes(rampLayout);
    const stairwells = [];
    const elevators = [];

    if (stairwellMode !== 'none') {
        const isExt = stairwellMode === 'external_attached';
        const isEnclosed = stairwellMode !== 'open_industrial';
        const basePos = resolveCorePosition(coreCorner, w, d, 3.2, 5.2, edgeModes);
        const stairCx = isExt ? (basePos.isLeft ? -w * 0.5 - 1.65 : w * 0.5 + 1.65) : basePos.cx;
        const stairCz = basePos.cz;
        stairwells.push(buildStairwellData(
            'stair_main',
            stairCx,
            stairCz,
            roofPedestrianAccessible ? levels : Math.max(2, levels - 1),
            groundTop,
            floorH,
            slabT,
            isEnclosed,
            isExt,
            'front',
            roofPedestrianAccessible ? null : roundNum(roofY - slabT, 3)
        ));
        if (stairwellMode === 'dual_cores') {
            // Place secondary stair core clear of rear ramp landings
            let oppCorner;
            if (hasRearRamp) {
                oppCorner = basePos.isLeft ? 'front_right' : 'front_left';
            } else {
                oppCorner = coreCorner === 'front_right' ? 'rear_left' : coreCorner === 'front_left' ? 'rear_right' : 'front_right';
            }
            const oppPos = resolveCorePosition(oppCorner, w, d, 3.2, 5.2, edgeModes);
            const extOpp = Boolean(cfg.includeRetailGround && oppCorner === 'front_left');
            stairwells.push(buildStairwellData(
                'stair_secondary',
                extOpp ? -w * 0.5 - 1.65 : oppPos.cx,
                extOpp ? 0 : oppPos.cz,
                roofPedestrianAccessible ? levels : Math.max(2, levels - 1),
                groundTop,
                floorH,
                slabT,
                isEnclosed,
                extOpp,
                'front',
                roofPedestrianAccessible ? null : roundNum(roofY - slabT, 3)
            ));
        }
    }

    let lobbyInfo = null;
    if (elevatorMode !== 'none') {
        // Attach elevator flush against rear half of primary stairwell core
        const elevW = elevatorMode === 'freight_core' ? 3.0 : 2.5;
        const elevD = elevatorMode === 'freight_core' ? 2.8 : 2.5;
        const primaryStair = stairwells[0];
        const ex = primaryStair ?
            (primaryStair.cx > 0 ?
                primaryStair.cx - primaryStair.width * 0.5 - elevW * 0.5 :
                primaryStair.cx + primaryStair.width * 0.5 + elevW * 0.5) :
            (w * 0.5 - elevW * 0.5 - 0.35);
        const ez = primaryStair ?
            roundNum(primaryStair.cz - (primaryStair.cz >= 0 ? 1 : -1) * (primaryStair.depth * 0.5 - elevD * 0.5), 3) :
            (d * 0.5 - elevD * 0.5 - 0.35);
        const elevTopY = roofPedestrianAccessible ?
            (primaryStair ? primaryStair.towerTopY : roundNum(roofY + 3.1, 3)) :
            roundNum(roofY + 1.65, 3);
        const elevDoorSign = ez >= 0 ? -1 : 1;
        const elevDoorZ = ez + elevDoorSign * (elevD * 0.5 - 0.1);
        const elevBackZ = ez - elevDoorSign * (elevD * 0.5 - 0.1);
        const shaftBoxes = [
            makeCenteredBox(ex, elevBackZ, 0, elevW, 0.2, elevTopY),
            makeCenteredBox(ex - elevW * 0.5 + 0.1, ez, 0, 0.2, elevD, elevTopY),
            makeCenteredBox(ex + elevW * 0.5 - 0.1, ez, 0, 0.2, elevD, elevTopY),
            makeCenteredBox(ex, ez, elevTopY, elevW + 0.2, elevD + 0.2, 0.26)
        ];
        // Ground-floor elevator shaft base
        shaftBoxes.push(makeCenteredBox(ex, ez, 0, elevW - 0.4, elevD - 0.4, groundTop));
        const doorW = Math.min(1.5, elevW - 0.6);
        const doorH = 2.3;
        const sideW = Math.max(0.2, (elevW - doorW) * 0.5);
        // Inward elevator doors
        shaftBoxes.push(makeCenteredBox(ex - elevW * 0.5 + sideW * 0.5, elevDoorZ, 0, sideW, 0.2, elevTopY));
        shaftBoxes.push(makeCenteredBox(ex + elevW * 0.5 - sideW * 0.5, elevDoorZ, 0, sideW, 0.2, elevTopY));
        const floorAnchors = [];
        for (let f = 0; f < levels; f++) {
            const fy = groundTop + f * floorH;
            if (f < levels - 1 || roofPedestrianAccessible) {
                floorAnchors.push({
                    floor: f,
                    lobbyPositionMeters: [roundNum(ex, 3), roundNum(fy, 3), roundNum(ez + elevDoorSign * (elevD * 0.5 + 0.85), 3)],
                    doorPositionMeters: [roundNum(ex, 3), roundNum(fy, 3), roundNum(ez + elevDoorSign * (elevD * 0.5), 3)]
                });
                const lintelBot = fy + doorH;
                const nextTop = f < levels - 1 ? groundTop + (f + 1) * floorH : elevTopY;
                if (nextTop > lintelBot + 0.05) {
                    shaftBoxes.push(makeCenteredBox(ex, elevDoorZ, lintelBot, doorW, 0.2, nextTop - lintelBot));
                }
            } else {
                shaftBoxes.push(makeCenteredBox(ex, elevDoorZ, fy, doorW, 0.2, elevTopY - fy));
            }
        }
        elevators.push({
            id: 'elevator_core_main',
            mode: elevatorMode,
            status: 'elevator_ready',
            interaction: { interactable: true, actionType: 'call_elevator', implementationState: 'metadata_ready' },
            cx: roundNum(ex, 3),
            cz: roundNum(ez, 3),
            width: elevW,
            depth: elevD,
            doorFaceSign: elevDoorSign,
            topY: roundNum(elevTopY, 3),
            cutoutRect: {
                minX: roundNum(ex - elevW * 0.5, 3),
                maxX: roundNum(ex + elevW * 0.5, 3),
                minZ: roundNum(ez - elevD * 0.5, 3),
                maxZ: roundNum(ez + elevD * 0.5, 3)
            },
            floorAnchors,
            collisionBoxes: shaftBoxes
        });
        const vestibuleMinZ = primaryStair ?
            (primaryStair.cz >= 0 ? roundNum(ez + elevD * 0.5, 3) : roundNum(primaryStair.cz - primaryStair.depth * 0.5, 3)) :
            roundNum(ez - elevD * 0.5, 3);
        const vestibuleMaxZ = primaryStair ?
            (primaryStair.cz >= 0 ? roundNum(primaryStair.cz + primaryStair.depth * 0.5, 3) : roundNum(ez - elevD * 0.5, 3)) :
            roundNum(ez + elevD * 0.5, 3);
        lobbyInfo = {
            integratedCore: Boolean(primaryStair),
            stairGapMeters: 0,
            vestibuleWidth: elevW,
            vestibuleDepth: roundNum(Math.max(1.8, vestibuleMaxZ - vestibuleMinZ), 3),
            vestibuleMinX: roundNum(ex - elevW * 0.5, 3),
            vestibuleMaxX: roundNum(ex + elevW * 0.5, 3),
            vestibuleMinZ,
            vestibuleMaxZ,
            walkwayCenterX: roundNum(ex, 3),
            walkwayCenterZ: roundNum((vestibuleMinZ + vestibuleMaxZ) * 0.5, 3),
            payStationPos: [
                roundNum(ex, 3),
                groundTop,
                roundNum(ez - elevDoorSign * (elevD * 0.5 + 0.36), 3)
            ],
            payStationRotY: elevDoorSign < 0 ? 0 : Math.PI
        };
    } else if (stairwells[0]) {
        const st = stairwells[0];
        lobbyInfo = {
            stairGapMeters: 2.0,
            walkwayCenterX: roundNum(st.cx + (st.inwardSideSign || -1) * (st.width * 0.5 + 1.0), 3),
            walkwayCenterZ: roundNum(st.sideDoorCz ? ? st.cz, 3),
            payStationPos: [
                roundNum(st.cx + (st.inwardSideSign || -1) * (st.width * 0.5 + 0.34), 3),
                groundTop,
                roundNum(st.cz - 0.9, 3)
            ],
            payStationRotY: (st.inwardSideSign || -1) < 0 ? -Math.PI * 0.5 : Math.PI * 0.5
        };
    }

    // Ground retail or electrical room
    const attachedRooms = [];
    if (cfg.includeRetailGround) {
        const rw = clamp(w * 0.28, 4.6, 8.0);
        const rd = clamp(d * 0.34, 4.4, 6.8);
        const rcx = roundNum(-w * 0.5 + rw * 0.5 + 0.24, 3);
        const rcz = roundNum(d * 0.5 - rd * 0.5 - 0.24, 3);
        const rh = Math.min(floorH - slabT, 3.3);
        const retailDoorW = 1.6;
        const sideWallW = (rw - retailDoorW) * 0.5;
        attachedRooms.push({
            id: 'ground_retail_bay',
            kind: 'retail',
            cx: rcx,
            cz: rcz,
            width: rw,
            depth: rd,
            height: rh,
            doorWidth: retailDoorW,
            collisionBoxes: [
                makeCenteredBox(rcx, rcz, 0, rw, rd, groundTop),
                makeCenteredBox(rcx, rcz - rd * 0.5 + 0.1, groundTop, rw, 0.2, rh),
                makeCenteredBox(rcx - rw * 0.5 + 0.1, rcz, groundTop, 0.2, rd, rh),
                makeCenteredBox(rcx + rw * 0.5 - 0.1, rcz, groundTop, 0.2, rd, rh),
                makeCenteredBox(rcx - rw * 0.5 + sideWallW * 0.5, rcz + rd * 0.5 - 0.1, groundTop, sideWallW, 0.2, rh),
                makeCenteredBox(rcx + rw * 0.5 - sideWallW * 0.5, rcz + rd * 0.5 - 0.1, groundTop, sideWallW, 0.2, rh),
                makeCenteredBox(rcx, rcz, groundTop + rh - 0.1, rw, rd, 0.2)
            ]
        });
    }

    if (cfg.includeElectricalRoom !== false) {
        const ew = 2.8;
        const ed = 2.4;
        const eh = Math.min(floorH - slabT - 0.2, 2.8);
        const roomCandidates = hasRearRamp ?
            [
                [-w * 0.5 + ew * 0.5 + 0.35, 0.4],
                [-w * 0.5 + ew * 0.5 + 0.35, d * 0.5 - ed * 0.5 - 0.35],
                [w * 0.5 - ew * 0.5 - 0.35, -0.2]
            ] :
            [
                [w * 0.5 - ew * 0.5 - 0.35, -d * 0.5 + ed * 0.5 + 0.35],
                [-w * 0.5 + ew * 0.5 + 0.35, -d * 0.5 + ed * 0.5 + 0.35]
            ];
        const occupied = [
            ...stairwells.map((s) => s.cutoutRect),
            ...elevators.map((e) => e.cutoutRect),
            ...attachedRooms.map((rm) => ({
                minX: rm.cx - rm.width * 0.5,
                maxX: rm.cx + rm.width * 0.5,
                minZ: rm.cz - rm.depth * 0.5,
                maxZ: rm.cz + rm.depth * 0.5
            }))
        ];
        const chosenRoom = roomCandidates.find(([cx0, cz0]) => {
            const candBox = { minX: cx0 - ew * 0.5, maxX: cx0 + ew * 0.5, minZ: cz0 - ed * 0.5, maxZ: cz0 + ed * 0.5 };
            return !occupied.some((ob) => boxOverlaps2D(candBox, ob, 0.8));
        });
        if (chosenRoom) {
            const ecx = roundNum(chosenRoom[0], 3);
            const ecz = roundNum(chosenRoom[1], 3);
            attachedRooms.push({
                id: 'electrical_switchgear_room',
                kind: 'utility',
                cx: ecx,
                cz: ecz,
                width: ew,
                depth: ed,
                height: eh,
                collisionBoxes: [makeCenteredBox(ecx, ecz, groundTop, ew, ed, eh)]
            });
        }
    }

    const preRampCoreRects = [
        ...stairwells.filter((s) => !s.isExternal).map((s) => s.cutoutRect),
        ...elevators.map((e) => e.cutoutRect),
        ...attachedRooms.map((rm) => ({
            minX: rm.cx - rm.width * 0.5,
            maxX: rm.cx + rm.width * 0.5,
            minZ: rm.cz - rm.depth * 0.5,
            maxZ: rm.cz + rm.depth * 0.5
        }))
    ];

    // Vehicle ramps
    const rampW = clamp(Number(cfg.rampWidth) || 4.4, 3.2, Math.min(7.2, w * 0.38));
    const reqInclineDeg = clamp(Number(cfg.rampInclineDeg) || 8.5, 5.5, 14.0);
    const ccw = cfg.rampDirection !== 'clockwise';
    const rampGuardrails = cfg.rampGuardrails !== false;
    const ramps = [];
    let spiralTower = null;

    const minTurnLanding = Math.max(4.0, rampW * 0.92);
    const wallInset = 0.45;
    const xSpanAvail = Math.max(4.5, w - minTurnLanding * 2 - wallInset * 2);

    const computeSafeRampEnds = (zCenter, rHalfW, wantRun, dirSign) => {
        let minAllowedX = -w * 0.5 + minTurnLanding + wallInset;
        let maxAllowedX = w * 0.5 - minTurnLanding - wallInset;
        const bandMinZ = zCenter - rHalfW - 0.55;
        const bandMaxZ = zCenter + rHalfW + 0.55;
        for (const blk of preRampCoreRects) {
            if (blk.maxZ < bandMinZ || blk.minZ > bandMaxZ) continue;
            if ((blk.minX + blk.maxX) * 0.5 < 0) {
                minAllowedX = Math.max(minAllowedX, blk.maxX + 3.4);
            } else {
                maxAllowedX = Math.min(maxAllowedX, blk.minX - 3.4);
            }
        }
        const availSpan = Math.max(4.5, maxAllowedX - minAllowedX);
        const clampedRun = Math.min(wantRun, availSpan);
        const midX = (minAllowedX + maxAllowedX) * 0.5;
        return {
            startX: roundNum(midX - dirSign * clampedRun * 0.5, 3),
            endX: roundNum(midX + dirSign * clampedRun * 0.5, 3)
        };
    };

    if (rampLayout === 'spiral') {
        const sp = buildSpiralRamps(cfg, levels, maxVehFloor, groundTop, floorH, slabT, rampClearance, w, d);
        ramps.push(...sp.ramps);
        spiralTower = sp.towerFootprint;
    } else if (rampLayout === 'split_level') {
        const halfRampW = Math.min(rampW, (d - 4.0) * 0.42);
        const halfRise = floorH * 0.5;
        const halfRun = clamp(Math.min(xSpanAvail * 0.55, halfRise / Math.tan(degToRad(reqInclineDeg))), 4.5, w * 0.46);
        for (let f = 0; f < maxVehFloor; f++) {
            const y0 = groundTop + f * floorH;
            const yMid = y0 + halfRise;
            const y1 = y0 + floorH;
            const zUp = -d * 0.22;
            const zDn = d * 0.14;
            ramps.push(buildRampSegmentData({
                id: `ramp_split_a_${f}`,
                fromFloor: f,
                toFloor: f + 0.5,
                startX: -halfRun * 0.5,
                startZ: zUp,
                endX: halfRun * 0.5,
                endZ: zUp,
                yStart: y0,
                yEnd: yMid,
                width: halfRampW,
                guardrails: rampGuardrails,
                isSplit: true
            }, slabT, rampClearance, floorH));
            ramps.push(buildRampSegmentData({
                id: `ramp_split_b_${f}`,
                fromFloor: f + 0.5,
                toFloor: f + 1,
                startX: halfRun * 0.5,
                startZ: zDn,
                endX: -halfRun * 0.5,
                endZ: zDn,
                yStart: yMid,
                yEnd: y1,
                width: halfRampW,
                guardrails: rampGuardrails,
                isSplit: true
            }, slabT, rampClearance, floorH));
        }
    } else if (rampLayout === 'exterior') {
        if (edgeModes.north === 'flush_attachment') {
            warnings.push({
                code: 'flush_edge_exterior_ramp',
                severity: 'warning',
                message: 'Exterior ramp relocated slightly inside because rear edge is set to Flush Attachment.'
            });
        }
        const extZ = edgeModes.north === 'flush_attachment' ? (-d * 0.5 + wallInset + rampW * 0.5) : (-d * 0.5 - rampW * 0.5 - 0.15);
        const extRun = Math.max(5.5, w - minTurnLanding * 1.4);
        const extDir = ccw ? 1 : -1;
        for (let f = 0; f < maxVehFloor; f++) {
            const y0 = groundTop + f * floorH;
            const y1 = groundTop + (f + 1) * floorH;
            ramps.push(buildRampSegmentData({
                id: `ramp_ext_${f}`,
                fromFloor: f,
                toFloor: f + 1,
                startX: -extDir * extRun * 0.5,
                startZ: extZ,
                endX: extDir * extRun * 0.5,
                endZ: extZ,
                yStart: y0,
                yEnd: y1,
                width: rampW,
                guardrails: true
            }, slabT, rampClearance, floorH));
        }
    } else {
        // Interior linear ramp configurations along X
        const idealRun = floorH / Math.tan(degToRad(reqInclineDeg));
        const run = clamp(Math.min(idealRun, xSpanAvail), 5.0, xSpanAvail);
        if (idealRun > xSpanAvail + 0.8) {
            const actualDeg = roundNum(radToDeg(Math.atan2(floorH, run)), 1);
            warnings.push({
                code: 'ramp_incline_clamped',
                severity: 'warning',
                message: `Building width (${w}m) limits ramp horizontal run to ${roundNum(run, 1)}m (effective incline ${actualDeg}° instead of ${reqInclineDeg}°).`
            });
        }

        const rearZ = -d * 0.5 + wallInset + rampW * 0.5 + 0.15;
        const centerZ = -0.4;
        for (let f = 0; f < maxVehFloor; f++) {
            const y0 = groundTop + f * floorH;
            const y1 = groundTop + (f + 1) * floorH;
            const baseDir = ccw ? 1 : -1;

            if (rampLayout === 'parallel_dual') {
                const upZ = rearZ;
                const dnZ = rearZ + rampW + 0.45;
                const pW = Math.min(rampW, 3.9);
                const upEnds = computeSafeRampEnds(upZ, pW * 0.5, run, baseDir);
                const dnEnds = computeSafeRampEnds(dnZ, pW * 0.5, run, -baseDir);
                ramps.push(buildRampSegmentData({
                    id: `ramp_up_${f}`,
                    fromFloor: f,
                    toFloor: f + 1,
                    startX: upEnds.startX,
                    startZ: upZ,
                    endX: upEnds.endX,
                    endZ: upZ,
                    yStart: y0,
                    yEnd: y1,
                    width: pW,
                    guardrails: rampGuardrails
                }, slabT, rampClearance, floorH));
                ramps.push(buildRampSegmentData({
                    id: `ramp_dn_${f}`,
                    fromFloor: f,
                    toFloor: f + 1,
                    startX: dnEnds.startX,
                    startZ: dnZ,
                    endX: dnEnds.endX,
                    endZ: dnZ,
                    yStart: y0,
                    yEnd: y1,
                    width: pW,
                    guardrails: rampGuardrails
                }, slabT, rampClearance, floorH));
            } else if (rampLayout === 'alternating_switchback') {
                const laneDir = f % 2 === 0 ? baseDir : -baseDir;
                const lz = f % 2 === 0 ? rearZ : rearZ + rampW + 0.35;
                const swW = Math.min(rampW, 4.0);
                const swEnds = computeSafeRampEnds(lz, swW * 0.5, run, laneDir);
                ramps.push(buildRampSegmentData({
                    id: `ramp_sw_${f}`,
                    fromFloor: f,
                    toFloor: f + 1,
                    startX: swEnds.startX,
                    startZ: lz,
                    endX: swEnds.endX,
                    endZ: lz,
                    yStart: y0,
                    yEnd: y1,
                    width: swW,
                    guardrails: rampGuardrails
                }, slabT, rampClearance, floorH));
            } else if (rampLayout === 'central') {
                const cenEnds = computeSafeRampEnds(centerZ, rampW * 0.5, run, baseDir);
                ramps.push(buildRampSegmentData({
                    id: `ramp_cen_${f}`,
                    fromFloor: f,
                    toFloor: f + 1,
                    startX: cenEnds.startX,
                    startZ: centerZ,
                    endX: cenEnds.endX,
                    endZ: centerZ,
                    yStart: y0,
                    yEnd: y1,
                    width: rampW,
                    guardrails: rampGuardrails
                }, slabT, rampClearance, floorH));
            } else if (rampLayout === 'straight_internal') {
                const strEnds = computeSafeRampEnds(rearZ, rampW * 0.5, run, baseDir);
                ramps.push(buildRampSegmentData({
                    id: `ramp_str_${f}`,
                    fromFloor: f,
                    toFloor: f + 1,
                    startX: strEnds.startX,
                    startZ: rearZ,
                    endX: strEnds.endX,
                    endZ: rearZ,
                    yStart: y0,
                    yEnd: y1,
                    width: rampW,
                    guardrails: rampGuardrails
                }, slabT, rampClearance, floorH));
            } else {
                // side_mounted keeps stacked circulation aligned along the rear bay
                const sideEnds = computeSafeRampEnds(rearZ, rampW * 0.5, run, baseDir);
                ramps.push(buildRampSegmentData({
                    id: `ramp_side_${f}`,
                    fromFloor: f,
                    toFloor: f + 1,
                    startX: sideEnds.startX,
                    startZ: rearZ,
                    endX: sideEnds.endX,
                    endZ: rearZ,
                    yStart: y0,
                    yEnd: y1,
                    width: rampW,
                    guardrails: rampGuardrails
                }, slabT, rampClearance, floorH));
            }
        }
    }

    // Entrances, portals, clearance bar, pay booths, and kiosk
    const entranceMode = cfg.entranceMode || 'split_entry_exit';
    const paidAccessMode = cfg.paidAccessMode || 'automated_kiosk';
    const requestedBoothLoc = cfg.payBoothLocation || 'none';
    const effectiveBoothLoc = requestedBoothLoc !== 'none' ?
        requestedBoothLoc :
        (paidAccessMode === 'gated_booth' ? 'interior_entry' : 'none');
    const requestedBoothLanes = clamp(Math.round(Number(cfg.payBoothLaneCount) || 1), 1, 4);
    const barrierMountSide = cfg.barrierMountSide === 'right' ? 'right' : 'left';

    // Keep vehicle portal clear of front stairwells, elevators, and rooms
    let portalLimitMinX = -w * 0.5 + 0.65;
    let portalLimitMaxX = w * 0.5 - 0.65;
    for (const blk of preRampCoreRects) {
        if (blk.maxZ < d * 0.5 - 5.4) continue;
        if ((blk.minX + blk.maxX) * 0.5 < 0) {
            portalLimitMinX = Math.max(portalLimitMinX, blk.maxX + 0.65);
        } else {
            portalLimitMaxX = Math.min(portalLimitMaxX, blk.minX - 0.65);
        }
    }
    const safeFrontSpan = Math.max(4.4, portalLimitMaxX - portalLimitMinX);
    const maxFitLanes = Math.max(1, Math.floor((safeFrontSpan + 0.8) / 3.9));
    const activeLaneCount = effectiveBoothLoc !== 'none' ?
        Math.min(requestedBoothLanes, maxFitLanes) :
        (entranceMode === 'split_entry_exit' ? 2 : 1);

    const desiredPortalW = effectiveBoothLoc !== 'none' && activeLaneCount >= 2 ?
        activeLaneCount * 3.1 + Math.max(1, activeLaneCount - 1) * 1.15 :
        entranceMode === 'open_free_flow' ?
        Math.min(w - 8.0, 10.5) :
        entranceMode === 'single_lane' ?
        4.4 :
        clamp(laneW + 2.2, 6.4, Math.min(10.0, w - 7.5));
    const clampedPortalW = clamp(desiredPortalW, 4.0, safeFrontSpan);
    const safeMidX = (portalLimitMinX + portalLimitMaxX) * 0.5;
    const portalCenterX = clamp(attachedRooms.some((r) => r.kind === 'retail') ? 1.5 : safeMidX,
        portalLimitMinX + clampedPortalW * 0.5, portalLimitMaxX - clampedPortalW * 0.5);
    const portalLeftX = roundNum(clamp(portalCenterX - clampedPortalW * 0.5, portalLimitMinX, portalLimitMaxX - 3.8), 3);
    const portalRightX = roundNum(clamp(portalLeftX + clampedPortalW, portalLeftX + 3.8, portalLimitMaxX), 3);
    const actualPortalW = roundNum(portalRightX - portalLeftX, 3);
    const actualPortalCx = roundNum((portalLeftX + portalRightX) * 0.5, 3);

    const entrances = [];
    if (entranceMode === 'split_entry_exit' && actualPortalW >= 6.4) {
        const laneCenterOffset = actualPortalW * 0.25;
        entrances.push({
            id: 'garage_vehicle_entry',
            role: 'garage',
            label: 'Vehicle Entry Lane',
            position: { x: roundNum(actualPortalCx - laneCenterOffset, 3), y: groundTop, z: roundNum(d * 0.5, 3) },
            normal: { x: 0, y: 0, z: 1 },
            width: roundNum(actualPortalW * 0.46, 3),
            height: entranceClearance
        });
        entrances.push({
            id: 'garage_vehicle_exit',
            role: 'garage',
            label: 'Vehicle Exit Lane',
            position: { x: roundNum(actualPortalCx + laneCenterOffset, 3), y: groundTop, z: roundNum(d * 0.5, 3) },
            normal: { x: 0, y: 0, z: 1 },
            width: roundNum(actualPortalW * 0.46, 3),
            height: entranceClearance
        });
    } else {
        entrances.push({
            id: 'garage_vehicle_entry',
            role: 'garage',
            label: 'Main Vehicle Portal',
            position: { x: actualPortalCx, y: groundTop, z: roundNum(d * 0.5, 3) },
            normal: { x: 0, y: 0, z: 1 },
            width: actualPortalW,
            height: entranceClearance
        });
    }

    // Pay booths: single clean row across lanes (or split side-by-side without two booths in sequence on any lane)
    const payBooths = [];
    const laneSlotCount = Math.max(1, activeLaneCount);
    const boothXs = [];
    if (effectiveBoothLoc !== 'none') {
        if (laneSlotCount === 1) {
            boothXs.push(roundNum(actualPortalCx, 3));
        } else {
            const slotSpan = actualPortalW / laneSlotCount;
            for (let b = 0; b < laneSlotCount - 1; b++) {
                boothXs.push(roundNum(portalLeftX + (b + 1) * slotSpan, 3));
            }
        }
        if (effectiveBoothLoc === 'interior_entry') {
            boothXs.forEach((bx, i) => {
                payBooths.push({
                    id: `booth_int_${i}`,
                    placement: 'interior',
                    cx: bx,
                    cz: roundNum(d * 0.5 - 1.55, 3),
                    islandWidth: 1.25,
                    islandDepth: 2.75,
                    boothWidth: 1.05,
                    boothDepth: 1.75,
                    lanesCount: laneSlotCount
                });
            });
        } else if (effectiveBoothLoc === 'exterior_plaza') {
            boothXs.forEach((bx, i) => {
                payBooths.push({
                    id: `booth_ext_${i}`,
                    placement: 'exterior',
                    cx: bx,
                    cz: roundNum(d * 0.5 + 2.65, 3),
                    islandWidth: 1.25,
                    islandDepth: 2.75,
                    boothWidth: 1.05,
                    boothDepth: 1.75,
                    plazaLeftX: portalLeftX,
                    plazaRightX: portalRightX,
                    canopySpanW: actualPortalW + 1.2,
                    canopyDepth: 3.1,
                    lanesCount: laneSlotCount
                });
            });
        } else if (effectiveBoothLoc === 'dual_interior_exterior') {
            // Entry side divider booth(s) in exterior plaza, exit side divider booth(s) inside portal
            if (boothXs.length === 1) {
                payBooths.push({
                    id: 'booth_ext_0',
                    placement: 'exterior',
                    cx: roundNum(boothXs[0] - 0.9, 3),
                    cz: roundNum(d * 0.5 + 2.65, 3),
                    islandWidth: 1.25,
                    islandDepth: 2.75,
                    boothWidth: 1.05,
                    boothDepth: 1.75,
                    plazaLeftX: portalLeftX,
                    plazaRightX: portalRightX,
                    canopySpanW: actualPortalW + 1.2,
                    canopyDepth: 3.1,
                    lanesCount: laneSlotCount
                });
                payBooths.push({
                    id: 'booth_int_0',
                    placement: 'interior',
                    cx: roundNum(boothXs[0] + 0.9, 3),
                    cz: roundNum(d * 0.5 - 1.55, 3),
                    islandWidth: 1.25,
                    islandDepth: 2.75,
                    boothWidth: 1.05,
                    boothDepth: 1.75,
                    lanesCount: laneSlotCount
                });
            } else {
                const splitIdx = Math.ceil(boothXs.length / 2);
                boothXs.forEach((bx, i) => {
                    const isExt = i < splitIdx;
                    payBooths.push({
                        id: isExt ? `booth_ext_${i}` : `booth_int_${i}`,
                        placement: isExt ? 'exterior' : 'interior',
                        cx: bx,
                        cz: roundNum(isExt ? d * 0.5 + 2.65 : d * 0.5 - 1.55, 3),
                        islandWidth: 1.25,
                        islandDepth: 2.75,
                        boothWidth: 1.05,
                        boothDepth: 1.75,
                        ...(isExt ? {
                            plazaLeftX: portalLeftX,
                            plazaRightX: portalRightX,
                            canopySpanW: actualPortalW + 1.2,
                            canopyDepth: 3.1
                        } : {}),
                        lanesCount: laneSlotCount
                    });
                });
            }
        }
    }
    const boothCenterX = payBooths[0] ? .cx ? ? null;
    const boothCenterZ = payBooths[0] ? .cz ? ? null;

    const rideshareZone = cfg.includeRideshareZone ?
        {
            cx: roundNum(clamp(portalLeftX - 2.9, -w * 0.5 + 2.4, portalLeftX - 2.3), 3),
            cz: roundNum(d * 0.5 + 1.2, 3),
            width: 4.8,
            depth: 2.0
        } :
        null;

    const mainStair = stairwells[0];
    if (cfg.includePedestrianEntry !== false) {
        const pedX = mainStair ? mainStair.cx : roundNum(actualPortalCx + actualPortalW * 0.5 + 1.8, 3);
        const pedZ = mainStair ? roundNum(mainStair.cz + mainStair.depth * 0.5, 3) : roundNum(d * 0.5, 3);
        entrances.push({
            id: 'garage_stair_core',
            role: 'main',
            label: 'Pedestrian & Stair Tower Entrance',
            position: { x: pedX, y: groundTop, z: pedZ },
            normal: { x: 0, y: 0, z: 1 },
            width: 1.6,
            height: 2.35
        });
    }

    // Barrier arm orientation: city-object-suite arm extends along +Z
    // -PI/2 points arm toward -X; +PI/2 points arm toward +X
    const gateLaneCenter = entrances[0] ? .position ? .x ? ? actualPortalCx;
    const gateHousingX = barrierMountSide === 'left' ?
        roundNum(portalLeftX + 0.35, 3) :
        roundNum(portalLeftX + actualPortalW * 0.48 - 0.35, 3);
    const hasExtBooth = payBooths.some((pb) => pb.placement === 'exterior');
    const gateHousingZ = roundNum(hasExtBooth ? d * 0.5 + 2.85 : d * 0.5 + 0.75, 3);
    const gateRotY = barrierMountSide === 'left' ? Math.PI * 0.5 : -Math.PI * 0.5;
    const gateMeta = paidAccessMode === 'free_open' ? null : {
        enabled: true,
        decorative: true,
        interactionState: 'decorative_ready',
        mountSide: barrierMountSide,
        positionMeters: [gateHousingX, 0, gateHousingZ],
        rotationY: roundNum(gateRotY, 4),
        pivotLocal: [0.22, 0.88, 0],
        openAngleDeg: 82,
        closedAngleDeg: 8,
        laneCenterX: gateLaneCenter
    };

    // Experimental Building Connections
    const expEnabled = Boolean(cfg.experimentalConnectionsEnabled);
    const connections = [];
    if (expEnabled) {
        const connEdge = cfg.connectionEdge || 'east';
        const fStart = clamp(Math.min(cfg.connectionFloorStart ? ? 1, cfg.connectionFloorEnd ? ? 2), 0, levels - 1);
        const fEnd = clamp(Math.max(cfg.connectionFloorStart ? ? 1, cfg.connectionFloorEnd ? ? 2), 0, levels - 1);
        const connW = clamp(Number(cfg.connectionWidth) || 3.0, 1.8, 6.0);
        const connH = clamp(Number(cfg.connectionHeight) || 2.8, 2.2, Math.max(2.2, floorH - slabT - 0.1));
        const connOffset = clamp(Number(cfg.connectionOffset) || 0, -Math.min(w, d) * 0.3, Math.min(w, d) * 0.3);
        const matched = Boolean(cfg.connectionMatched);

        for (let f = fStart; f <= fEnd; f++) {
            const fy = groundTop + f * floorH;
            const normal = connEdge === 'east' ? [1, 0, 0] : connEdge === 'west' ? [-1, 0, 0] : [0, 0, -1];
            const pos = connEdge === 'east' ?
                [w * 0.5, fy, connOffset] :
                connEdge === 'west' ?
                [-w * 0.5, fy, connOffset] :
                [connOffset, fy, -d * 0.5];
            connections.push({
                connectionId: `conn_${connEdge}_f${f}`,
                experimental: true,
                edge: connEdge,
                floor: f,
                horizontalOffsetMeters: roundNum(connOffset, 3),
                openingWidthMeters: roundNum(connW, 3),
                openingHeightMeters: roundNum(connH, 3),
                doorwayType: cfg.connectionDoorwayType || 'double_glass_airlock',
                direction: 'bidirectional',
                localPositionMeters: pos.map((v) => roundNum(v, 3)),
                normal,
                arrivalAnchorMeters: [
                    roundNum(pos[0] - normal[0] * 1.4, 3),
                    roundNum(fy, 3),
                    roundNum(pos[2] - normal[2] * 1.4, 3)
                ],
                hasElevatorLobby: Boolean(cfg.connectionHasLobby),
                requiredNeighborElevationMeters: roundNum(fy, 3),
                accessRestriction: 'public',
                matched,
                sealedBulkhead: !matched
            });
        }
        if (!matched) {
            warnings.push({
                code: 'unmatched_building_connection',
                severity: 'info',
                message: 'Experimental building connections are unmatched and remain sealed with safety bulkheads.'
            });
        }
    }

    // Columns (interior + perimeter, snapped clear of lanes/ramps)
    const columns = [];
    const colSize = 0.46;
    const colsXCount = Math.max(3, Math.round(w / colSpacing) + 1);
    const colsZCount = Math.max(3, Math.round(d / colSpacing) + 1);
    const colXs = [];
    for (let i = 0; i < colsXCount; i++) {
        colXs.push(roundNum(-w * 0.5 + 0.28 + (i / (colsXCount - 1)) * (w - 0.56), 3));
    }
    const colZs = [];
    for (let j = 0; j < colsZCount; j++) {
        colZs.push(roundNum(-d * 0.5 + 0.28 + (j / (colsZCount - 1)) * (d - 0.56), 3));
    }

    const rampBoxes2D = ramps.map((rp) => rp.footprintRect).filter(Boolean);
    const verticalCoreBoxes2D = [
        ...stairwells.filter((s) => !s.isExternal).map((s) => s.cutoutRect),
        ...elevators.map((e) => e.cutoutRect),
        ...(lobbyInfo ? [{
            minX: lobbyInfo.vestibuleMinX ? ? (lobbyInfo.walkwayCenterX - 1.2),
            maxX: lobbyInfo.vestibuleMaxX ? ? (lobbyInfo.walkwayCenterX + 1.2),
            minZ: lobbyInfo.vestibuleMinZ ? ? (lobbyInfo.walkwayCenterZ - 1.2),
            maxZ: lobbyInfo.vestibuleMaxZ ? ? (lobbyInfo.walkwayCenterZ + 1.2)
        }] : []),
        ...(spiralTower ? [{
            minX: -w * 0.5,
            maxX: -w * 0.5 + 3.2,
            minZ: spiralTower.cz - spiralTower.bridgeHalfZ - 0.4,
            maxZ: spiralTower.cz + spiralTower.bridgeHalfZ + 0.4
        }] : [])
    ];
    const groundOnlyBoxes2D = [
        ...attachedRooms.map((rm) => ({
            minX: rm.cx - rm.width * 0.5,
            maxX: rm.cx + rm.width * 0.5,
            minZ: rm.cz - rm.depth * 0.5,
            maxZ: rm.cz + rm.depth * 0.5
        })),
        ...(cfg.includeInteriorPayStation !== false && lobbyInfo ? .payStationPos ? [{
            minX: lobbyInfo.payStationPos[0] - 0.85,
            maxX: lobbyInfo.payStationPos[0] + 0.85,
            minZ: lobbyInfo.payStationPos[2] - 0.8,
            maxZ: lobbyInfo.payStationPos[2] + 0.8
        }] : []),
        ...payBooths.filter((pb) => pb.placement === 'interior').map((pb) => ({
            minX: pb.cx - pb.islandWidth * 0.5 - 0.3,
            maxX: pb.cx + pb.islandWidth * 0.5 + 0.3,
            minZ: pb.cz - pb.islandDepth * 0.5 - 0.3,
            maxZ: pb.cz + pb.islandDepth * 0.5 + 0.3
        }))
    ];
    const coreBoxes2D = [...verticalCoreBoxes2D, ...groundOnlyBoxes2D];

    // Primary drive aisle Z span (clear of columns)
    const aisleCenterZ = hasRearRamp ? roundNum(-d * 0.5 + 0.45 + rampW + (rampLayout === 'parallel_dual' || rampLayout === 'alternating_switchback' ? rampW + 0.4 : 0) + laneW * 0.5 + 0.3, 3) : 0;
    const clampedAisleZ = clamp(aisleCenterZ, -d * 0.5 + 4.0, d * 0.5 - 3.6);
    const aisleRect = {
        minX: -w * 0.5 + 3.2,
        maxX: w * 0.5 - 3.2,
        minZ: clampedAisleZ - laneW * 0.5,
        maxZ: clampedAisleZ + laneW * 0.5
    };

    for (let ix = 0; ix < colXs.length; ix++) {
        for (let iz = 0; iz < colZs.length; iz++) {
            const cx = colXs[ix];
            const cz = colZs[iz];
            const isPerimeter = ix === 0 || ix === colXs.length - 1 || iz === 0 || iz === colZs.length - 1;
            const box2D = { minX: cx - colSize * 0.55, maxX: cx + colSize * 0.55, minZ: cz - colSize * 0.55, maxZ: cz + colSize * 0.55 };

            // Skip front portal columns if inside vehicle opening, and skip west columns inside spiral tower bridge opening
            if (iz === colZs.length - 1 && cx > portalLeftX + 0.2 && cx < portalRightX - 0.2) continue;
            if (spiralTower && ix === 0 && Math.abs(cz - spiralTower.cz) < spiralTower.bridgeHalfZ + 0.45) continue;
            // Skip interior columns inside driving aisle, ramps, or cores
            if (!isPerimeter && boxOverlaps2D(box2D, aisleRect, 0.05)) continue;
            if (rampBoxes2D.some((rb) => boxOverlaps2D(box2D, rb, -0.05))) continue;
            if (coreBoxes2D.some((cb) => boxOverlaps2D(box2D, cb, -0.05))) continue;

            columns.push({
                id: `col_${ix}_${iz}`,
                x: cx,
                z: cz,
                size: colSize,
                isPerimeter,
                minY: groundTop,
                maxY: roofY
            });
        }
    }

    // Floor Slabs & Partitioned Cutouts
    const floors = [];
    const baseRect = { minX: -w * 0.5, maxX: w * 0.5, minZ: -d * 0.5, maxZ: d * 0.5 };
    for (let f = 0; f < levels; f++) {
        const isGround = f === 0;
        const isRoof = f === levels - 1;
        const yTop = roundNum(groundTop + f * floorH, 3);
        const yBot = isGround ? 0 : roundNum(yTop - slabT, 3);
        const cutouts = [];

        if (!isGround) {
            for (const s of stairwells) {
                if (!isRoof || s.towerTopY > yTop + 0.05) cutouts.push(s.cutoutRect);
            }
            for (const e of elevators) {
                if (!isRoof || e.topY > yTop + 0.05) cutouts.push(e.cutoutRect);
            }
            for (const rp of ramps) {
                if (rp.toFloor === f && rp.openingRect) cutouts.push(rp.openingRect);
            }
        }

        let slabPanels;
        if (!isGround && rampLayout === 'split_level') {
            // Split-level west half raised by half floor
            const westHalf = subtractRectangles({ minX: -w * 0.5, maxX: -0.2, minZ: -d * 0.5, maxZ: d * 0.5 }, cutouts)
                .map((p) => ({...p, yTop: roundNum(yTop + floorH * 0.5, 3), yBot: roundNum(yTop + floorH * 0.5 - slabT, 3), isSplitHalf: true }));
            const eastHalf = subtractRectangles({ minX: 0.2, maxX: w * 0.5, minZ: -d * 0.5, maxZ: d * 0.5 }, cutouts)
                .map((p) => ({...p, yTop, yBot, isSplitHalf: false }));
            slabPanels = [...eastHalf, ...westHalf];
        } else {
            slabPanels = subtractRectangles(baseRect, cutouts).map((p) => ({...p, yTop, yBot, isSplitHalf: false }));
        }

        // Ceiling beams running along Z at column X lines (skipped wherever opening exists)
        const beams = [];
        if (!isGround) {
            for (const bx of colXs.slice(1, -1)) {
                const beamBase = { minX: bx - 0.16, maxX: bx + 0.16, minZ: -d * 0.5 + 0.25, maxZ: d * 0.5 - 0.25 };
                const segs = subtractRectangles(beamBase, cutouts);
                for (const seg of segs) {
                    if (seg.maxZ - seg.minZ < 0.8) continue;
                    beams.push({
                        minX: roundNum(seg.minX, 3),
                        maxX: roundNum(seg.maxX, 3),
                        minZ: roundNum(seg.minZ, 3),
                        maxZ: roundNum(seg.maxZ, 3),
                        yTop: yBot,
                        yBot: roundNum(yBot - beamD, 3)
                    });
                }
            }
        }

        // Protective floor-cutout curbs and guardrails along exposed ramp opening edges
        const cutoutBarriers = [];
        if (!isGround) {
            for (const rp of ramps) {
                if (rp.toFloor !== f || !rp.openingRect) continue;
                const r = rp.openingRect;
                const dirX = Math.sign(rp.end[0] - rp.start[0]) || 1;
                const rMidZ = (r.minZ + r.maxZ) * 0.5;
                const otherOpeningTouches = (zEdge) => ramps.some((rp2) => (
                    rp2 !== rp &&
                    rp2.toFloor === f &&
                    rp2.openingRect &&
                    rp2.openingRect.maxX > r.minX + 0.1 &&
                    rp2.openingRect.minX < r.maxX - 0.1 &&
                    (Math.abs(rp2.openingRect.minZ - zEdge) < 0.45 || Math.abs(rp2.openingRect.maxZ - zEdge) < 0.45)
                ));

                if (r.maxZ < d * 0.5 - 0.85 && !otherOpeningTouches(r.maxZ)) {
                    cutoutBarriers.push({
                        floor: f,
                        axis: 'x',
                        minX: roundNum(r.minX, 3),
                        maxX: roundNum(r.maxX, 3),
                        z: roundNum(r.maxZ + 0.1, 3),
                        y: yTop
                    });
                }
                if (r.minZ > -d * 0.5 + 0.85 && !otherOpeningTouches(r.minZ)) {
                    cutoutBarriers.push({
                        floor: f,
                        axis: 'x',
                        minX: roundNum(r.minX, 3),
                        maxX: roundNum(r.maxX, 3),
                        z: roundNum(r.minZ - 0.1, 3),
                        y: yTop
                    });
                }

                const farX = dirX > 0 ? r.minX : r.maxX;
                const hasRampAtFarEnd = ramps.some((rp2) => {
                    if (rp2.fromFloor !== f && rp2.toFloor !== f) return false;
                    const pt = rp2.fromFloor === f ? rp2.start : rp2.end;
                    return Math.abs(pt[0] - farX) <= 1.4 && Math.abs(pt[2] - rMidZ) <= (r.maxZ - r.minZ) * 0.65;
                });
                if (!hasRampAtFarEnd) {
                    cutoutBarriers.push({
                        floor: f,
                        axis: 'z',
                        x: roundNum(farX + (dirX > 0 ? -0.1 : 0.1), 3),
                        minZ: roundNum(r.minZ, 3),
                        maxZ: roundNum(r.maxZ, 3),
                        y: yTop
                    });
                }
            }
        }

        floors.push({
            floor: f,
            label: isGround ? 'G' : isRoof ? `R${f}` : `P${f}`,
            isGround,
            isRoof,
            yTop,
            yBot,
            cutouts,
            cutoutBarriers,
            slabPanels,
            beams
        });
    }

    // Resolve solid-slab rooftop utility compound BEFORE placing rooftop stalls
    const rooftopZones = [];
    if (rooftopMode === 'restricted_utility' || rooftopMode === 'mixed') {
        const roofFloorObj = floors[levels - 1];
        const desiredW = rooftopMode === 'mixed' ? Math.min(8.0, w * 0.34) : Math.min(13.0, w * 0.52);
        const desiredD = rooftopMode === 'mixed' ? Math.min(5.5, d * 0.3) : Math.min(9.0, d * 0.48);
        const margin = 0.55;
        let bestRect = null;
        let bestArea = 0;

        // Candidate panels shrunk away from outer perimeter & clear of cutouts/cores
        for (const sp of(roofFloorObj ? .slabPanels || [])) {
            const sMinX = Math.max(-w * 0.5 + margin, sp.minX + 0.3);
            const sMaxX = Math.min(w * 0.5 - margin, sp.maxX - 0.3);
            const sMinZ = Math.max(-d * 0.5 + margin, sp.minZ + 0.3);
            const sMaxZ = Math.min(d * 0.5 - margin, sp.maxZ - 0.3);
            if (sMaxX - sMinX < 3.4 || sMaxZ - sMinZ < 2.8) continue;
            const candBase = { minX: sMinX, maxX: sMaxX, minZ: sMinZ, maxZ: sMaxZ };
            const clearPieces = subtractRectangles(candBase, [...verticalCoreBoxes2D, ...(roofFloorObj ? .cutouts || [])]);
            for (const pc of clearPieces) {
                const pw = pc.maxX - pc.minX;
                const pd = pc.maxZ - pc.minZ;
                if (pw < 3.4 || pd < 2.8) continue;
                const area = Math.min(pw, desiredW) * Math.min(pd, desiredD);
                if (area > bestArea) {
                    bestArea = area;
                    bestRect = pc;
                }
            }
        }

        if (bestRect) {
            const zw = roundNum(clamp(desiredW, 3.2, bestRect.maxX - bestRect.minX - 0.2), 3);
            const zd = roundNum(clamp(desiredD, 2.6, bestRect.maxZ - bestRect.minZ - 0.2), 3);
            const zcx = roundNum((bestRect.minX + bestRect.maxX) * 0.5, 3);
            const zcz = roundNum((bestRect.minZ + bestRect.maxZ) * 0.5, 3);
            rooftopZones.push({
                id: 'rooftop_utility_compound',
                cx: zcx,
                cz: zcz,
                width: zw,
                depth: zd,
                fenced: cfg.includeRoofUtilityFence !== false,
                y: roofY
            });
        }
    }

    // Parking spaces
    const parkingSpaces = [];
    const parkingLayoutStyle = cfg.parkingLayoutStyle || 'standard_rows';
    const angleDeg = Number(cfg.parkingAngle ? ? 90);
    const compactModeAdj = parkingLayoutStyle === 'high_density_compact' ? -0.25 : 0;
    const effBaseStallW = clamp(stallW + compactModeAdj, 2.3, 3.6);
    const effStallW = angleDeg === 0 ? stallL : effBaseStallW;
    const effStallL = angleDeg === 0 ? effBaseStallW : stallL;
    const accessibleShare = clamp(Number(cfg.accessibleRatio) || 0.08, 0, 0.25);
    const compactShare = clamp(Number(cfg.compactRatio) || 0.15, 0, 0.4);
    const evTarget = Math.max(0, Math.round(Number(cfg.evBayCount) || 0));
    const familyTarget = Math.max(0, Math.round(Number(cfg.familyBayCount) || 0));
    const deliveryTarget = Math.max(0, Math.round(Number(cfg.deliveryBayCount) || 0));
    const vipTarget = Math.max(0, Math.round(Number(cfg.vipBayCount) || 0));
    const motoTarget = Math.max(0, Math.round(Number(cfg.motorcycleBayCount) || 0));
    const reservedTarget = Math.max(0, Math.round(Number(cfg.reservedCount) || 0));

    const tryPlaceStall = (floorObj, cx, cz, rotY, stallWidthM, stallLenM, forcedClass = null) => {
        const absCos = Math.abs(Math.cos(rotY));
        const absSin = Math.abs(Math.sin(rotY));
        const hx = (stallWidthM * absCos + stallLenM * absSin) * 0.5;
        const hz = (stallWidthM * absSin + stallLenM * absCos) * 0.5;
        const rect = { minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz };
        const obb = obbAxes(cx, cz, stallWidthM, stallLenM, rotY);

        // Must fit inside deck margin
        if (rect.minX < -w * 0.5 + 0.45 || rect.maxX > w * 0.5 - 0.45 || rect.minZ < -d * 0.5 + 0.45 || rect.maxZ > d * 0.5 - 0.45) {
            return false;
        }
        // Clear of columns
        for (const col of columns) {
            const colObb = obbAxes(col.x, col.z, col.size + 0.16, col.size + 0.16, 0);
            if (obbOverlaps(obb, colObb, 0.02)) return false;
        }
        // Clear of vertical cores on all floors, plus ground rooms/booths/kiosks on Ground only
        for (const cb of verticalCoreBoxes2D) {
            const cbObb = obbAxes((cb.minX + cb.maxX) * 0.5, (cb.minZ + cb.maxZ) * 0.5, cb.maxX - cb.minX + 0.4, cb.maxZ - cb.minZ + 0.4, 0);
            if (obbOverlaps(obb, cbObb, 0.02)) return false;
        }
        if (floorObj.isGround) {
            for (const gb of groundOnlyBoxes2D) {
                const gbObb = obbAxes((gb.minX + gb.maxX) * 0.5, (gb.minZ + gb.maxZ) * 0.5, gb.maxX - gb.minX + 0.4, gb.maxZ - gb.minZ + 0.4, 0);
                if (obbOverlaps(obb, gbObb, 0.02)) return false;
            }
        }
        for (const co of floorObj.cutouts) {
            const coObb = obbAxes((co.minX + co.maxX) * 0.5, (co.minZ + co.maxZ) * 0.5, co.maxX - co.minX + 0.5, co.maxZ - co.minZ + 0.5, 0);
            if (obbOverlaps(obb, coObb, 0.02)) return false;
        }
        for (const rp of ramps) {
            if ((rp.fromFloor === floorObj.floor || rp.toFloor === floorObj.floor) && rp.footprintRect) {
                const rf = rp.footprintRect;
                const rfObb = obbAxes((rf.minX + rf.maxX) * 0.5, (rf.minZ + rf.maxZ) * 0.5, rf.maxX - rf.minX + 0.5, rf.maxZ - rf.minZ + 0.5, 0);
                if (obbOverlaps(obb, rfObb, 0.02)) return false;
            }
        }
        if (floorObj.isGround) {
            const portalObb = obbAxes(actualPortalCx, (clampedAisleZ + d * 0.5) * 0.5, actualPortalW + 0.4, d * 0.5 - clampedAisleZ, 0);
            if (obbOverlaps(obb, portalObb, 0.02)) return false;
        }
        if (floorObj.isRoof && rooftopZones.length > 0) {
            for (const rz of rooftopZones) {
                const rzObb = obbAxes(rz.cx, rz.cz, rz.width + 0.8, rz.depth + 0.8, 0);
                if (obbOverlaps(obb, rzObb, 0.02)) return false;
            }
        }
        // Clear of already placed stalls on this floor using exact 2D SAT
        for (const existing of parkingSpaces) {
            if (existing.floor !== floorObj.floor) continue;
            if (obbOverlaps(obb, existing._obb, 0.06)) return false;
        }

        const floorY = (floorObj.isGround || rampLayout !== 'split_level') ?
            floorObj.yTop :
            (cx < -0.2 ? floorObj.yTop + floorH * 0.5 : floorObj.yTop);

        const idxOnFloor = parkingSpaces.filter((s) => s.floor === floorObj.floor).length + 1;
        const id = `L${floorObj.floor}_S${String(idxOnFloor).padStart(2, '0')}`;
        const cls = forcedClass || 'standard';
        const maxDims = cls === 'motorcycle' ?
            { width: 1.1, length: 2.4, height: roundNum(Math.min(clearUnderBeam, entranceClearance), 2) } :
            cls === 'compact' ?
            { width: roundNum(stallWidthM - 0.3, 2), length: roundNum(stallLenM - 0.4, 2), height: roundNum(Math.min(clearUnderBeam, entranceClearance), 2) } :
            cls === 'flying_vehicle' ?
            { width: 5.5, length: 6.5, height: 4.5 } :
            { width: roundNum(stallWidthM - 0.25, 2), length: roundNum(stallLenM - 0.2, 2), height: roundNum(Math.min(clearUnderBeam, entranceClearance), 2) };

        const permittedCategories = cls === 'flying_vehicle' ?
            ['flying-vehicle', 'hover-craft'] :
            cls === 'motorcycle' ?
            ['motorcycle'] :
            cls === 'compact' ?
            ['civilian-car'] :
            ['civilian-car', 'taxi', 'pickup'];

        parkingSpaces.push({
            id,
            floor: floorObj.floor,
            localPositionMeters: [roundNum(cx, 3), roundNum(floorY, 3), roundNum(cz, 3)],
            localRotationY: roundNum(rotY, 4),
            widthMeters: roundNum(stallWidthM, 3),
            lengthMeters: roundNum(stallLenM, 3),
            orientation: roundNum(radToDeg(rotY), 1),
            classification: cls,
            maxVehicleDimensionsMeters: maxDims,
            permittedCategories,
            accessible: cls === 'accessible',
            reserved: cls === 'reserved' || cls === 'accessible',
            laneNodeId: `L${floorObj.floor}_aisle_main`,
            populationEligible: cls !== 'flying_vehicle' && cls !== 'motorcycle',
            permitRequirement: cls === 'flying_vehicle' ? (cfg.aerialPermitHook || 'aerial_parking_permit') : null,
            _obb: obb
        });
        return true;
    };

    for (const fl of floors) {
        if (fl.isRoof && (rooftopMode === 'closed' || rooftopMode === 'restricted_utility')) continue;

        if (fl.isRoof && rooftopMode === 'flying_vehicle') {
            const padCount = clamp(Math.round(Number(cfg.aerialPadCount) || 2), 1, 4);
            const padW = 5.4;
            const padL = 6.2;
            const span = Math.max(padW + 1.5, (w - 4.0) / padCount);
            for (let p = 0; p < padCount; p++) {
                const px = -((padCount - 1) * span) * 0.5 + p * span;
                tryPlaceStall(fl, px, -0.5, 0, padW, padL, 'flying_vehicle');
            }
            continue;
        }

        const stallYawOffset = angleDeg === 90 ? 0 : angleDeg === 60 ? degToRad(30) : angleDeg === 45 ? degToRad(45) : Math.PI * 0.5;
        const stepX = angleDeg === 0 ? stallL + 0.5 : angleDeg === 45 ? effBaseStallW / Math.sin(degToRad(45)) + 0.08 : angleDeg === 60 ? effBaseStallW / Math.sin(degToRad(60)) + 0.08 : effBaseStallW;
        const rowRot = stallYawOffset;
        const halfExtZ = (effStallW * Math.abs(Math.sin(rowRot)) + effStallL * Math.abs(Math.cos(rowRot))) * 0.5;

        // Front perimeter row (+Z side facing aisle), mid row, and rear row
        const frontRowZ = d * 0.5 - 0.55 - halfExtZ;
        const rearRowZ = -d * 0.5 + 0.55 + halfExtZ;
        const midRowZ = clampedAisleZ - laneW * 0.5 - halfExtZ - 0.25;

        const candidateZs = [
            { z: frontRowZ, rot: Math.PI + stallYawOffset },
            ...(parkingLayoutStyle !== 'perimeter_only' ? [{ z: midRowZ, rot: stallYawOffset }] : []),
            ...(parkingLayoutStyle === 'double_loaded_island' && d >= 19.5 ? [{ z: midRowZ - effStallL - 0.2, rot: Math.PI + stallYawOffset }] : []),
            { z: rearRowZ, rot: stallYawOffset }
        ];

        for (const rowSpec of candidateZs) {
            const usableW = w - 2.4;
            const count = Math.max(1, Math.floor(usableW / stepX));
            for (let i = 0; i < count; i++) {
                const sx = -((count - 1) * stepX) * 0.5 + i * stepX;
                tryPlaceStall(fl, sx, rowSpec.z, rowSpec.rot, effStallW, effStallL, 'standard');
            }
        }
    }

    // Classify accessible, EV, family, delivery, VIP, reserved, compact, and motorcycle spaces deterministically
    let evAssigned = 0;
    let familyAssigned = 0;
    let deliveryAssigned = 0;
    let vipAssigned = 0;
    let reservedAssigned = 0;
    let motoAssigned = 0;
    for (let i = 0; i < parkingSpaces.length; i++) {
        const sp = parkingSpaces[i];
        if (sp.classification === 'flying_vehicle') continue;
        if (sp.floor === 0 && accessibleShare > 0 && i < Math.max(1, Math.round(parkingSpaces.filter((x) => x.floor === 0).length * accessibleShare))) {
            sp.classification = 'accessible';
            sp.accessible = true;
            sp.reserved = true;
            sp.populationEligible = false;
        } else if (evAssigned < evTarget && sp.floor <= 1) {
            sp.classification = 'ev_charging';
            evAssigned += 1;
        } else if (familyAssigned < familyTarget && sp.floor <= 1) {
            sp.classification = 'family';
            sp.reserved = true;
            familyAssigned += 1;
        } else if (deliveryAssigned < deliveryTarget && sp.floor <= 1) {
            sp.classification = 'delivery';
            sp.reserved = true;
            sp.populationEligible = false;
            deliveryAssigned += 1;
        } else if (vipAssigned < vipTarget && sp.floor <= 2) {
            sp.classification = 'vip';
            sp.reserved = true;
            vipAssigned += 1;
        } else if (reservedAssigned < reservedTarget) {
            sp.classification = 'reserved';
            sp.reserved = true;
            sp.populationEligible = false;
            reservedAssigned += 1;
        } else if (motoAssigned < motoTarget && sp.floor === 0) {
            sp.classification = 'motorcycle';
            sp.widthMeters = 1.4;
            sp.lengthMeters = 2.6;
            sp.permittedCategories = ['motorcycle'];
            sp.populationEligible = false;
            motoAssigned += 1;
        } else if (compactShare > 0 && (i % Math.max(2, Math.round(1 / compactShare)) === 0)) {
            sp.classification = 'compact';
            sp.permittedCategories = ['civilian-car'];
        }
    }

    if (parkingSpaces.length === 0) {
        warnings.push({
            code: 'no_parking_spaces',
            severity: 'warning',
            message: 'Current dimensions, ramps, and cores leave zero valid parking spaces.'
        });
    }

    // Strip internal _obb before returning
    const cleanSpaces = parkingSpaces.map(({ _obb, ...rest }) => rest);

    // Exterior Perimeter Walls & Flush Edge Rules
    const wallT = 0.26;
    const perimeterWalls = [];
    const gWallMode = cfg.groundWallCoverage || 'partial_retaining';
    const upperStyle = cfg.upperPerimeterStyle || 'concrete_spandrel';
    const spandrelH = upperStyle === 'full_wall' ? floorH - slabT : upperStyle === 'cable_guardrail' ? 0.22 : 1.05;

    // Ground floor walls
    const gWallH = gWallMode === 'full_enclosed' ? floorH - slabT : gWallMode === 'open_pillars' ? 0.35 : 1.15;
    const buildEdgeWallSegments = (edgeName, floorIdx, yBot, height, openings = []) => {
        const mode = edgeModes[edgeName];
        if (mode === 'open_perimeter' && floorIdx === 0 && gWallMode === 'open_pillars') return;
        const hEff = mode === 'full_wall' ? floorH - slabT : mode === 'partial_wall' ? 1.15 : height;
        const isX = edgeName === 'north' || edgeName === 'south';
        const fixedPos = edgeName === 'north' ? -d * 0.5 + wallT * 0.5 :
            edgeName === 'south' ? d * 0.5 - wallT * 0.5 :
            edgeName === 'west' ? -w * 0.5 + wallT * 0.5 :
            w * 0.5 - wallT * 0.5;
        const spanMin = isX ? -w * 0.5 : -d * 0.5;
        const spanMax = isX ? w * 0.5 : d * 0.5;
        const sortedOpen = openings
            .filter((op) => op.max > op.min)
            .sort((a, b) => a.min - b.min);
        let cursor = spanMin;
        for (const op of sortedOpen) {
            if (op.min > cursor + 0.1) {
                const len = op.min - cursor;
                const mid = (cursor + op.min) * 0.5;
                perimeterWalls.push({
                    floor: floorIdx,
                    edge: edgeName,
                    box: isX ?
                        makeCenteredBox(mid, fixedPos, yBot, len, wallT, hEff) :
                        makeCenteredBox(fixedPos, mid, yBot, wallT, len, hEff)
                });
            }
            // Header above opening if opening height < wall height
            if (op.openTopY && yBot + hEff > op.openTopY + 0.08) {
                const len = op.max - op.min;
                const mid = (op.min + op.max) * 0.5;
                perimeterWalls.push({
                    floor: floorIdx,
                    edge: edgeName,
                    box: isX ?
                        makeCenteredBox(mid, fixedPos, op.openTopY, len, wallT, yBot + hEff - op.openTopY) :
                        makeCenteredBox(fixedPos, mid, op.openTopY, wallT, len, yBot + hEff - op.openTopY)
                });
            }
            cursor = Math.max(cursor, op.max);
        }
        if (spanMax > cursor + 0.1) {
            const len = spanMax - cursor;
            const mid = (cursor + spanMax) * 0.5;
            perimeterWalls.push({
                floor: floorIdx,
                edge: edgeName,
                box: isX ?
                    makeCenteredBox(mid, fixedPos, yBot, len, wallT, hEff) :
                    makeCenteredBox(fixedPos, mid, yBot, wallT, len, hEff)
            });
        }
    };

    for (const fl of floors) {
        const yBot = fl.yTop;
        const isG = fl.isGround;
        const isR = fl.isRoof;
        const h = isG ? gWallH : isR ? (rooftopMode === 'closed' ? 0.75 : 1.1) : spandrelH;

        // Collect per-edge wall openings on this floor
        const openByEdge = { north: [], south: [], east: [], west: [] };
        if (isG) {
            openByEdge.south.push({ min: portalLeftX, max: portalRightX, openTopY: groundTop + entranceClearance });
            for (const rm of attachedRooms.filter((r) => r.kind === 'retail')) {
                openByEdge.south.push({ min: rm.cx - rm.doorWidth * 0.5, max: rm.cx + rm.doorWidth * 0.5, openTopY: groundTop + 2.5 });
            }
        }
        for (const st of stairwells) {
            if (st.isExternal || (isR && st.towerTopY <= fl.yTop + 0.25)) continue;
            if (st.cz + st.depth * 0.5 >= d * 0.5 - 0.3) {
                openByEdge.south.push({ min: st.cx - st.width * 0.5 - 0.04, max: st.cx + st.width * 0.5 + 0.04, openTopY: fl.yTop + floorH });
            }
            if (st.cz - st.depth * 0.5 <= -d * 0.5 + 0.3) {
                openByEdge.north.push({ min: st.cx - st.width * 0.5 - 0.04, max: st.cx + st.width * 0.5 + 0.04, openTopY: fl.yTop + floorH });
            }
        }
        for (const el of elevators) {
            if (isR && el.topY <= fl.yTop + 0.25) continue;
            if (el.cz + el.depth * 0.5 >= d * 0.5 - 0.3) {
                openByEdge.south.push({ min: el.cx - el.width * 0.5 - 0.04, max: el.cx + el.width * 0.5 + 0.04, openTopY: fl.yTop + floorH });
            }
            if (el.cz - el.depth * 0.5 <= -d * 0.5 + 0.3) {
                openByEdge.north.push({ min: el.cx - el.width * 0.5 - 0.04, max: el.cx + el.width * 0.5 + 0.04, openTopY: fl.yTop + floorH });
            }
        }
        if (spiralTower && fl.floor <= maxVehFloor) {
            openByEdge.west.push({
                min: spiralTower.cz - spiralTower.bridgeHalfZ,
                max: spiralTower.cz + spiralTower.bridgeHalfZ,
                openTopY: fl.yTop + (isR ? 2.5 : floorH - slabT)
            });
        }
        for (const conn of connections) {
            if (conn.floor !== fl.floor) continue;
            const halfCW = conn.openingWidthMeters * 0.5;
            const op = {
                min: conn.horizontalOffsetMeters - halfCW,
                max: conn.horizontalOffsetMeters + halfCW,
                openTopY: fl.yTop + conn.openingHeightMeters
            };
            openByEdge[conn.edge] ? .push(op);
            // Seal unmatched connection openings with collision bulkheads
            if (!conn.matched) {
                const isX = conn.edge === 'north';
                const bx = conn.edge === 'east' ? w * 0.5 - wallT * 0.5 : conn.edge === 'west' ? -w * 0.5 + wallT * 0.5 : conn.horizontalOffsetMeters;
                const bz = conn.edge === 'north' ? -d * 0.5 + wallT * 0.5 : conn.horizontalOffsetMeters;
                perimeterWalls.push({
                    floor: fl.floor,
                    edge: conn.edge,
                    isBulkhead: true,
                    box: isX ?
                        makeCenteredBox(bx, bz, fl.yTop, conn.openingWidthMeters, wallT, conn.openingHeightMeters) :
                        makeCenteredBox(bx, bz, fl.yTop, wallT, conn.openingWidthMeters, conn.openingHeightMeters)
                });
            }
        }

        for (const edgeName of['north', 'south', 'east', 'west']) {
            buildEdgeWallSegments(edgeName, fl.floor, yBot, h, openByEdge[edgeName]);
        }
    }

    // Aligned Utility Risers, Lighting, Signage
    const chaseX = roundNum(w * 0.5 - 0.55, 3);
    const chaseZ = roundNum(-d * 0.5 + 0.55, 3);
    const utilities = {
        riserChase: { x: chaseX, z: chaseZ, minY: groundTop, maxY: roofY },
        drainageCorner: { x: roundNum(-w * 0.5 + 0.45, 3), z: roundNum(-d * 0.5 + 0.45, 3), minY: groundTop, maxY: roofY }
    };

    // Aggregate Collision Boxes & Proxy Silhouette Boxes
    const collisionBoxes = [];
    for (const fl of floors) {
        for (const panel of fl.slabPanels) {
            const pyTop = panel.yTop ? ? fl.yTop;
            const pyBot = panel.yBot ? ? fl.yBot;
            collisionBoxes.push(makeMinMaxBox(panel.minX, pyBot, panel.minZ, panel.maxX, pyTop, panel.maxZ));
        }
        for (const bm of fl.beams) {
            collisionBoxes.push(makeMinMaxBox(bm.minX, bm.yBot, bm.minZ, bm.maxX, bm.yTop, bm.maxZ));
        }
        for (const cb of(fl.cutoutBarriers || [])) {
            if (cb.axis === 'x') {
                collisionBoxes.push(makeCenteredBox((cb.minX + cb.maxX) * 0.5, cb.z, cb.y, cb.maxX - cb.minX, 0.22, 0.98));
            } else {
                collisionBoxes.push(makeCenteredBox(cb.x, (cb.minZ + cb.maxZ) * 0.5, cb.y, 0.22, cb.maxZ - cb.minZ, 0.98));
            }
        }
    }
    for (const col of columns) {
        collisionBoxes.push(makeCenteredBox(col.x, col.z, col.minY, col.size, col.size, col.maxY - col.minY));
    }
    for (const rp of ramps) {
        collisionBoxes.push(...rp.collisionBoxes);
    }
    for (const st of stairwells) {
        collisionBoxes.push(...st.collisionBoxes);
    }
    for (const el of elevators) {
        collisionBoxes.push(...el.collisionBoxes);
    }
    for (const rm of attachedRooms) {
        collisionBoxes.push(...rm.collisionBoxes);
    }
    for (const pw of perimeterWalls) {
        collisionBoxes.push(pw.box);
    }
    for (const pb of payBooths) {
        collisionBoxes.push(makeCenteredBox(pb.cx, pb.cz, 0, pb.islandWidth, pb.islandDepth, groundTop + 0.14));
        collisionBoxes.push(makeCenteredBox(pb.cx, pb.cz, groundTop + 0.14, pb.boothWidth, pb.boothDepth, 2.35));
    }
    if (cfg.includeInteriorPayStation !== false && lobbyInfo ? .payStationPos) {
        const [psx, psy, psz] = lobbyInfo.payStationPos;
        collisionBoxes.push(makeCenteredBox(psx, psz, psy, 0.9, 0.6, 1.8));
    }
    for (const rz of rooftopZones) {
        if (rz.fenced) {
            const fh = 1.85;
            collisionBoxes.push(makeCenteredBox(rz.cx, rz.cz - rz.depth * 0.5, rz.y, rz.width, 0.1, fh));
            collisionBoxes.push(makeCenteredBox(rz.cx - rz.width * 0.5, rz.cz, rz.y, 0.1, rz.depth, fh));
            collisionBoxes.push(makeCenteredBox(rz.cx + rz.width * 0.5, rz.cz, rz.y, 0.1, rz.depth, fh));
        }
    }

    // Lightweight LOD proxy silhouette boxes (<= 16 boxes)
    const proxyBoxesMeters = [];
    for (const fl of floors) {
        proxyBoxesMeters.push(makeCenteredBox(0, 0, fl.yBot, w, d, Math.max(0.28, fl.yTop - fl.yBot + (fl.isRoof ? 0.95 : 0.65))));
    }
    if (stairwells[0]) {
        const s = stairwells[0];
        proxyBoxesMeters.push(makeCenteredBox(s.cx, s.cz, 0, s.width, s.depth, s.towerTopY));
    }
    if (elevators[0]) {
        const e = elevators[0];
        proxyBoxesMeters.push(makeCenteredBox(e.cx, e.cz, 0, e.width, e.depth, e.topY));
    }
    if (spiralTower) {
        proxyBoxesMeters.push(makeCenteredBox(spiralTower.cx, spiralTower.cz, 0, spiralTower.outerR * 2, spiralTower.outerR * 2, roofY + 1.2));
    }

    // Optional Gameplay & Encounter Markers
    const gameplayMarkers = cfg.includeGameplayMarkers ? {
        patrolNodes: floors.map((fl, idx) => ({
            id: `patrol_f${fl.floor}_${idx}`,
            floor: fl.floor,
            positionMeters: [0, fl.yTop, roundNum(clampedAisleZ, 3)]
        })),
        encounterSpots: [
            { id: 'enc_entrance', floor: 0, positionMeters: [actualPortalCx, groundTop, roundNum(d * 0.5 - 2.4, 3)] },
            ...(roofPedestrianAccessible ? [{ id: 'enc_rooftop', floor: levels - 1, positionMeters: [0, roofY, 0] }] : [])
        ],
        objectiveAnchors: [
            { id: 'obj_security_panel', floor: 0, positionMeters: [chaseX - 0.5, groundTop, chaseZ + 0.5] }
        ]
    } : null;

    return {
        dimensions: {
            width: w,
            depth: d,
            levels,
            floorHeight: floorH,
            slabThickness: slabT,
            beamDepth: beamD,
            clearUnderBeam: roundNum(clearUnderBeam, 3),
            groundSlabTop: groundTop,
            entranceClearance,
            rampClearance,
            roofY,
            totalHeight: roundNum(Math.max(roofY + 1.2, stairwells[0] ? .towerTopY || 0, elevators[0] ? .topY || 0), 3)
        },
        edgeModes,
        portal: {
            leftX: portalLeftX,
            rightX: portalRightX,
            centerX: actualPortalCx,
            width: actualPortalW,
            clearanceHeight: entranceClearance,
            entranceMode,
            paidAccessMode,
            payBoothLocation: effectiveBoothLoc,
            payBoothLaneCount: activeLaneCount,
            payBooths,
            rideshareZone,
            gateMeta,
            booth: boothCenterX !== null ? { cx: boothCenterX, cz: boothCenterZ } : null
        },
        lobby: lobbyInfo,
        aisle: {
            centerZ: roundNum(clampedAisleZ, 3),
            width: laneW,
            rect: aisleRect
        },
        floors,
        columns,
        ramps,
        spiralTower,
        stairwells,
        elevators,
        attachedRooms,
        perimeterWalls,
        entrances,
        parkingSpaces: cleanSpaces,
        rooftop: {
            mode: rooftopMode,
            y: roofY,
            vehicleAccessible: roofVehicleAccessible,
            pedestrianAccessible: roofPedestrianAccessible,
            aerialPermitHook: rooftopMode === 'flying_vehicle' ? (cfg.aerialPermitHook || 'aerial_parking_permit') : null,
            zones: rooftopZones
        },
        utilities,
        connections,
        gameplayMarkers,
        collision: {
            localBoxesMeters: collisionBoxes
        },
        proxyBoxesMeters: proxyBoxesMeters.slice(0, 16),
        validationWarnings: warnings
    };
}