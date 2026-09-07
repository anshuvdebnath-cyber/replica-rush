/**
 * ============================================================================
 * Agency.io - 3D Neural Network Background
 * Architecture: Optimized Three.js particle canvas with dynamic theming
 * ============================================================================
 */

(function () {
    'use strict';

    let scene, camera, renderer, nodes, edges;
    let nodeMaterial, lineMaterial;
    let mouseX = 0, mouseY = 0;
    const autoRotateSpeed = 0.0008;

    /**
     * Get theme color values
     */
    function getThemeColors() {
        const isDark = document.body.classList.contains('dark-mode');
        return {
            node: isDark ? 0xa78bfa : 0x8b5cf6,
            line: isDark ? 0x818cf8 : 0xbb9af9,
        };
    }

    /**
     * Update material colors when theme changes
     */
    function updateColors() {
        if (!nodeMaterial || !lineMaterial) return;
        const colors = getThemeColors();
        nodeMaterial.color.setHex(colors.node);
        lineMaterial.color.setHex(colors.line);
    }

    /**
     * Scroll-linked fade effect for the 3D network
     */
    function setupScrollEffect() {
        if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
            gsap.registerPlugin(ScrollTrigger);
            gsap.to('#neural-structure-container', {
                scrollTrigger: {
                    trigger: '.hero-section',
                    start: 'bottom 80%',
                    end: 'bottom 10%',
                    scrub: true,
                },
                opacity: 0.1,
                scale: 0.8,
                duration: 1,
            });
        }
    }

    /**
     * Window Resize Handler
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
     * Mouse Interaction Listener (normalized -1 to 1)
     */
    function onMouseMove(event) {
        mouseX = (event.clientX / window.innerWidth) * 2 - 1;
        mouseY = (event.clientY / window.innerHeight) * 2 - 1;
    }

    /**
     * Main Animation Loop
     */
    function animate(time) {
        requestAnimationFrame(animate);

        if (nodes && edges && camera && scene) {
            // Constant smooth network rotation
            nodes.rotation.y += autoRotateSpeed;
            edges.rotation.y += autoRotateSpeed;

            // Smooth mouse parallax camera motion
            const targetCamX = mouseX * 45;
            const targetCamY = -mouseY * 45;
            camera.position.x += (targetCamX - camera.position.x) * 0.05;
            camera.position.y += (targetCamY - camera.position.y) * 0.05;
            camera.lookAt(scene.position);

            // Gentle pulsating animation for nodes
            const scale = 1 + Math.sin(time * 0.003) * 0.15;
            nodes.scale.set(scale, scale, scale);
        }

        if (renderer && scene && camera) {
            renderer.render(scene, camera);
        }
    }

    /**
     * Scene Initialization
     */
    function init() {
        const container = document.getElementById('hero-3d-background');
        if (!container || typeof THREE === 'undefined') return;

        const width = window.innerWidth;
        const height = window.innerHeight;

        // Scene & Camera
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(75, width / height, 1, 1000);
        camera.position.z = 200;

        // WebGL Renderer with High-DPI support
        try {
            renderer = new THREE.WebGLRenderer({ 
                canvas: container, 
                alpha: true, 
                antialias: true,
                powerPreference: 'high-performance'
            });
        } catch (e) {
            console.warn('WebGL initialization fallback:', e);
            return;
        }

        renderer.setSize(width, height, false);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(0x000000, 0);

        // Nodes & Edges Setup
        const nodeCount = 75;
        const nodePositions = [];
        nodes = new THREE.Group();
        edges = new THREE.Group();

        const colors = getThemeColors();
        nodeMaterial = new THREE.MeshBasicMaterial({ color: colors.node });
        lineMaterial = new THREE.LineBasicMaterial({
            color: colors.line,
            transparent: true,
            opacity: 0.65,
        });

        const sharedGeometry = new THREE.SphereGeometry(2.8, 8, 8);

        for (let i = 0; i < nodeCount; i++) {
            const x = Math.random() * 400 - 200;
            const y = Math.random() * 400 - 200;
            const z = Math.random() * 400 - 200;
            nodePositions.push(new THREE.Vector3(x, y, z));

            const nodeMesh = new THREE.Mesh(sharedGeometry, nodeMaterial);
            nodeMesh.position.set(x, y, z);
            nodes.add(nodeMesh);
        }

        const maxConnections = 2;
        const connectionDistance = 85;

        for (let i = 0; i < nodeCount; i++) {
            let connections = 0;
            for (let j = i + 1; j < nodeCount && connections < maxConnections; j++) {
                const dist = nodePositions[i].distanceTo(nodePositions[j]);
                if (dist < connectionDistance) {
                    const lineGeometry = new THREE.BufferGeometry().setFromPoints([
                        nodePositions[i],
                        nodePositions[j],
                    ]);
                    const line = new THREE.Line(lineGeometry, lineMaterial);
                    edges.add(line);
                    connections++;
                }
            }
        }

        scene.add(nodes);
        scene.add(edges);

        setupScrollEffect();

        // Event listeners
        window.addEventListener('resize', onWindowResize, { passive: true });
        window.addEventListener('mousemove', onMouseMove, { passive: true });
        window.addEventListener('themeChanged', updateColors);

        animate(0);
    }

    // Initialize safely
    if (document.readyState === 'complete') {
        init();
    } else {
        window.addEventListener('load', init);
    }
})();
