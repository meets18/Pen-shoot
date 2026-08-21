import * as THREE from 'three';
import { Team } from '../types';
import { 
  GOAL_WIDTH, 
  GOAL_HEIGHT, 
  PENALTY_SPOT_Z, 
  GOAL_DEPTH, 
  PhysicsSimulationResult,
  TrajectoryPoint
} from './physics';

export class PenaltySceneManager {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private animationFrameId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;

  // 3D Objects
  private ballMesh!: THREE.Mesh;
  private ballShadow!: THREE.Mesh;
  private goalGroup!: THREE.Group;
  private netMesh!: THREE.Mesh;
  private netInitialPositions: Float32Array | null = null;
  private netSpringVelocity: Float32Array | null = null;

  private goalkeeperGroup!: THREE.Group;
  private gkTorso!: THREE.Mesh;
  private gkHead!: THREE.Mesh;
  private gkLeftArm!: THREE.Group;
  private gkRightArm!: THREE.Group;
  private gkLeftLeg!: THREE.Group;
  private gkRightLeg!: THREE.Group;
  private gkGloves: THREE.Mesh[] = [];

  private kickerGroup!: THREE.Group;
  private kickerLeg!: THREE.Group;

  private crowdFlashes: THREE.PointLight[] = [];

  // Animation & Gameplay State
  private isAnimatingShot: boolean = false;
  private currentTrajectory: TrajectoryPoint[] = [];
  private shotStartTime: number = 0;
  private flightDuration: number = 0;
  private currentResult: PhysicsSimulationResult | null = null;
  private onShotCompleteCallback: ((result: PhysicsSimulationResult) => void) | null = null;

  private cameraBasePos = new THREE.Vector3(0, 1.7, 14.5);
  private cameraTargetPos = new THREE.Vector3(0, 1.2, 0);
  private cameraShakeIntensity: number = 0;

  private gkIdleTime: number = 0;
  private gkDiveState = {
    isDiving: false,
    startTime: 0,
    duration: 0.45,
    startX: 0,
    startY: 0,
    startZ: 0.2,
    targetX: 0,
    targetY: 1.1,
    targetZ: 0.2,
    targetRotZ: 0,
    diveType: 'STAY_CENTER'
  };

  private kickerRunup = {
    isActive: false,
    startTime: 0,
    duration: 0.45
  };

  private ballVelocity = new THREE.Vector3();
  private ballSpin = new THREE.Vector3();
  private isRebounding = false;

  constructor(container: HTMLElement) {
    this.container = container;

    // 1. Create Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0f1d);
    this.scene.fog = new THREE.FogExp2(0x0a0f1d, 0.015);

    const aspect = container.clientWidth / (container.clientHeight || 1);
    this.camera = new THREE.PerspectiveCamera(48, aspect, 0.1, 150);
    this.camera.position.copy(this.cameraBasePos);
    this.camera.lookAt(this.cameraTargetPos);

    // 2. WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    // 3. Build Stadium & Environment
    this.setupLighting();
    this.createPitch();
    this.createStadiumStands();
    this.createGoal();
    this.createBall();
    this.createGoalkeeper();
    this.createKicker();

    // 4. Listeners & Render Loop
    this.handleResize = this.handleResize.bind(this);
    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(container);

    this.animate = this.animate.bind(this);
    this.animate(0);
  }

  // --- LIGHTING & STADIUM ATMOSPHERE ---
  private setupLighting() {
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.55);
    this.scene.add(ambientLight);

    // Hemisphere light for ground vs sky warmth
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x14532d, 0.4);
    this.scene.add(hemiLight);

    // Main 4 stadium floodlights
    const lightPositions = [
      { x: -16, y: 18, z: 12 },
      { x: 16, y: 18, z: 12 },
      { x: -14, y: 16, z: -8 },
      { x: 14, y: 16, z: -8 },
    ];

    lightPositions.forEach((pos, idx) => {
      const spot = new THREE.SpotLight(0xffffff, idx < 2 ? 1.8 : 1.2);
      spot.position.set(pos.x, pos.y, pos.z);
      spot.target.position.set(0, 1, 4);
      spot.angle = Math.PI / 4;
      spot.penumbra = 0.5;
      spot.castShadow = (idx === 0 || idx === 1);
      if (spot.castShadow) {
        spot.shadow.mapSize.width = 1024;
        spot.shadow.mapSize.height = 1024;
        spot.shadow.camera.near = 5;
        spot.shadow.camera.far = 40;
        spot.shadow.bias = -0.001;
      }
      this.scene.add(spot);
      this.scene.add(spot.target);

      // Visual light beam tower
      const mastGeo = new THREE.CylinderGeometry(0.2, 0.35, pos.y, 8);
      const mastMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
      const mast = new THREE.Mesh(mastGeo, mastMat);
      mast.position.set(pos.x, pos.y / 2, pos.z);
      this.scene.add(mast);

      // Light head array
      const headGeo = new THREE.BoxGeometry(2, 1, 0.8);
      const headMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.set(pos.x, pos.y, pos.z);
      head.lookAt(0, 1, 4);
      this.scene.add(head);
    });

    // Camera flash lights in the crowd
    for (let i = 0; i < 4; i++) {
      const flash = new THREE.PointLight(0xffffff, 0, 25);
      flash.position.set((Math.random() - 0.5) * 30, 4 + Math.random() * 8, -12 - Math.random() * 8);
      this.scene.add(flash);
      this.crowdFlashes.push(flash);
    }
  }

  // --- PITCH / LAWN ---
  private createPitch() {
    const pitchWidth = 50;
    const pitchLength = 60;

    // Pitch Plane with custom canvas striped grass
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Draw grass stripes
    const stripes = 12;
    const stripeHeight = canvas.height / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#166534';
      ctx.fillRect(0, i * stripeHeight, canvas.width, stripeHeight);
    }

    // Add turf texture noise
    for (let i = 0; i < 15000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
    }

    const grassTex = new THREE.CanvasTexture(canvas);
    grassTex.wrapS = THREE.RepeatWrapping;
    grassTex.wrapT = THREE.RepeatWrapping;
    grassTex.repeat.set(8, 12);

    const pitchGeo = new THREE.PlaneGeometry(pitchWidth, pitchLength);
    const pitchMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.85,
      metalness: 0.1
    });

    const pitch = new THREE.Mesh(pitchGeo, pitchMat);
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.set(0, 0, 5);
    pitch.receiveShadow = true;
    this.scene.add(pitch);

    // Football pitch markings
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });

    // Goal line
    const goalLineGeo = new THREE.PlaneGeometry(GOAL_WIDTH + 6, 0.12);
    const goalLine = new THREE.Mesh(goalLineGeo, lineMat);
    goalLine.rotation.x = -Math.PI / 2;
    goalLine.position.set(0, 0.01, 0);
    this.scene.add(goalLine);

    // Penalty box lines
    const boxWidth = 16.5 * 2;
    const boxDepth = 16.5;
    
    // Front penalty box line
    const boxFront = new THREE.Mesh(new THREE.PlaneGeometry(boxWidth, 0.12), lineMat);
    boxFront.rotation.x = -Math.PI / 2;
    boxFront.position.set(0, 0.01, boxDepth);
    this.scene.add(boxFront);

    // Left & right penalty box sides
    const boxLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.12, boxDepth), lineMat);
    boxLeft.rotation.x = -Math.PI / 2;
    boxLeft.position.set(-boxWidth / 2, 0.01, boxDepth / 2);
    this.scene.add(boxLeft);

    const boxRight = new THREE.Mesh(new THREE.PlaneGeometry(0.12, boxDepth), lineMat);
    boxRight.rotation.x = -Math.PI / 2;
    boxRight.position.set(boxWidth / 2, 0.01, boxDepth / 2);
    this.scene.add(boxRight);

    // Penalty Spot
    const spotGeo = new THREE.CircleGeometry(0.15, 24);
    const spot = new THREE.Mesh(spotGeo, lineMat);
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(0, 0.012, PENALTY_SPOT_Z);
    this.scene.add(spot);

    // Penalty arc circle segment
    const arcGeo = new THREE.RingGeometry(3.0, 3.12, 32, 1, 0, Math.PI);
    const arc = new THREE.Mesh(arcGeo, lineMat);
    arc.rotation.x = -Math.PI / 2;
    arc.rotation.z = Math.PI / 2;
    arc.position.set(0, 0.011, PENALTY_SPOT_Z);
    this.scene.add(arc);
  }

  // --- STADIUM STANDS & CROWD ---
  private createStadiumStands() {
    const standGroup = new THREE.Group();

    // Behind Goal Grandstand
    const standGeo = new THREE.BoxGeometry(45, 15, 12);
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
    const backStand = new THREE.Mesh(standGeo, standMat);
    backStand.position.set(0, 6, -14);
    standGroup.add(backStand);

    // Crowd spectator dots/particles texture
    const crowdCanvas = document.createElement('canvas');
    crowdCanvas.width = 512;
    crowdCanvas.height = 256;
    const cctx = crowdCanvas.getContext('2d')!;
    cctx.fillStyle = '#0f172a';
    cctx.fillRect(0, 0, crowdCanvas.width, crowdCanvas.height);

    const spectatorColors = ['#ef4444', '#3b82f6', '#eab308', '#ffffff', '#10b981', '#a855f7', '#f97316'];
    for (let i = 0; i < 2800; i++) {
      const color = spectatorColors[Math.floor(Math.random() * spectatorColors.length)];
      cctx.fillStyle = color;
      const x = Math.random() * crowdCanvas.width;
      const y = Math.random() * crowdCanvas.height;
      cctx.beginPath();
      cctx.arc(x, y, 2.2 + Math.random() * 1.5, 0, Math.PI * 2);
      cctx.fill();
    }

    const crowdTex = new THREE.CanvasTexture(crowdCanvas);
    crowdTex.wrapS = THREE.RepeatWrapping;
    crowdTex.repeat.set(4, 2);

    const crowdPlaneGeo = new THREE.PlaneGeometry(44, 12);
    const crowdPlaneMat = new THREE.MeshBasicMaterial({ map: crowdTex });
    const crowdPlane = new THREE.Mesh(crowdPlaneGeo, crowdPlaneMat);
    crowdPlane.position.set(0, 6.5, -8);
    standGroup.add(crowdPlane);

    // LED Advertising Boards around goal
    const adCanvas = document.createElement('canvas');
    adCanvas.width = 1024;
    adCanvas.height = 128;
    const actx = adCanvas.getContext('2d')!;
    actx.fillStyle = '#09090b';
    actx.fillRect(0, 0, adCanvas.width, adCanvas.height);
    actx.font = 'bold 36px sans-serif';
    actx.fillStyle = '#38bdf8';
    actx.fillText('⚽ WORLD CHAMPIONSHIP 2026', 40, 75);
    actx.fillStyle = '#eab308';
    actx.fillText('PENALTY SHOOTOUT ARENA', 620, 75);

    const adTex = new THREE.CanvasTexture(adCanvas);
    const adGeo = new THREE.BoxGeometry(28, 1.0, 0.4);
    const adMat = new THREE.MeshStandardMaterial({ map: adTex, emissive: 0x1e293b, emissiveIntensity: 0.4 });
    const adBoard = new THREE.Mesh(adGeo, adMat);
    adBoard.position.set(0, 0.5, -4.5);
    standGroup.add(adBoard);

    this.scene.add(standGroup);
  }

  // --- 3D GOAL & DYNAMIC SPRING NET ---
  private createGoal() {
    this.goalGroup = new THREE.Group();

    const postRadius = 0.08;
    const postMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.2,
      metalness: 0.7
    });

    const halfW = GOAL_WIDTH / 2;

    // Left Post
    const leftPostGeo = new THREE.CylinderGeometry(postRadius, postRadius, GOAL_HEIGHT, 18);
    const leftPost = new THREE.Mesh(leftPostGeo, postMat);
    leftPost.position.set(-halfW, GOAL_HEIGHT / 2, 0);
    leftPost.castShadow = true;
    this.goalGroup.add(leftPost);

    // Right Post
    const rightPostGeo = new THREE.CylinderGeometry(postRadius, postRadius, GOAL_HEIGHT, 18);
    const rightPost = new THREE.Mesh(rightPostGeo, postMat);
    rightPost.position.set(halfW, GOAL_HEIGHT / 2, 0);
    rightPost.castShadow = true;
    this.goalGroup.add(rightPost);

    // Crossbar
    const barGeo = new THREE.CylinderGeometry(postRadius, postRadius, GOAL_WIDTH + postRadius * 2, 18);
    const crossbar = new THREE.Mesh(barGeo, postMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, GOAL_HEIGHT, 0);
    crossbar.castShadow = true;
    this.goalGroup.add(crossbar);

    // Support framework back bars
    const backSupportMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 });
    
    // Top-left support
    const tlSupport = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, GOAL_DEPTH, 12), backSupportMat);
    tlSupport.rotation.x = Math.PI / 2;
    tlSupport.position.set(-halfW, GOAL_HEIGHT, -GOAL_DEPTH / 2);
    this.goalGroup.add(tlSupport);

    // Top-right support
    const trSupport = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, GOAL_DEPTH, 12), backSupportMat);
    trSupport.rotation.x = Math.PI / 2;
    trSupport.position.set(halfW, GOAL_HEIGHT, -GOAL_DEPTH / 2);
    this.goalGroup.add(trSupport);

    // Back top cross-wire
    const backTopBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, GOAL_WIDTH, 12), backSupportMat);
    backTopBar.rotation.z = Math.PI / 2;
    backTopBar.position.set(0, GOAL_HEIGHT, -GOAL_DEPTH);
    this.goalGroup.add(backTopBar);

    // Goal Net Grid (Back Wall & Top Roof & Sides)
    // Create high-res grid for back net deformation physics
    const netCols = 32;
    const netRows = 16;
    const netGeo = new THREE.PlaneGeometry(GOAL_WIDTH, GOAL_HEIGHT, netCols, netRows);
    
    const netCanvas = document.createElement('canvas');
    netCanvas.width = 64;
    netCanvas.height = 64;
    const nctx = netCanvas.getContext('2d')!;
    nctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    nctx.lineWidth = 3;
    nctx.strokeRect(0, 0, 64, 64);

    const netTex = new THREE.CanvasTexture(netCanvas);
    netTex.wrapS = THREE.RepeatWrapping;
    netTex.wrapT = THREE.RepeatWrapping;
    netTex.repeat.set(netCols, netRows);

    const netMat = new THREE.MeshStandardMaterial({
      map: netTex,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      roughness: 0.9,
      metalness: 0.0
    });

    this.netMesh = new THREE.Mesh(netGeo, netMat);
    this.netMesh.position.set(0, GOAL_HEIGHT / 2, -GOAL_DEPTH);
    this.goalGroup.add(this.netMesh);

    // Save initial net vertices for spring simulation
    const posAttr = netGeo.attributes.position;
    this.netInitialPositions = new Float32Array(posAttr.array.length);
    this.netInitialPositions.set(posAttr.array);
    this.netSpringVelocity = new Float32Array(posAttr.array.length);

    // Net Roof
    const roofGeo = new THREE.PlaneGeometry(GOAL_WIDTH, GOAL_DEPTH, 16, 8);
    const roofMesh = new THREE.Mesh(roofGeo, netMat);
    roofMesh.rotation.x = Math.PI / 2;
    roofMesh.position.set(0, GOAL_HEIGHT, -GOAL_DEPTH / 2);
    this.goalGroup.add(roofMesh);

    // Net Left Side
    const leftSideGeo = new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HEIGHT, 8, 8);
    const leftSide = new THREE.Mesh(leftSideGeo, netMat);
    leftSide.rotation.y = Math.PI / 2;
    leftSide.position.set(-halfW, GOAL_HEIGHT / 2, -GOAL_DEPTH / 2);
    this.goalGroup.add(leftSide);

    // Net Right Side
    const rightSideGeo = new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HEIGHT, 8, 8);
    const rightSide = new THREE.Mesh(rightSideGeo, netMat);
    rightSide.rotation.y = -Math.PI / 2;
    rightSide.position.set(halfW, GOAL_HEIGHT / 2, -GOAL_DEPTH / 2);
    this.goalGroup.add(rightSide);

    this.scene.add(this.goalGroup);
  }

  // --- 3D SOCCER BALL WITH REAL SEAMS ---
  private createBall() {
    const ballRadius = 0.22;
    const ballGeo = new THREE.SphereGeometry(ballRadius, 32, 32);

    // Procedural 32-panel soccer ball texture
    const bCanvas = document.createElement('canvas');
    bCanvas.width = 512;
    bCanvas.height = 256;
    const bctx = bCanvas.getContext('2d')!;
    
    bctx.fillStyle = '#ffffff';
    bctx.fillRect(0, 0, 512, 256);

    // Classic black pentagons
    bctx.fillStyle = '#171717';
    const pentagonCoords = [
      [128, 64], [384, 64], [256, 128], [128, 192], [384, 192],
      [0, 128], [512, 128]
    ];

    const drawPentagon = (cx: number, cy: number, r: number) => {
      bctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const px = cx + r * Math.cos(a);
        const py = cy + r * Math.sin(a);
        if (i === 0) bctx.moveTo(px, py);
        else bctx.lineTo(px, py);
      }
      bctx.closePath();
      bctx.fill();
      bctx.strokeStyle = '#000000';
      bctx.lineWidth = 3;
      bctx.stroke();
    };

    pentagonCoords.forEach(([x, y]) => drawPentagon(x, y, 28));

    // Panel seams
    bctx.strokeStyle = '#9ca3af';
    bctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      bctx.beginPath();
      bctx.arc(Math.random() * 512, Math.random() * 256, 45, 0, Math.PI * 2);
      bctx.stroke();
    }

    const ballTex = new THREE.CanvasTexture(bCanvas);
    const ballMat = new THREE.MeshStandardMaterial({
      map: ballTex,
      roughness: 0.35,
      metalness: 0.05
    });

    this.ballMesh = new THREE.Mesh(ballGeo, ballMat);
    this.ballMesh.castShadow = true;
    this.ballMesh.position.set(0, ballRadius, PENALTY_SPOT_Z);
    this.scene.add(this.ballMesh);

    // Ball contact shadow decal
    const shadowGeo = new THREE.CircleGeometry(ballRadius * 1.1, 16);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.55
    });
    this.ballShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.set(0, 0.014, PENALTY_SPOT_Z);
    this.scene.add(this.ballShadow);
  }

  // --- STYLIZED ARTICULATED 3D GOALKEEPER ---
  private createGoalkeeper() {
    this.goalkeeperGroup = new THREE.Group();
    this.goalkeeperGroup.position.set(0, 0, 0.2);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe0a96d, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 });
    const jerseyMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.5 }); // GK Emerald
    const shortsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.1 }); // Bright Gold Gloves
    const sockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const cleatMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 });

    // Torso / Jersey
    const torsoGeo = new THREE.BoxGeometry(0.65, 0.75, 0.35);
    this.gkTorso = new THREE.Mesh(torsoGeo, jerseyMat);
    this.gkTorso.position.set(0, 1.25, 0);
    this.gkTorso.castShadow = true;
    this.goalkeeperGroup.add(this.gkTorso);

    // Shorts / Hips
    const hipsGeo = new THREE.BoxGeometry(0.6, 0.3, 0.32);
    const hips = new THREE.Mesh(hipsGeo, shortsMat);
    hips.position.set(0, 0.82, 0);
    this.goalkeeperGroup.add(hips);

    // Head
    const headGeo = new THREE.SphereGeometry(0.18, 16, 16);
    this.gkHead = new THREE.Mesh(headGeo, skinMat);
    this.gkHead.position.set(0, 1.78, 0);
    this.goalkeeperGroup.add(this.gkHead);

    // Hair cap
    const hairGeo = new THREE.SphereGeometry(0.19, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.set(0, 1.82, 0);
    this.goalkeeperGroup.add(hair);

    // Left Arm
    this.gkLeftArm = new THREE.Group();
    this.gkLeftArm.position.set(-0.42, 1.55, 0);
    const lUpperGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.4, 8);
    const lUpper = new THREE.Mesh(lUpperGeo, jerseyMat);
    lUpper.position.set(0, -0.2, 0);
    this.gkLeftArm.add(lUpper);

    const lForeGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.38, 8);
    const lFore = new THREE.Mesh(lForeGeo, skinMat);
    lFore.position.set(0, -0.5, 0);
    this.gkLeftArm.add(lFore);

    const lGloveGeo = new THREE.BoxGeometry(0.16, 0.22, 0.12);
    const lGlove = new THREE.Mesh(lGloveGeo, gloveMat);
    lGlove.position.set(0, -0.75, 0);
    this.gkLeftArm.add(lGlove);
    this.gkGloves.push(lGlove);
    this.goalkeeperGroup.add(this.gkLeftArm);

    // Right Arm
    this.gkRightArm = new THREE.Group();
    this.gkRightArm.position.set(0.42, 1.55, 0);
    const rUpperGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.4, 8);
    const rUpper = new THREE.Mesh(rUpperGeo, jerseyMat);
    rUpper.position.set(0, -0.2, 0);
    this.gkRightArm.add(rUpper);

    const rForeGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.38, 8);
    const rFore = new THREE.Mesh(rForeGeo, skinMat);
    rFore.position.set(0, -0.5, 0);
    this.gkRightArm.add(rFore);

    const rGloveGeo = new THREE.BoxGeometry(0.16, 0.22, 0.12);
    const rGlove = new THREE.Mesh(rGloveGeo, gloveMat);
    rGlove.position.set(0, -0.75, 0);
    this.gkRightArm.add(rGlove);
    this.gkGloves.push(rGlove);
    this.goalkeeperGroup.add(this.gkRightArm);

    // Left Leg
    this.gkLeftLeg = new THREE.Group();
    this.gkLeftLeg.position.set(-0.2, 0.7, 0);
    const lThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.35, 8), shortsMat);
    lThigh.position.set(0, -0.17, 0);
    this.gkLeftLeg.add(lThigh);
    const lShin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.38, 8), sockMat);
    lShin.position.set(0, -0.5, 0);
    this.gkLeftLeg.add(lShin);
    const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), cleatMat);
    lShoe.position.set(0, -0.72, 0.05);
    this.gkLeftLeg.add(lShoe);
    this.goalkeeperGroup.add(this.gkLeftLeg);

    // Right Leg
    this.gkRightLeg = new THREE.Group();
    this.gkRightLeg.position.set(0.2, 0.7, 0);
    const rThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.35, 8), shortsMat);
    rThigh.position.set(0, -0.17, 0);
    this.gkRightLeg.add(rThigh);
    const rShin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.38, 8), sockMat);
    rShin.position.set(0, -0.5, 0);
    this.gkRightLeg.add(rShin);
    const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), cleatMat);
    rShoe.position.set(0, -0.72, 0.05);
    this.gkRightLeg.add(rShoe);
    this.goalkeeperGroup.add(this.gkRightLeg);

    this.scene.add(this.goalkeeperGroup);
  }

  // --- STYLIZED 3D KICKER MODEL ---
  private createKicker() {
    this.kickerGroup = new THREE.Group();
    this.kickerGroup.position.set(0.6, 0, 12.4);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd49b6a, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.8 });
    const jerseyMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    const cleatMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 0.3), jerseyMat);
    torso.position.set(0, 1.2, 0);
    torso.castShadow = true;
    this.kickerGroup.add(torso);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), skinMat);
    head.position.set(0, 1.7, 0);
    this.kickerGroup.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2), hairMat);
    hair.position.set(0, 1.74, 0);
    this.kickerGroup.add(hair);

    // Kicking Right Leg
    this.kickerLeg = new THREE.Group();
    this.kickerLeg.position.set(0.18, 0.75, 0);
    const legThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.35, 8), shortsMat);
    legThigh.position.set(0, -0.17, 0);
    this.kickerLeg.add(legThigh);
    const legShin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.35, 8), skinMat);
    legShin.position.set(0, -0.48, 0);
    this.kickerLeg.add(legShin);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), cleatMat);
    shoe.position.set(0, -0.68, 0.05);
    this.kickerLeg.add(shoe);
    this.kickerGroup.add(this.kickerLeg);

    // Left Plant Leg
    const plantLeg = new THREE.Group();
    plantLeg.position.set(-0.18, 0.75, 0);
    const pThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.35, 8), shortsMat);
    pThigh.position.set(0, -0.17, 0);
    plantLeg.add(pThigh);
    const pShin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.35, 8), skinMat);
    pShin.position.set(0, -0.48, 0);
    plantLeg.add(pShin);
    const pShoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), cleatMat);
    pShoe.position.set(0, -0.68, 0.05);
    plantLeg.add(pShoe);
    this.kickerGroup.add(plantLeg);

    this.scene.add(this.kickerGroup);
  }

  // --- UPDATE TEAM COLORS ---
  public updateTeamVisuals(kickerTeam: Team, gkTeam: Team) {
    if (this.gkTorso && (this.gkTorso.material as THREE.MeshStandardMaterial)) {
      (this.gkTorso.material as THREE.MeshStandardMaterial).color.set(gkTeam.gkColor || '#10b981');
    }
    if (this.kickerGroup) {
      this.kickerGroup.traverse((child) => {
        if (child instanceof THREE.Mesh && child.geometry instanceof THREE.BoxGeometry && child.position.y === 1.2) {
          (child.material as THREE.MeshStandardMaterial).color.set(kickerTeam.primaryColor);
        }
      });
    }
  }

  // --- START SHOT SIMULATION & ANIMATION ---
  public executeShot(
    result: PhysicsSimulationResult,
    onComplete: (result: PhysicsSimulationResult) => void
  ) {
    this.currentResult = result;
    this.currentTrajectory = result.trajectory;
    this.flightDuration = result.flightDuration;
    this.onShotCompleteCallback = onComplete;
    this.isAnimatingShot = false;
    this.isRebounding = false;

    // Trigger Kicker runup animation
    this.kickerRunup.isActive = true;
    this.kickerRunup.startTime = performance.now();
    this.kickerRunup.duration = 0.32;

    // Goalkeeper reaction setup
    const gkDec = result.goalkeeperDecision;
    this.gkDiveState = {
      isDiving: true,
      startTime: performance.now() + (gkDec.reactionDelay + 0.15) * 1000,
      duration: gkDec.diveDuration,
      startX: 0,
      startY: 0,
      startZ: 0.2,
      targetX: gkDec.targetX,
      targetY: gkDec.targetY,
      targetZ: 0.2,
      targetRotZ: gkDec.diveType.includes('LEFT') ? Math.PI / 3.5 : (gkDec.diveType.includes('RIGHT') ? -Math.PI / 3.5 : 0),
      diveType: gkDec.diveType
    };

    // Release ball after kicker runup finishes
    setTimeout(() => {
      this.isAnimatingShot = true;
      this.shotStartTime = performance.now();
    }, 300);
  }

  // Reset ball and goalkeeper to penalty starting spot
  public resetToPenaltySpot(isOpponentKicking: boolean = false) {
    this.isAnimatingShot = false;
    this.isRebounding = false;
    this.currentResult = null;
    this.currentTrajectory = [];
    
    // Reset ball position
    this.ballMesh.position.set(0, 0.22, PENALTY_SPOT_Z);
    this.ballMesh.rotation.set(0, 0, 0);
    this.ballShadow.position.set(0, 0.014, PENALTY_SPOT_Z);
    this.ballShadow.scale.set(1, 1, 1);

    // Reset Goalkeeper
    this.goalkeeperGroup.position.set(0, 0, 0.2);
    this.goalkeeperGroup.rotation.set(0, 0, 0);
    this.gkLeftArm.rotation.set(0, 0, 0.3);
    this.gkRightArm.rotation.set(0, 0, -0.3);
    this.gkLeftLeg.rotation.set(0, 0, 0);
    this.gkRightLeg.rotation.set(0, 0, 0);
    this.gkDiveState.isDiving = false;

    // Reset Kicker
    if (isOpponentKicking) {
      // Opponent kicker camera: behind the penalty taker looking at goal
      this.kickerGroup.position.set(0.6, 0, 12.4);
      this.kickerGroup.visible = true;
      this.cameraBasePos.set(0, 1.7, 14.5);
    } else {
      this.kickerGroup.position.set(0.6, 0, 12.4);
      this.kickerGroup.visible = true;
      this.cameraBasePos.set(0, 1.7, 14.5);
    }
    this.camera.position.copy(this.cameraBasePos);
    this.camera.lookAt(this.cameraTargetPos);
  }

  // Trigger camera shake effect
  public triggerCameraShake(intensity: number = 0.3) {
    this.cameraShakeIntensity = intensity;
  }

  // --- RENDER & ANIMATION LOOP ---
  private animate(timestamp: number) {
    this.animationFrameId = requestAnimationFrame(this.animate);
    const now = performance.now();

    // 1. Crowd Flash Randomizer
    if (Math.random() < 0.04) {
      const flash = this.crowdFlashes[Math.floor(Math.random() * this.crowdFlashes.length)];
      if (flash) {
        flash.intensity = 15;
        setTimeout(() => { flash.intensity = 0; }, 80);
      }
    }

    // 2. Goalkeeper Idle or Dive Animation
    if (this.gkDiveState.isDiving) {
      if (now >= this.gkDiveState.startTime) {
        const diveProgress = Math.min(1.0, (now - this.gkDiveState.startTime) / (this.gkDiveState.duration * 1000));
        // Ease out quad dive
        const ease = 1 - Math.pow(1 - diveProgress, 2);

        this.goalkeeperGroup.position.x = THREE.MathUtils.lerp(this.gkDiveState.startX, this.gkDiveState.targetX, ease);
        this.goalkeeperGroup.position.y = THREE.MathUtils.lerp(this.gkDiveState.startY, this.gkDiveState.targetY - 1.1, ease);
        this.goalkeeperGroup.rotation.z = THREE.MathUtils.lerp(0, this.gkDiveState.targetRotZ, ease);

        // Dynamic arm reaching
        if (this.gkDiveState.diveType.includes('LEFT')) {
          this.gkLeftArm.rotation.z = THREE.MathUtils.lerp(0.3, Math.PI / 1.6, ease);
          this.gkRightArm.rotation.z = THREE.MathUtils.lerp(-0.3, Math.PI / 2.2, ease);
        } else if (this.gkDiveState.diveType.includes('RIGHT')) {
          this.gkRightArm.rotation.z = THREE.MathUtils.lerp(-0.3, -Math.PI / 1.6, ease);
          this.gkLeftArm.rotation.z = THREE.MathUtils.lerp(0.3, -Math.PI / 2.2, ease);
        } else if (this.gkDiveState.diveType.includes('JUMP')) {
          this.gkLeftArm.rotation.z = THREE.MathUtils.lerp(0.3, Math.PI / 1.2, ease);
          this.gkRightArm.rotation.z = THREE.MathUtils.lerp(-0.3, -Math.PI / 1.2, ease);
        }
      }
    } else {
      // Idle rhythmic weight shift & bouncing
      this.gkIdleTime += 0.04;
      const sway = Math.sin(this.gkIdleTime * 2.5) * 0.12;
      const bounce = Math.abs(Math.sin(this.gkIdleTime * 3.5)) * 0.05;
      this.goalkeeperGroup.position.x = sway;
      this.goalkeeperGroup.position.y = bounce;
      this.gkLeftArm.rotation.z = 0.3 + Math.sin(this.gkIdleTime * 2.5) * 0.08;
      this.gkRightArm.rotation.z = -0.3 - Math.sin(this.gkIdleTime * 2.5) * 0.08;
    }

    // 3. Kicker Runup Animation
    if (this.kickerRunup.isActive) {
      const elapsed = (now - this.kickerRunup.startTime) / (this.kickerRunup.duration * 1000);
      if (elapsed <= 1.0) {
        // Step forward and swing leg
        this.kickerGroup.position.z = THREE.MathUtils.lerp(12.4, 11.4, elapsed);
        this.kickerGroup.position.x = THREE.MathUtils.lerp(0.6, 0.3, elapsed);
        if (elapsed < 0.6) {
          // Backswing
          this.kickerLeg.rotation.x = THREE.MathUtils.lerp(0, -Math.PI / 3, elapsed / 0.6);
        } else {
          // Follow-through strike
          this.kickerLeg.rotation.x = THREE.MathUtils.lerp(-Math.PI / 3, Math.PI / 2.5, (elapsed - 0.6) / 0.4);
        }
      } else {
        this.kickerRunup.isActive = false;
      }
    }

    // 4. Ball In-Flight Trajectory
    if (this.isAnimatingShot && this.currentTrajectory.length > 0) {
      const elapsedSec = (now - this.shotStartTime) / 1000;
      const progress = Math.min(1.0, elapsedSec / this.flightDuration);

      // Interpolate along precalculated physics trajectory
      const targetIndex = progress * (this.currentTrajectory.length - 1);
      const lowIndex = Math.floor(targetIndex);
      const highIndex = Math.min(this.currentTrajectory.length - 1, Math.ceil(targetIndex));
      const frac = targetIndex - lowIndex;

      const p0 = this.currentTrajectory[lowIndex];
      const p1 = this.currentTrajectory[highIndex];

      if (p0 && p1) {
        this.ballMesh.position.x = THREE.MathUtils.lerp(p0.x, p1.x, frac);
        this.ballMesh.position.y = Math.max(0.22, THREE.MathUtils.lerp(p0.y, p1.y, frac));
        this.ballMesh.position.z = THREE.MathUtils.lerp(p0.z, p1.z, frac);

        // Spin rotation
        this.ballMesh.rotation.x += 0.25;
        this.ballMesh.rotation.y += 0.15;

        // Update contact shadow underneath
        this.ballShadow.position.x = this.ballMesh.position.x;
        this.ballShadow.position.z = this.ballMesh.position.z;
        const heightFactor = Math.max(0.1, 1 - this.ballMesh.position.y / 3.0);
        this.ballShadow.scale.set(heightFactor, heightFactor, 1);
      }

      // Dynamic Camera follow
      this.camera.position.x = this.cameraBasePos.x + this.ballMesh.position.x * 0.15;
      this.camera.position.y = this.cameraBasePos.y + (this.ballMesh.position.y - 0.22) * 0.1;
      this.camera.lookAt(this.ballMesh.position.x * 0.4, 1.2, 0);

      // Check arrival at goal plane
      if (progress >= 1.0) {
        this.isAnimatingShot = false;
        this.handleBallArrivalAtGoal();
      }
    }

    // 5. Rebound / Net Bulge Simulation
    if (this.isRebounding) {
      const dt = 0.016;
      this.ballMesh.position.addScaledVector(this.ballVelocity, dt);
      this.ballVelocity.y -= 9.8 * dt; // Gravity
      
      // Ground bounce
      if (this.ballMesh.position.y <= 0.22) {
        this.ballMesh.position.y = 0.22;
        this.ballVelocity.y = -this.ballVelocity.y * 0.55;
        this.ballVelocity.x *= 0.8;
        this.ballVelocity.z *= 0.8;
      }
      this.ballMesh.rotation.x += this.ballVelocity.z * 0.05;
      this.ballShadow.position.x = this.ballMesh.position.x;
      this.ballShadow.position.z = this.ballMesh.position.z;
    }

    // Dynamic Net Spring Simulation
    this.updateNetPhysics();

    // 6. Camera Shake Decay
    if (this.cameraShakeIntensity > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShakeIntensity;
      this.cameraShakeIntensity *= 0.88;
    }

    this.renderer.render(this.scene, this.camera);
  }

  // --- HANDLE ARRIVAL AT GOAL ---
  private handleBallArrivalAtGoal() {
    if (!this.currentResult) return;

    const outcome = this.currentResult.outcome;

    if (outcome === 'goal') {
      // Ball enters net: cause net bulge deformation
      this.deformNetAt(this.ballMesh.position.x, this.ballMesh.position.y);
      this.triggerCameraShake(0.35);

      // Slow down ball inside net
      this.isRebounding = true;
      this.ballVelocity.set(0, -0.5, -3.0);
    } else if (outcome === 'save' || outcome === 'post' || outcome === 'crossbar') {
      // Deflection / Ricochet
      if (outcome === 'post' || outcome === 'crossbar') {
        this.triggerCameraShake(0.45);
      } else {
        this.triggerCameraShake(0.2);
      }
      const rebound = this.currentResult.reboundVelocity || { x: 0, y: 2, z: 5 };
      this.isRebounding = true;
      this.ballVelocity.set(rebound.x, rebound.y, rebound.z);
    } else {
      // Miss: ball sails past
      this.isRebounding = true;
      this.ballVelocity.set(this.ballMesh.position.x * 0.8, 1, -12);
    }

    // Notify React callback
    if (this.onShotCompleteCallback) {
      this.onShotCompleteCallback(this.currentResult);
    }
  }

  // Deform goal net mesh when ball impacts
  private deformNetAt(impactX: number, impactY: number) {
    if (!this.netMesh || !this.netSpringVelocity) return;
    const geo = this.netMesh.geometry as THREE.PlaneGeometry;
    const posAttr = geo.attributes.position;
    const count = posAttr.count;

    for (let i = 0; i < count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const dist = Math.sqrt(Math.pow(vx - impactX, 2) + Math.pow(vy - (impactY - GOAL_HEIGHT / 2), 2));
      if (dist < 1.4) {
        const force = (1.4 - dist) * 1.8;
        this.netSpringVelocity[i * 3 + 2] = -force;
      }
    }
  }

  private updateNetPhysics() {
    if (!this.netMesh || !this.netInitialPositions || !this.netSpringVelocity) return;
    const geo = this.netMesh.geometry as THREE.PlaneGeometry;
    const posAttr = geo.attributes.position;
    const count = posAttr.count;

    const springK = 25.0;
    const damping = 0.88;
    const dt = 0.016;

    let needsUpdate = false;

    for (let i = 0; i < count; i++) {
      const idx = i * 3 + 2; // Z coordinate in local space
      const currentZ = posAttr.getZ(i);
      const initialZ = this.netInitialPositions[idx];

      const displacement = currentZ - initialZ;
      if (Math.abs(displacement) > 0.001 || Math.abs(this.netSpringVelocity[idx]) > 0.001) {
        const force = -springK * displacement;
        this.netSpringVelocity[idx] = (this.netSpringVelocity[idx] + force * dt) * damping;
        posAttr.setZ(i, currentZ + this.netSpringVelocity[idx] * dt);
        needsUpdate = true;
      }
    }

    if (needsUpdate) {
      posAttr.needsUpdate = true;
    }
  }

  // --- RESIZE HANDLER ---
  private handleResize() {
    if (!this.container || !this.renderer || !this.camera) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight || 1;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  // --- CLEANUP ---
  public destroy() {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    if (this.renderer && this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}
