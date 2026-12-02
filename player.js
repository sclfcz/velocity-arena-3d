// Player System - First-person controls, movement, and stats
class Player {
    constructor(camera, scene, audioSystem) {
        this.camera = camera;
        this.scene = scene;
        this.audioSystem = audioSystem;

        // Player stats
        this.maxHealth = 100;
        this.health = 100;
        this.maxLives = 3;
        this.lives = 3;
        this.isDead = false;
        this.isInvulnerable = false;
        this.invulnerabilityTime = 1000; // 1 second after taking damage

        // Movement properties
        this.moveSpeed = 8;
        this.sprintMultiplier = 1.5;
        this.jumpForce = 8;
        this.gravity = 20;
        this.isSprinting = false;
        this.isJumping = false;
        this.isGrounded = true;

        // Position and velocity
        this.position = new THREE.Vector3(0, 1.7, 0); // Eye height
        this.velocity = new THREE.Vector3();

        // Camera rotation
        this.pitch = 0; // Up/down rotation
        this.yaw = 0; // Left/right rotation
        this.mouseSensitivity = 0.002;

        // Input state
        this.keys = {};
        this.mouseButtons = {};

        // Collision
        this.playerRadius = 0.5;
        this.playerHeight = 1.7;

        // Footstep sounds
        this.lastFootstepTime = 0;
        this.footstepInterval = 400;

        // View bobbing
        this.bobTimer = 0;
        this.bobIntensity = 0.03;
        this.bobSpeed = 10;
        this.baseHeight = 1.7;

        this.setupControls();
        this.updateCameraPosition();
    }

    setupControls() {
        // Keyboard input
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;

            // Prevent default for game keys
            if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft'].includes(e.code)) {
                e.preventDefault();
            }
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        // Mouse input
        document.addEventListener('mousedown', (e) => {
            this.mouseButtons[e.button] = true;
        });

        document.addEventListener('mouseup', (e) => {
            this.mouseButtons[e.button] = false;
        });

        // Mouse movement (PointerLock)
        document.addEventListener('mousemove', (e) => {
            if (document.pointerLockElement) {
                this.yaw -= e.movementX * this.mouseSensitivity;
                this.pitch -= e.movementY * this.mouseSensitivity;

                // Clamp pitch to prevent over-rotation
                this.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.pitch));
            }
        });
    }

    update(deltaTime, obstacles, currentTime) {
        if (this.isDead) return;

        // Movement
        const isMoving = this.handleMovement(deltaTime, obstacles, currentTime);

        // View bobbing
        if (isMoving && this.isGrounded) {
            this.bobTimer += deltaTime * this.bobSpeed;
            const bobAmount = Math.sin(this.bobTimer) * this.bobIntensity;
            const bobAmountX = Math.cos(this.bobTimer * 0.5) * (this.bobIntensity * 0.5);

            this.position.y = this.baseHeight + bobAmount;

            // Add slight horizontal bob
            this.camera.rotation.z = bobAmountX * 0.3;
        } else {
            // Smoothly reset bob
            this.bobTimer = 0;
            if (this.position.y !== this.baseHeight) {
                this.position.y += (this.baseHeight - this.position.y) * deltaTime * 5;
            }
            if (Math.abs(this.camera.rotation.z) > 0.001) {
                this.camera.rotation.z *= (1 - deltaTime * 5);
            }
        }

        // Update camera
        this.updateCameraPosition();
        this.updateCameraRotation();

        // Update UI
        this.updateHealthUI();
    }

    handleMovement(deltaTime, obstacles, currentTime) {
        // Get camera forward and right vectors (projected on horizontal plane)
        const forward = new THREE.Vector3();
        const right = new THREE.Vector3();

        // Forward direction (where camera is looking, but keep it horizontal)
        forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        forward.normalize();

        // Right direction (perpendicular to forward)
        right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        right.normalize();

        // Calculate movement direction based on input
        const moveDirection = new THREE.Vector3();

        // Forward/backward (W/S)
        if (this.keys['KeyW']) {
            moveDirection.add(forward);
        }
        if (this.keys['KeyS']) {
            moveDirection.sub(forward);
        }

        // Left/right strafe (A/D)
        if (this.keys['KeyA']) {
            moveDirection.sub(right);
        }
        if (this.keys['KeyD']) {
            moveDirection.add(right);
        }

        // Normalize diagonal movement
        if (moveDirection.length() > 0) {
            moveDirection.normalize();
        }

        // Apply sprint (only when moving forward)
        this.isSprinting = this.keys['ShiftLeft'] && this.keys['KeyW'];
        const currentSpeed = this.isSprinting ?
            this.moveSpeed * this.sprintMultiplier : this.moveSpeed;

        // Apply horizontal movement
        this.velocity.x = moveDirection.x * currentSpeed;
        this.velocity.z = moveDirection.z * currentSpeed;

        // Jumping
        if (this.keys['Space'] && this.isGrounded && !this.isJumping) {
            this.velocity.y = this.jumpForce;
            this.isJumping = true;
            this.isGrounded = false;
        }

        // Apply gravity
        if (!this.isGrounded) {
            this.velocity.y -= this.gravity * deltaTime;
        }

        // Update position
        const newPosition = this.position.clone();
        newPosition.x += this.velocity.x * deltaTime;
        newPosition.y += this.velocity.y * deltaTime;
        newPosition.z += this.velocity.z * deltaTime;

        // Check collision with obstacles
        if (!this.checkCollision(newPosition, obstacles)) {
            this.position.copy(newPosition);
        } else {
            // If collision, try sliding along walls
            const slideX = this.position.clone();
            slideX.x = newPosition.x;
            if (!this.checkCollision(slideX, obstacles)) {
                this.position.x = newPosition.x;
            }

            const slideZ = this.position.clone();
            slideZ.z = newPosition.z;
            if (!this.checkCollision(slideZ, obstacles)) {
                this.position.z = newPosition.z;
            }
        }

        // Ground collision
        if (this.position.y <= this.playerHeight) {
            this.position.y = this.playerHeight;
            this.velocity.y = 0;
            this.isGrounded = true;
            this.isJumping = false;
        }

        // Map boundaries
        const mapSize = 45;
        this.position.x = Math.max(-mapSize, Math.min(mapSize, this.position.x));
        this.position.z = Math.max(-mapSize, Math.min(mapSize, this.position.z));

        // Check if fallen off map
        if (this.position.y < -10) {
            this.die();
        }

        // Footstep sounds
        if (this.isGrounded && moveDirection.length() > 0) {
            if (currentTime - this.lastFootstepTime > this.footstepInterval) {
                this.lastFootstepTime = currentTime;
                if (this.audioSystem) {
                    this.audioSystem.playFootstep();
                }
            }
        }

        // Return whether player is moving
        return moveDirection.length() > 0;
    }

    checkCollision(position, obstacles) {
        // Check collision with obstacles
        for (let obstacle of obstacles) {
            const dx = position.x - obstacle.position.x;
            const dz = position.z - obstacle.position.z;
            const distance = Math.sqrt(dx * dx + dz * dz);

            const minDistance = this.playerRadius + obstacle.userData.radius;

            if (distance < minDistance) {
                return true;
            }
        }

        return false;
    }

    updateCameraPosition() {
        this.camera.position.copy(this.position);
    }

    updateCameraRotation() {
        this.camera.rotation.order = 'YXZ';
        this.camera.rotation.y = this.yaw;
        this.camera.rotation.x = this.pitch;
    }

    takeDamage(damage) {
        if (this.isDead || this.isInvulnerable) return;

        this.health -= damage;
        this.health = Math.max(0, this.health);

        // Become temporarily invulnerable
        this.isInvulnerable = true;
        setTimeout(() => {
            this.isInvulnerable = false;
        }, this.invulnerabilityTime);

        // Visual feedback
        this.showDamageEffect();

        // Audio feedback
        if (this.audioSystem) {
            this.audioSystem.playPlayerDamage();
        }

        // Update UI
        this.updateHealthUI();

        // Check if dead
        if (this.health <= 0) {
            this.die();
        }
    }

    showDamageEffect() {
        const overlay = document.getElementById('damageOverlay');
        if (overlay) {
            overlay.classList.add('active');
            setTimeout(() => {
                overlay.classList.remove('active');
            }, 200);
        }
    }

    die() {
        this.health = 0;
        this.lives--;
        this.isDead = true;
        this.updateHealthUI();
    }

    respawn() {
        if (this.lives > 0) {
            this.health = this.maxHealth;
            this.position.set(0, this.playerHeight, 0);
            this.velocity.set(0, 0, 0);
            this.isDead = false;
            this.isInvulnerable = true;

            setTimeout(() => {
                this.isInvulnerable = false;
            }, 2000); // 2 seconds invulnerability after respawn

            this.updateHealthUI();
        }
    }

    updateHealthUI() {
        // Health bar
        const healthBar = document.getElementById('healthBar');
        const healthText = document.getElementById('healthText');

        if (healthBar) {
            const healthPercent = (this.health / this.maxHealth) * 100;
            healthBar.style.width = healthPercent + '%';

            // Change color based on health
            if (healthPercent > 50) {
                healthBar.classList.remove('medium', 'low');
            } else if (healthPercent > 25) {
                healthBar.classList.add('medium');
                healthBar.classList.remove('low');
            } else {
                healthBar.classList.add('low');
                healthBar.classList.remove('medium');
            }
        }

        if (healthText) {
            healthText.textContent = Math.ceil(this.health);
        }

        // Lives
        const livesText = document.getElementById('livesText');
        if (livesText) {
            livesText.textContent = this.lives;
        }
    }

    reset() {
        this.health = this.maxHealth;
        this.lives = this.maxLives;
        this.isDead = false;
        this.position.set(0, this.playerHeight, 0);
        this.velocity.set(0, 0, 0);
        this.pitch = 0;
        this.yaw = 0;
        this.updateHealthUI();
    }

    getPosition() {
        return this.position;
    }

    getDirection() {
        const direction = new THREE.Vector3();
        this.camera.getWorldDirection(direction);
        return direction;
    }

    isShootingPressed() {
        return this.mouseButtons[0]; // Left mouse button
    }

    isReloadPressed() {
        return this.keys['KeyR'];
    }
}
