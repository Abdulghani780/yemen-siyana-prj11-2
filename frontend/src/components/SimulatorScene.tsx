import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  createBatteryTexture,
  createCpuIhsTexture,
  createGpuBackplateTexture,
  createKeyboardTexture,
  createNvmeTexture,
  createPcbTexture,
  createPsuLabelTexture,
  createRamTexture,
  createScreenTexture,
} from './hardwareTextures';

export type SimulatorDevice = 'desktop' | 'laptop';
export type SimulatorFault = 'none' | 'overheat' | 'ram' | 'psu';

interface SimulatorSceneProps {
  device: SimulatorDevice;
  explode: number; // 0 to 1
  powered: boolean;
  xray: boolean;
  autoRotate: boolean;
  fault: SimulatorFault;
  selectedId: string | null;
  isolatePart?: boolean;
  onSelectPart: (partId: string) => void;
}

interface ExplodablePart {
  id: string;
  group: THREE.Group;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
  meshes: THREE.Mesh[];
}

export function SimulatorScene({
  device,
  explode,
  powered,
  xray,
  autoRotate,
  fault,
  selectedId,
  isolatePart = false,
  onSelectPart,
}: SimulatorSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ explode, powered, xray, autoRotate, fault, selectedId, isolatePart });
  stateRef.current = { explode, powered, xray, autoRotate, fault, selectedId, isolatePart };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#191716');
    scene.fog = new THREE.Fog('#191716', 17, 36);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(
      device === 'desktop' ? 6.8 : 6.2,
      device === 'desktop' ? 3.8 : 4.8,
      device === 'desktop' ? 8.2 : 6.8,
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4;
    controls.maxDistance = 18;
    controls.target.set(0, device === 'desktop' ? 0.15 : 0.4, 0);

    // Rich 3-point studio lighting
    scene.add(new THREE.HemisphereLight('#fff5e3', '#1e2422', 0.65));
    const keyLight = new THREE.DirectionalLight('#fff6e8', 1.85);
    keyLight.position.set(7, 11, 9);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#d8b36f', 0.85);
    fillLight.position.set(-7, 4, 5);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight('#38a392', 12, 24);
    rimLight.position.set(6, 2, -6);
    scene.add(rimLight);

    // Subtle studio pedestal grid
    const grid = new THREE.GridHelper(24, 24, '#473c2e', '#26221e');
    grid.position.y = device === 'desktop' ? -2.62 : -0.6;
    scene.add(grid);

    // Procedural PBR textures
    const pcbTex = createPcbTexture();
    const cpuTex = createCpuIhsTexture();
    const ramTex = createRamTexture();
    const nvmeTex = createNvmeTexture();
    const gpuBackTex = createGpuBackplateTexture();
    const psuLabelTex = createPsuLabelTexture();
    const kbTex = createKeyboardTexture();
    const screenTex = createScreenTexture();
    const battTex = createBatteryTexture();

    const textures = [pcbTex, cpuTex, ramTex, nvmeTex, gpuBackTex, psuLabelTex, kbTex, screenTex, battTex];

    // Base materials
    const goldMat = new THREE.MeshStandardMaterial({ color: '#d8b36f', metalness: 0.88, roughness: 0.22 });
    const copperMat = new THREE.MeshStandardMaterial({ color: '#c87d46', metalness: 0.85, roughness: 0.26 });
    const brushedAlum = new THREE.MeshStandardMaterial({ color: '#454341', metalness: 0.78, roughness: 0.34 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: '#242220', metalness: 0.62, roughness: 0.42 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: '#171615', metalness: 0.1, roughness: 0.88 });
    const pcbMat = new THREE.MeshStandardMaterial({ map: pcbTex, metalness: 0.22, roughness: 0.55 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#dfd8cc',
      transparent: true,
      opacity: 0.12,
      roughness: 0.06,
      metalness: 0.1,
    });
    const chassisMat = new THREE.MeshStandardMaterial({
      color: '#252220',
      metalness: 0.65,
      roughness: 0.36,
      transparent: true,
      opacity: 1,
    });
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.65,
      roughness: 0.14,
      metalness: 0.15,
    });
    const ledMat = new THREE.MeshStandardMaterial({
      color: '#d8b36f',
      emissive: '#d8b36f',
      emissiveIntensity: 1.4,
    });

    const parts: ExplodablePart[] = [];
    const fans: THREE.Object3D[] = [];

    const registerPart = (
      id: string,
      group: THREE.Group,
      base: [number, number, number],
      offset: [number, number, number],
    ) => {
      group.position.set(base[0], base[1], base[2]);
      const meshes: THREE.Mesh[] = [];
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.userData.partId = id;
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (Array.isArray(obj.material)) {
            obj.material = obj.material.map((m) =>
              m !== chassisMat && m !== glassMat && m !== screenMat && m !== ledMat ? m.clone() : m,
            );
          } else if (
            obj.material !== chassisMat &&
            obj.material !== glassMat &&
            obj.material !== screenMat &&
            obj.material !== ledMat
          ) {
            obj.material = (obj.material as THREE.Material).clone();
          }
          meshes.push(obj);
        }
      });
      scene.add(group);
      parts.push({
        id,
        group,
        basePos: new THREE.Vector3(...base),
        explodeOffset: new THREE.Vector3(...offset),
        meshes,
      });
    };

    const makeFan = (radius: number, depth = 0.2, bladeCount = 9): THREE.Group => {
      const f = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.09, 10, 28), darkMetal);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.27, radius * 0.27, depth, 18), brushedAlum);
      hub.rotation.x = Math.PI / 2;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.15, radius * 0.15, depth + 0.02, 16), goldMat);
      cap.rotation.x = Math.PI / 2;
      f.add(ring, hub, cap);

      const spinGroup = new THREE.Group();
      for (let i = 0; i < bladeCount; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.19, radius * 0.64, depth * 0.25), darkMetal);
        const angle = (i / bladeCount) * Math.PI * 2;
        blade.position.set(Math.cos(angle) * radius * 0.56, Math.sin(angle) * radius * 0.56, 0);
        blade.rotation.z = angle + 0.48;
        blade.rotation.y = 0.32;
        spinGroup.add(blade);
      }
      f.add(spinGroup);
      fans.push(spinGroup);
      return f;
    };

    if (device === 'desktop') {
      // ── Desktop Tower Chassis ──
      const chassis = new THREE.Group();
      const back = new THREE.Mesh(new THREE.BoxGeometry(4.7, 5.1, 0.14), chassisMat);
      back.position.set(0, 0, -1.2);
      const bottom = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.18, 2.5), chassisMat);
      bottom.position.set(0, -2.52, 0);
      const top = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.15, 2.5), chassisMat);
      top.position.set(0, 2.52, 0);
      const front = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.1, 2.5), chassisMat);
      front.position.set(2.3, 0, 0);
      const rear = new THREE.Mesh(new THREE.BoxGeometry(0.14, 5.1, 2.5), chassisMat);
      rear.position.set(-2.3, 0, 0);
      // PSU shroud floor
      const psuShroud = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.08, 2.35), darkMetal);
      psuShroud.position.set(0, -1.28, 0);
      // 4 machined feet
      for (const fx of [-1.85, 1.85]) {
        for (const fz of [-0.9, 0.9]) {
          const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.14, 16), rubberMat);
          foot.position.set(fx, -2.66, fz);
          chassis.add(foot);
        }
      }
      // Tempered glass front-side pane
      const glassSide = new THREE.Mesh(new THREE.BoxGeometry(4.5, 4.9, 0.05), glassMat);
      glassSide.position.set(0, 0, 1.24);
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 4.1, 0.06), ledMat);
      ledStrip.position.set(2.41, 0, 1.0);
      // 3 front intake fans
      for (const fy of [-1.25, 0.15, 1.55]) {
        const fFan = makeFan(0.56, 0.18);
        fFan.position.set(2.14, fy, 0);
        fFan.rotation.y = Math.PI / 2;
        chassis.add(fFan);
      }
      // Rear exhaust fan
      const rFan = makeFan(0.56, 0.18);
      rFan.position.set(-2.14, 1.15, -0.1);
      rFan.rotation.y = Math.PI / 2;
      chassis.add(back, bottom, top, front, rear, psuShroud, glassSide, ledStrip, rFan);
      chassis.userData.isChassis = true;
      scene.add(chassis);

      // ── ATX Motherboard (textured PCB + VRM + DIMM slots + PCIe + 24-pin + SATA) ──
      const mb = new THREE.Group();
      mb.add(new THREE.Mesh(new THREE.BoxGeometry(3.25, 3.55, 0.09), pcbMat));
      // VRM heatsinks
      const vrmL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.35, 0.3), brushedAlum);
      vrmL.position.set(-1.15, 0.78, 0.18);
      const vrmT = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.34, 0.28), brushedAlum);
      vrmT.position.set(-0.4, 1.5, 0.17);
      // CPU socket retention frame
      const sock = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 0.08), brushedAlum);
      sock.position.set(-0.42, 0.65, 0.08);
      // 4 DIMM slots
      for (let i = 0; i < 4; i++) {
        const slot = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 1.48, 0.14),
          i % 2 === 0 ? goldMat : darkMetal,
        );
        slot.position.set(0.45 + i * 0.18, 0.68, 0.11);
        mb.add(slot);
      }
      // 24-pin ATX header
      const atx24 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.92, 0.18), darkMetal);
      atx24.position.set(1.42, 0.6, 0.13);
      // Chipset heatsink
      const chipset = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.18), brushedAlum);
      chipset.position.set(0.92, -1.0, 0.13);
      const chipAccent = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.04), goldMat);
      chipAccent.position.set(0.92, -0.82, 0.23);
      // Reinforced PCIe x16 slot
      const pcie = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 0.16), brushedAlum);
      pcie.position.set(-0.45, -0.68, 0.12);
      // Capacitors row
      for (let i = 0; i < 5; i++) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 12), brushedAlum);
        cap.rotation.x = Math.PI / 2;
        cap.position.set(-0.82, 0.1 + i * 0.26, 0.13);
        mb.add(cap);
      }
      mb.add(vrmL, vrmT, sock, atx24, chipset, chipAccent, pcie);
      registerPart('motherboard', mb, [-0.35, 0.58, -1.02], [0, 0, -1.5]);

      // ── CPU Processor with realistic IHS texture ──
      const cpu = new THREE.Group();
      const sub = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.05), new THREE.MeshStandardMaterial({ color: '#1b5e4f' }));
      const ihsMat = new THREE.MeshStandardMaterial({ map: cpuTex, metalness: 0.82, roughness: 0.24 });
      const ihs = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.08), ihsMat);
      ihs.position.z = 0.065;
      cpu.add(sub, ihs);
      registerPart('cpu', cpu, [-0.77, 1.23, -0.86], [-0.45, 0.65, 2.0]);

      // ── Dual-Fin Tower Air Cooler + 4 Copper Heatpipes + PWM Fan ──
      const cooler = new THREE.Group();
      for (let i = 0; i < 12; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.12, 0.025), brushedAlum);
        fin.position.z = -0.34 + i * 0.062;
        cooler.add(fin);
      }
      // 4 copper heatpipe tips
      for (const hx of [-0.32, -0.11, 0.11, 0.32]) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.24, 12), copperMat);
        pipe.position.set(hx, 0.04, 0.0);
        cooler.add(pipe);
      }
      const topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 0.78), darkMetal);
      topPlate.position.y = 0.6;
      const cFan = makeFan(0.46, 0.18);
      cFan.position.set(0.58, 0, 0);
      cFan.rotation.y = Math.PI / 2;
      cooler.add(topPlate, cFan);
      registerPart('cooling', cooler, [-0.77, 1.23, -0.15], [-0.6, 1.45, 3.2]);

      // ── DDR5 RAM Modules (2 sticks with heatspreader texture + RGB diffuser) ──
      const ram = new THREE.Group();
      const ramMat = new THREE.MeshStandardMaterial({ map: ramTex, metalness: 0.65, roughness: 0.32 });
      for (let i = 0; i < 2; i++) {
        const stick = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.42, 0.4), ramMat);
        stick.position.x = i * 0.36;
        const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.38, 0.07), ledMat);
        diffuser.position.set(i * 0.36, 0, 0.22);
        ram.add(stick, diffuser);
      }
      registerPart('ram', ram, [0.1, 1.26, -0.76], [1.45, 1.15, 2.3]);

      // ── M.2 NVMe SSD (2280 textured sticker + gold M-Key pins) ──
      const ssd = new THREE.Group();
      const ssdMat = new THREE.MeshStandardMaterial({ map: nvmeTex, metalness: 0.4, roughness: 0.38 });
      ssd.add(new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.32, 0.06), ssdMat));
      registerPart('storage', ssd, [-0.2, 0.18, -0.88], [2.0, -0.1, 2.2]);

      // ── Triple-Fan Discrete GPU (backplate, heatsink fins, 3 fans, gold PCIe fingers, I/O bracket, 12V-2x6) ──
      const gpu = new THREE.Group();
      const bpMat = new THREE.MeshStandardMaterial({ map: gpuBackTex, metalness: 0.72, roughness: 0.3 });
      const gpuShroud = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.46, 1.2), darkMetal);
      const backplate = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.05, 1.2), bpMat);
      backplate.position.y = 0.255;
      // Fin stack side accent
      for (let i = 0; i < 16; i++) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, 0.08), brushedAlum);
        f.position.set(-1.15 + i * 0.155, 0, 0.62);
        gpu.add(f);
      }
      // Gold PCIe x16 edge connector
      const pcieEdge = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 0.08), goldMat);
      pcieEdge.position.set(-0.55, 0.0, -0.64);
      // I/O Bracket
      const io = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 1.22), brushedAlum);
      io.position.set(-1.46, -0.05, 0);
      // 12V-2x6 Power connector
      const pwr = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.22), copperMat);
      pwr.position.set(0.75, 0.16, 0.56);
      // 3 spinning fans underneath
      for (const gx of [-0.9, 0, 0.9]) {
        const gf = makeFan(0.38, 0.12);
        gf.position.set(gx, -0.24, 0);
        gf.rotation.x = Math.PI / 2;
        gpu.add(gf);
      }
      gpu.add(gpuShroud, backplate, pcieEdge, io, pwr);
      registerPart('gpu', gpu, [-0.35, -0.1, -0.22], [0.25, -0.95, 3.3]);

      // ── Modular ATX PSU with 850W 80+ Gold Label & Modular Sockets ──
      const psu = new THREE.Group();
      const psuSideMat = new THREE.MeshStandardMaterial({ map: psuLabelTex, metalness: 0.48, roughness: 0.4 });
      const psuMats = [darkMetal, darkMetal, darkMetal, darkMetal, psuSideMat, darkMetal];
      psu.add(new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.06, 1.65), psuMats));
      for (const sy of [-0.24, 0.2]) {
        for (const sz of [-0.35, 0.15]) {
          const sockBox = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.32), goldMat);
          sockBox.position.set(1.04, sy, sz);
          psu.add(sockBox);
        }
      }
      registerPart('psu', psu, [-1.15, -1.9, -0.18], [-2.1, -1.0, 1.7]);
    } else {
      // ─── REALISTIC LAPTOP 3D ASSEMBLY ───
      // Base unibody shell + chiclet keyboard + glass trackpad
      const base = new THREE.Group();
      const lower = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.2, 3.3), chassisMat);
      const kbMat = new THREE.MeshStandardMaterial({ map: kbTex, roughness: 0.55, metalness: 0.2 });
      const kb = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.04, 1.68), kbMat);
      kb.position.set(0, 0.11, -0.32);
      const trackpad = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.03, 0.92), brushedAlum);
      trackpad.position.set(0, 0.105, 1.02);
      // Speaker grilles
      for (const sx of [-2.28, 2.28]) {
        const spk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 1.55), rubberMat);
        spk.position.set(sx, 0.105, -0.25);
        base.add(spk);
      }
      base.add(lower, kb, trackpad);
      registerPart('display_keyboard', base, [0, -0.35, 0], [0, -0.95, 0.65]);

      // Hinged Display Lid + realistic UEFI diagnostic screen + gold eDP ribbon
      const lid = new THREE.Group();
      const lidBack = new THREE.Mesh(new THREE.BoxGeometry(4.9, 3.15, 0.12), chassisMat);
      lidBack.position.set(0, 1.58, 0);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(4.56, 2.82, 0.03), screenMat);
      panel.position.set(0, 1.58, 0.072);
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.8, 16), brushedAlum);
      hinge.rotation.z = Math.PI / 2;
      const edp = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.04), goldMat);
      edp.position.set(0, 0.14, 0.05);
      lid.add(lidBack, panel, hinge, edp);
      lid.rotation.x = -0.22;
      registerPart('display_keyboard', lid, [0, -0.22, -1.56], [0, 1.15, -1.35]);

      // Logic Board PCB
      const mobo = new THREE.Group();
      mobo.add(new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.07, 1.62), pcbMat));
      registerPart('motherboard', mobo, [0, -0.18, -0.58], [0, 0.75, -0.35]);

      // BGA CPU Die
      const cpuDie = new THREE.Group();
      const cpuSub = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.72), new THREE.MeshStandardMaterial({ color: '#1b5e4f' }));
      const cpuTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.28), new THREE.MeshStandardMaterial({ map: cpuTex, metalness: 0.85, roughness: 0.2 }));
      cpuTop.position.y = 0.048;
      cpuDie.add(cpuSub, cpuTop);
      registerPart('cpu', cpuDie, [-0.62, -0.11, -0.58], [-0.9, 1.6, 0.25]);

      // BGA dGPU Die + VRAM
      const gpuDie = new THREE.Group();
      const gSub = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.78), darkMetal);
      const gCore = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.035, 0.32), brushedAlum);
      gCore.position.y = 0.048;
      gpuDie.add(gSub, gCore);
      registerPart('gpu', gpuDie, [0.62, -0.11, -0.58], [0.9, 1.6, 0.25]);

      // Dual Copper Heatpipes + Dual Blower Fans
      const cooling = new THREE.Group();
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.075, 0.14), copperMat);
      p1.position.z = -0.09;
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.075, 0.14), copperMat);
      p2.position.z = 0.09;
      const bL = makeFan(0.5, 0.14);
      bL.position.set(-1.55, 0, -0.02);
      bL.rotation.x = Math.PI / 2;
      const bR = makeFan(0.5, 0.14);
      bR.position.set(1.55, 0, -0.02);
      bR.rotation.x = Math.PI / 2;
      cooling.add(p1, p2, bL, bR);
      registerPart('cooling', cooling, [0, -0.04, -0.9], [0, 2.25, -0.75]);

      // Dual SODIMM RAM sticks
      const ram = new THREE.Group();
      const sMat = new THREE.MeshStandardMaterial({ map: ramTex, metalness: 0.6, roughness: 0.35 });
      for (let i = 0; i < 2; i++) {
        const st = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.38), sMat);
        st.position.z = i * 0.46;
        ram.add(st);
      }
      registerPart('ram', ram, [-0.68, -0.1, 0.04], [-1.45, 1.25, 1.25]);

      // M.2 NVMe SSD
      const ssd = new THREE.Group();
      const nMat = new THREE.MeshStandardMaterial({ map: nvmeTex, metalness: 0.45, roughness: 0.35 });
      ssd.add(new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.055, 0.32), nMat));
      registerPart('storage', ssd, [1.1, -0.1, 0.08], [1.45, 1.25, 1.25]);

      // 4-cell Li-Polymer Battery with realistic label & BMS header
      const batt = new THREE.Group();
      const battTopMat = new THREE.MeshStandardMaterial({ map: battTex, roughness: 0.5, metalness: 0.15 });
      const bMats = [darkMetal, darkMetal, battTopMat, darkMetal, darkMetal, darkMetal];
      batt.add(new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.13, 1.02), bMats));
      const bms = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.18), goldMat);
      bms.position.set(0, 0.05, -0.56);
      batt.add(bms);
      registerPart('battery', batt, [0, -0.16, 0.88], [0, 0.65, 2.15]);
    }

    // Raycaster
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(parts.flatMap((p) => p.meshes), false);
      if (hits.length > 0) {
        const pid = hits[0].object.userData.partId as string | undefined;
        if (pid) onSelectPart(pid);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    const tempTarget = new THREE.Vector3();
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const s = stateRef.current;

      controls.autoRotate = s.autoRotate;
      controls.autoRotateSpeed = 0.85;
      controls.update();

      chassisMat.opacity = s.xray ? 0.2 : 1.0;

      // Toggle chassis visibility when isolating a single 3D part
      const chassisObj = scene.children.find((ch) => ch.userData?.isChassis);
      if (chassisObj) chassisObj.visible = !(s.isolatePart && s.selectedId);

      // Smoothly move camera target toward isolated part or back to center
      const desiredTarget = new THREE.Vector3(0, device === 'desktop' ? 0.15 : 0.4, 0);
      for (const p of parts) {
        const isolated = s.isolatePart && Boolean(s.selectedId);
        const isSel = p.id === s.selectedId;
        p.group.visible = !isolated || isSel;

        if (isolated && isSel) {
          tempTarget.set(0, 0.35, 0);
          p.group.position.lerp(tempTarget, 0.14);
          desiredTarget.set(0, 0.35, 0);
        } else {
          tempTarget.copy(p.basePos).addScaledVector(p.explodeOffset, s.explode);
          p.group.position.lerp(tempTarget, 0.1);
        }

        const isFault =
          (s.fault === 'overheat' && (p.id === 'cpu' || p.id === 'cooling')) ||
          (s.fault === 'ram' && p.id === 'ram') ||
          (s.fault === 'psu' && (p.id === 'psu' || p.id === 'battery'));

        for (const m of p.meshes) {
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const rawMat of mats) {
            const mat = rawMat as THREE.MeshStandardMaterial;
            if (!mat || !('emissive' in mat) || mat === screenMat || mat === glassMat || mat === chassisMat || mat === ledMat) {
              continue;
            }
            if (isFault) {
              mat.emissive.set('#dc2626');
              mat.emissiveIntensity = 0.38 + Math.sin(clock.elapsedTime * 7) * 0.24;
            } else if (isSel) {
              // Subtle warm rim pulse so textures & geometry stay crisp and realistic!
              mat.emissive.set('#d8b36f');
              mat.emissiveIntensity = 0.12 + Math.sin(clock.elapsedTime * 3) * 0.05;
            } else {
              mat.emissive.set('#000000');
              mat.emissiveIntensity = 0;
            }
          }
        }
      }

      controls.target.lerp(desiredTarget, 0.08);
      const effectivePower = s.powered && s.fault !== 'psu';
      const fanSpeed = effectivePower ? (s.fault === 'overheat' ? 24 : 9.5) : 0;
      for (const fan of fans) {
        fan.rotation.z += fanSpeed * dt;
      }

      screenMat.emissiveIntensity = effectivePower ? 0.68 : 0.0;
      if (s.fault === 'psu') {
        ledMat.emissiveIntensity = 0;
      } else if (s.fault === 'overheat') {
        ledMat.emissive.set('#ef4444');
        ledMat.emissiveIntensity = 1.6;
      } else if (s.fault === 'ram') {
        ledMat.emissive.set('#f59e0b');
        ledMat.emissiveIntensity = Math.sin(clock.elapsedTime * 8) > 0 ? 1.7 : 0.1;
      } else {
        ledMat.emissive.set('#d8b36f');
        ledMat.emissiveIntensity = effectivePower ? 1.35 : 0.05;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [device, onSelectPart]);

  return (
    <div
      ref={mountRef}
      style={{
        width: '100%',
        height: '540px',
        borderRadius: 'var(--r-md)',
        overflow: 'hidden',
        border: '1px solid var(--border)',
        cursor: 'grab',
        boxShadow: 'inset 0 0 0 1px rgba(216,179,111,0.14)',
      }}
    />
  );
}
