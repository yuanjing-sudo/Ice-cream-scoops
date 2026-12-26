import * as THREE from 'three';
import { FLAVORS } from '../game/flavors';
import type { BaseFlavorId, Piece, SpecialPieceType } from '../game/types';
import type { TextureLibrary } from './textures';

/**
 * Composite 3–12 part procedural 3D ice cream scoops and obstacle models.
 * Every scoop sits pivoted cleanly above its tile center with soft contact shadow,
 * ruffled creamy base skirt, swirled dome geometry, flavor-specific garnish,
 * and distinct silhouette markers for every special piece type.
 */

export class ScoopFactory {
  private textures: TextureLibrary;
  private sharedGeo: {
    dome: THREE.SphereGeometry;
    skirt: THREE.TorusGeometry;
    skirtRuffle: THREE.SphereGeometry;
    cap: THREE.SphereGeometry;
    berry: THREE.SphereGeometry;
    chip: THREE.BoxGeometry;
    waferStick: THREE.CylinderGeometry;
    leaf: THREE.SphereGeometry;
    drizzle: THREE.TorusGeometry;
    cookie: THREE.CylinderGeometry;
    sprinkle: THREE.CapsuleGeometry;
    stripeBand: THREE.TorusGeometry;
    bombCone: THREE.LatheGeometry;
    sundaeCup: THREE.LatheGeometry;
    goldCrown: THREE.TorusGeometry;
    orbitRing: THREE.TorusGeometry;
    iceBlock: THREE.BoxGeometry;
    waffleBlock: THREE.BoxGeometry;
    barrierSlab: THREE.BoxGeometry;
    caramelRibbon: THREE.TorusGeometry;
    lockBar: THREE.BoxGeometry;
    lockPadlock: THREE.BoxGeometry;
    lockShackle: THREE.TorusGeometry;
    shadowPlane: THREE.PlaneGeometry;
    starGem: THREE.OctahedronGeometry;
  };
  private flavorMats: Record<BaseFlavorId, THREE.MeshPhysicalMaterial>;
  private rainbowMat: THREE.MeshPhysicalMaterial;
  private goldMat: THREE.MeshStandardMaterial;
  private chocolateGlazeMat: THREE.MeshPhysicalMaterial;
  private waferMat: THREE.MeshStandardMaterial;
  private berryMat: THREE.MeshPhysicalMaterial;
  private leafMat: THREE.MeshStandardMaterial;
  private creamWhiteMat: THREE.MeshPhysicalMaterial;
  private iceMat: THREE.MeshPhysicalMaterial;
  private frozenMat: THREE.MeshPhysicalMaterial;
  private waffleMat: THREE.MeshStandardMaterial;
  private barrierMat: THREE.MeshPhysicalMaterial;
  private caramelMat: THREE.MeshPhysicalMaterial;
  private lockMetalMat: THREE.MeshStandardMaterial;
  private shadowMat: THREE.MeshBasicMaterial;
  private scoopStyle = 'scoop_classic';
  private scoopTopping = 'top_none';

  constructor(textures: TextureLibrary) {
    this.textures = textures;

    // Sculpted ruffled dome silhouette (gentle organic swirl bumps)
    const dome = new THREE.SphereGeometry(0.36, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.68);
    const pos = dome.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      const rScale = 1 + 0.045 * Math.sin(angle * 6 + y * 5) * (1 - y * 1.4);
      pos.setXYZ(i, x * rScale, y * 1.08, z * rScale);
    }
    dome.computeVertexNormals();

    // Waffle cone base cup via LatheGeometry
    const bombPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.28, 0.0),
      new THREE.Vector2(0.35, 0.16),
      new THREE.Vector2(0.33, 0.24),
      new THREE.Vector2(0.29, 0.24),
    ];
    const bombCone = new THREE.LatheGeometry(bombPts, 20);

    // Super Sundae fluted cup via LatheGeometry
    const cupPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.26, 0.0),
      new THREE.Vector2(0.31, 0.08),
      new THREE.Vector2(0.24, 0.14),
      new THREE.Vector2(0.4, 0.3),
      new THREE.Vector2(0.36, 0.31),
    ];
    const sundaeCup = new THREE.LatheGeometry(cupPts, 20);

    this.sharedGeo = {
      dome,
      skirt: new THREE.TorusGeometry(0.34, 0.078, 10, 22),
      skirtRuffle: new THREE.SphereGeometry(0.095, 10, 8),
      cap: new THREE.SphereGeometry(0.37, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.34),
      berry: new THREE.SphereGeometry(0.085, 12, 10),
      chip: new THREE.BoxGeometry(0.085, 0.04, 0.065),
      waferStick: new THREE.CylinderGeometry(0.04, 0.036, 0.38, 10),
      leaf: new THREE.SphereGeometry(0.068, 10, 8),
      drizzle: new THREE.TorusGeometry(0.22, 0.028, 8, 22),
      cookie: new THREE.CylinderGeometry(0.11, 0.11, 0.05, 14),
      sprinkle: new THREE.CapsuleGeometry(0.018, 0.06, 4, 6),
      stripeBand: new THREE.TorusGeometry(0.365, 0.046, 10, 26),
      bombCone,
      sundaeCup,
      goldCrown: new THREE.TorusGeometry(0.375, 0.032, 10, 28),
      orbitRing: new THREE.TorusGeometry(0.44, 0.022, 8, 32),
      iceBlock: new THREE.BoxGeometry(0.88, 0.16, 0.88),
      waffleBlock: new THREE.BoxGeometry(0.84, 0.56, 0.84),
      barrierSlab: new THREE.BoxGeometry(0.86, 0.62, 0.86),
      caramelRibbon: new THREE.TorusGeometry(0.36, 0.058, 8, 22),
      lockBar: new THREE.BoxGeometry(0.88, 0.08, 0.08),
      lockPadlock: new THREE.BoxGeometry(0.24, 0.2, 0.12),
      lockShackle: new THREE.TorusGeometry(0.075, 0.024, 8, 16, Math.PI),
      shadowPlane: new THREE.PlaneGeometry(0.86, 0.86),
      starGem: new THREE.OctahedronGeometry(0.11, 0),
    };

    this.flavorMats = {} as Record<BaseFlavorId, THREE.MeshPhysicalMaterial>;
    for (const id of Object.keys(FLAVORS) as BaseFlavorId[]) {
      const f = FLAVORS[id];
      this.flavorMats[id] = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: textures.scoopAlbedo[id],
        bumpMap: textures.scoopBump,
        bumpScale: 0.03,
        roughness: f.roughness,
        metalness: 0.02,
        clearcoat: f.clearcoat,
        clearcoatRoughness: 0.32,
      });
    }

    this.rainbowMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.rainbowAlbedo,
      bumpMap: textures.scoopBump,
      bumpScale: 0.025,
      roughness: 0.22,
      metalness: 0.12,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      emissive: new THREE.Color('#FF9EBB'),
      emissiveIntensity: 0.18,
    });

    this.goldMat = new THREE.MeshStandardMaterial({
      color: '#FFD166',
      metalness: 0.86,
      roughness: 0.22,
      emissive: '#8A5A00',
      emissiveIntensity: 0.16,
    });

    this.chocolateGlazeMat = new THREE.MeshPhysicalMaterial({
      color: '#462418',
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
    });

    this.waferMat = new THREE.MeshStandardMaterial({
      color: '#DFAA70',
      map: textures.waffleAlbedo,
      bumpMap: textures.waffleBump,
      bumpScale: 0.04,
      roughness: 0.72,
      metalness: 0.02,
    });

    this.berryMat = new THREE.MeshPhysicalMaterial({
      color: '#C9184A',
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.85,
    });

    this.leafMat = new THREE.MeshStandardMaterial({
      color: '#349B68',
      roughness: 0.62,
      metalness: 0.0,
    });

    this.creamWhiteMat = new THREE.MeshPhysicalMaterial({
      color: '#FFF9F2',
      roughness: 0.45,
      clearcoat: 0.25,
    });

    this.iceMat = new THREE.MeshPhysicalMaterial({
      color: '#B8ECFF',
      map: textures.iceAlbedo,
      transparent: true,
      opacity: 0.72,
      roughness: 0.12,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    });

    this.frozenMat = new THREE.MeshPhysicalMaterial({
      color: '#D4F2FF',
      map: textures.iceAlbedo,
      transparent: true,
      opacity: 0.56,
      roughness: 0.15,
      metalness: 0.08,
      clearcoat: 0.95,
      depthWrite: false,
    });

    this.waffleMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      map: textures.waffleAlbedo,
      bumpMap: textures.waffleBump,
      bumpScale: 0.07,
      roughness: 0.74,
      metalness: 0.02,
    });

    this.barrierMat = new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      map: textures.chocolateBarrierAlbedo,
      roughness: 0.28,
      metalness: 0.06,
      clearcoat: 0.65,
      clearcoatRoughness: 0.24,
    });

    this.caramelMat = new THREE.MeshPhysicalMaterial({
      color: '#E59638',
      map: textures.caramelAlbedo,
      transparent: true,
      opacity: 0.88,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.95,
    });

    this.lockMetalMat = new THREE.MeshStandardMaterial({
      color: '#B88944',
      metalness: 0.88,
      roughness: 0.26,
    });

    this.shadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    });
  }

  public setScoopStyle(styleId: string): void {
    this.scoopStyle = styleId;
    for (const id of Object.keys(FLAVORS) as BaseFlavorId[]) {
      const f = FLAVORS[id];
      const mat = this.flavorMats[id];
      if (styleId === 'scoop_glazed') {
        mat.roughness = 0.18;
        mat.clearcoat = 0.92;
        mat.clearcoatRoughness = 0.1;
        mat.bumpScale = 0.018;
      } else if (styleId === 'scoop_gelato') {
        mat.roughness = 0.68;
        mat.clearcoat = 0.05;
        mat.bumpScale = 0.06;
      } else if (styleId === 'scoop_gilded') {
        mat.roughness = 0.3;
        mat.clearcoat = 0.58;
        mat.bumpScale = 0.032;
      } else if (styleId === 'scoop_sorbet') {
        mat.roughness = 0.28;
        mat.clearcoat = 0.65;
        mat.clearcoatRoughness = 0.2;
        mat.bumpScale = 0.042;
      } else if (styleId === 'scoop_porcelain') {
        mat.roughness = 0.14;
        mat.clearcoat = 1.0;
        mat.clearcoatRoughness = 0.06;
        mat.bumpScale = 0.012;
      } else {
        mat.roughness = f.roughness;
        mat.clearcoat = f.clearcoat;
        mat.bumpScale = 0.03;
      }
    }
  }

  public setScoopTopping(toppingId: string): void {
    this.scoopTopping = toppingId || 'top_none';
  }

  public createScoopMesh(piece: Piece): THREE.Group {
    const group = new THREE.Group();
    group.userData.pieceId = piece.id;
    const info = FLAVORS[piece.flavor];

    // Contact shadow plane flush above tile
    const shadow = new THREE.Mesh(this.sharedGeo.shadowPlane, this.shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    group.add(shadow);

    const visual = new THREE.Group();
    visual.name = 'visual';
    group.add(visual);

    const isRainbow = piece.special === 'RAINBOW';
    const isGiant = piece.special === 'GIANT';
    const isSuper = piece.special === 'SUPER_SUNDAE';
    const isBomb = piece.special === 'BOMB';

    const baseMat = isRainbow ? this.rainbowMat : this.flavorMats[piece.flavor];

    // 1. Primary silhouette dome
    const domeY = isSuper ? 0.25 : isBomb ? 0.16 : 0.13;
    const dome = new THREE.Mesh(this.sharedGeo.dome, baseMat);
    dome.position.y = domeY;
    dome.castShadow = true;
    dome.receiveShadow = true;
    visual.add(dome);

    // 2. Creamy ruffled scoop skirt (multiple soft rounded lobes!)
    const skirt = new THREE.Mesh(this.sharedGeo.skirt, baseMat);
    skirt.rotation.x = Math.PI / 2;
    skirt.position.y = domeY + 0.015;
    skirt.castShadow = true;
    visual.add(skirt);

    const ruffleCount = isRainbow || isSuper ? 8 : 6;
    for (let i = 0; i < ruffleCount; i++) {
      const ang = (i / ruffleCount) * Math.PI * 2;
      const lobe = new THREE.Mesh(this.sharedGeo.skirtRuffle, baseMat);
      lobe.position.set(Math.cos(ang) * 0.34, domeY - 0.01, Math.sin(ang) * 0.34);
      lobe.scale.set(1.05, 0.72, 1.05);
      visual.add(lobe);
    }

    // 3. Flavor-specific or Equipped Rare Aesthetic 3D Topping
    if (!isRainbow && piece.special === 'NONE') {
      if (this.scoopTopping !== 'top_none') {
        this.applyEquippedTopping(visual, domeY, piece.flavor);
      } else if (info.topping === 'berry') {
        const berry = new THREE.Mesh(this.sharedGeo.berry, piece.flavor === 'blueberry' ? new THREE.MeshPhysicalMaterial({ color: '#3B4899', roughness: 0.25, clearcoat: 0.7 }) : this.berryMat);
        berry.position.set(0, domeY + 0.37, 0);
        visual.add(berry);
        const leaf = new THREE.Mesh(this.sharedGeo.leaf, this.leafMat);
        leaf.position.set(0.06, domeY + 0.42, 0.02);
        leaf.scale.set(1.1, 0.32, 0.65);
        leaf.rotation.z = -0.35;
        visual.add(leaf);
      } else if (info.topping === 'leaf') {
        for (let i = 0; i < 2; i++) {
          const leaf = new THREE.Mesh(this.sharedGeo.leaf, this.leafMat);
          leaf.position.set(i === 0 ? -0.05 : 0.06, domeY + 0.37, 0.02);
          leaf.scale.set(1.25, 0.3, 0.7);
          leaf.rotation.set(0.2, i === 0 ? 0.5 : -0.6, i === 0 ? 0.38 : -0.35);
          visual.add(leaf);
        }
        const chip = new THREE.Mesh(this.sharedGeo.chip, this.chocolateGlazeMat);
        chip.position.set(0.14, domeY + 0.28, 0.14);
        chip.rotation.set(0.4, 0.5, 0.2);
        visual.add(chip);
      } else if (info.topping === 'chips') {
        for (let i = 0; i < 3; i++) {
          const a = i * 2.1 + 0.4;
          const chip = new THREE.Mesh(this.sharedGeo.chip, this.chocolateGlazeMat);
          chip.position.set(Math.cos(a) * 0.16, domeY + 0.31, Math.sin(a) * 0.16);
          chip.rotation.set(0.5, a, 0.3);
          visual.add(chip);
        }
      } else if (info.topping === 'cookie') {
        const cookie = new THREE.Mesh(this.sharedGeo.cookie, new THREE.MeshStandardMaterial({ color: '#2F201B', roughness: 0.78 }));
        cookie.position.set(0.08, domeY + 0.35, -0.02);
        cookie.rotation.set(0.35, 0.2, -0.45);
        visual.add(cookie);
      } else if (info.topping === 'drizzle') {
        const drizzle = new THREE.Mesh(
          this.sharedGeo.drizzle,
          piece.flavor === 'caramel' ? this.caramelMat : new THREE.MeshPhysicalMaterial({ color: '#FFE599', roughness: 0.22, clearcoat: 0.8 }),
        );
        drizzle.rotation.x = Math.PI / 2;
        drizzle.position.y = domeY + 0.25;
        visual.add(drizzle);
      } else if (info.topping === 'sprinkles') {
        const spCols = ['#FFE066', '#69D6B0', '#6BA8FF', '#FFFFFF'];
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2;
          const sp = new THREE.Mesh(
            this.sharedGeo.sprinkle,
            new THREE.MeshStandardMaterial({ color: spCols[i % spCols.length], roughness: 0.28 }),
          );
          sp.position.set(Math.cos(ang) * 0.16, domeY + 0.32, Math.sin(ang) * 0.16);
          sp.rotation.set(Math.PI / 2 + 0.3, ang, 0.4);
          visual.add(sp);
        }
      } else {
        // Classic cream rosette + angled mini wafer stick on vanilla / pistachio / matcha
        const tuft = new THREE.Mesh(this.sharedGeo.berry, this.creamWhiteMat);
        tuft.position.set(0, domeY + 0.35, 0);
        tuft.scale.set(1.1, 0.85, 1.1);
        visual.add(tuft);
        if (piece.flavor === 'vanilla') {
          const stick = new THREE.Mesh(this.sharedGeo.waferStick, this.waferMat);
          stick.position.set(0.14, domeY + 0.34, -0.06);
          stick.rotation.z = -0.42;
          visual.add(stick);
        }
      }
    }

    // 4. Optional Gilded cosmetic rim ring
    if (this.scoopStyle === 'scoop_gilded' || piece.modifiers.includes('golden')) {
      const crown = new THREE.Mesh(this.sharedGeo.goldCrown, this.goldMat);
      crown.rotation.x = Math.PI / 2;
      crown.position.y = domeY + 0.09;
      visual.add(crown);
    }

    // 5. Piece garnish modifiers
    if (piece.modifiers.includes('chocolateCovered')) {
      const cap = new THREE.Mesh(this.sharedGeo.cap, this.chocolateGlazeMat);
      cap.position.y = domeY + 0.04;
      visual.add(cap);
    }
    if (piece.modifiers.includes('sprinkleCovered')) {
      const spCols = ['#FF6B8A', '#FFE066', '#5AC8FA', '#9BF6FF'];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.3;
        const sp = new THREE.Mesh(
          this.sharedGeo.sprinkle,
          new THREE.MeshStandardMaterial({ color: spCols[i % spCols.length], roughness: 0.2 }),
        );
        sp.position.set(Math.cos(ang) * 0.22, domeY + 0.28, Math.sin(ang) * 0.22);
        sp.rotation.set(0.8, ang, 0.4);
        visual.add(sp);
      }
    }

    // 6. Special Piece iconic silhouettes & animated accents
    this.addSpecialOrnaments(visual, piece.special, domeY, info.color);

    // 7. Giant scoop scale
    if (isGiant) {
      visual.scale.setScalar(1.22);
    }

    return group;
  }

  private applyEquippedTopping(visual: THREE.Group, domeY: number, flavor: BaseFlavorId): void {
    const id = this.scoopTopping;
    const pearlMat = new THREE.MeshPhysicalMaterial({
      color: '#FFF9F0',
      roughness: 0.16,
      metalness: 0.22,
      clearcoat: 0.9,
    });
    const roseMat = new THREE.MeshPhysicalMaterial({
      color: '#E55A82',
      roughness: 0.34,
      clearcoat: 0.52,
    });
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: '#C8F0FF',
      roughness: 0.1,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    });

    if (id === 'top_pearl_sugar') {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(this.sharedGeo.berry, pearlMat);
        p.scale.setScalar(0.55);
        p.position.set(Math.cos(ang) * 0.19, domeY + 0.3, Math.sin(ang) * 0.19);
        visual.add(p);
      }
      const center = new THREE.Mesh(this.sharedGeo.berry, pearlMat);
      center.scale.setScalar(0.75);
      center.position.set(0, domeY + 0.38, 0);
      visual.add(center);
    } else if (id === 'top_sprinkle_confetti') {
      const cols = ['#FF6B8A', '#FFE066', '#69D6B0', '#6BA8FF', '#B784F7'];
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const sp = new THREE.Mesh(
          this.sharedGeo.sprinkle,
          new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.25 }),
        );
        sp.position.set(Math.cos(ang) * (i % 2 === 0 ? 0.15 : 0.22), domeY + 0.32, Math.sin(ang) * (i % 2 === 0 ? 0.15 : 0.22));
        sp.rotation.set(Math.PI / 2 + 0.35, ang, 0.4);
        visual.add(sp);
      }
    } else if (id === 'top_cocoa_curl') {
      const stick = new THREE.Mesh(this.sharedGeo.waferStick, this.chocolateGlazeMat);
      stick.position.set(0.11, domeY + 0.35, -0.04);
      stick.rotation.set(0.18, 0.2, -0.5);
      visual.add(stick);
      const collar = new THREE.Mesh(this.sharedGeo.drizzle, this.waferMat);
      collar.rotation.x = Math.PI / 2;
      collar.scale.setScalar(0.38);
      collar.position.set(0.06, domeY + 0.28, -0.02);
      visual.add(collar);
    } else if (id === 'top_honey_drizzle') {
      const ring = new THREE.Mesh(this.sharedGeo.drizzle, new THREE.MeshPhysicalMaterial({
        color: '#F4B43A',
        roughness: 0.14,
        clearcoat: 0.95,
      }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = domeY + 0.26;
      ring.scale.setScalar(1.05);
      visual.add(ring);
      const drop = new THREE.Mesh(this.sharedGeo.berry, this.goldMat);
      drop.scale.set(0.65, 0.85, 0.65);
      drop.position.set(0, domeY + 0.37, 0);
      visual.add(drop);
    } else if (id === 'top_ruby_cherry') {
      const cherry = new THREE.Mesh(this.sharedGeo.berry, this.berryMat);
      cherry.scale.setScalar(1.18);
      cherry.position.set(0, domeY + 0.39, 0);
      visual.add(cherry);
      const stem = new THREE.Mesh(this.sharedGeo.waferStick, this.leafMat);
      stem.scale.set(0.3, 0.65, 0.3);
      stem.position.set(0.06, domeY + 0.5, 0);
      stem.rotation.z = -0.45;
      visual.add(stem);
    } else if (id === 'top_mint_rosette') {
      const tuft = new THREE.Mesh(this.sharedGeo.berry, this.creamWhiteMat);
      tuft.scale.set(1.25, 0.95, 1.25);
      tuft.position.set(0, domeY + 0.36, 0);
      visual.add(tuft);
      for (let i = 0; i < 2; i++) {
        const leaf = new THREE.Mesh(this.sharedGeo.leaf, this.leafMat);
        leaf.scale.set(1.35, 0.28, 0.72);
        leaf.position.set(i === 0 ? -0.1 : 0.1, domeY + 0.36, 0.04);
        leaf.rotation.set(0.2, i === 0 ? 0.55 : -0.55, i === 0 ? 0.45 : -0.45);
        visual.add(leaf);
      }
    } else if (id === 'top_waffle_fan') {
      const fan = new THREE.Mesh(this.sharedGeo.cookie, this.waferMat);
      fan.scale.set(1.5, 0.75, 1.2);
      fan.position.set(0.07, domeY + 0.39, -0.05);
      fan.rotation.set(1.15, 0.2, -0.25);
      visual.add(fan);
    } else if (id === 'top_mini_macaron') {
      const macMat = new THREE.MeshPhysicalMaterial({
        color: flavor === 'strawberry' ? '#F7C6D4' : '#F48CA4',
        roughness: 0.42,
        clearcoat: 0.2,
      });
      const b1 = new THREE.Mesh(this.sharedGeo.cookie, macMat);
      b1.scale.set(1.1, 0.85, 1.1);
      b1.position.set(0, domeY + 0.36, 0);
      visual.add(b1);
      const filling = new THREE.Mesh(this.sharedGeo.cookie, this.creamWhiteMat);
      filling.scale.set(1.0, 0.45, 1.0);
      filling.position.set(0, domeY + 0.4, 0);
      visual.add(filling);
      const b2 = new THREE.Mesh(this.sharedGeo.cookie, macMat);
      b2.scale.set(1.1, 0.85, 1.1);
      b2.position.set(0, domeY + 0.44, 0);
      visual.add(b2);
    } else if (id === 'top_star_charms') {
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        const st = new THREE.Mesh(this.sharedGeo.starGem, this.goldMat);
        st.scale.setScalar(i === 0 ? 0.9 : 0.6);
        st.position.set(i === 0 ? 0 : Math.cos(ang) * 0.16, domeY + (i === 0 ? 0.43 : 0.34), i === 0 ? 0 : Math.sin(ang) * 0.16);
        st.name = i === 0 ? 'spinAccent' : '';
        visual.add(st);
      }
    } else if (id === 'top_snowflake') {
      for (let i = 0; i < 3; i++) {
        const bar = new THREE.Mesh(this.sharedGeo.chip, crystalMat);
        bar.scale.set(3.2, 0.7, 0.65);
        bar.position.set(0, domeY + 0.41, 0);
        bar.rotation.y = (i / 3) * Math.PI;
        visual.add(bar);
      }
      const gem = new THREE.Mesh(this.sharedGeo.starGem, pearlMat);
      gem.scale.setScalar(0.65);
      gem.position.set(0, domeY + 0.43, 0);
      visual.add(gem);
    } else if (id === 'top_rose_petal') {
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(this.sharedGeo.leaf, roseMat);
        petal.scale.set(1.15, 0.55, 0.75);
        petal.position.set(Math.cos(ang) * 0.08, domeY + 0.38, Math.sin(ang) * 0.08);
        petal.rotation.set(0.4, -ang, 0.3);
        visual.add(petal);
      }
      const bud = new THREE.Mesh(this.sharedGeo.berry, pearlMat);
      bud.scale.setScalar(0.5);
      bud.position.set(0, domeY + 0.41, 0);
      visual.add(bud);
    } else if (id === 'top_halo_ring') {
      const halo = new THREE.Mesh(this.sharedGeo.orbitRing, this.goldMat);
      halo.rotation.set(Math.PI / 2 - 0.18, 0.2, 0);
      halo.position.y = domeY + 0.44;
      halo.scale.setScalar(0.62);
      halo.name = 'orbitRing';
      visual.add(halo);
    } else if (id === 'top_royal_crown') {
      const band = new THREE.Mesh(this.sharedGeo.drizzle, this.goldMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = domeY + 0.34;
      band.scale.setScalar(0.75);
      visual.add(band);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const spike = new THREE.Mesh(this.sharedGeo.starGem, this.goldMat);
        spike.scale.set(0.45, 0.85, 0.45);
        spike.position.set(Math.cos(ang) * 0.15, domeY + 0.43, Math.sin(ang) * 0.15);
        visual.add(spike);
      }
      const jewel = new THREE.Mesh(this.sharedGeo.berry, this.berryMat);
      jewel.scale.setScalar(0.55);
      jewel.position.set(0, domeY + 0.41, 0);
      visual.add(jewel);
    }
  }

  private addSpecialOrnaments(
    visual: THREE.Group,
    special: SpecialPieceType,
    domeY: number,
    flavorHex: string,
  ): void {
    if (special === 'STRIPED_H' || special === 'STRIPED_V') {
      const bandMat = new THREE.MeshStandardMaterial({
        color: '#FFFDF8',
        emissive: new THREE.Color(flavorHex),
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.15,
      });
      for (const offset of [-0.11, 0.11]) {
        const band = new THREE.Mesh(this.sharedGeo.stripeBand, bandMat);
        if (special === 'STRIPED_H') {
          band.rotation.y = Math.PI / 2;
          band.position.set(offset, domeY + 0.12, 0);
        } else {
          band.rotation.x = Math.PI / 2;
          band.position.set(0, domeY + 0.12 + offset, 0);
        }
        band.scale.setScalar(0.92);
        visual.add(band);
      }
      // Directional gold arrow tips on top
      const gem = new THREE.Mesh(this.sharedGeo.starGem, this.goldMat);
      gem.position.set(0, domeY + 0.44, 0);
      gem.scale.set(special === 'STRIPED_H' ? 1.5 : 0.75, 0.65, special === 'STRIPED_V' ? 1.5 : 0.75);
      gem.name = 'spinAccent';
      visual.add(gem);
    } else if (special === 'BOMB') {
      const cone = new THREE.Mesh(this.sharedGeo.bombCone, this.waferMat);
      cone.position.y = 0.02;
      visual.add(cone);
      const collar = new THREE.Mesh(this.sharedGeo.goldCrown, this.goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.22;
      visual.add(collar);
      const spark = new THREE.Mesh(
        this.sharedGeo.starGem,
        new THREE.MeshStandardMaterial({ color: '#FF5D8F', emissive: '#FF5D8F', emissiveIntensity: 0.65, roughness: 0.2 }),
      );
      spark.position.set(0, domeY + 0.46, 0);
      spark.scale.setScalar(1.1);
      spark.name = 'spinAccent';
      visual.add(spark);
    } else if (special === 'SUPER_SUNDAE') {
      const cup = new THREE.Mesh(this.sharedGeo.sundaeCup, this.goldMat);
      cup.position.y = 0.01;
      visual.add(cup);
      const ring = new THREE.Mesh(this.sharedGeo.orbitRing, this.creamWhiteMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = domeY + 0.14;
      ring.name = 'orbitRing';
      visual.add(ring);
      const cherry = new THREE.Mesh(this.sharedGeo.berry, this.berryMat);
      cherry.position.set(0, domeY + 0.44, 0);
      cherry.scale.setScalar(1.3);
      visual.add(cherry);
    } else if (special === 'RAINBOW') {
      const ring1 = new THREE.Mesh(this.sharedGeo.orbitRing, this.goldMat);
      ring1.rotation.set(Math.PI / 3, 0.3, 0);
      ring1.position.y = domeY + 0.18;
      ring1.name = 'orbitRing';
      visual.add(ring1);
      const star = new THREE.Mesh(
        this.sharedGeo.starGem,
        new THREE.MeshStandardMaterial({ color: '#FFF3B0', emissive: '#FFB703', emissiveIntensity: 0.75, metalness: 0.5, roughness: 0.15 }),
      );
      star.position.set(0, domeY + 0.45, 0);
      star.scale.setScalar(1.25);
      star.name = 'spinAccent';
      visual.add(star);
    } else if (special === 'GIANT') {
      const crown = new THREE.Mesh(this.sharedGeo.orbitRing, this.goldMat);
      crown.rotation.x = Math.PI / 2;
      crown.position.y = domeY + 0.08;
      crown.name = 'orbitRing';
      visual.add(crown);
      const gem = new THREE.Mesh(this.sharedGeo.starGem, this.goldMat);
      gem.position.set(0, domeY + 0.46, 0);
      gem.scale.setScalar(1.2);
      gem.name = 'spinAccent';
      visual.add(gem);
    }
  }

  public createIceCubeTile(hp: number): THREE.Group {
    const g = new THREE.Group();
    const block = new THREE.Mesh(this.sharedGeo.iceBlock, this.iceMat);
    block.position.y = 0.05;
    block.receiveShadow = true;
    g.add(block);
    if (hp >= 2) {
      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.06, 0.92),
        new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.6, roughness: 0.08 }),
      );
      rim.position.y = 0.13;
      g.add(rim);
    }
    return g;
  }

  public createFrozenOverlay(hp: number): THREE.Group {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 1), this.frozenMat);
    shell.position.y = 0.34;
    shell.scale.set(1, 0.95, 1);
    shell.renderOrder = 3;
    g.add(shell);
    if (hp >= 2) {
      const ring = new THREE.Mesh(this.sharedGeo.goldCrown, this.iceMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.36;
      ring.scale.setScalar(1.15);
      g.add(ring);
    }
    return g;
  }

  public createWaffleBlock(hp: number): THREE.Group {
    const g = new THREE.Group();
    const base = new THREE.Mesh(this.sharedGeo.waffleBlock, this.waffleMat);
    base.position.y = 0.28;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);
    // Layered wafer cream stripes showing HP clearly
    for (let i = 0; i < Math.min(hp, 3); i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.05, 0.86),
        i % 2 === 0 ? this.creamWhiteMat : this.chocolateGlazeMat,
      );
      stripe.position.y = 0.15 + i * 0.16;
      g.add(stripe);
    }
    return g;
  }

  public createChocolateBarrier(hp: number): THREE.Group {
    const g = new THREE.Group();
    const slab = new THREE.Mesh(this.sharedGeo.barrierSlab, this.barrierMat);
    slab.position.y = 0.31;
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);
    if (hp >= 2) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.09, 0.9), this.goldMat);
      band.position.y = 0.36;
      g.add(band);
    }
    return g;
  }

  public createCaramelOverlay(hp: number): THREE.Group {
    const g = new THREE.Group();
    const r1 = new THREE.Mesh(this.sharedGeo.caramelRibbon, this.caramelMat);
    r1.rotation.x = Math.PI / 2;
    r1.position.y = 0.16;
    g.add(r1);
    if (hp >= 2) {
      const r2 = new THREE.Mesh(this.sharedGeo.caramelRibbon, this.caramelMat);
      r2.rotation.set(Math.PI / 2, 0.4, 0);
      r2.position.y = 0.28;
      r2.scale.setScalar(0.9);
      g.add(r2);
    }
    return g;
  }

  public createLockOverlay(): THREE.Group {
    const g = new THREE.Group();
    const bar1 = new THREE.Mesh(this.sharedGeo.lockBar, this.lockMetalMat);
    bar1.position.y = 0.26;
    bar1.rotation.y = Math.PI / 4;
    g.add(bar1);
    const bar2 = new THREE.Mesh(this.sharedGeo.lockBar, this.lockMetalMat);
    bar2.position.y = 0.26;
    bar2.rotation.y = -Math.PI / 4;
    g.add(bar2);
    const padlock = new THREE.Mesh(this.sharedGeo.lockPadlock, this.lockMetalMat);
    padlock.position.set(0, 0.34, 0.34);
    g.add(padlock);
    const shackle = new THREE.Mesh(this.sharedGeo.lockShackle, this.lockMetalMat);
    shackle.position.set(0, 0.44, 0.34);
    g.add(shackle);
    return g;
  }

  public dispose(): void {
    Object.values(this.sharedGeo).forEach((g) => g.dispose());
    Object.values(this.flavorMats).forEach((m) => m.dispose());
    this.rainbowMat.dispose();
    this.goldMat.dispose();
    this.chocolateGlazeMat.dispose();
    this.waferMat.dispose();
    this.berryMat.dispose();
    this.leafMat.dispose();
    this.creamWhiteMat.dispose();
    this.iceMat.dispose();
    this.frozenMat.dispose();
    this.waffleMat.dispose();
    this.barrierMat.dispose();
    this.caramelMat.dispose();
    this.lockMetalMat.dispose();
    this.shadowMat.dispose();
  }
}
