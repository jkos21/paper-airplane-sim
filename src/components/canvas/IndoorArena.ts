import * as THREE from 'three';

/**
 * Procedurally creates a high-res hardwood court texture with planks,
 * basketball court boundary lines, and 5-meter flight distance markers.
 */
export function createGymFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;

  // 1. Base Maple Hardwood Background
  ctx.fillStyle = '#D4A373';
  ctx.fillRect(0, 0, 2048, 2048);

  // 2. Procedural hardwood planks
  const plankWidth = 16;
  const numPlanks = 2048 / plankWidth;
  const plankTints = ['#C68B59', '#D9A779', '#CE9766', '#DFB187', '#C18451'];

  for (let i = 0; i < numPlanks; i++) {
    const x = i * plankWidth;
    const tint = plankTints[i % plankTints.length];
    ctx.fillStyle = tint;
    ctx.fillRect(x, 0, plankWidth - 1, 2048);

    // Subtle plank seam line
    ctx.fillStyle = 'rgba(80, 45, 20, 0.15)';
    ctx.fillRect(x + plankWidth - 1, 0, 1, 2048);
  }

  // 3. Court Markings: White Lines & Distance Markers
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';

  // Court perimeter margin
  ctx.strokeRect(200, 100, 1648, 1848);

  // Center line and center jump circle
  const centerY = 1000;
  ctx.beginPath();
  ctx.moveTo(200, centerY);
  ctx.lineTo(1848, centerY);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(1024, centerY, 150, 0, Math.PI * 2);
  ctx.stroke();

  // Keys / Free throw lanes on both ends
  ctx.strokeRect(774, 100, 500, 380);
  ctx.strokeRect(774, 1568, 500, 380);

  // 4. Distance Measurement Grid & Numerals every 5 meters
  const startY = 320;
  const stepY = (1880 - startY) / 7;

  ctx.font = 'bold 36px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let m = 0; m <= 35; m += 5) {
    const y = startY + (m / 5) * stepY;

    // Measurement dashed line across court
    ctx.beginPath();
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.lineWidth = 4;
    ctx.moveTo(200, y);
    ctx.lineTo(1848, y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Distance Label on Left and Right sides
    const label = `${m}m`;
    ctx.fillStyle = '#FEF08A';
    ctx.fillText(label, 300, y - 24);
    ctx.fillText(label, 1748, y - 24);

    if (m === 0) {
      ctx.fillStyle = '#22C55E';
      ctx.font = 'bold 40px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      ctx.fillText('◀ LAUNCH LINE ▶', 1024, y - 28);
      ctx.font = 'bold 36px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 8;
  return texture;
}

/**
 * Builds the complete 3D Indoor Gymnasium Arena
 * including hardwood floor, court lines, walls, and ceiling rafters.
 */
export function buildIndoorArena(): THREE.Group {
  const arenaGroup = new THREE.Group();
  arenaGroup.name = 'indoor-arena';

  // 1. Hardwood Court Floor (25m wide x 42m long)
  const floorTexture = createGymFloorTexture();
  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(25, 42),
    new THREE.MeshStandardMaterial({
      map: floorTexture,
      roughness: 0.28,
      metalness: 0.08,
    })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, -15);
  floorMesh.receiveShadow = true;
  arenaGroup.add(floorMesh);

  // Sub-floor dark border
  const subFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(35, 52),
    new THREE.MeshBasicMaterial({ color: 0x1e293b })
  );
  subFloor.rotation.x = -Math.PI / 2;
  subFloor.position.set(0, -0.01, -15);
  arenaGroup.add(subFloor);

  // 2. Gymnasium Walls
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 });

  // Far End Wall (-Z = -36m)
  const farWall = new THREE.Mesh(new THREE.BoxGeometry(25, 12, 0.5), wallMat);
  farWall.position.set(0, 6, -36);
  farWall.receiveShadow = true;
  arenaGroup.add(farWall);

  const farTrim = new THREE.Mesh(new THREE.BoxGeometry(25, 1.2, 0.1), trimMat);
  farTrim.position.set(0, 3.5, -35.7);
  arenaGroup.add(farTrim);

  // Near Throw Wall (+Z = +6m)
  const nearWall = new THREE.Mesh(new THREE.BoxGeometry(25, 12, 0.5), wallMat);
  nearWall.position.set(0, 6, 6);
  arenaGroup.add(nearWall);

  // Left Sidewall (-X = -12.5m)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 12, 42), wallMat);
  leftWall.position.set(-12.5, 6, -15);
  arenaGroup.add(leftWall);

  const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 42), trimMat);
  leftTrim.position.set(-12.2, 3.5, -15);
  arenaGroup.add(leftTrim);

  // Right Sidewall (+X = +12.5m)
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 12, 42), wallMat);
  rightWall.position.set(12.5, 6, -15);
  arenaGroup.add(rightWall);

  const rightTrim = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 42), trimMat);
  rightTrim.position.set(12.2, 3.5, -15);
  arenaGroup.add(rightTrim);

  // 3. Ceiling & Overhead Steel Rafters
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(25, 42),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 12, -15);
  arenaGroup.add(ceiling);

  // Steel Trusses / Rafters & Suspended Gymnasium Lights
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.3 });
  const lightHousingMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.3 });

  for (const zVal of [-30, -20, -10, 0]) {
    const trussGroup = new THREE.Group();
    trussGroup.position.set(0, 11.5, zVal);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(25, 0.4, 0.4), trussMat);
    trussGroup.add(beam);

    const lightL = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 0.35, 16), lightHousingMat);
    lightL.position.set(-6, -0.5, 0);
    trussGroup.add(lightL);

    const lightR = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 0.35, 16), lightHousingMat);
    lightR.position.set(6, -0.5, 0);
    trussGroup.add(lightR);

    arenaGroup.add(trussGroup);
  }

  return arenaGroup;
}
