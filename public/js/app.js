import { generateConceptArt, generateSideView, inpaintZone } from './gemini.js';
import { generateMeshyModel, pollMeshyStatus } from './meshy.js';
import { initViewer, loadModel, swapPart } from './viewer.js';

// App State
const app = {
  state: {
    currentStep: 1,
    characterPrompt: '',
    selectedStyle: 'Fantasy',
    conceptImageBase64: null,
    sideViews: {
      front: null,
      back: null,
      left: null,
      right: null
    },
    selectedSideView: 'front',
    advancedMode: false,
    selectedZone: 'head',
    meshyTaskId: null,
    glbUrl: null,
    selectedWeapon: null,
    selectedHelmet: null,
    selectedShield: null
  }
};

// Step Navigation
function goToStep(stepNum) {
  document.querySelectorAll('.step').forEach(s => s.style.display = 'none');
  document.getElementById(`step${stepNum}`).style.display = 'block';

  // Update nav
  document.querySelectorAll('.nav-step').forEach(s => {
    s.classList.remove('active');
    if (parseInt(s.dataset.step) <= stepNum) s.classList.add('done');
  });
  document.querySelector(`[data-step="${stepNum}"]`).classList.add('active');

  app.state.currentStep = stepNum;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Step 1: Character Input
document.getElementById('generateBtn').addEventListener('click', async () => {
  const prompt = document.getElementById('characterPrompt').value.trim();
  if (!prompt) {
    alert('Please describe your character');
    return;
  }

  app.state.characterPrompt = prompt;
  showLoading('Generating concept art with Gemini...');

  try {
    const imageBase64 = await generateConceptArt(prompt, app.state.selectedStyle);
    app.state.conceptImageBase64 = imageBase64;

    document.getElementById('conceptImage').src = `data:image/png;base64,${imageBase64}`;
    document.getElementById('step1Result').style.display = 'flex';
  } catch (error) {
    alert('Error generating art: ' + error.message);
  } finally {
    hideLoading();
  }
});

document.getElementById('approveStep1').addEventListener('click', () => {
  // Set front view to concept art
  app.state.sideViews.front = app.state.conceptImageBase64;
  goToStep(2);
  generateAllSideViews();
});

document.getElementById('refineStep1').addEventListener('click', () => {
  const refinement = prompt('How would you like to refine the character?');
  if (refinement) {
    app.state.characterPrompt += ` ${refinement}`;
    document.getElementById('generateBtn').click();
  }
});

document.getElementById('regenerateStep1').addEventListener('click', () => {
  document.getElementById('generateBtn').click();
});

// Style chip selection
document.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    app.state.selectedStyle = chip.dataset.style;
  });
});
document.querySelector('.chip').classList.add('active');

// File upload
document.getElementById('uploadZone').addEventListener('click', () => {
  document.getElementById('referenceImage').click();
});

// Step 2: Generate Side Views
async function generateAllSideViews() {
  const directions = ['back', 'left', 'right'];
  showLoading('Generating four-side views...');

  try {
    const promises = directions.map(dir =>
      generateSideView(app.state.sideViews.front, app.state.characterPrompt, dir)
        .then(img => {
          app.state.sideViews[dir] = img;
          updateSideViewDisplay(dir, img);
        })
    );

    await Promise.all(promises);
  } catch (error) {
    alert('Error generating views: ' + error.message);
  } finally {
    hideLoading();
  }
}

function updateSideViewDisplay(direction, imageBase64) {
  const card = document.querySelector(`[data-direction="${direction}"]`);
  const img = card.querySelector('.view-image');
  const loading = card.querySelector('.view-loading');
  img.src = `data:image/png;base64,${imageBase64}`;
  loading.style.display = 'none';
}

// Re-roll individual view
document.querySelectorAll('.views-grid .btn').forEach(btn => {
  btn.addEventListener('click', async () => {
    const direction = btn.dataset.direction;
    const card = btn.closest('.view-card');
    const loading = card.querySelector('.view-loading');
    loading.style.display = 'flex';

    try {
      const img = await generateSideView(app.state.sideViews.front, app.state.characterPrompt, direction);
      app.state.sideViews[direction] = img;
      updateSideViewDisplay(direction, img);
    } catch (error) {
      alert('Error regenerating view');
    }
  });
});

document.getElementById('approveAllViews').addEventListener('click', () => {
  app.state.advancedMode = false;
  goToStep(4);
  initiateMeshyGeneration();
});

document.getElementById('advancedEdits').addEventListener('click', () => {
  app.state.advancedMode = true;
  goToStep(3);
  initializeZoneEditor();
});

document.getElementById('regenerateAllViews').addEventListener('click', () => {
  generateAllSideViews();
});

// Step 3: Zone Editing
function initializeZoneEditor() {
  document.getElementById('zoneImage').src = `data:image/png;base64,${app.state.sideViews.front}`;

  document.querySelectorAll('.zone-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.zone-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      app.state.selectedZone = btn.dataset.zone;
      highlightZone(btn.dataset.zone);
    });
  });

  document.querySelector('.zone-btn').classList.add('active');
}

function highlightZone(zone) {
  const zonePositions = {
    head: { top: '5%', left: '30%', width: '40%', height: '20%' },
    face: { top: '15%', left: '35%', width: '30%', height: '10%' },
    torso: { top: '25%', left: '20%', width: '60%', height: '30%' },
    cloak: { top: '30%', left: '10%', width: '80%', height: '40%' },
    arms: { top: '30%', left: '5%', width: '90%', height: '35%' },
    legs: { top: '55%', left: '25%', width: '50%', height: '35%' },
    weapon_right: { top: '30%', left: '70%', width: '20%', height: '40%' },
    weapon_left: { top: '30%', left: '10%', width: '20%', height: '40%' },
    accessories: { top: '10%', left: '20%', width: '60%', height: '20%' }
  };

  const pos = zonePositions[zone];
  const highlight = document.getElementById('zoneHighlight');
  Object.assign(highlight.style, pos);
  highlight.classList.add('active');
}

document.getElementById('applyZoneEdit').addEventListener('click', async () => {
  const instruction = document.getElementById('zoneInstruction').value.trim();
  if (!instruction) {
    alert('Enter edit instructions');
    return;
  }

  showLoading('Applying zone edit...');

  try {
    const edited = await inpaintZone(
      app.state.sideViews[app.state.selectedSideView],
      app.state.selectedZone,
      instruction
    );
    app.state.sideViews[app.state.selectedSideView] = edited;
    document.getElementById('zoneImage').src = `data:image/png;base64,${edited}`;
  } catch (error) {
    alert('Error: ' + error.message);
  } finally {
    hideLoading();
  }
});

document.getElementById('approveEdits').addEventListener('click', () => {
  goToStep(4);
  initiateMeshyGeneration();
});

// Step 4: 3D Generation
async function initiateMeshyGeneration() {
  try {
    showLoading('Submitting to Meshy API...');
    const taskId = await generateMeshyModel(app.state.sideViews.front, app.state.characterPrompt);
    app.state.meshyTaskId = taskId;
    hideLoading();
    pollMeshyProgress();
  } catch (error) {
    alert('Error: ' + error.message);
    hideLoading();
  }
}

let pollInterval;
function pollMeshyProgress() {
  let elapsedSeconds = 0;

  pollInterval = setInterval(async () => {
    elapsedSeconds++;
    document.getElementById('timeElapsed').textContent = formatTime(elapsedSeconds);

    try {
      const status = await pollMeshyStatus(app.state.meshyTaskId);
      document.getElementById('generationStatus').textContent = status.status;

      const progress = status.progress || 0;
      document.getElementById('progressPercent').textContent = Math.round(progress);

      // Update progress ring
      const circumference = 141.37;
      const offset = circumference - (progress / 100) * circumference;
      document.querySelector('.progress-fill').style.strokeDashoffset = offset;

      // Update checklist
      const steps = [
        { min: 0, max: 20, step: 1 },
        { min: 20, max: 50, step: 2 },
        { min: 50, max: 75, step: 3 },
        { min: 75, max: 90, step: 4 },
        { min: 90, max: 100, step: 5 }
      ];

      steps.forEach(s => {
        const item = document.querySelector(`[data-step="${s.step}"]`);
        if (progress >= s.min && progress < s.max) {
          item.classList.add('active');
        } else if (progress >= s.max) {
          item.classList.remove('active');
          item.querySelector('.check').textContent = '✓';
        }
      });

      if (status.status === 'SUCCEEDED' && status.glbUrl) {
        clearInterval(pollInterval);
        app.state.glbUrl = status.glbUrl;
        goToStep(5);
        initializeViewer3D();
      }
    } catch (error) {
      console.error('Poll error:', error);
    }
  }, 2000);
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

document.getElementById('skipDemoBtn').addEventListener('click', () => {
  app.state.glbUrl = 'https://cdn.jsdelivr.net/npm/@three-mesh-viewer/models@latest/astronaut.glb';
  clearInterval(pollInterval);
  goToStep(5);
  initializeViewer3D();
});

// Step 5: 3D Viewer
async function initializeViewer3D() {
  initViewer('threeContainer');

  try {
    await loadModel(app.state.glbUrl);
    loadPartsLibrary();
  } catch (error) {
    console.error('Viewer error:', error);
  }
}

async function loadPartsLibrary() {
  try {
    const response = await fetch('/api/parts');
    const parts = await response.json();

    renderPartGrid('weaponsGrid', parts.weapons);
    renderPartGrid('helmetsGrid', parts.helmets);
    renderPartGrid('shieldsGrid', parts.shields);
  } catch (error) {
    console.error('Parts error:', error);
  }
}

function renderPartGrid(elementId, parts) {
  const grid = document.getElementById(elementId);
  grid.innerHTML = parts.map(part => `
    <button class="part-btn" data-part-id="${part.id}" data-part-type="${part.boneTarget}">
      ${part.icon} ${part.name}
    </button>
  `).join('');

  grid.querySelectorAll('.part-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      grid.querySelectorAll('.part-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      swapPart(btn.dataset.partId, btn.dataset.partType);
    });
  });
}

document.getElementById('proceedToCheckout').addEventListener('click', () => {
  goToStep(6);
});

// Step 6: Checkout
document.getElementById('checkoutBtn').addEventListener('click', () => {
  alert('Demo purchase complete! In production, this would process payment via Stripe.');
});

// Loading overlay
function showLoading(text = 'Loading...') {
  document.getElementById('loadingText').textContent = text;
  document.getElementById('loadingOverlay').style.display = 'flex';
}

function hideLoading() {
  document.getElementById('loadingOverlay').style.display = 'none';
}

// Nav step buttons
document.querySelectorAll('.nav-step').forEach(step => {
  step.addEventListener('click', () => {
    const stepNum = parseInt(step.dataset.step);
    if (stepNum <= app.state.currentStep) {
      goToStep(stepNum);
    }
  });
});

// Start button
document.getElementById('navCTA').addEventListener('click', () => {
  goToStep(1);
});
