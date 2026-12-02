// Level System - Manages level design, progression, and wave spawning with improved graphics
class LevelManager {
    constructor(scene) {
        this.scene = scene;
        this.currentLevel = 1;
        this.maxLevels = 3;
        this.obstacles = [];
        this.ground = null;
        this.skybox = null;

        // Level configurations
        this.levelConfigs = {
            1: {
                name: "Training Ground",
                enemies: [
                    { type: 'basic', count: 5 }
                ],
                obstacleCount: 10,
                timeLimit: 120 // seconds (for bonus calculation)
            },
            2: {
                name: "Urban Warfare",
                enemies: [
                    { type: 'basic', count: 6 },
                    { type: 'fast', count: 4 }
                ],
                obstacleCount: 15,
                timeLimit: 150
            },
            3: {
                name: "Final Stand",
                enemies: [
                    { type: 'basic', count: 8 },
                    { type: 'fast', count: 5 },
                    { type: 'tank', count: 3 }
                ],
                obstacleCount: 20,
                timeLimit: 180
            }
        };

        this.levelStartTime = 0;
    }

    initialize() {
        this.createEnvironment();
    }

    createEnvironment() {
        // Ground with pattern
        const groundSize = 100;
        const groundGeometry = new THREE.PlaneGeometry(groundSize, groundSize, 20, 20);

        // Add some vertex displacement for terrain variation
        const vertices = groundGeometry.attributes.position.array;
        for (let i = 0; i < vertices.length; i += 3) {
            vertices[i + 2] = Math.random() * 0.2 - 0.1; // Slight height variation
        }
        groundGeometry.attributes.position.needsUpdate = true;
        groundGeometry.computeVertexNormals();

        const groundMaterial = new THREE.MeshPhongMaterial({
            color: 0x2a3a4a,
            shininess: 10,
            specular: 0x111111,
            flatShading: false
        });

        this.ground = new THREE.Mesh(groundGeometry, groundMaterial);
        this.ground.rotation.x = -Math.PI / 2;
        this.ground.position.y = 0;
        this.ground.receiveShadow = true;
        this.scene.add(this.ground);

        // Add decorative grid overlay
        const gridHelper = new THREE.GridHelper(groundSize, 40, 0x00ff88, 0x00ff88);
        gridHelper.material.opacity = 0.15;
        gridHelper.material.transparent = true;
        this.scene.add(gridHelper);

        // Enhanced skybox/background with gradient
        this.scene.background = new THREE.Color(0x0f1419);
        this.scene.fog = new THREE.FogExp2(0x0f1419, 0.015);

        // Lighting setup
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x404060, 0.8);
        this.scene.add(ambientLight);

        // Main directional light (sun/moon)
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
        directionalLight.position.set(20, 40, 10);
        directionalLight.castShadow = true;
        this.scene.add(directionalLight);

        // Colored atmospheric lights
        const greenLight = new THREE.PointLight(0x00ff88, 1, 60);
        greenLight.position.set(-25, 8, -25);
        this.scene.add(greenLight);

        // Add glow sphere for green light
        const greenGlowGeometry = new THREE.SphereGeometry(1, 16, 16);
        const greenGlowMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ff88,
            transparent: true,
            opacity: 0.6
        });
        const greenGlow = new THREE.Mesh(greenGlowGeometry, greenGlowMaterial);
        greenGlow.position.copy(greenLight.position);
        this.scene.add(greenGlow);

        const blueLight = new THREE.PointLight(0x4466ff, 1, 60);
        blueLight.position.set(25, 8, 25);
        this.scene.add(blueLight);

        // Add glow sphere for blue light
        const blueGlowGeometry = new THREE.SphereGeometry(1, 16, 16);
        const blueGlowMaterial = new THREE.MeshBasicMaterial({
            color: 0x4466ff,
            transparent: true,
            opacity: 0.6
        });
        const blueGlow = new THREE.Mesh(blueGlowGeometry, blueGlowMaterial);
        blueGlow.position.copy(blueLight.position);
        this.scene.add(blueGlow);

        const orangeLight = new THREE.PointLight(0xff8844, 0.8, 50);
        orangeLight.position.set(0, 8, -30);
        this.scene.add(orangeLight);

        // Add some decorative elements
        this.createDecorativeElements();
    }

    createDecorativeElements() {
        // Create some tall pillars in the background
        const pillarMaterial = new THREE.MeshPhongMaterial({
            color: 0x1a2a3a,
            shininess: 30,
            emissive: 0x00ff88,
            emissiveIntensity: 0.1
        });

        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2;
            const radius = 60;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;

            const height = 15 + Math.random() * 10;
            const pillarGeometry = new THREE.CylinderGeometry(1.5, 2, height, 6);
            const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial);
            pillar.position.set(x, height / 2, z);
            this.scene.add(pillar);

            // Add glowing top
            const topGeometry = new THREE.CylinderGeometry(2, 2, 0.5, 6);
            const topMaterial = new THREE.MeshBasicMaterial({
                color: 0x00ff88,
                transparent: true,
                opacity: 0.7
            });
            const top = new THREE.Mesh(topGeometry, topMaterial);
            top.position.set(x, height, z);
            this.scene.add(top);
        }

        // Add floating particles/dust
        this.createAmbientParticles();
    }

    createAmbientParticles() {
        const particleCount = 100;
        const particlesGeometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);

        for (let i = 0; i < particleCount * 3; i += 3) {
            positions[i] = (Math.random() - 0.5) * 100;
            positions[i + 1] = Math.random() * 20 + 2;
            positions[i + 2] = (Math.random() - 0.5) * 100;
        }

        particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const particlesMaterial = new THREE.PointsMaterial({
            color: 0x00ff88,
            size: 0.15,
            transparent: true,
            opacity: 0.6,
            sizeAttenuation: true
        });

        const particles = new THREE.Points(particlesGeometry, particlesMaterial);
        this.scene.add(particles);
    }

    loadLevel(levelNumber) {
        this.currentLevel = levelNumber;
        this.levelStartTime = Date.now();

        // Clear existing obstacles
        this.clearObstacles();

        // Create level obstacles
        this.createObstacles(levelNumber);

        return this.levelConfigs[levelNumber];
    }

    clearObstacles() {
        this.obstacles.forEach(obstacle => {
            this.scene.remove(obstacle);
        });
        this.obstacles = [];
    }

    createObstacles(levelNumber) {
        const config = this.levelConfigs[levelNumber];
        const count = config.obstacleCount;

        const obstacleTypes = [
            { width: 2, height: 2, depth: 2, color: 0x3a4a5a, type: 'cube' },
            { width: 4, height: 1.5, depth: 1, color: 0x2a3a4a, type: 'long' },
            { width: 1, height: 3, depth: 1, color: 0x4a5a6a, type: 'tall' },
            { width: 3, height: 2, depth: 3, color: 0x35454a, type: 'wide' }
        ];

        for (let i = 0; i < count; i++) {
            // Random obstacle type
            const type = obstacleTypes[Math.floor(Math.random() * obstacleTypes.length)];

            // Create obstacle with better materials
            const geometry = new THREE.BoxGeometry(type.width, type.height, type.depth);
            const material = new THREE.MeshPhongMaterial({
                color: type.color,
                shininess: 40,
                specular: 0x222222,
                emissive: 0x00ff88,
                emissiveIntensity: 0.05
            });
            const obstacle = new THREE.Mesh(geometry, material);

            // Random position (avoid center spawn)
            let x, z;
            do {
                x = (Math.random() - 0.5) * 80;
                z = (Math.random() - 0.5) * 80;
            } while (Math.abs(x) < 5 && Math.abs(z) < 5);

            obstacle.position.set(x, type.height / 2, z);

            // Random rotation for variety
            obstacle.rotation.y = Math.random() * Math.PI * 2;

            // Store collision radius
            obstacle.userData.radius = Math.max(type.width, type.depth) / 2;

            // Add subtle glow on edges
            const edges = new THREE.EdgesGeometry(geometry);
            const lineMaterial = new THREE.LineBasicMaterial({
                color: 0x00ff88,
                transparent: true,
                opacity: 0.3
            });
            const wireframe = new THREE.LineSegments(edges, lineMaterial);
            obstacle.add(wireframe);

            this.scene.add(obstacle);
            this.obstacles.push(obstacle);
        }

        // Add boundary walls
        this.createBoundaryWalls();
    }

    createBoundaryWalls() {
        const wallHeight = 8;
        const wallThickness = 0.5;
        const mapSize = 50;

        const wallMaterial = new THREE.MeshPhongMaterial({
            color: 0x1a2a3a,
            shininess: 50,
            transparent: true,
            opacity: 0.6,
            emissive: 0x00ff88,
            emissiveIntensity: 0.15
        });

        const positions = [
            { x: 0, z: -mapSize, width: mapSize * 2, depth: wallThickness },
            { x: 0, z: mapSize, width: mapSize * 2, depth: wallThickness },
            { x: mapSize, z: 0, width: wallThickness, depth: mapSize * 2 },
            { x: -mapSize, z: 0, width: wallThickness, depth: mapSize * 2 }
        ];

        positions.forEach(pos => {
            const wallGeometry = new THREE.BoxGeometry(pos.width, wallHeight, pos.depth);
            const wall = new THREE.Mesh(wallGeometry, wallMaterial);
            wall.position.set(pos.x, wallHeight / 2, pos.z);

            // Add glowing edges
            const edges = new THREE.EdgesGeometry(wallGeometry);
            const edgeMaterial = new THREE.LineBasicMaterial({
                color: 0x00ff88,
                transparent: true,
                opacity: 0.6
            });
            const wireframe = new THREE.LineSegments(edges, edgeMaterial);
            wall.add(wireframe);

            this.scene.add(wall);
        });
    }

    getLevelConfig(levelNumber) {
        return this.levelConfigs[levelNumber];
    }

    getCurrentLevelConfig() {
        return this.levelConfigs[this.currentLevel];
    }

    getObstacles() {
        return this.obstacles;
    }

    getTimeTaken() {
        return Math.floor((Date.now() - this.levelStartTime) / 1000);
    }

    calculateTimeBonus() {
        const config = this.levelConfigs[this.currentLevel];
        const timeTaken = this.getTimeTaken();
        const timeLimit = config.timeLimit;

        if (timeTaken < timeLimit * 0.5) {
            return 1000; // Super fast
        } else if (timeTaken < timeLimit * 0.75) {
            return 500; // Fast
        } else if (timeTaken < timeLimit) {
            return 250; // Normal
        }

        return 0; // Slow
    }

    nextLevel() {
        if (this.currentLevel < this.maxLevels) {
            this.currentLevel++;
            return true;
        }
        return false;
    }

    isLastLevel() {
        return this.currentLevel === this.maxLevels;
    }

    getCurrentLevel() {
        return this.currentLevel;
    }

    reset() {
        this.currentLevel = 1;
        this.clearObstacles();
    }
}
