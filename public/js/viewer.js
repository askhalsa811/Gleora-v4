// Three.js 3D Viewer

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let scene, camera, renderer, controls, model, bones = {};

export function initViewer(containerId) {
  const container = document.getElementById(containerId);

  // Scene setup
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0708);

  // Camera
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 1.7, 3);

  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(container.clientWidth, 600);
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(5, 10, 7);
  directionalLight.castShadow = true;
  scene.add(directionalLight);

  // Controls
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.damping = 0.05;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 3;

  // Animation loop
  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  // Handle resize
  window.addEventListener('resize', () => {
    const width = container.clientWidth;
    const height = 600;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  });
}

export async function loadModel(glbUrl) {
  const loader = new GLTFLoader();

  return new Promise((resolve, reject) => {
    loader.load(glbUrl, (gltf) => {
      // Remove old model
      if (model) scene.remove(model);

      model = gltf.scene;
      model.position.y = 0;
      model.scale.set(1, 1, 1);

      // Build bone map for part swapping
      model.traverse((child) => {
        if (child.isBone) {
          bones[child.name] = child;
        }
      });

      scene.add(model);
      resolve();
    }, undefined, reject);
  });
}

export function swapPart(partId, boneTarget) {
  // Create placeholder geometry for the part
  let geometry;

  if (boneTarget === 'mixamorigRightHand' || boneTarget === 'mixamorigLeftHand') {
    // Weapon
    geometry = new THREE.BoxGeometry(0.1, 0.8, 0.1);
  } else if (boneTarget === 'mixamorigHead') {
    // Helmet
    geometry = new THREE.SphereGeometry(0.3, 8, 8);
  } else {
    return;
  }

  const material = new THREE.MeshPhongMaterial({
    color: 0xd4a843,
    shininess: 100
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  // Attach to bone
  const bone = bones[boneTarget];
  if (bone) {
    // Remove old child
    bone.children = bone.children.filter(c => !c.isMesh);
    bone.add(mesh);
  }
}
