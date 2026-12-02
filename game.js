// Main Game Logic - Ties everything together
class Game {
    constructor() {
        // Game state
        this.state = 'menu'; // menu, playing, paused, levelComplete, gameOver
        this.score = 0;
        this.killStreak = 0;
        this.lastKillTime = 0;
        this.killStreakTimeout = 3000; // 3 seconds to maintain streak
        this.totalKills = 0;
        this.levelCompleteTriggered = false;

        // Three.js setup
        this.scene = null;
        this.camera = null;
        this.renderer = null;

        // Game systems
        this.audioSystem = null;
        this.player = null;
        this.weapon = null;
        this.enemyManager = null;
        this.levelManager = null;

        // Time
        this.lastTime = 0;
        this.clock = new THREE.Clock();

        // Initialize
        this.init();
        this.setupEventListeners();
    }

    init() {
        // Create scene
        this.scene = new THREE.Scene();

        // Create camera (near plane at 0.01 to see weapon up close)
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.01,
            1000
        );

        // Create renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        document.getElementById('gameContainer').appendChild(this.renderer.domElement);

        // Initialize systems
        this.audioSystem = new AudioSystem();
        this.levelManager = new LevelManager(this.scene);
        this.levelManager.initialize();

        this.player = new Player(this.camera, this.scene, this.audioSystem);
        this.weapon = new Weapon(this.audioSystem);
        this.weapon.attachToCamera(this.camera);

        // DEBUG: Add a bright red cube to verify camera attachment works
        const debugCubeGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
        const debugCubeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const debugCube = new THREE.Mesh(debugCubeGeo, debugCubeMat);
        debugCube.position.set(0.5, -0.5, -1); // Lower right of view
        this.camera.add(debugCube);
        console.log('🔴 DEBUG: Red cube added to camera at (0.5, -0.5, -1)');

        // DEBUG: Log camera children
        console.log('📷 Camera children count:', this.camera.children.length);
        console.log('📷 Camera children:', this.camera.children);

        this.enemyManager = new EnemyManager(this.scene, this.audioSystem);

        // Handle window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        // ESC key for pause
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Escape') {
                if (this.state === 'playing') {
                    this.pauseGame();
                } else if (this.state === 'paused') {
                    this.resumeGame();
                }
            }
        });

        // Start the game loop (always running for smooth rendering)
        this.lastTime = performance.now();
        this.gameLoop();
    }

    setupEventListeners() {
        // Start button
        document.getElementById('startButton').addEventListener('click', () => {
            this.audioSystem.playButtonClick();
            this.startGame();
        });

        // Instructions button
        document.getElementById('instructionsButton').addEventListener('click', () => {
            this.audioSystem.playButtonClick();
            this.showInstructions();
        });

        // Back button (from instructions)
        document.getElementById('backButton').addEventListener('click', () => {
            this.audioSystem.playButtonClick();
            this.hideInstructions();
        });

        // Resume button
        document.getElementById('resumeButton').addEventListener('click', () => {
            this.audioSystem.playButtonClick();
            this.resumeGame();
        });

        // Restart button
        document.getElementById('restartButton').addEventListener('click', () => {
            this.audioSystem.playButtonClick();
            this.restartGame();
        });

        // Quit button
        document.getElementById('quitButton').addEventListener('click', () => {
            this.audioSystem.playButtonClick();
            this.quitToMenu();
        });

        // Retry button
        document.getElementById('retryButton').addEventListener('click', () => {
            this.audioSystem.playButtonClick();
            this.startGame();
        });

        // Menu button (from game over)
        document.getElementById('menuButton').addEventListener('click', () => {
            this.audioSystem.playButtonClick();
            this.quitToMenu();
        });

        // Next level button
        document.getElementById('nextLevelButton').addEventListener('click', () => {
            this.audioSystem.playButtonClick();
            this.loadNextLevel();
        });

        // Pointer lock
        document.getElementById('gameContainer').addEventListener('click', () => {
            if (this.state === 'playing') {
                document.body.requestPointerLock();
            }
        });

        // Pointer lock change
        document.addEventListener('pointerlockchange', () => {
            if (!document.pointerLockElement && this.state === 'playing') {
                this.pauseGame();
            }
        });
    }

    startGame() {
        // Reset everything
        this.score = 0;
        this.killStreak = 0;
        this.totalKills = 0;
        this.levelCompleteTriggered = false;

        this.player.reset();
        this.weapon.reset();
        this.levelManager.reset();
        this.enemyManager.clearAllEnemies();

        // Hide menus, show HUD
        this.hideAllMenus();
        document.getElementById('hud').style.display = 'block';

        // Load first level
        this.loadLevel(1);

        // Set state to playing and lock pointer
        this.state = 'playing';
        document.body.requestPointerLock();
    }

    loadLevel(levelNumber) {
        const levelConfig = this.levelManager.loadLevel(levelNumber);

        // Reset level complete flag
        this.levelCompleteTriggered = false;

        // Spawn enemies
        this.enemyManager.clearAllEnemies();
        this.enemyManager.spawnWave(levelConfig.enemies);

        // Update UI
        this.updateLevelUI();
        this.updateEnemiesUI();
        this.updateScoreUI();
    }

    loadNextLevel() {
        if (this.levelManager.nextLevel()) {
            this.loadLevel(this.levelManager.getCurrentLevel());
            this.hideAllMenus();
            document.getElementById('hud').style.display = 'block';
            this.state = 'playing';
            document.body.requestPointerLock();
        } else {
            // Game complete!
            this.gameComplete();
        }
    }

    gameLoop() {
        // Always continue the loop for smooth rendering
        requestAnimationFrame(() => this.gameLoop());

        // Calculate delta time
        const currentTime = performance.now();
        const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1);
        this.lastTime = currentTime;

        // Only update game logic when playing
        if (this.state === 'playing') {
            this.updateGame(deltaTime, currentTime);
        }

        // Always render the scene
        this.renderer.render(this.scene, this.camera);
    }

    updateGame(deltaTime, currentTime) {
        // Update player
        this.player.update(deltaTime, this.levelManager.getObstacles(), currentTime);

        // Handle player respawn
        if (this.player.isDead) {
            if (this.player.lives > 0) {
                setTimeout(() => {
                    this.player.respawn();
                }, 2000);
            } else {
                this.gameOver();
            }
        }

        // Handle shooting
        if (this.player.isShootingPressed() && !this.player.isDead) {
            if (this.weapon.fire(currentTime)) {
                this.checkHit();
            }
        }

        // Handle reload
        if (this.player.isReloadPressed() && !this.player.isDead) {
            this.weapon.reload(currentTime);
        }

        // Update weapon
        this.weapon.update(deltaTime);

        // DEBUG: Log weapon visibility (only first few frames)
        if (this.lastTime < 3000 && Math.floor(this.lastTime / 1000) !== Math.floor((this.lastTime - deltaTime * 1000) / 1000)) {
            console.log('⚙️ Weapon update called. Weapon group visible:', this.weapon.weaponGroup ? 'YES' : 'NO');
            if (this.weapon.weaponGroup) {
                console.log('   Position:', this.weapon.weaponGroup.position);
                console.log('   Parent:', this.weapon.weaponGroup.parent ? 'Camera' : 'NO PARENT');
            }
        }

        // Update enemies
        const enemyDamage = this.enemyManager.update(
            deltaTime,
            this.player.getPosition(),
            currentTime
        );

        if (enemyDamage > 0) {
            this.player.takeDamage(enemyDamage);
        }

        // Check kill streak timeout
        if (currentTime - this.lastKillTime > this.killStreakTimeout) {
            this.killStreak = 0;
        }

        // Update UI
        this.updateEnemiesUI();

        // Check level complete (only trigger once)
        if (this.enemyManager.getEnemyCount() === 0 && !this.player.isDead && !this.levelCompleteTriggered) {
            this.levelCompleteTriggered = true;
            this.levelComplete();
        }
    }

    checkHit() {
        // Raycast from camera
        const raycaster = new THREE.Raycaster();
        const direction = this.player.getDirection();
        raycaster.set(this.player.getPosition(), direction);

        // Check intersection with enemies (recursive to check all children in groups)
        const enemies = this.enemyManager.getEnemies();
        const enemyMeshes = enemies.map(enemy => enemy.getMesh());

        const intersects = raycaster.intersectObjects(enemyMeshes, true); // true = recursive

        if (intersects.length > 0) {
            // Find the enemy from the hit object (might be a child of the group)
            let hitEnemy = null;

            // Check the object itself
            if (intersects[0].object.userData.enemy) {
                hitEnemy = intersects[0].object.userData.enemy;
            } else if (intersects[0].object.parent && intersects[0].object.parent.userData.enemy) {
                // Check parent (group)
                hitEnemy = intersects[0].object.parent.userData.enemy;
            }

            if (hitEnemy && !hitEnemy.isDead) {
                // Deal damage
                const died = hitEnemy.takeDamage(10);

                // Register hit
                this.weapon.registerHit();

                // Show hit marker
                this.showHitMarker();

                // Play hit sound
                if (this.audioSystem) {
                    this.audioSystem.playHitMarker();
                }

                // If enemy died
                if (died) {
                    this.onEnemyKilled(hitEnemy);
                }
            }
        }
    }

    showHitMarker() {
        const hitMarker = document.getElementById('hitMarker');
        if (hitMarker) {
            hitMarker.style.display = 'block';
            setTimeout(() => {
                hitMarker.style.display = 'none';
            }, 100);
        }
    }

    onEnemyKilled(enemy) {
        // Update kill count
        this.totalKills++;

        // Update kill streak
        this.killStreak++;
        this.lastKillTime = performance.now();

        // Calculate score
        let points = enemy.scoreValue;

        // Kill streak multiplier
        const streakMultiplier = 1 + (Math.min(this.killStreak - 1, 10) * 0.1);
        points = Math.floor(points * streakMultiplier);

        this.score += points;

        // Play death sound
        if (this.audioSystem) {
            this.audioSystem.playEnemyDeath();
        }

        // Update UI
        this.updateScoreUI();
        this.updateEnemiesUI();
    }

    levelComplete() {
        // Change state to pause game logic, but game loop continues rendering
        this.state = 'levelComplete';

        // Calculate bonuses
        const timeBonus = this.levelManager.calculateTimeBonus();
        const accuracyBonus = Math.floor(this.weapon.getAccuracy() * 10);

        this.score += timeBonus + accuracyBonus;

        // Hide HUD
        document.getElementById('hud').style.display = 'none';

        // Show level complete screen
        document.getElementById('levelScore').textContent = this.score;
        document.getElementById('timeBonus').textContent = timeBonus;
        document.getElementById('accuracyBonus').textContent = accuracyBonus;

        document.getElementById('levelCompleteMenu').style.display = 'flex';
        document.exitPointerLock();

        // Play sound
        if (this.audioSystem) {
            this.audioSystem.playLevelComplete();
        }
    }

    gameOver() {
        this.state = 'gameOver';

        // Update game over stats
        document.getElementById('gameOverTitle').textContent = 'GAME OVER';
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('levelReached').textContent = this.levelManager.getCurrentLevel();
        document.getElementById('enemiesKilled').textContent = this.totalKills;
        document.getElementById('accuracy').textContent = this.weapon.getAccuracy() + '%';

        // Show game over screen
        document.getElementById('gameOverMenu').style.display = 'flex';
        document.getElementById('hud').style.display = 'none';
        document.exitPointerLock();

        // Play sound
        if (this.audioSystem) {
            this.audioSystem.playGameOver();
        }
    }

    gameComplete() {
        this.state = 'gameOver';

        // Update game over stats (but with victory message)
        document.getElementById('gameOverTitle').textContent = 'VICTORY!';
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('levelReached').textContent = this.levelManager.getCurrentLevel();
        document.getElementById('enemiesKilled').textContent = this.totalKills;
        document.getElementById('accuracy').textContent = this.weapon.getAccuracy() + '%';

        // Show game over screen
        document.getElementById('gameOverMenu').style.display = 'flex';
        document.getElementById('hud').style.display = 'none';
        document.exitPointerLock();

        // Play sound
        if (this.audioSystem) {
            this.audioSystem.playLevelComplete();
        }
    }

    pauseGame() {
        this.state = 'paused';
        document.getElementById('pauseMenu').style.display = 'flex';
        document.exitPointerLock();
    }

    resumeGame() {
        this.state = 'playing';
        document.getElementById('pauseMenu').style.display = 'none';
        document.body.requestPointerLock();
    }

    restartGame() {
        this.hideAllMenus();
        this.startGame();
    }

    quitToMenu() {
        this.state = 'menu';
        this.hideAllMenus();
        document.getElementById('startMenu').style.display = 'flex';
        document.getElementById('hud').style.display = 'none';
        document.exitPointerLock();

        // Clear game
        this.enemyManager.clearAllEnemies();
        this.player.reset();
        this.weapon.reset();
    }

    showInstructions() {
        document.getElementById('startMenu').style.display = 'none';
        document.getElementById('instructionsMenu').style.display = 'flex';
    }

    hideInstructions() {
        document.getElementById('instructionsMenu').style.display = 'none';
        document.getElementById('startMenu').style.display = 'flex';
    }

    hideAllMenus() {
        document.getElementById('startMenu').style.display = 'none';
        document.getElementById('instructionsMenu').style.display = 'none';
        document.getElementById('pauseMenu').style.display = 'none';
        document.getElementById('gameOverMenu').style.display = 'none';
        document.getElementById('levelCompleteMenu').style.display = 'none';
    }

    updateScoreUI() {
        document.getElementById('scoreText').textContent = this.score;
    }

    updateLevelUI() {
        document.getElementById('levelText').textContent = this.levelManager.getCurrentLevel();
    }

    updateEnemiesUI() {
        document.getElementById('enemiesText').textContent = this.enemyManager.getEnemyCount();
    }
}

// Start the game when page loads
let game;
window.addEventListener('load', () => {
    game = new Game();
});
