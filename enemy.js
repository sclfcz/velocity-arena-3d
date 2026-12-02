// Enemy System - Different enemy types with AI behavior and improved 3D models

// Base Enemy Class
class Enemy {
    constructor(scene, position, type = 'basic') {
        this.scene = scene;
        this.type = type;
        this.isDead = false;
        this.isAttacking = false;

        // Set stats based on type
        this.setStats(type);

        // Create enemy mesh
        this.createMesh(position);

        // AI properties
        this.lastAttackTime = 0;
        this.attackCooldown = 1000; // 1 second between attacks
        this.detectionRange = 50;

        // Movement
        this.velocity = new THREE.Vector3();
        this.targetPosition = null;
        this.randomMoveTimer = 0;
        this.randomMoveInterval = 2000; // Change direction every 2 seconds

        // Animation
        this.animationTime = 0;
        this.walkCycle = 0;
    }

    setStats(type) {
        switch (type) {
            case 'basic':
                this.maxHealth = 50;
                this.health = 50;
                this.speed = 2;
                this.damage = 10;
                this.attackRange = 2;
                this.scoreValue = 100;
                this.color = 0xff4444;
                this.size = 1;
                break;

            case 'fast':
                this.maxHealth = 30;
                this.health = 30;
                this.speed = 5;
                this.damage = 5;
                this.attackRange = 1.5;
                this.scoreValue = 150;
                this.color = 0xffaa00;
                this.size = 0.8;
                break;

            case 'tank':
                this.maxHealth = 150;
                this.health = 150;
                this.speed = 1;
                this.damage = 20;
                this.attackRange = 2.5;
                this.scoreValue = 200;
                this.color = 0x4444ff;
                this.size = 1.5;
                break;

            default:
                this.setStats('basic');
        }
    }

    createMesh(position) {
        // Create a humanoid enemy model
        this.meshGroup = new THREE.Group();

        // Materials
        const bodyMaterial = new THREE.MeshPhongMaterial({
            color: this.color,
            shininess: 30,
            emissive: this.color,
            emissiveIntensity: 0.1
        });
        const darkMaterial = new THREE.MeshPhongMaterial({
            color: this.darkenColor(this.color, 0.5),
            shininess: 20
        });

        // Body (torso)
        const bodyGeometry = new THREE.BoxGeometry(this.size * 0.6, this.size * 0.8, this.size * 0.4);
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = this.size * 0.4;
        this.meshGroup.add(body);
        this.bodyPart = body;

        // Head
        const headGeometry = new THREE.BoxGeometry(this.size * 0.4, this.size * 0.4, this.size * 0.4);
        const head = new THREE.Mesh(headGeometry, bodyMaterial);
        head.position.y = this.size * 1;
        this.meshGroup.add(head);
        this.headPart = head;

        // Eyes (glowing)
        const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
        const eyeGeometry = new THREE.BoxGeometry(this.size * 0.08, this.size * 0.08, this.size * 0.05);

        const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        leftEye.position.set(-this.size * 0.1, this.size * 1.05, this.size * 0.21);
        this.meshGroup.add(leftEye);

        const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        rightEye.position.set(this.size * 0.1, this.size * 1.05, this.size * 0.21);
        this.meshGroup.add(rightEye);

        // Left arm
        const armGeometry = new THREE.BoxGeometry(this.size * 0.2, this.size * 0.7, this.size * 0.2);
        const leftArm = new THREE.Mesh(armGeometry, darkMaterial);
        leftArm.position.set(-this.size * 0.4, this.size * 0.35, 0);
        this.meshGroup.add(leftArm);
        this.leftArmPart = leftArm;

        // Right arm
        const rightArm = new THREE.Mesh(armGeometry, darkMaterial);
        rightArm.position.set(this.size * 0.4, this.size * 0.35, 0);
        this.meshGroup.add(rightArm);
        this.rightArmPart = rightArm;

        // Left leg
        const legGeometry = new THREE.BoxGeometry(this.size * 0.25, this.size * 0.6, this.size * 0.25);
        const leftLeg = new THREE.Mesh(legGeometry, darkMaterial);
        leftLeg.position.set(-this.size * 0.15, -this.size * 0.3, 0);
        this.meshGroup.add(leftLeg);
        this.leftLegPart = leftLeg;

        // Right leg
        const rightLeg = new THREE.Mesh(legGeometry, darkMaterial);
        rightLeg.position.set(this.size * 0.15, -this.size * 0.3, 0);
        this.meshGroup.add(rightLeg);
        this.rightLegPart = rightLeg;

        // Position the entire group
        this.meshGroup.position.copy(position);
        this.meshGroup.position.y = 0;
        this.scene.add(this.meshGroup);

        // Create health bar
        this.createHealthBar();

        // Add reference back to enemy object (for all parts for better hit detection)
        this.meshGroup.userData.enemy = this;
        body.userData.enemy = this;
        head.userData.enemy = this;
        leftArm.userData.enemy = this;
        rightArm.userData.enemy = this;
        leftLeg.userData.enemy = this;
        rightLeg.userData.enemy = this;
    }

    darkenColor(color, factor) {
        const c = new THREE.Color(color);
        return c.multiplyScalar(factor).getHex();
    }

    createHealthBar() {
        // Health bar background
        const bgGeometry = new THREE.PlaneGeometry(this.size * 1.2, 0.15);
        const bgMaterial = new THREE.MeshBasicMaterial({ color: 0x222222 });
        this.healthBarBg = new THREE.Mesh(bgGeometry, bgMaterial);

        // Health bar foreground
        const fgGeometry = new THREE.PlaneGeometry(this.size * 1.2, 0.12);
        this.healthBarMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
        this.healthBar = new THREE.Mesh(fgGeometry, this.healthBarMaterial);

        // Position health bars above enemy
        this.healthBarBg.position.y = this.size * 1.6;
        this.healthBar.position.y = this.size * 1.6;
        this.healthBar.position.z = 0.01; // Slightly in front

        this.meshGroup.add(this.healthBarBg);
        this.meshGroup.add(this.healthBar);
    }

    updateHealthBar() {
        const healthPercent = this.health / this.maxHealth;
        this.healthBar.scale.x = healthPercent;
        this.healthBar.position.x = (healthPercent - 1) * this.size * 0.6;

        // Change color based on health
        if (healthPercent > 0.5) {
            this.healthBarMaterial.color.setHex(0x00ff00); // Green
        } else if (healthPercent > 0.25) {
            this.healthBarMaterial.color.setHex(0xffaa00); // Orange
        } else {
            this.healthBarMaterial.color.setHex(0xff0000); // Red
        }
    }

    takeDamage(damage) {
        if (this.isDead) return false;

        this.health -= damage;
        this.updateHealthBar();

        if (this.health <= 0) {
            this.die();
            return true;
        }

        // Flash effect when hit
        this.bodyPart.material.emissiveIntensity = 0.5;
        setTimeout(() => {
            if (this.bodyPart && this.bodyPart.material) {
                this.bodyPart.material.emissiveIntensity = 0.1;
            }
        }, 100);

        return false;
    }

    die() {
        this.isDead = true;
        this.createDeathEffect();
    }

    createDeathEffect() {
        // Create explosion particles
        const particleCount = 30;
        const particles = [];

        for (let i = 0; i < particleCount; i++) {
            const size = Math.random() * 0.15 + 0.05;
            const geometry = new THREE.BoxGeometry(size, size, size);
            const material = new THREE.MeshBasicMaterial({
                color: Math.random() > 0.5 ? this.color : 0x333333
            });
            const particle = new THREE.Mesh(geometry, material);

            particle.position.copy(this.meshGroup.position);
            particle.position.y += this.size * 0.5;

            // Random velocity
            particle.userData.velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 12,
                Math.random() * 10 + 2,
                (Math.random() - 0.5) * 12
            );
            particle.userData.rotation = new THREE.Vector3(
                Math.random() * 0.3,
                Math.random() * 0.3,
                Math.random() * 0.3
            );

            this.scene.add(particle);
            particles.push(particle);
        }

        // Animate particles
        let duration = 0;
        const animateExplosion = () => {
            duration += 16;

            particles.forEach(particle => {
                particle.position.add(particle.userData.velocity.clone().multiplyScalar(0.016));
                particle.userData.velocity.y -= 15 * 0.016; // Gravity
                particle.rotation.x += particle.userData.rotation.x;
                particle.rotation.y += particle.userData.rotation.y;
                particle.rotation.z += particle.userData.rotation.z;
                particle.material.opacity = 1 - (duration / 1200);
                particle.material.transparent = true;
            });

            if (duration < 1200) {
                requestAnimationFrame(animateExplosion);
            } else {
                particles.forEach(particle => this.scene.remove(particle));
            }
        };
        animateExplosion();

        // Remove enemy mesh
        this.scene.remove(this.meshGroup);
    }

    animateWalking(deltaTime) {
        this.walkCycle += deltaTime * 10;

        // Animate legs
        const legSwing = Math.sin(this.walkCycle) * 0.3;
        this.leftLegPart.rotation.x = legSwing;
        this.rightLegPart.rotation.x = -legSwing;

        // Animate arms
        this.leftArmPart.rotation.x = -legSwing * 0.5;
        this.rightArmPart.rotation.x = legSwing * 0.5;

        // Bob body slightly
        this.bodyPart.position.y = this.size * 0.4 + Math.abs(Math.sin(this.walkCycle)) * 0.05;
    }

    update(deltaTime, playerPosition, currentTime) {
        if (this.isDead) return null;

        const distanceToPlayer = this.meshGroup.position.distanceTo(playerPosition);
        let isMoving = false;

        // Check if player is in detection range
        if (distanceToPlayer < this.detectionRange) {
            // Move toward player
            this.moveTowardPlayer(playerPosition, deltaTime);
            isMoving = true;

            // Attack if in range
            if (distanceToPlayer < this.attackRange) {
                return this.attack(currentTime);
            }
        } else {
            // Random wandering behavior
            const moving = this.wander(deltaTime, currentTime);
            isMoving = moving;
        }

        // Animate if moving
        if (isMoving) {
            this.animateWalking(deltaTime);
        }

        // Make health bar face camera
        if (this.healthBarBg && this.healthBar) {
            this.healthBarBg.lookAt(playerPosition);
            this.healthBar.lookAt(playerPosition);
        }

        return null;
    }

    moveTowardPlayer(playerPosition, deltaTime) {
        const direction = new THREE.Vector3()
            .subVectors(playerPosition, this.meshGroup.position)
            .normalize();

        direction.y = 0; // Keep movement horizontal

        this.meshGroup.position.add(direction.multiplyScalar(this.speed * deltaTime));

        // Face the player
        this.meshGroup.lookAt(playerPosition.x, this.meshGroup.position.y, playerPosition.z);
    }

    wander(deltaTime, currentTime) {
        // Update random target periodically
        if (currentTime - this.randomMoveTimer > this.randomMoveInterval) {
            this.randomMoveTimer = currentTime;

            // Random position within a range
            this.targetPosition = new THREE.Vector3(
                this.meshGroup.position.x + (Math.random() - 0.5) * 10,
                0,
                this.meshGroup.position.z + (Math.random() - 0.5) * 10
            );
        }

        // Move toward random target
        if (this.targetPosition) {
            const direction = new THREE.Vector3()
                .subVectors(this.targetPosition, this.meshGroup.position)
                .normalize();

            direction.y = 0;

            const distance = this.meshGroup.position.distanceTo(this.targetPosition);
            if (distance > 0.5) {
                this.meshGroup.position.add(direction.multiplyScalar(this.speed * deltaTime * 0.5));
                this.meshGroup.lookAt(this.targetPosition.x, this.meshGroup.position.y, this.targetPosition.z);
                return true;
            }
        }
        return false;
    }

    attack(currentTime) {
        if (currentTime - this.lastAttackTime > this.attackCooldown) {
            this.lastAttackTime = currentTime;
            this.isAttacking = true;

            // Visual attack feedback - lunge forward
            this.bodyPart.material.emissiveIntensity = 0.5;
            this.bodyPart.position.z = this.size * 0.2;

            setTimeout(() => {
                if (this.bodyPart && this.bodyPart.material) {
                    this.bodyPart.material.emissiveIntensity = 0.1;
                    this.bodyPart.position.z = 0;
                    this.isAttacking = false;
                }
            }, 200);

            return this.damage;
        }

        return null;
    }

    getPosition() {
        return this.meshGroup.position;
    }

    getMesh() {
        return this.meshGroup;
    }
}

// Enemy Manager - Handles spawning and managing multiple enemies
class EnemyManager {
    constructor(scene, audioSystem) {
        this.scene = scene;
        this.audioSystem = audioSystem;
        this.enemies = [];
        this.spawnPoints = [];
        this.setupSpawnPoints();
    }

    setupSpawnPoints() {
        // Create spawn points around the perimeter of the map
        const radius = 40;
        const numPoints = 8;

        for (let i = 0; i < numPoints; i++) {
            const angle = (i / numPoints) * Math.PI * 2;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            this.spawnPoints.push(new THREE.Vector3(x, 0, z));
        }
    }

    spawnEnemy(type = 'basic') {
        // Choose random spawn point
        const spawnPoint = this.spawnPoints[Math.floor(Math.random() * this.spawnPoints.length)];
        const enemy = new Enemy(this.scene, spawnPoint.clone(), type);
        this.enemies.push(enemy);
        return enemy;
    }

    spawnWave(enemyConfig) {
        // enemyConfig is an array like [{ type: 'basic', count: 3 }, { type: 'fast', count: 2 }]
        enemyConfig.forEach(config => {
            for (let i = 0; i < config.count; i++) {
                this.spawnEnemy(config.type);
            }
        });
    }

    update(deltaTime, playerPosition, currentTime) {
        let totalDamage = 0;

        // Update all enemies
        this.enemies = this.enemies.filter(enemy => {
            if (enemy.isDead) return false;

            const damage = enemy.update(deltaTime, playerPosition, currentTime);
            if (damage) {
                totalDamage += damage;
            }

            return true;
        });

        return totalDamage;
    }

    clearAllEnemies() {
        this.enemies.forEach(enemy => {
            if (!enemy.isDead) {
                this.scene.remove(enemy.meshGroup);
            }
        });
        this.enemies = [];
    }

    getEnemyCount() {
        return this.enemies.length;
    }

    getEnemies() {
        return this.enemies;
    }
}
