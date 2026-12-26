import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { audioManager } from '../game/audioManager';
import { FLAVORS, getSpecialDisplayName } from '../game/flavors';
import { getWorldById } from '../game/levels';
import {
  applyClearEventToObjectives,
  applyGravityAndRefill,
  areObjectivesComplete,
  buildBoardFromLevel,
  canSwapCell,
  executeSpecialSwap,
  findAllValidMoves,
  findBestHintMove,
  findMatches,
  getComboMultiplier,
  isAdjacent,
  isDirectSpecialSwap,
  reshuffleBoard,
  resolveMatches,
} from '../game/matchEngine';
import { createRng, type Rng } from '../game/rng';
import type {
  BaseFlavorId,
  BoardState,
  BoosterId,
  CellCoord,
  ClearEvent,
  EnginePhase,
  FallMove,
  FloatingPopup,
  GameHudSnapshot,
  GameModeId,
  LevelConfig,
  LevelProgressMap,
  SpecialPieceType,
} from '../game/types';
import { ScoopFactory } from './scoopFactory';
import { createTextureLibrary, type TextureLibrary } from './textures';

const CELL_SIZE = 1.02;
const BOARD_Y = 0.0;

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _projVec = new THREE.Vector3();

interface PieceVisual {
  group: THREE.Group;
  pieceId: number;
  r: number;
  c: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  scaleTarget: number;
  squash: number; // >0 = tall stretch, <0 = flat squash
  squashVel: number;
  bobPhase: number;
  clearing: boolean;
  clearTimer: number;
  special: SpecialPieceType;
}

interface PooledParticle {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  life: number;
  vx: number;
  vy: number;
  vz: number;
  scale0: number;
  gravity: number;
}

interface BeamEffect {
  mesh: THREE.Mesh;
  age: number;
  life: number;
  kind: 'ROW' | 'COL' | 'RING' | 'RAINBOW_ARC';
}

export interface SceneCallbacks {
  onHudUpdate: (snapshot: GameHudSnapshot) => void;
  onPopup: (popup: FloatingPopup) => void;
  onComboBanner: (combo: number, multiplier: number, text?: string) => void;
  onDiscovery: (flavors: BaseFlavorId[], specials: SpecialPieceType[]) => void;
  onSpecialCombo: () => void;
  onMatchCount: (count: number, mode: GameModeId) => void;
  onLevelEnd: (won: boolean, score: number, reason?: string) => void;
}

interface CosmeticConfig {
  scoopStyle: string;
  boardTheme: string;
  vfxStyle: string;
  envTheme: string;
  scoopTopping: string;
  reducedMotion: boolean;
}

const BOARD_THEME_PALETTES: Record<string, { tray: string; tileA: string; tileB: string; rim: string }> = {
  board_rose: { tray: '#F2C1D0', tileA: '#FFF9FB', tileB: '#FCE3EA', rim: '#D98CA3' },
  board_cocoa: { tray: '#5C3A2E', tileA: '#FAF2EB', tileB: '#EAD6C8', rim: '#D8A474' },
  board_matcha: { tray: '#8CB58F', tileA: '#F7FBF4', tileB: '#E1EFE0', rim: '#4F7A54' },
  board_honey: { tray: '#DFB164', tileA: '#FFFBF0', tileB: '#FBE9C4', rim: '#B57A1A' },
  board_lavender: { tray: '#CBB6EB', tileA: '#FCFAFF', tileB: '#EFE6FC', rim: '#7D5BA6' },
  board_frost: { tray: '#BCDDF0', tileA: '#F7FCFF', tileB: '#DFEFF9', rim: '#7FB7D9' },
  board_midnight: { tray: '#342842', tileA: '#4D3D5E', tileB: '#413252', rim: '#E2B454' },
  board_sakura: { tray: '#F2A9BE', tileA: '#FFF7F9', tileB: '#FCE0E8', rim: '#D94B72' },
  board_obsidian_gold: { tray: '#2C2426', tileA: '#45383B', tileB: '#372C2F', rim: '#F5C451' },
};

const ENV_THEME_PALETTES: Record<string, { bg: string; fog: string; hillA: string; hillB: string }> = {
  env_sunset: { bg: '#FFD9BD', fog: '#FFE3CA', hillA: '#FFB49A', hillB: '#FCE2C4' },
  env_mint: { bg: '#DCF5EC', fog: '#E5F7F0', hillA: '#B0E3D1', hillB: '#F4FCF9' },
  env_lavender: { bg: '#ECE4FC', fog: '#F2ECFD', hillA: '#CFC0EE', hillB: '#F7F2FF' },
  env_berry: { bg: '#FAD8E2', fog: '#FDE4EC', hillA: '#EA9FB4', hillB: '#FFF0F4' },
  env_lemonade: { bg: '#FFF5CC', fog: '#FFF9DF', hillA: '#F9E28C', hillB: '#FFFCEF' },
  env_arctic: { bg: '#DCF1FC', fog: '#E9F6FD', hillA: '#A9D5EC', hillB: '#F4FAFF' },
  env_espresso: { bg: '#E5CFC0', fog: '#EEDCD0', hillA: '#A67E66', hillB: '#F5E8DE' },
  env_sakura: { bg: '#FDE2EB', fog: '#FEEBF2', hillA: '#F7B2C8', hillB: '#FFF5F8' },
  env_starlight: { bg: '#3F3861', fog: '#463F6A', hillA: '#292442', hillB: '#564E7E' },
};

export class ScoopSceneController {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;
  private isLowPowerDevice = false;
  private isPageHidden = typeof document !== 'undefined' && document.hidden;
  private currentPixelRatio = 1;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private textures: TextureLibrary;
  private scoopFactory: ScoopFactory;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  // Scene groups
  private worldGroup = new THREE.Group();
  private envPropsGroup = new THREE.Group();
  private boardGroup = new THREE.Group();
  private tilesGroup = new THREE.Group();
  private obstacleGroup = new THREE.Group();
  private piecesGroup = new THREE.Group();
  private hitboxesGroup = new THREE.Group();
  private vfxGroup = new THREE.Group();
  private selectionRing: THREE.Mesh;
  private hintRings: [THREE.Mesh, THREE.Mesh];

  // State
  private mode: GameModeId = 'CAMPAIGN';
  private level: LevelConfig;
  private board!: BoardState;
  private rng: Rng = createRng(1001);
  private phase: EnginePhase = 'IDLE';
  private isTitleMode = true;
  private paused = false;
  private score = 0;
  private movesLeft = 20;
  private timeLeftSec = 0;
  private comboStep = 0;
  private progress: LevelProgressMap = {};
  private selectedCell: CellCoord | null = null;
  private swapPair: [CellCoord, CellCoord] | null = null;
  private swapTimer = 0;
  private clearTimer = 0;
  private fallTimer = 0;
  private reshuffleTimer = 0;
  private pendingFallMoves: FallMove[] = [];
  private hintPair: [CellCoord, CellCoord] | null = null;
  private hintTimer = 0;
  private idleHintDelay = 6.0;
  private lastHudPush = 0;
  private popupSeq = 1;
  private activeBoosters: BoosterId[] = [];
  private doubleScoreActive = false;
  private cosmetics: CosmeticConfig = {
    scoopStyle: 'scoop_classic',
    boardTheme: 'board_waffle',
    vfxStyle: 'vfx_cream',
    envTheme: 'env_world',
    scoopTopping: 'top_none',
    reducedMotion: false,
  };

  // Visual maps
  private pieceVisuals = new Map<number, PieceVisual>();
  private hitboxMeshes: THREE.Mesh[] = [];
  private particles: PooledParticle[] = [];
  private beams: BeamEffect[] = [];

  // Camera feel
  private camPosTarget = new THREE.Vector3(0, 10.5, 6.8);
  private camLookTarget = new THREE.Vector3(0, 0, 0.15);
  private camLookCurrent = new THREE.Vector3(0, 0, 0.15);
  private shakeIntensity = 0;
  private elapsed = 0;
  private lastFrameTime = 0;
  private frameId = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;

  // Input tracking
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private dragStartCell: CellCoord | null = null;
  private dragStartClient = { x: 0, y: 0 };
  private isPointerDown = false;
  private lastHoverMove = 0;

  // Shared VFX geometries
  private particleGeo = new THREE.SphereGeometry(0.11, 8, 6);
  private beamGeo = new THREE.BoxGeometry(1, 0.24, 0.42);
  private ringGeo = new THREE.RingGeometry(0.3, 0.52, 28);

  constructor(container: HTMLElement, initialLevel: LevelConfig, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.level = initialLevel;

    // Software WebGL probe (used strictly for rendering cost & pacing)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.isLowPowerDevice = this.isSoftwareGl || (navigator.hardwareConcurrency ?? 8) <= 4 || window.innerWidth <= 720;
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.currentPixelRatio = this.isLowPowerDevice ? Math.min(window.devicePixelRatio || 1, 1.25) : Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(this.currentPixelRatio);
    this.renderer.shadowMap.enabled = !this.isLowPowerDevice;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#FCE4EC');
    this.scene.fog = new THREE.FogExp2('#FDECF0', 0.022);

    this.camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.5,
      120,
    );
    this.camera.position.set(0, 10.2, 7.6);
    this.camera.lookAt(0, 0, 0);

    // Studio PBR environment reflection via RoomEnvironment (mandatory on every device)
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    // Balanced 3-point warm/cool studio lighting
    this.hemiLight = new THREE.HemisphereLight('#FFF5F7', '#D9B8A4', 0.92);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF3E0', 1.45);
    this.keyLight.position.set(6.5, 13.5, 7.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 36;
    const sd = 7;
    this.keyLight.shadow.camera.left = -sd;
    this.keyLight.shadow.camera.right = sd;
    this.keyLight.shadow.camera.top = sd;
    this.keyLight.shadow.camera.bottom = -sd;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#CFE7FF', 0.65);
    this.rimLight.position.set(-7, 6, -8);
    this.scene.add(this.rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createTextureLibrary(maxAniso);
    this.scoopFactory = new ScoopFactory(this.textures);

    this.raycaster.layers.set(1);

    this.scene.add(this.worldGroup);
    this.worldGroup.add(this.envPropsGroup);
    this.worldGroup.add(this.boardGroup);
    this.boardGroup.add(this.tilesGroup);
    this.boardGroup.add(this.obstacleGroup);
    this.boardGroup.add(this.piecesGroup);
    this.boardGroup.add(this.hitboxesGroup);
    this.boardGroup.add(this.vfxGroup);

    // Selection ring
    const selGeo = new THREE.RingGeometry(0.42, 0.51, 32);
    const selMat = new THREE.MeshBasicMaterial({
      color: '#D93E6A',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    this.selectionRing = new THREE.Mesh(selGeo, selMat);
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.position.y = 0.08;
    this.selectionRing.visible = false;
    this.boardGroup.add(this.selectionRing);

    // Hint rings
    const hintGeo = new THREE.RingGeometry(0.4, 0.49, 28);
    const makeHintRing = () => {
      const m = new THREE.Mesh(
        hintGeo,
        new THREE.MeshBasicMaterial({
          color: '#FFB703',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.09;
      m.visible = false;
      this.boardGroup.add(m);
      return m;
    };
    this.hintRings = [makeHintRing(), makeHintRing()];

    // Pre-allocate pooled particle system (180 particles)
    this.initParticlePool();

    // Load initial live board (for atmospheric Title Screen!)
    this.loadLevel(initialLevel, 'CAMPAIGN', true);

    // Pre-warm shaders on GPU devices
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastFrameTime = performance.now();
    this.startLoop();
  }

  private initParticlePool(): void {
    const count = 180;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        roughness: 0.28,
        metalness: 0.08,
      });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.visible = false;
      this.vfxGroup.add(mesh);
      this.particles.push({
        mesh,
        active: false,
        age: 0,
        life: 0.6,
        vx: 0,
        vy: 0,
        vz: 0,
        scale0: 1,
        gravity: -9.5,
      });
    }
  }

  public setCosmetics(next: Partial<CosmeticConfig>): void {
    const prevScoop = this.cosmetics.scoopStyle;
    const prevTopping = this.cosmetics.scoopTopping;
    const prevBoard = this.cosmetics.boardTheme;
    const prevEnv = this.cosmetics.envTheme;
    this.cosmetics = { ...this.cosmetics, ...next };
    this.scoopFactory.setScoopStyle(this.cosmetics.scoopStyle);
    this.scoopFactory.setScoopTopping(this.cosmetics.scoopTopping);
    if (prevEnv !== this.cosmetics.envTheme) {
      this.buildEnvironmentBackdrop();
    }
    if (prevBoard !== this.cosmetics.boardTheme) {
      this.rebuildBoardTrayAndTiles();
    }
    if ((prevScoop !== this.cosmetics.scoopStyle || prevTopping !== this.cosmetics.scoopTopping) && this.board) {
      this.rebuildAllPieceMeshes();
    }
  }

  public setTitleMode(active: boolean): void {
    this.isTitleMode = active;
    if (!active) {
      this.fitCameraToBoard();
      this.selectionRing.visible = false;
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public loadLevel(
    level: LevelConfig,
    mode: GameModeId,
    isTitleShowcase = false,
    boosters: BoosterId[] = [],
  ): void {
    this.level = level;
    this.mode = mode;
    this.isTitleMode = isTitleShowcase;
    this.paused = false;
    this.activeBoosters = [...boosters];
    this.doubleScoreActive = boosters.includes('double_score');
    this.rng = createRng(level.seed + (mode === 'ENDLESS' || mode === 'ZEN' ? Math.floor(Math.random() * 9999) : 0));
    this.board = buildBoardFromLevel(level);
    this.score = 0;
    this.movesLeft = level.moves + (boosters.includes('extra_moves') ? 5 : 0);
    this.timeLeftSec = level.timeLimitSec ?? 0;
    this.comboStep = 0;
    this.phase = 'IDLE';
    this.selectedCell = null;
    this.swapPair = null;
    this.hintPair = null;
    this.hintTimer = 0;
    this.progress = {};
    for (const obj of level.objectives) this.progress[obj.id] = 0;

    // Apply pre-level boosters right onto the starting board
    if (!isTitleShowcase && boosters.length > 0) {
      this.applyPreLevelBoosters(boosters);
    }

    this.selectionRing.visible = false;
    this.hintRings[0].visible = false;
    this.hintRings[1].visible = false;

    this.buildEnvironmentBackdrop();
    this.rebuildBoardTrayAndTiles();
    this.rebuildObstacles();
    this.rebuildAllPieceMeshes(true);
    this.fitCameraToBoard();
    this.pushHud(true);
  }

  private applyPreLevelBoosters(boosters: BoosterId[]): void {
    const placeSpecial = (special: SpecialPieceType) => {
      const candidates: CellCoord[] = [];
      for (let r = 0; r < this.board.rows; r++) {
        for (let c = 0; c < this.board.cols; c++) {
          const cell = this.board.cells[r][c];
          if (cell.active && cell.piece && cell.waffle <= 0 && cell.barrier <= 0 && cell.piece.special === 'NONE') {
            candidates.push({ r, c });
          }
        }
      }
      if (candidates.length === 0) return;
      const pick = candidates[Math.floor(this.rng() * candidates.length)];
      this.board.cells[pick.r][pick.c].piece!.special = special;
    };

    if (boosters.includes('scoop_bomb')) placeSpecial('BOMB');
    if (boosters.includes('rainbow_starter')) placeSpecial('RAINBOW');
    if (boosters.includes('super_sundae')) placeSpecial('SUPER_SUNDAE');
    if (boosters.includes('ribbon_pair')) {
      placeSpecial('STRIPED_H');
      placeSpecial('STRIPED_V');
    }
    if (boosters.includes('frost_thaw')) {
      let hits = 0;
      for (let r = 0; r < this.board.rows && hits < 3; r++) {
        for (let c = 0; c < this.board.cols && hits < 3; c++) {
          const cell = this.board.cells[r][c];
          if (!cell.active) continue;
          if (cell.frozen > 0) {
            cell.frozen--;
            hits++;
          } else if (cell.iceCube > 0) {
            cell.iceCube--;
            hits++;
          } else if (cell.caramel > 0) {
            cell.caramel--;
            hits++;
          } else if (cell.locked) {
            cell.locked = false;
            hits++;
          } else if (cell.waffle > 0) {
            cell.waffle--;
            hits++;
          } else if (cell.barrier > 0) {
            cell.barrier--;
            hits++;
          }
        }
      }
    }
  }

  public triggerHint(): void {
    if (this.phase !== 'IDLE' && this.phase !== 'SELECTED') return;
    if (this.isTitleMode || this.paused) return;
    const hint = findBestHintMove(this.board);
    if (!hint) {
      this.triggerManualShuffle();
      return;
    }
    this.hintPair = hint;
    this.hintTimer = 3.5;
    audioManager.playSelect();
  }

  public triggerManualShuffle(): void {
    if (this.phase !== 'IDLE' && this.phase !== 'SELECTED') return;
    if (this.isTitleMode || this.paused) return;
    this.selectedCell = null;
    this.selectionRing.visible = false;
    this.hintPair = null;
    this.phase = 'RESHUFFLING';
    this.reshuffleTimer = 0.45;
    reshuffleBoard(this.board, this.rng);
    this.rebuildAllPieceMeshes(true);
    this.pushPopup(
      { r: Math.floor(this.board.rows / 2), c: Math.floor(this.board.cols / 2) },
      'Shuffled!',
      undefined,
      '#8A5AD9',
      1.15,
    );
    audioManager.playSpecialCreate();
  }

  private cellToWorld(r: number, c: number): { x: number; z: number } {
    const x = (c - (this.board.cols - 1) / 2) * CELL_SIZE;
    const z = (r - (this.board.rows - 1) / 2) * CELL_SIZE;
    return { x, z };
  }

  private fitCameraToBoard(): void {
    const maxDim = Math.max(this.board.rows, this.board.cols);
    const width = this.container.clientWidth || window.innerWidth;
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = width / height;
    const boardSpan = maxDim * CELL_SIZE + 1.6;

    // PerspectiveCamera.fov is vertical. On portrait phones the horizontal
    // field of view collapses, so a fixed "mobile zoom" still clips the board.
    // Fit against BOTH axes and use the tighter constraint, with a little
    // breathing room for scoop silhouettes, selection rings and board trim.
    const verticalFov = THREE.MathUtils.degToRad(this.camera.fov);
    const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * Math.max(0.3, aspect));
    const horizontalFit = (boardSpan * 0.52) / Math.tan(horizontalFov / 2);
    const verticalFit = (boardSpan * 0.34) / Math.tan(verticalFov / 2);
    const dist = Math.max(9.8, horizontalFit, verticalFit);

    // Preserve the familiar angled 3D perspective while keeping every column
    // inside narrow screens and recompute after orientation/container changes.
    this.camPosTarget.set(0, dist * 0.9, dist * 0.56);
    this.camLookTarget.set(0, 0.0, 0.12);
  }

  private clearGroup(g: THREE.Group): void {
    while (g.children.length > 0) {
      g.remove(g.children[0]);
    }
  }

  private buildEnvironmentBackdrop(): void {
    this.clearGroup(this.envPropsGroup);
    const world = getWorldById(this.level.worldId);

    let bgHex = world.skyBottom;
    let fogHex = world.fogColor;
    let hillA = world.skyTop;
    let hillB = world.primaryColor;

    const envTheme = ENV_THEME_PALETTES[this.cosmetics.envTheme];
    if (envTheme) {
      bgHex = envTheme.bg;
      fogHex = envTheme.fog;
      hillA = envTheme.hillA;
      hillB = envTheme.hillB;
    }

    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(fogHex, 0.022);

    // Wide grounded pastel countertop/meadow extending far into horizon fog (never a boxed void)
    const groundGeo = new THREE.CylinderGeometry(42, 48, 1.2, 48);
    const groundMat = new THREE.MeshStandardMaterial({
      color: hillA,
      roughness: 0.88,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.y = -1.2;
    ground.receiveShadow = true;
    this.envPropsGroup.add(ground);

    // Gentle distant rolling dessert hills & giant decorative scoop/cone silhouettes
    const hillRng = createRng(this.level.worldId * 555 + 77);
    const moundGeo = new THREE.SphereGeometry(1, 20, 14);
    const hillMat = new THREE.MeshStandardMaterial({ color: hillB, roughness: 0.82 });

    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + hillRng() * 0.25;
      const dist = 14 + hillRng() * 14;
      const mound = new THREE.Mesh(moundGeo, hillMat);
      const sx = 3.2 + hillRng() * 3.8;
      const sy = 1.4 + hillRng() * 2.2;
      mound.scale.set(sx, sy, sx * (0.85 + hillRng() * 0.3));
      mound.position.set(Math.cos(ang) * dist, -0.75, Math.sin(ang) * dist - 2);
      this.envPropsGroup.add(mound);
    }

    // Perimeter parlor props (waffle cones, oversized macarons, pastel candy clouds)
    const coneGeo = new THREE.ConeGeometry(0.95, 2.9, 18);
    const coneMat = new THREE.MeshStandardMaterial({
      map: this.textures.waffleAlbedo,
      bumpMap: this.textures.waffleBump,
      bumpScale: 0.05,
      roughness: 0.72,
    });
    const macGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.42, 20);
    const propColors = world.flavors.map((f) => FLAVORS[f].color);

    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + 0.3;
      const r = 9.2 + (i % 2) * 2.8;
      const px = Math.cos(ang) * r;
      const pz = Math.sin(ang) * r - 1.5;
      if (Math.abs(px) < 5.5 && pz > 2) continue; // Keep camera line of sight clean

      const propGroup = new THREE.Group();
      propGroup.position.set(px, -0.6, pz);

      const accentMat = new THREE.MeshPhysicalMaterial({
        color: propColors[i % propColors.length],
        roughness: 0.42,
        clearcoat: 0.25,
      });

      if (i % 2 === 0) {
        // Giant background ice cream cone silhouette
        const cone = new THREE.Mesh(coneGeo, coneMat);
        cone.position.y = 1.45;
        cone.rotation.x = Math.PI;
        propGroup.add(cone);
        const scoop = new THREE.Mesh(moundGeo, accentMat);
        scoop.scale.setScalar(1.05);
        scoop.position.y = 3.05;
        propGroup.add(scoop);
      } else {
        // Stacked macaron tower
        const b1 = new THREE.Mesh(macGeo, accentMat);
        b1.position.y = 0.25;
        propGroup.add(b1);
        const cream = new THREE.Mesh(
          new THREE.CylinderGeometry(0.76, 0.76, 0.22, 18),
          new THREE.MeshStandardMaterial({ color: '#FFFBF5', roughness: 0.6 }),
        );
        cream.position.y = 0.56;
        propGroup.add(cream);
        const b2 = new THREE.Mesh(macGeo, accentMat);
        b2.position.y = 0.87;
        propGroup.add(b2);
      }
      this.envPropsGroup.add(propGroup);
    }
  }

  private rebuildBoardTrayAndTiles(): void {
    this.clearGroup(this.tilesGroup);
    this.clearGroup(this.hitboxesGroup);
    this.hitboxMeshes = [];

    const world = getWorldById(this.level.worldId);
    const theme = BOARD_THEME_PALETTES[this.cosmetics.boardTheme];
    const trayColor = theme ? theme.tray : world.trayColor;
    const tileAColor = theme ? theme.tileA : world.tileA;
    const tileBColor = theme ? theme.tileB : world.tileB;
    const rimColor = theme ? theme.rim : world.accentColor;

    const w = this.board.cols * CELL_SIZE + 0.72;
    const d = this.board.rows * CELL_SIZE + 0.72;

    // Thick beveled base tray
    const trayMat = new THREE.MeshPhysicalMaterial({
      color: trayColor,
      map: this.textures.marbleAlbedo,
      roughness: 0.45,
      clearcoat: 0.28,
    });
    const tray = new THREE.Mesh(new THREE.BoxGeometry(w, 0.44, d), trayMat);
    tray.position.y = -0.3;
    tray.receiveShadow = true;
    tray.castShadow = true;
    this.tilesGroup.add(tray);

    // Decorative outer brass/berry trim rails
    const rimMat = new THREE.MeshStandardMaterial({
      color: rimColor,
      roughness: 0.32,
      metalness: 0.45,
    });
    const railH = 0.22;
    const railT = 0.14;
    const north = new THREE.Mesh(new THREE.BoxGeometry(w + railT * 2, railH, railT), rimMat);
    north.position.set(0, -0.02, -d / 2 - railT / 2 + 0.04);
    const south = north.clone();
    south.position.z = d / 2 + railT / 2 - 0.04;
    const east = new THREE.Mesh(new THREE.BoxGeometry(railT, railH, d), rimMat);
    east.position.set(w / 2 + railT / 2 - 0.04, -0.02, 0);
    const west = east.clone();
    west.position.x = -w / 2 - railT / 2 + 0.04;
    this.tilesGroup.add(north, south, east, west);

    // Individual active recessed tiles + invisible proxy raycast hitboxes (layer 1)
    const tileGeo = new THREE.BoxGeometry(CELL_SIZE * 0.94, 0.14, CELL_SIZE * 0.94);
    const hitGeo = new THREE.BoxGeometry(CELL_SIZE, 0.9, CELL_SIZE);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const matA = new THREE.MeshStandardMaterial({
      color: tileAColor,
      map: this.textures.marbleAlbedo,
      roughness: 0.58,
      metalness: 0.02,
    });
    const matB = new THREE.MeshStandardMaterial({
      color: tileBColor,
      map: this.textures.marbleAlbedo,
      roughness: 0.58,
      metalness: 0.02,
    });

    for (let r = 0; r < this.board.rows; r++) {
      for (let c = 0; c < this.board.cols; c++) {
        if (!this.board.cells[r][c].active) continue;
        const { x, z } = this.cellToWorld(r, c);
        const tile = new THREE.Mesh(tileGeo, (r + c) % 2 === 0 ? matA : matB);
        tile.position.set(x, -0.07, z);
        tile.receiveShadow = true;
        this.tilesGroup.add(tile);

        const hitbox = new THREE.Mesh(hitGeo, hitMat);
        hitbox.position.set(x, 0.35, z);
        hitbox.layers.set(1);
        hitbox.userData.coord = { r, c } as CellCoord;
        this.hitboxesGroup.add(hitbox);
        this.hitboxMeshes.push(hitbox);
      }
    }
  }

  private rebuildObstacles(): void {
    this.clearGroup(this.obstacleGroup);
    for (let r = 0; r < this.board.rows; r++) {
      for (let c = 0; c < this.board.cols; c++) {
        const cell = this.board.cells[r][c];
        if (!cell.active) continue;
        const { x, z } = this.cellToWorld(r, c);
        if (cell.iceCube > 0) {
          const ic = this.scoopFactory.createIceCubeTile(cell.iceCube);
          ic.position.set(x, BOARD_Y, z);
          this.obstacleGroup.add(ic);
        }
        if (cell.waffle > 0) {
          const wf = this.scoopFactory.createWaffleBlock(cell.waffle);
          wf.position.set(x, BOARD_Y, z);
          this.obstacleGroup.add(wf);
        }
        if (cell.barrier > 0) {
          const br = this.scoopFactory.createChocolateBarrier(cell.barrier);
          br.position.set(x, BOARD_Y, z);
          this.obstacleGroup.add(br);
        }
        if (cell.frozen > 0) {
          const fr = this.scoopFactory.createFrozenOverlay(cell.frozen);
          fr.position.set(x, BOARD_Y, z);
          this.obstacleGroup.add(fr);
        }
        if (cell.caramel > 0) {
          const ca = this.scoopFactory.createCaramelOverlay(cell.caramel);
          ca.position.set(x, BOARD_Y, z);
          this.obstacleGroup.add(ca);
        }
        if (cell.locked) {
          const lk = this.scoopFactory.createLockOverlay();
          lk.position.set(x, BOARD_Y, z);
          this.obstacleGroup.add(lk);
        }
      }
    }
  }

  private rebuildAllPieceMeshes(dropIn = false): void {
    this.clearGroup(this.piecesGroup);
    this.pieceVisuals.clear();

    for (let r = 0; r < this.board.rows; r++) {
      for (let c = 0; c < this.board.cols; c++) {
        const piece = this.board.cells[r][c].piece;
        if (!piece) continue;
        const { x, z } = this.cellToWorld(r, c);
        const group = this.scoopFactory.createScoopMesh(piece);
        group.position.set(x, dropIn ? BOARD_Y + 0.55 + (this.board.rows - r) * 0.22 : BOARD_Y, z);
        if (dropIn) {
          group.scale.setScalar(0.85);
        }
        this.piecesGroup.add(group);
        this.pieceVisuals.set(piece.id, {
          group,
          pieceId: piece.id,
          r,
          c,
          targetX: x,
          targetY: BOARD_Y,
          targetZ: z,
          scaleTarget: 1,
          squash: dropIn ? 0.22 : 0,
          squashVel: 0,
          bobPhase: Math.random() * Math.PI * 2,
          clearing: false,
          clearTimer: 0,
          special: piece.special,
        });
      }
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: string, count = 10, power = 1): void {
    if (this.cosmetics.reducedMotion) count = Math.min(count, 4);
    const confettiPalette = ['#FF6B8A', '#FFB84D', '#FFE066', '#69D6B0', '#6BA8FF', '#B784F7'];
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.age = 0;
      p.life = 0.45 + Math.random() * 0.35;
      const ang = Math.random() * Math.PI * 2;
      const spd = (1.6 + Math.random() * 2.8) * power;
      p.vx = Math.cos(ang) * spd;
      p.vy = (3.0 + Math.random() * 3.0) * power;
      p.vz = Math.sin(ang) * spd;
      p.scale0 = (0.65 + Math.random() * 0.75) * (this.cosmetics.vfxStyle === 'vfx_confetti' ? 1.15 : 1);
      p.gravity = -11.5;
      p.mesh.position.set(x, y + 0.28, z);
      p.mesh.scale.setScalar(p.scale0);
      const mat = p.mesh.material as THREE.MeshStandardMaterial;
      const berryPalette = ['#C9184A', '#FF4D7D', '#FF85A1', '#FFD6E0'];
      const frostPalette = ['#B2E2F8', '#E0F6FF', '#FFFFFF', '#72C2EB'];
      const auroraPalette = ['#A78BFA', '#6EE7B7', '#FBCFE8', '#FDE68A'];
      if (this.cosmetics.vfxStyle === 'vfx_confetti') {
        mat.color.set(confettiPalette[spawned % confettiPalette.length]);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      } else if (this.cosmetics.vfxStyle === 'vfx_berry') {
        mat.color.set(berryPalette[spawned % berryPalette.length]);
        mat.emissive.set('#8A1236');
        mat.emissiveIntensity = 0.22;
      } else if (this.cosmetics.vfxStyle === 'vfx_frost') {
        mat.color.set(frostPalette[spawned % frostPalette.length]);
        mat.emissive.set('#9ED6F0');
        mat.emissiveIntensity = 0.35;
      } else if (this.cosmetics.vfxStyle === 'vfx_aurora') {
        mat.color.set(auroraPalette[spawned % auroraPalette.length]);
        mat.emissive.set('#8B5CF6');
        mat.emissiveIntensity = 0.32;
      } else if (this.cosmetics.vfxStyle === 'vfx_shimmer') {
        mat.color.set(spawned % 2 === 0 ? '#FFD166' : colorHex);
        mat.emissive.set('#FFB703');
        mat.emissiveIntensity = 0.45;
      } else {
        mat.color.set(colorHex);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
      p.mesh.visible = true;
      spawned++;
    }
  }

  private spawnBeamVisuals(event: ClearEvent): void {
    for (const b of event.beams) {
      const { x, z } = this.cellToWorld(b.r, b.c);
      if (b.kind === 'ROW') {
        const mat = new THREE.MeshBasicMaterial({
          color: b.color,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(this.beamGeo, mat);
        mesh.scale.set(this.board.cols * CELL_SIZE + 0.8, 1, 1);
        mesh.position.set(0, 0.36, z);
        this.vfxGroup.add(mesh);
        this.beams.push({ mesh, age: 0, life: 0.34, kind: 'ROW' });
      } else if (b.kind === 'COL') {
        const mat = new THREE.MeshBasicMaterial({
          color: b.color,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(this.beamGeo, mat);
        mesh.scale.set(0.45, 1, this.board.rows * CELL_SIZE + 1.8);
        mesh.position.set(x, 0.36, 0);
        this.vfxGroup.add(mesh);
        this.beams.push({ mesh, age: 0, life: 0.34, kind: 'COL' });
      } else if (b.kind === 'RING') {
        const mat = new THREE.MeshBasicMaterial({
          color: b.color,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(this.ringGeo, mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(x, 0.35, z);
        this.vfxGroup.add(mesh);
        this.beams.push({ mesh, age: 0, life: 0.42, kind: 'RING' });
      }
    }
  }

  private pushPopup(coord: CellCoord, text: string, subtext?: string, color = '#D93E6A', scale = 1): void {
    const { x, z } = this.cellToWorld(coord.r, coord.c);
    _projVec.set(x, 0.85, z).project(this.camera);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const sx = ((_projVec.x + 1) / 2) * w;
    const sy = ((-_projVec.y + 1) / 2) * h;
    this.callbacks.onPopup({
      id: this.popupSeq++,
      text,
      subtext,
      x: sx,
      y: sy,
      color,
      scale,
    });
  }

  private pushHud(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 80) return;
    this.lastHudPush = now;
    const world = getWorldById(this.level.worldId);
    this.callbacks.onHudUpdate({
      mode: this.mode,
      levelId: this.level.id,
      levelName: this.level.name,
      worldName: world.name,
      worldId: world.id,
      score: this.score,
      movesLeft: this.movesLeft,
      totalMoves: this.level.moves,
      timeLeftSec: this.timeLeftSec,
      combo: this.comboStep,
      multiplier: getComboMultiplier(this.comboStep),
      phase: this.phase,
      objectives: this.level.objectives,
      progress: { ...this.progress },
      starThresholds: this.level.starThresholds,
      difficulty: this.level.difficulty,
      challengeTag: this.level.challengeTag,
      doubleScoreActive: this.doubleScoreActive,
      activeBoosters: [...this.activeBoosters],
    });
  }

  private attemptSwap(a: CellCoord, b: CellCoord): void {
    if (this.phase !== 'IDLE' && this.phase !== 'SELECTED') return;
    if (!isAdjacent(a, b)) return;
    if (!canSwapCell(this.board, a.r, a.c) || !canSwapCell(this.board, b.r, b.c)) {
      audioManager.playInvalidSwap();
      return;
    }

    audioManager.playSwap();
    this.selectedCell = null;
    this.selectionRing.visible = false;
    this.hintPair = null;
    this.hintRings[0].visible = false;
    this.hintRings[1].visible = false;
    this.swapPair = [a, b];
    this.swapTimer = 0.16;
    this.phase = 'SWAPPING';

    // Swap visual targets immediately
    const pa = this.board.cells[a.r][a.c].piece!;
    const pb = this.board.cells[b.r][b.c].piece!;
    const va = this.pieceVisuals.get(pa.id);
    const vb = this.pieceVisuals.get(pb.id);
    const wa = this.cellToWorld(a.r, a.c);
    const wb = this.cellToWorld(b.r, b.c);
    if (va) {
      va.targetX = wb.x;
      va.targetZ = wb.z;
      va.squash = 0.16;
    }
    if (vb) {
      vb.targetX = wa.x;
      vb.targetZ = wa.z;
      vb.squash = 0.16;
    }
  }

  private finalizeSwapCheck(): void {
    if (!this.swapPair) {
      this.phase = 'IDLE';
      return;
    }
    const [a, b] = this.swapPair;
    const cellA = this.board.cells[a.r][a.c];
    const cellB = this.board.cells[b.r][b.c];

    // Commit logical swap
    const tmp = cellA.piece;
    cellA.piece = cellB.piece;
    cellB.piece = tmp;

    const directSpecial = isDirectSpecialSwap(this.board, a, b);
    const matches = directSpecial ? [] : findMatches(this.board, [a, b]);

    if (!directSpecial && matches.length === 0) {
      // Revert invalid swap cleanly!
      cellB.piece = cellA.piece;
      cellA.piece = tmp;
      const va = cellA.piece ? this.pieceVisuals.get(cellA.piece.id) : undefined;
      const vb = cellB.piece ? this.pieceVisuals.get(cellB.piece.id) : undefined;
      const wa = this.cellToWorld(a.r, a.c);
      const wb = this.cellToWorld(b.r, b.c);
      if (va) {
        va.targetX = wa.x;
        va.targetZ = wa.z;
      }
      if (vb) {
        vb.targetX = wb.x;
        vb.targetZ = wb.z;
      }
      audioManager.playInvalidSwap();
      this.phase = 'REVERTING';
      this.swapTimer = 0.16;
      return;
    }

    // Valid move! Update piece visual r,c mappings
    if (cellA.piece) {
      const va = this.pieceVisuals.get(cellA.piece.id);
      if (va) { va.r = a.r; va.c = a.c; }
    }
    if (cellB.piece) {
      const vb = this.pieceVisuals.get(cellB.piece.id);
      if (vb) { vb.r = b.r; vb.c = b.c; }
    }

    if (this.mode !== 'ZEN' && this.mode !== 'ENDLESS' && this.mode !== 'TIME_ATTACK') {
      this.movesLeft = Math.max(0, this.movesLeft - 1);
    }
    this.comboStep = 1;
    this.swapPair = null;

    if (directSpecial) {
      this.callbacks.onSpecialCombo();
      const event = executeSpecialSwap(this.board, a, b, this.comboStep, this.rng);
      this.presentClearEvent(event, true);
    } else {
      const event = resolveMatches(this.board, matches, this.comboStep, this.rng);
      this.presentClearEvent(event, false);
    }
  }

  private presentClearEvent(event: ClearEvent, isSpecialCombo: boolean): void {
    this.phase = 'CLEARING';
    this.clearTimer = event.beams.length > 0 ? 0.34 : 0.24;
    const scoreBoostMult = this.doubleScoreActive ? 2 : 1;
    const boostedDelta = event.scoreDelta * scoreBoostMult;
    this.score += boostedDelta;
    this.progress = applyClearEventToObjectives(
      this.level.objectives,
      this.progress,
      { ...event, scoreDelta: boostedDelta },
      this.score,
    );

    const discoveredFlavors = new Set<BaseFlavorId>();
    const discoveredSpecials = new Set<SpecialPieceType>();
    for (const c of event.clearedCells) {
      discoveredFlavors.add(c.flavor);
      if (c.special !== 'NONE') discoveredSpecials.add(c.special);
    }
    for (const sp of event.spawnedSpecials) {
      discoveredSpecials.add(sp.special);
    }
    this.callbacks.onDiscovery(Array.from(discoveredFlavors), Array.from(discoveredSpecials));
    this.callbacks.onMatchCount(1, this.mode);

    // Sound effects
    if (event.comboComboEffect?.startsWith('RAINBOW')) {
      audioManager.playSpecialBlast('RAINBOW');
    } else if (event.comboComboEffect?.includes('SUPER') || event.comboComboEffect === 'GIANT_BLAST') {
      audioManager.playSpecialBlast('SUPER');
    } else if (event.beams.some((b) => b.kind === 'RING')) {
      audioManager.playSpecialBlast('BOMB');
    } else if (event.beams.length > 0) {
      audioManager.playSpecialBlast('STRIPED');
    } else {
      audioManager.playMatch(this.comboStep, event.clearedCells.length);
    }
    if (event.spawnedSpecials.length > 0) audioManager.playSpecialCreate();
    if (event.obstacleHits.length > 0) audioManager.playObstacleHit();

    // Mark cleared pieces for juicy pop-out & spawn creamy particles
    const spawnKeys = new Set(event.spawnedSpecials.map((s) => `${s.r},${s.c}`));
    for (const cc of event.clearedCells) {
      if (spawnKeys.has(`${cc.r},${cc.c}`)) continue;
      const { x, z } = this.cellToWorld(cc.r, cc.c);
      this.spawnBurst(x, 0.12, z, FLAVORS[cc.flavor].color, isSpecialCombo ? 9 : 6, isSpecialCombo ? 1.25 : 0.95);
    }

    // Pop out visuals for pieces no longer on board
    const aliveIds = new Set<number>();
    for (let r = 0; r < this.board.rows; r++) {
      for (let c = 0; c < this.board.cols; c++) {
        const p = this.board.cells[r][c].piece;
        if (p) aliveIds.add(p.id);
      }
    }
    for (const [id, vis] of this.pieceVisuals.entries()) {
      if (!aliveIds.has(id)) {
        vis.clearing = true;
        vis.clearTimer = 0.2;
        vis.scaleTarget = 1.28;
      }
    }

    // Create/refresh visuals for newly spawned specials
    for (const sp of event.spawnedSpecials) {
      const piece = this.board.cells[sp.r][sp.c].piece;
      if (!piece) continue;
      const { x, z } = this.cellToWorld(sp.r, sp.c);
      const group = this.scoopFactory.createScoopMesh(piece);
      group.position.set(x, BOARD_Y + 0.08, z);
      group.scale.setScalar(0.4);
      this.piecesGroup.add(group);
      this.pieceVisuals.set(piece.id, {
        group,
        pieceId: piece.id,
        r: sp.r,
        c: sp.c,
        targetX: x,
        targetY: BOARD_Y,
        targetZ: z,
        scaleTarget: 1,
        squash: 0.35,
        squashVel: 0,
        bobPhase: Math.random() * Math.PI * 2,
        clearing: false,
        clearTimer: 0,
        special: piece.special,
      });
      this.pushPopup({ r: sp.r, c: sp.c }, getSpecialDisplayName(sp.special), undefined, '#8A5AD9', 1.05);
    }

    this.spawnBeamVisuals(event);
    this.rebuildObstacles();

    // Screen shake (gentle, never dizzying)
    if (!this.cosmetics.reducedMotion && event.shakePower > 0) {
      this.shakeIntensity = Math.min(0.32, Math.max(this.shakeIntensity, event.shakePower * 0.26));
    }

    // Floating score popup & combo callout
    const focusColor = event.comboStep >= 3 ? '#C97A1A' : '#D93E6A';
    this.pushPopup(
      event.focusCoord,
      `+${event.scoreDelta.toLocaleString()}`,
      event.multiplier > 1 ? `${event.multiplier}×` : undefined,
      focusColor,
      Math.min(1.4, 0.95 + event.comboStep * 0.1),
    );
    if (event.comboComboEffect) {
      const labels: Record<string, string> = {
        RAINBOW_RAINBOW: 'RAINBOW SUPERNOVA',
        RAINBOW_BOMB: 'SUGAR BOMB STORM',
        RAINBOW_STRIPED: 'RIBBON CASCADE',
        RAINBOW_FLAVOR: 'RAINBOW SWEEP',
        BOMB_BOMB: 'MEGA WAFER BLAST',
        BOMB_STRIPED: 'TRIPLE CROSS BEAM',
        BOMB_SUPER: 'GRAND SUNDAE BLAST',
        SUPER_SUPER: 'ULTIMATE PARFAIT',
        STRIPED_STRIPED: 'CROSS RIBBON',
        GIANT_BLAST: 'GIANT SCOOP CRUSH',
      };
      this.callbacks.onComboBanner(this.comboStep, event.multiplier, labels[event.comboComboEffect]);
    } else if (this.comboStep >= 2) {
      this.callbacks.onComboBanner(this.comboStep, event.multiplier);
    }

    this.pushHud(true);
  }

  private beginGravityAndRefill(): void {
    // Clean up cleared visuals
    for (const [id, vis] of this.pieceVisuals.entries()) {
      if (vis.clearing) {
        this.piecesGroup.remove(vis.group);
        this.pieceVisuals.delete(id);
      }
    }

    this.pendingFallMoves = applyGravityAndRefill(this.board, this.rng);
    for (const fm of this.pendingFallMoves) {
      const cell = this.board.cells[fm.toR][fm.toC];
      const piece = cell.piece;
      if (!piece) continue;
      const toW = this.cellToWorld(fm.toR, fm.toC);
      const fromW = this.cellToWorld(fm.fromR, fm.fromC);

      if (fm.isNew || !this.pieceVisuals.has(piece.id)) {
        const group = this.scoopFactory.createScoopMesh(piece);
        group.position.set(fromW.x, BOARD_Y + Math.max(0.8, (fm.toR - fm.fromR) * 0.65), toW.z - Math.max(0.8, (fm.toR - fm.fromR) * 0.65));
        this.piecesGroup.add(group);
        this.pieceVisuals.set(piece.id, {
          group,
          pieceId: piece.id,
          r: fm.toR,
          c: fm.toC,
          targetX: toW.x,
          targetY: BOARD_Y,
          targetZ: toW.z,
          scaleTarget: 1,
          squash: 0.18,
          squashVel: 0,
          bobPhase: Math.random() * Math.PI * 2,
          clearing: false,
          clearTimer: 0,
          special: piece.special,
        });
      } else {
        const vis = this.pieceVisuals.get(piece.id)!;
        vis.r = fm.toR;
        vis.c = fm.toC;
        vis.targetX = toW.x;
        vis.targetZ = toW.z;
        vis.targetY = BOARD_Y;
        vis.squash = -0.14;
      }
    }

    this.phase = 'FALLING';
    this.fallTimer = 0.24;
  }

  private performCascadeCheck(): void {
    const matches = findMatches(this.board);
    if (matches.length > 0) {
      this.comboStep++;
      const event = resolveMatches(this.board, matches, this.comboStep, this.rng);
      this.presentClearEvent(event, false);
      return;
    }

    // Board stabilized!
    this.comboStep = 0;
    this.hintTimer = 0;

    // Check objective win/loss conditions
    if (this.mode !== 'ZEN' && this.mode !== 'ENDLESS' && this.mode !== 'TIME_ATTACK') {
      if (areObjectivesComplete(this.level.objectives, this.progress)) {
        // Bonus points for remaining moves!
        const bonus = this.movesLeft * 250;
        this.score += bonus;
        this.phase = 'LEVEL_END';
        this.pushHud(true);
        audioManager.playVictory();
        this.callbacks.onLevelEnd(true, this.score);
        return;
      }
      if (this.movesLeft <= 0) {
        this.phase = 'LEVEL_END';
        this.pushHud(true);
        audioManager.playGameOver();
        this.callbacks.onLevelEnd(false, this.score, 'Out of moves');
        return;
      }
    }

    // Dead-board detection & automatic reshuffle
    if (findAllValidMoves(this.board).length === 0) {
      reshuffleBoard(this.board, this.rng);
      this.rebuildAllPieceMeshes(true);
      this.pushPopup(
        { r: Math.floor(this.board.rows / 2), c: Math.floor(this.board.cols / 2) },
        'Auto Shuffle!',
        undefined,
        '#8A5AD9',
        1.15,
      );
      this.phase = 'RESHUFFLING';
      this.reshuffleTimer = 0.45;
      return;
    }

    this.phase = 'IDLE';
    this.pushHud(true);
  }

  private getCellFromEvent(e: PointerEvent): CellCoord | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitboxMeshes, false);
    if (hits.length === 0) return null;
    return hits[0].object.userData.coord as CellCoord;
  }

  private onPointerDown = (e: PointerEvent): void => {
    audioManager.unlock();
    if (this.isTitleMode || this.paused) return;
    if (this.phase !== 'IDLE' && this.phase !== 'SELECTED') return;
    const coord = this.getCellFromEvent(e);
    if (!coord) return;
    this.isPointerDown = true;
    this.dragStartCell = coord;
    this.dragStartClient = { x: e.clientX, y: e.clientY };

    if (!this.selectedCell) {
      if (canSwapCell(this.board, coord.r, coord.c)) {
        this.selectedCell = coord;
        this.phase = 'SELECTED';
        this.positionSelectionRing(coord);
        audioManager.playSelect();
        const p = this.board.cells[coord.r][coord.c].piece;
        if (p) {
          const vis = this.pieceVisuals.get(p.id);
          if (vis) vis.squash = 0.2;
        }
      } else {
        audioManager.playInvalidSwap();
      }
    } else if (this.selectedCell.r === coord.r && this.selectedCell.c === coord.c) {
      this.selectedCell = null;
      this.selectionRing.visible = false;
      this.phase = 'IDLE';
    } else if (isAdjacent(this.selectedCell, coord)) {
      this.attemptSwap(this.selectedCell, coord);
      this.isPointerDown = false;
      this.dragStartCell = null;
    } else if (canSwapCell(this.board, coord.r, coord.c)) {
      this.selectedCell = coord;
      this.positionSelectionRing(coord);
      audioManager.playSelect();
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.isTitleMode || this.paused) return;

    // Drag-to-swap detection
    if (this.isPointerDown && this.dragStartCell && (this.phase === 'IDLE' || this.phase === 'SELECTED')) {
      const dx = e.clientX - this.dragStartClient.x;
      const dy = e.clientY - this.dragStartClient.y;
      const thresh = 22;
      if (Math.hypot(dx, dy) >= thresh) {
        let target: CellCoord | null = null;
        if (Math.abs(dx) > Math.abs(dy)) {
          target = { r: this.dragStartCell.r, c: this.dragStartCell.c + (dx > 0 ? 1 : -1) };
        } else {
          target = { r: this.dragStartCell.r + (dy > 0 ? 1 : -1), c: this.dragStartCell.c };
        }
        if (
          target.r >= 0 &&
          target.r < this.board.rows &&
          target.c >= 0 &&
          target.c < this.board.cols
        ) {
          this.attemptSwap(this.dragStartCell, target);
        }
        this.isPointerDown = false;
        this.dragStartCell = null;
        return;
      }
    }

    // Throttled pointer cursor affordance
    const now = performance.now();
    if (now - this.lastHoverMove < 50) return;
    this.lastHoverMove = now;
    const hover = this.getCellFromEvent(e);
    this.renderer.domElement.style.cursor =
      hover && canSwapCell(this.board, hover.r, hover.c) ? 'pointer' : 'default';
  };

  private onPointerUp = (): void => {
    this.isPointerDown = false;
    this.dragStartCell = null;
  };

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const lowPower = this.isSoftwareGl || (navigator.hardwareConcurrency ?? 8) <= 4 || w <= 720;
    const nextRatio = lowPower
      ? Math.min(window.devicePixelRatio || 1, 1.25)
      : Math.min(window.devicePixelRatio || 1, 1.75);
    if (Math.abs(nextRatio - this.currentPixelRatio) > 0.01) {
      this.currentPixelRatio = nextRatio;
      this.renderer.setPixelRatio(nextRatio);
    }
    if (lowPower !== this.isLowPowerDevice) {
      this.isLowPowerDevice = lowPower;
      this.renderer.shadowMap.enabled = !lowPower;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.fitCameraToBoard();
  };

  private onVisibilityChange = (): void => {
    this.isPageHidden = document.hidden;
    this.lastFrameTime = performance.now();
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private positionSelectionRing(coord: CellCoord): void {
    const { x, z } = this.cellToWorld(coord.r, coord.c);
    this.selectionRing.position.set(x, 0.08, z);
    this.selectionRing.visible = true;
  }

  private bindEvents(): void {
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('resize', this.onResize, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    // Window resize misses parent/layout changes (mobile address-bar, orientation,
    // split-screen and responsive overlays). Observe the actual render surface too.
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }
    this.onResize();
    el.addEventListener('webglcontextlost', this.onContextLost);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      if (this.isPageHidden) {
        this.frameId = window.setTimeout(tick, 250);
        return;
      }
      const now = performance.now();
      const rawDt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number): void {
    this.elapsed += dt;

    // Atmospheric gentle camera sway on Title screen
    if (this.isTitleMode) {
      const swayX = Math.sin(this.elapsed * 0.32) * 2.2;
      const swayZ = 7.4 + Math.cos(this.elapsed * 0.24) * 0.8;
      // Offset camera target slightly left so the live 3D board frames the right half beautifully
      this.camPosTarget.set(swayX - 1.6, 8.2, swayZ);
      this.camLookTarget.set(-1.35, 0.0, 0.15);
    }

    // Time attack countdown
    if (!this.isTitleMode && !this.paused && this.mode === 'TIME_ATTACK' && this.phase !== 'LEVEL_END') {
      this.timeLeftSec = Math.max(0, this.timeLeftSec - dt);
      if (this.timeLeftSec <= 0) {
        this.phase = 'LEVEL_END';
        this.pushHud(true);
        const won = this.score >= this.level.starThresholds[0];
        if (won) audioManager.playVictory();
        else audioManager.playGameOver();
        this.callbacks.onLevelEnd(won, this.score, won ? undefined : 'Time is up!');
      } else {
        this.pushHud(false);
      }
    }

    // Idle auto-hint
    if (!this.isTitleMode && !this.paused && (this.phase === 'IDLE' || this.phase === 'SELECTED')) {
      if (!this.hintPair) {
        this.hintTimer += dt;
        if (this.hintTimer >= this.idleHintDelay) {
          this.hintPair = findBestHintMove(this.board);
          this.hintTimer = 0;
        }
      }
    }

    if (this.hintPair) {
      for (let i = 0; i < 2; i++) {
        const { x, z } = this.cellToWorld(this.hintPair[i].r, this.hintPair[i].c);
        this.hintRings[i].position.set(x, 0.09, z);
        this.hintRings[i].visible = true;
        const pulse = 0.94 + Math.sin(this.elapsed * 5.2) * 0.09;
        this.hintRings[i].scale.setScalar(pulse);
      }
    } else {
      this.hintRings[0].visible = false;
      this.hintRings[1].visible = false;
    }

    // State machine timers
    if (!this.paused) {
      if (this.phase === 'SWAPPING') {
        this.swapTimer -= dt;
        if (this.swapTimer <= 0) this.finalizeSwapCheck();
      } else if (this.phase === 'REVERTING') {
        this.swapTimer -= dt;
        if (this.swapTimer <= 0) {
          this.swapPair = null;
          this.phase = 'IDLE';
        }
      } else if (this.phase === 'CLEARING') {
        this.clearTimer -= dt;
        if (this.clearTimer <= 0) this.beginGravityAndRefill();
      } else if (this.phase === 'FALLING') {
        this.fallTimer -= dt;
        if (this.fallTimer <= 0) {
          audioManager.playLand();
          this.phase = 'CASCADE_CHECK';
          this.performCascadeCheck();
        }
      } else if (this.phase === 'RESHUFFLING') {
        this.reshuffleTimer -= dt;
        if (this.reshuffleTimer <= 0) this.phase = 'IDLE';
      }
    }

    // Update piece transforms with smooth exponential damping & spring squash-and-stretch
    const dampK = this.phase === 'SWAPPING' || this.phase === 'REVERTING' ? 22 : 16;
    const alpha = 1 - Math.exp(-dampK * dt);
    const selPulse = 1 + Math.sin(this.elapsed * 6.5) * 0.05;
    if (this.selectionRing.visible) this.selectionRing.scale.setScalar(selPulse);

    for (const vis of this.pieceVisuals.values()) {
      vis.group.position.x = THREE.MathUtils.lerp(vis.group.position.x, vis.targetX, alpha);
      vis.group.position.z = THREE.MathUtils.lerp(vis.group.position.z, vis.targetZ, alpha);
      vis.group.position.y = THREE.MathUtils.lerp(vis.group.position.y, vis.targetY, alpha);

      if (vis.clearing) {
        vis.clearTimer -= dt;
        const s = Math.max(0.01, vis.clearTimer / 0.2);
        vis.group.scale.set(s * 1.25, s * 1.25, s * 1.25);
        continue;
      }

      // Spring physics for squash & stretch
      const stiffness = 220;
      const damping = 16;
      const force = -stiffness * vis.squash - damping * vis.squashVel;
      vis.squashVel += force * dt;
      vis.squash += vis.squashVel * dt;

      const isSel =
        this.selectedCell !== null &&
        this.selectedCell.r === vis.r &&
        this.selectedCell.c === vis.c;
      const targetS = isSel ? 1.13 : vis.scaleTarget;
      const curS = THREE.MathUtils.lerp(vis.group.scale.y, targetS * (1 + vis.squash), 1 - Math.exp(-18 * dt));
      const xzS = targetS * (1 - vis.squash * 0.48);
      vis.group.scale.set(
        THREE.MathUtils.lerp(vis.group.scale.x, xzS, 1 - Math.exp(-18 * dt)),
        Math.max(0.25, curS),
        THREE.MathUtils.lerp(vis.group.scale.z, xzS, 1 - Math.exp(-18 * dt)),
      );

      // Gentle idle animation on special ornaments
      const visual = vis.group.getObjectByName('visual');
      if (visual) {
        const spin = visual.getObjectByName('spinAccent');
        if (spin) spin.rotation.y += dt * 2.4;
        const ring = visual.getObjectByName('orbitRing');
        if (ring) ring.rotation.z += dt * 1.8;
        if (!this.cosmetics.reducedMotion) {
          visual.position.y = Math.sin(this.elapsed * 2.2 + vis.bobPhase) * 0.018;
        }
      }
    }

    // Update pooled particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const t = 1 - p.age / p.life;
      p.mesh.scale.setScalar(Math.max(0.01, p.scale0 * t));
    }

    // Update cream beam & ring blast effects
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      const progress = b.age / b.life;
      if (progress >= 1) {
        this.vfxGroup.remove(b.mesh);
        (b.mesh.material as THREE.Material).dispose();
        this.beams.splice(i, 1);
        continue;
      }
      const mat = b.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - progress) * 0.9;
      if (b.kind === 'RING') {
        b.mesh.scale.setScalar(0.8 + progress * 4.4);
      } else if (b.kind === 'ROW') {
        b.mesh.scale.z = 1.15 - progress * 0.85;
      } else if (b.kind === 'COL') {
        b.mesh.scale.x = 1.15 - progress * 0.85;
      }
    }

    // Smooth camera damping + decaying screen shake
    const camAlpha = 1 - Math.exp(-5.5 * dt);
    _vec3A.copy(this.camPosTarget);
    if (this.shakeIntensity > 0.002) {
      _vec3A.x += (Math.random() - 0.5) * this.shakeIntensity * 2;
      _vec3A.y += (Math.random() - 0.5) * this.shakeIntensity * 1.4;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.45);
    }
    this.camera.position.lerp(_vec3A, camAlpha);
    _vec3B.copy(this.camLookTarget);
    this.camLookCurrent.lerp(_vec3B, camAlpha);
    this.camera.lookAt(this.camLookCurrent);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    el.removeEventListener('webglcontextlost', this.onContextLost);

    this.scoopFactory.dispose();
    this.textures.dispose();
    for (const particle of this.particles) {
      const material = particle.mesh.material;
      if (Array.isArray(material)) material.forEach((item) => item.dispose());
      else material.dispose();
    }
    for (const beam of this.beams) {
      const material = beam.mesh.material;
      if (Array.isArray(material)) material.forEach((item) => item.dispose());
      else material.dispose();
    }
    this.beams.length = 0;
    this.selectionRing.geometry.dispose();
    this.hintRings[0].geometry.dispose();
    const selectionMaterial = this.selectionRing.material;
    if (Array.isArray(selectionMaterial)) selectionMaterial.forEach((item) => item.dispose());
    else selectionMaterial.dispose();
    for (const ring of this.hintRings) {
      const material = ring.material;
      if (Array.isArray(material)) material.forEach((item) => item.dispose());
      else material.dispose();
    }
    this.particleGeo.dispose();
    this.beamGeo.dispose();
    this.ringGeo.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (el.parentElement === this.container) {
      this.container.removeChild(el);
    }
  }
}
