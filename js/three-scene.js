/**
 * ============================================================================
 * Agency.io - Expansive 3D Biological Neural Network System
 * Spans full viewport width and depth across the ENTIRE website.
 * Features real action potentials (synaptic signal firing), deep 3D perspective,
 * camera scroll navigation, high light-mode contrast, and interactive cursor physics.
 * ============================================================================
 */

(function () {
    'use strict';

    let scene, camera, renderer;
    let nodeGroup, edgeGroup, signalGroup;
    let nodeMaterial, nodeFlashMaterial, lineMaterial, signalMaterial;
    
    // Neural data structures
    const nodes = [];
    const connections = [];
    const signals = [];
    const MAX_SIGNALS = 65;
    
    // Interaction coordinates
    let mouseX = 0, mouseY = 0;
    let currentScrollY = 0;
    let targetScrollY = 0;
    const raycaster = new THREE.Raycaster();
    const mousePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const mouse3D = new THREE.Vector3();
    let hasMouseInteracted = false;

    const autoRotateSpeed = 0.0003;

    /**
     * Color schemes tailored for high visibility in both Light and Dark modes
     */
    function getThemeColors() {
        const isDark = document.body.classList.contains('dark-mode');
        if (isDark) {
            return {
                node: 0xc084fc,         // Bright radiant violet-400
                nodeFlash: 0x38bdf8,    // Electric cyan flash
                line: 0x818cf8,         // Indigo-400
                lineOpacity: 0.52,
                signal: 0x38bdf8,       // Vivid cyan pulse
            };
        } else {
            // Light mode: High contrast, deep saturated violet & electric royal blue
            return {
                node: 0x581c87,         // Deep rich purple-900 (crisp on white/light)
                nodeFlash: 0x0284c7,    // Vivid electric sky-600
                line: 0x6366f1,         // Punchy indigo-500
                lineOpacity: 0.48,
                signal: 0x1d4ed8,       // Deep royal blue pulse
            };
        }
    }

    /**
     * Synchronize materials when theme toggles
     */
    function updateColors() {
        if (!nodeMaterial || !lineMaterial || !signalMaterial) return;
        const colors = getThemeColors();

        nodeMaterial.color.setHex(colors.node);
        nodeFlashMaterial.color.setHex(colors.nodeFlash);
        lineMaterial.color.setHex(colors.line);
        lineMaterial.opacity = colors.lineOpacity;
        signalMaterial.color.setHex(colors.signal);
    }

    /**
     * Spawn an electrical signal traveling from nodeA to nodeB along an axon
     */
    function createSignal(fromNodeIndex) {
        if (fromNodeIndex === undefined || fromNodeIndex < 0 || fromNodeIndex >= nodes.length) {
            fromNodeIndex = Math.floor(Math.random() * nodes.length);
        }
        const fromNode = nodes[fromNodeIndex];
        if (!fromNode || !fromNode.connectedNeighbors || fromNode.connectedNeighbors.length === 0) return;

        const toNodeIndex = fromNode.connectedNeighbors[Math.floor(Math.random() * fromNode.connectedNeighbors.length)];
        const toNode = nodes[toNodeIndex];
        if (!toNode) return;

        // Find reusable or new signal mesh
        let signalObj = signals.find(s => !s.active);
        if (!signalObj) {
            if (signals.length >= MAX_SIGNALS) return;
            const geom = new THREE.SphereGeometry(3.0, 8, 8);
            const mesh = new THREE.Mesh(geom, signalMaterial);
            signalGroup.add(mesh);
            signalObj = { mesh: mesh };
            signals.push(signalObj);
        }

        signalObj.active = true;
        signalObj.from = fromNode;
        signalObj.to = toNode;
        signalObj.progress = 0.0;
        signalObj.speed = 0.012 + Math.random() * 0.018; // Action potential propagation speed
        signalObj.mesh.visible = true;
        signalObj.mesh.position.copy(fromNode.currentPosition);
    }

    /**
     * Handle mouse movement (normalized screen to 3D world plane)
     */
    function onMouseMove(event) {
        mouseX = (event.clientX / window.innerWidth) * 2 - 1;
        mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
        hasMouseInteracted = true;

        if (camera) {
            const mouseVec = new THREE.Vector2(mouseX, mouseY);
            raycaster.setFromCamera(mouseVec, camera);
            raycaster.ray.intersectPlane(mousePlane, mouse3D);
        }
    }

    /**
     * Scroll tracking to travel camera through the expansive neural network across all sections
     */
    function onWindowScroll() {
        const scrollMax = (document.documentElement.scrollHeight - window.innerHeight) || 1;
        const scrollFraction = window.pageYOffset / scrollMax;
        // Travel seamlessly down from top (+0) through bottom (-3400)
        targetScrollY = -scrollFraction * 3400;
    }

    /**
     * Trigger a burst of neural signals on user click
     */
    function onDocumentClick() {
        nodes.forEach((node, i) => {
            if (node.currentPosition.distanceTo(mouse3D) < 320) {
                node.pulseFactor = 1.0;
                createSignal(i);
                createSignal(i);
            }
        });
    }

    /**
     * Window resize handler
     */
    function onWindowResize() {
        const container = document.getElementById('hero-3d-background');
        if (!container || !renderer || !camera) return;

        const width = window.innerWidth;
        const height = window.innerHeight;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
    }

    /**
     * Main simulation & animation loop
     */
    function animate(time) {
        requestAnimationFrame(animate);

        // 1. Smooth camera tracking with page scroll & subtle mouse parallax
        currentScrollY += (targetScrollY - currentScrollY) * 0.06;
        
        const mouseParallaxX = mouseX * 60;
        const mouseParallaxY = mouseY * 40;

        camera.position.x += (mouseParallaxX - camera.position.x) * 0.04;
        camera.position.y += (currentScrollY + mouseParallaxY - camera.position.y) * 0.05;
        camera.lookAt(0, camera.position.y, 0);

        // 2. Slow expansive network rotation around vertical axis
        if (nodeGroup && edgeGroup && signalGroup) {
            nodeGroup.rotation.y += autoRotateSpeed;
            edgeGroup.rotation.y += autoRotateSpeed;
            signalGroup.rotation.y += autoRotateSpeed;
        }

        // 3. Update Neurons (Biological Soma dynamics & Cursor excitation)
        const interactionRadius = 200;
        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i];

            // Cursor proximity effect in 3D
            if (hasMouseInteracted) {
                const worldPos = node.currentPosition.clone().applyEuler(nodeGroup.rotation);
                const distToMouse = worldPos.distanceTo(mouse3D);

                if (distToMouse < interactionRadius) {
                    const force = (1 - distToMouse / interactionRadius);
                    node.pulseFactor = Math.max(node.pulseFactor, force * 0.95);
                    
                    // Gentle synaptic deflection
                    const pushDir = worldPos.clone().sub(mouse3D).normalize().multiplyScalar(force * 18);
                    node.currentPosition.add(pushDir.applyEuler(new THREE.Euler(0, -nodeGroup.rotation.y, 0)));

                    // Spontaneous firing trigger from excited neuron
                    if (Math.random() < 0.1) {
                        createSignal(i);
                    }
                }
            }

            // Spring return to base position
            node.currentPosition.lerp(node.basePosition, 0.04);
            node.mesh.position.copy(node.currentPosition);

            // Natural pulsation + Action Potential spike flash
            const naturalPulse = Math.sin(time * 0.002 + i * 0.28) * 0.2;
            const spikeScale = 1 + naturalPulse + (node.pulseFactor * 1.1);
            node.mesh.scale.set(spikeScale, spikeScale, spikeScale);

            // Decay action potential flash
            if (node.pulseFactor > 0.01) {
                node.pulseFactor *= 0.92;
                node.mesh.material = (node.pulseFactor > 0.25) ? nodeFlashMaterial : nodeMaterial;
            } else {
                node.pulseFactor = 0;
                node.mesh.material = nodeMaterial;
            }
        }

        // 4. Update Axon Lines
        for (let i = 0; i < connections.length; i++) {
            const conn = connections[i];
            const linePositions = conn.geometry.attributes.position.array;
            const p1 = conn.nodeA.currentPosition;
            const p2 = conn.nodeB.currentPosition;
            
            linePositions[0] = p1.x;
            linePositions[1] = p1.y;
            linePositions[2] = p1.z;
            linePositions[3] = p2.x;
            linePositions[4] = p2.y;
            linePositions[5] = p2.z;
            conn.geometry.attributes.position.needsUpdate = true;
        }

        // 5. Update Traveling Signals (Action Potentials firing)
        for (let i = 0; i < signals.length; i++) {
            const sig = signals[i];
            if (!sig.active) continue;

            sig.progress += sig.speed;

            if (sig.progress >= 1.0) {
                // Signal arrived at destination neuron!
                sig.active = false;
                sig.mesh.visible = false;

                if (sig.to) {
                    sig.to.pulseFactor = 1.0;
                    
                    // Propagate signal onward (synaptic chain reaction)
                    if (Math.random() < 0.72) {
                        const nextIdx = nodes.indexOf(sig.to);
                        if (nextIdx !== -1) {
                            createSignal(nextIdx);
                        }
                    }
                }
            } else {
                // Move along axon line between from and to nodes
                sig.mesh.position.lerpVectors(sig.from.currentPosition, sig.to.currentPosition, sig.progress);
                const sigScale = 1 + Math.sin(sig.progress * Math.PI) * 0.75;
                sig.mesh.scale.set(sigScale, sigScale, sigScale);
            }
        }

        // Continual signal replenishment
        if (Math.random() < 0.35) {
            createSignal();
        }

        renderer.render(scene, camera);
    }

    /**
     * Initialization & Expansive De-Crowded 3D Neural Architecture Setup
     */
    function init() {
        const container = document.getElementById('hero-3d-background');
        if (!container || typeof THREE === 'undefined') return;

        const width = window.innerWidth;
        const height = window.innerHeight;

        // Scene & Wide Perspective Camera
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(65, width / height, 1, 3500);
        camera.position.z = 440; // Pulled back for spacious, expansive viewing angle

        // WebGL Renderer with High-DPI support
        try {
            renderer = new THREE.WebGLRenderer({
                canvas: container,
                alpha: true,
                antialias: true,
                powerPreference: 'high-performance'
            });
        } catch (e) {
            console.warn('WebGL initialization error:', e);
            return;
        }

        renderer.setSize(width, height, false);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(0x000000, 0);

        // Group Containers
        nodeGroup = new THREE.Group();
        edgeGroup = new THREE.Group();
        signalGroup = new THREE.Group();
        scene.add(edgeGroup);
        scene.add(nodeGroup);
        scene.add(signalGroup);

        // Materials setup
        const colors = getThemeColors();
        nodeMaterial = new THREE.MeshBasicMaterial({ color: colors.node });
        nodeFlashMaterial = new THREE.MeshBasicMaterial({ color: colors.nodeFlash });
        lineMaterial = new THREE.LineBasicMaterial({
            color: colors.line,
            transparent: true,
            opacity: colors.lineOpacity,
            blending: THREE.NormalBlending
        });
        signalMaterial = new THREE.MeshBasicMaterial({
            color: colors.signal,
            transparent: true,
            opacity: 0.96
        });

        // ---------------------------------------------------------------------
        // Expansive De-Crowded Neural Distribution Across the ENTIRE Website
        // ---------------------------------------------------------------------
        // Total neurons distributed from top (Y: +850) down through the footer (Y: -3700)
        // With rejection sampling to guarantee NO crowded hotspots (min distance 85 units)
        const targetNeuronCount = 260;
        const minDistance = 85;
        const baseGeometry = new THREE.SphereGeometry(3.4, 10, 10);

        let attempts = 0;
        const maxAttempts = 2500;

        while (nodes.length < targetNeuronCount && attempts < maxAttempts) {
            attempts++;

            // Spread Y continuously across page height
            const progress = nodes.length / targetNeuronCount;
            // Vertical band: from +850 down to -3700
            const yBase = 850 - progress * 4550;
            const y = yBase + (Math.random() - 0.5) * 220;

            // Wide horizontal spread: -850 to +850 (covers wide screens & edges)
            const x = (Math.random() - 0.5) * 1700;

            // Deep 3D depth field: -400 to +180
            const z = (Math.random() - 0.5) * 580 - 60;

            const candidatePos = new THREE.Vector3(x, y, z);

            // De-crowding check: ensure candidate isn't too close to any existing node
            let tooClose = false;
            for (let k = 0; k < nodes.length; k++) {
                if (nodes[k].basePosition.distanceTo(candidatePos) < minDistance) {
                    tooClose = true;
                    break;
                }
            }

            if (!tooClose) {
                const mesh = new THREE.Mesh(baseGeometry, nodeMaterial);
                mesh.position.copy(candidatePos);
                nodeGroup.add(mesh);

                nodes.push({
                    mesh: mesh,
                    basePosition: candidatePos.clone(),
                    currentPosition: candidatePos.clone(),
                    connectedNeighbors: [],
                    pulseFactor: 0.0
                });
            }
        }

        // ---------------------------------------------------------------------
        // Expansive Synaptic Axon Interconnects
        // ---------------------------------------------------------------------
        // Connect nearby nodes within 90 - 210 units to form clean, sprawling neural network
        const maxSynapsesPerNeuron = 3;
        const maxSynapseDistance = 200;
        const minSynapseDistance = 75;

        for (let i = 0; i < nodes.length; i++) {
            const nodeA = nodes[i];

            for (let j = i + 1; j < nodes.length; j++) {
                if (nodeA.connectedNeighbors.length >= maxSynapsesPerNeuron) break;
                const nodeB = nodes[j];
                if (nodeB.connectedNeighbors.length >= maxSynapsesPerNeuron) continue;

                const dist = nodeA.basePosition.distanceTo(nodeB.basePosition);
                if (dist >= minSynapseDistance && dist <= maxSynapseDistance) {
                    nodeA.connectedNeighbors.push(j);
                    nodeB.connectedNeighbors.push(i);

                    // Create line segment
                    const geom = new THREE.BufferGeometry();
                    const positions = new Float32Array([
                        nodeA.basePosition.x, nodeA.basePosition.y, nodeA.basePosition.z,
                        nodeB.basePosition.x, nodeB.basePosition.y, nodeB.basePosition.z
                    ]);
                    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                    
                    const line = new THREE.Line(geom, lineMaterial);
                    edgeGroup.add(line);

                    connections.push({
                        geometry: geom,
                        nodeA: nodeA,
                        nodeB: nodeB
                    });
                }
            }
        }

        // Initialize active traveling action potentials
        for (let i = 0; i < 35; i++) {
            createSignal();
        }

        // Event Listeners
        window.addEventListener('resize', onWindowResize, { passive: true });
        window.addEventListener('mousemove', onMouseMove, { passive: true });
        window.addEventListener('scroll', onWindowScroll, { passive: true });
        window.addEventListener('click', onDocumentClick, { passive: true });
        window.addEventListener('themeChanged', updateColors);

        // Initial scroll calculation
        onWindowScroll();

        animate(0);
    }

    // Safe bootstrap
    if (document.readyState === 'complete') {
        init();
    } else {
        window.addEventListener('load', init);
    }
})();
