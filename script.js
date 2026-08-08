const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1e1e1e);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 15, 22);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
container.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.7));
const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(10, 20, 10);
scene.add(dirLight);

const baseplate = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 40), new THREE.MeshStandardMaterial({ color: 0x333333 }));
baseplate.position.y = -0.5;
baseplate.name = "Baseplate";
scene.add(baseplate);
scene.add(new THREE.GridHelper(40, 40, 0x007acc, 0x444444));

const interactiveObjects = [];
let selectedObject = null;

function logToConsole(text) {
    const consoleBox = document.getElementById('console-output');
    if(consoleBox) {
        consoleBox.innerHTML += `<br>> ${text}`;
        consoleBox.scrollTop = consoleBox.scrollHeight;
    }
}

window.spawnPart = function(type) {
    let geom = type === 'Wedge' ? new THREE.ConeGeometry(1.5, 2, 4) : new THREE.BoxGeometry(2, 2, 2);
    let color = type === 'Wedge' ? 0xd9534f : 0x007acc;
    let mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ color: color }));
    mesh.position.set((Math.random() - 0.5) * 6, 1, (Math.random() - 0.5) * 6);
    mesh.name = type + "_" + (interactiveObjects.length + 1);

    scene.add(mesh);
    interactiveObjects.push(mesh);
    updateExplorer();
    selectObject(mesh);
    logToConsole(`Створено: ${mesh.name}`);
}

function updateExplorer() {
    const tree = document.getElementById('workspace-tree');
    if(!tree) return;
    let listHTML = `<li class="service-item">📁 Workspace<ul style="padding-left:10px;"><li onclick="selectByName('Baseplate')">├── 🟩 Baseplate</li>`;
    interactiveObjects.forEach(obj => {
        listHTML += `<li onclick="selectByName('${obj.name}')" style="cursor:pointer;">├── 🧊 ${obj.name}</li>`;
    });
    listHTML += `</ul></li>`;
    tree.innerHTML = listHTML;
}

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

window.addEventListener('pointerdown', (e) => {
    if (e.target.tagName === 'BUTTON' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT' || e.target.closest('.panel') || e.target.closest('#ribbon') || e.target.closest('#mobile-controls')) return;

    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(interactiveObjects);

    if (intersects.length > 0) {
        selectObject(intersects[0].object);
    }
});

window.selectByName = function(name) {
    if(name === 'Baseplate') return;
    const found = interactiveObjects.find(o => o.name === name);
    if (found) selectObject(found);
}

function selectObject(obj) {
    selectedObject = obj;
    document.getElementById('prop-title').innerText = `Properties - ${obj.name}`;
    const content = document.getElementById('prop-content');
    const hexColor = '#' + obj.material.color.getHexString();

    content.innerHTML = `
        <div class="property-row"><span>Name:</span> <input type="text" value="${obj.name}" onchange="updateObjName(this.value)"></div>
        <div class="property-row"><span>Color:</span> <input type="color" value="${hexColor}" onchange="updateObjColor(this.value)"></div>
    `;
}

window.updateObjColor = function(hex) {
    if (selectedObject) selectedObject.material.color.set(hex);
}

window.updateObjName = function(name) {
    if (selectedObject) {
        selectedObject.name = name;
        updateExplorer();
    }
}

window.togglePanels = function() {
    const panels = document.getElementById('ui-panels-container');
    panels.style.display = panels.style.display === 'none' ? 'block' : 'none';
}

// Персонаж та керування з клавіатури або телефону
const player = new THREE.Group();
player.add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshStandardMaterial({ color: 0xffd700 }))).position.y = 3.2;
const torso = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 0.6), new THREE.MeshStandardMaterial({ color: 0x007acc }));
torso.position.y = 2.0;
player.add(torso);
scene.add(player);

let isPlaying = false;
const keys = {};

window.setKey = function(code, status) {
    keys[code] = status;
}

window.addEventListener('keydown', (e) => keys[e.code] = true);
window.addEventListener('keyup', (e) => keys[e.code] = false);

document.getElementById('play-btn').addEventListener('click', () => {
    isPlaying = !isPlaying;
    const btn = document.getElementById('play-btn');
    const mobileControls = document.getElementById('mobile-controls');
    
    if (isPlaying) {
        btn.textContent = "⏹ Stop";
        btn.classList.add('active');
        mobileControls.style.display = 'flex';
        logToConsole("Гра запущена!");
    } else {
        btn.textContent = "▶ Play";
        btn.classList.remove('active');
        mobileControls.style.display = 'none';
        player.position.set(0, 0, 0);
        logToConsole("Зупинено.");
    }
});

const clock = new THREE.Clock();
function animate() {
    requestAnimationFrame(animate);
    let delta = clock.getDelta();

    if (isPlaying) {
        const speed = 7 * delta;
        let moved = false;
        if (keys['KeyW'] || keys['ArrowUp']) { player.position.z -= speed; moved = true; }
        if (keys['KeyS'] || keys['ArrowDown']) { player.position.z += speed; moved = true; }
        if (keys['KeyA'] || keys['ArrowLeft']) { player.position.x -= speed; moved = true; }
        if (keys['KeyD'] || keys['ArrowRight']) { player.position.x += speed; moved = true; }

        player.position.y = moved ? Math.sin(Date.now() * 0.015) * 0.1 : 0;
        camera.position.x = player.position.x;
        camera.position.z = player.position.z + 12;
        camera.position.y = player.position.y + 6;
        camera.lookAt(player.position.x, player.position.y + 2, player.position.z);
    } else {
        camera.position.set(0, 15, 22);
        camera.lookAt(0, 1, 0);
    }

    renderer.render(scene, camera);
}

animate();
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
