/**
 * SwasthyaVaani - Interactive 3D Medical Hardware Terminal Visualizer
 * Powered by Three.js WebGL Engine
 */

class MedicalDevice3D {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container || typeof THREE === "undefined") return;

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.deviceGroup = null;
    this.particles = null;
    this.laserBeam = null;
    this.mouseX = 0;
    this.mouseY = 0;
    this.targetRotationY = 0;
    this.targetRotationX = 0;

    this.init();
  }

  init() {
    const width = this.container.clientWidth || 600;
    const height = this.container.clientHeight || 380;

    // 1. Scene & Camera
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    this.camera.position.set(0, 1.2, 5.5);

    // 2. Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.container.innerHTML = "";
    this.container.appendChild(this.renderer.domElement);

    // 3. Lighting
    const ambientLight = new THREE.AmbientLight(0x0b1120, 2.5);
    this.scene.add(ambientLight);

    const cyanPointLight = new THREE.PointLight(0x06b6d4, 4, 15);
    cyanPointLight.position.set(2, 3, 3);
    this.scene.add(cyanPointLight);

    const emeraldPointLight = new THREE.PointLight(0x10b981, 3, 15);
    emeraldPointLight.position.set(-2, -1, 2);
    this.scene.add(emeraldPointLight);

    const blueRimLight = new THREE.DirectionalLight(0x3b82f6, 1.8);
    blueRimLight.position.set(0, 4, -3);
    this.scene.add(blueRimLight);

    // 4. Construct 3D Medical Triage Terminal Device
    this.deviceGroup = new THREE.Group();

    // Main Chassis (Sleek slate-metallic tablet body)
    const chassisGeo = new THREE.BoxGeometry(3.2, 2.2, 0.22);
    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.85,
      roughness: 0.2,
      envMapIntensity: 1.5
    });
    const chassis = new THREE.Mesh(chassisGeo, chassisMat);
    this.deviceGroup.add(chassis);

    // Screen Glass Layer
    const screenGeo = new THREE.PlaneGeometry(2.9, 1.85);
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x020617,
      metalness: 0.95,
      roughness: 0.1,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.08
    });
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.z = 0.12;
    this.deviceGroup.add(screen);

    // Glowing Optical Scanner Sensor Cylinder (Reticle Camera)
    const lensRingGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.12, 32);
    const lensRingMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.9,
      roughness: 0.1
    });
    const lensRing = new THREE.Mesh(lensRingGeo, lensRingMat);
    lensRing.rotation.x = Math.PI / 2;
    lensRing.position.set(0.9, 0.55, 0.16);
    this.deviceGroup.add(lensRing);

    const lensInnerGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 32);
    const lensInnerMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4
    });
    const lensInner = new THREE.Mesh(lensInnerGeo, lensInnerMat);
    lensInner.rotation.x = Math.PI / 2;
    lensInner.position.set(0.9, 0.55, 0.17);
    this.deviceGroup.add(lensInner);

    // Optical Laser Reticle Beam Projector
    const laserGeo = new THREE.ConeGeometry(0.7, 2.2, 32, 1, true);
    const laserMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide
    });
    this.laserBeam = new THREE.Mesh(laserGeo, laserMat);
    this.laserBeam.rotation.x = -Math.PI / 2;
    this.laserBeam.position.set(0.9, 0.55, 1.25);
    this.deviceGroup.add(this.laserBeam);

    // Glowing Heartbeat / Soundwave Ribbon on Device Screen
    const wavePoints = [];
    for (let i = -1.2; i <= 0.4; i += 0.08) {
      const y = Math.sin(i * 7) * 0.25 * (i > -0.5 && i < 0.1 ? 1.8 : 0.5);
      wavePoints.push(new THREE.Vector3(i, y - 0.2, 0.13));
    }
    const waveGeo = new THREE.BufferGeometry().setFromPoints(wavePoints);
    const waveMat = new THREE.LineBasicMaterial({ color: 0x10b981, linewidth: 2 });
    const waveLine = new THREE.Line(waveGeo, waveMat);
    this.deviceGroup.add(waveLine);

    this.scene.add(this.deviceGroup);

    // 5. Floating Telemetry Particle Nodes (Patient Pathway Stream)
    const particleCount = 120;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 8;
      positions[i + 1] = (Math.random() - 0.5) * 6;
      positions[i + 2] = (Math.random() - 0.5) * 4;

      // Cyan to Emerald gradients
      colors[i] = 0.02 + Math.random() * 0.1;
      colors[i + 1] = 0.7 + Math.random() * 0.3;
      colors[i + 2] = 0.8 + Math.random() * 0.2;
    }

    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.045,
      vertexColors: true,
      transparent: true,
      opacity: 0.6
    });

    this.particles = new THREE.Points(particleGeo, particleMat);
    this.scene.add(this.particles);

    // 6. Interaction Listeners
    this.container.addEventListener("mousemove", (e) => this.onMouseMove(e));
    window.addEventListener("resize", () => this.onResize());

    // 7. Start Animation Loop
    this.animate();
  }

  onMouseMove(e) {
    const rect = this.container.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    this.targetRotationY = (x / rect.width) * 0.6;
    this.targetRotationX = (y / rect.height) * 0.4;
  }

  onResize() {
    if (!this.container || !this.renderer || !this.camera) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const time = Date.now() * 0.001;

    // Smooth device motion
    if (this.deviceGroup) {
      this.deviceGroup.rotation.y += (this.targetRotationY - this.deviceGroup.rotation.y) * 0.05;
      this.deviceGroup.rotation.x += (this.targetRotationX - this.deviceGroup.rotation.x) * 0.05;

      // Subtle float oscillation
      this.deviceGroup.position.y = Math.sin(time * 1.5) * 0.1;

      // Laser reticle pulse
      if (this.laserBeam) {
        this.laserBeam.material.opacity = 0.15 + Math.sin(time * 4) * 0.1;
      }
    }

    // Orbit particles
    if (this.particles) {
      this.particles.rotation.y = time * 0.08;
    }

    this.renderer.render(this.scene, this.camera);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("threeHeroCanvas")) new MedicalDevice3D("threeHeroCanvas");
});
