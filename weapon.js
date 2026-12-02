// Weapon System - Handles shooting, ammo, and reload mechanics with 3D model
class Weapon {
    constructor(audioSystem) {
        this.audioSystem = audioSystem;

        // Weapon stats
        this.magazineSize = 30;
        this.currentAmmo = 30;
        this.reserveAmmo = 90;
        this.maxReserveAmmo = 180;

        // Fire rate (rounds per minute)
        this.fireRate = 600; // 600 RPM = 10 rounds per second
        this.fireDelay = 60 / this.fireRate * 1000; // milliseconds between shots
        this.lastFireTime = 0;

        // Reload
        this.reloadTime = 2000; // 2 seconds
        this.isReloading = false;
        this.reloadStartTime = 0;

        // Shooting state
        this.isFiring = false;

        // Stats
        this.shotsFired = 0;
        this.shotsHit = 0;

        // 3D Model
        this.weaponGroup = null;
        this.muzzleFlash = null;

        // Animation
        this.animationTime = 0;
        this.idleSway = 0;
        this.recoilAmount = 0;
        this.reloadAnimProgress = 0;

        this.createWeaponModel();
    }

    createWeaponModel() {
        this.weaponGroup = new THREE.Group();

        // Use BASIC materials that don't need lighting - guaranteed visible!

        // RIGHT ARM (skin color)
        const rightArmGeo = new THREE.BoxGeometry(0.08, 0.35, 0.08);
        const armMat = new THREE.MeshBasicMaterial({ color: 0xffcc99 });
        this.rightArm = new THREE.Mesh(rightArmGeo, armMat);
        this.rightArm.position.set(0.12, -0.1, -0.2);
        this.weaponGroup.add(this.rightArm);

        // RIGHT HAND
        const rightHandGeo = new THREE.BoxGeometry(0.1, 0.08, 0.14);
        this.rightHand = new THREE.Mesh(rightHandGeo, armMat);
        this.rightHand.position.set(0.12, -0.2, -0.15);
        this.weaponGroup.add(this.rightHand);

        // LEFT ARM (supporting)
        const leftArmGeo = new THREE.BoxGeometry(0.07, 0.3, 0.07);
        this.leftArm = new THREE.Mesh(leftArmGeo, armMat);
        this.leftArm.position.set(-0.1, -0.12, -0.25);
        this.weaponGroup.add(this.leftArm);

        // LEFT HAND
        const leftHandGeo = new THREE.BoxGeometry(0.09, 0.07, 0.12);
        this.leftHand = new THREE.Mesh(leftHandGeo, armMat);
        this.leftHand.position.set(-0.1, -0.2, -0.2);
        this.weaponGroup.add(this.leftHand);

        // GUN BODY (dark gray)
        const gunBodyGeo = new THREE.BoxGeometry(0.06, 0.12, 0.5);
        const gunMat = new THREE.MeshBasicMaterial({ color: 0x333333 });
        this.gunBody = new THREE.Mesh(gunBodyGeo, gunMat);
        this.gunBody.position.set(0, -0.15, -0.3);
        this.weaponGroup.add(this.gunBody);

        // GUN BARREL (darker)
        const barrelGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.3, 8);
        const barrelMat = new THREE.MeshBasicMaterial({ color: 0x222222 });
        this.gunBarrel = new THREE.Mesh(barrelGeo, barrelMat);
        this.gunBarrel.rotation.z = Math.PI / 2;
        this.gunBarrel.position.set(0, -0.12, -0.6);
        this.weaponGroup.add(this.gunBarrel);

        // MAGAZINE (black)
        const magGeo = new THREE.BoxGeometry(0.05, 0.18, 0.07);
        const magMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
        this.magazine = new THREE.Mesh(magGeo, magMat);
        this.magazine.position.set(0, -0.25, -0.25);
        this.weaponGroup.add(this.magazine);

        // STOCK
        const stockGeo = new THREE.BoxGeometry(0.08, 0.09, 0.15);
        const stock = new THREE.Mesh(stockGeo, gunMat);
        stock.position.set(0, -0.13, -0.05);
        this.weaponGroup.add(stock);

        // SIGHT (small detail on top)
        const sightGeo = new THREE.BoxGeometry(0.03, 0.05, 0.1);
        const sight = new THREE.Mesh(sightGeo, new THREE.MeshBasicMaterial({ color: 0x444444 }));
        sight.position.set(0, -0.06, -0.3);
        this.weaponGroup.add(sight);

        // GRIP
        const gripGeo = new THREE.BoxGeometry(0.035, 0.1, 0.06);
        const grip = new THREE.Mesh(gripGeo, new THREE.MeshBasicMaterial({ color: 0x2a2a2a }));
        grip.position.set(0, -0.2, -0.2);
        this.weaponGroup.add(grip);

        // Create muzzle flash
        this.createMuzzleFlash();

        // Add a GIANT bright test cube to verify this group is rendering
        const testCubeGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
        const testCubeMat = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
        const testCube = new THREE.Mesh(testCubeGeo, testCubeMat);
        testCube.position.set(0, 0, 0); // Center of weapon group
        this.weaponGroup.add(testCube);

        // Position weapon in lower-right of screen - VERY visible
        this.weaponGroup.position.set(0.4, -0.4, -0.8);
        this.weaponGroup.scale.set(2, 2, 2); // Make it BIG

        console.log('✓ Weapon created with', this.weaponGroup.children.length, 'parts');
        console.log('✓ Test cube added for visibility verification');
    }

    createMuzzleFlash() {
        // Muzzle flash light
        this.muzzleFlash = new THREE.PointLight(0xffaa00, 4, 6);
        this.muzzleFlash.position.set(0, -0.12, -0.75);
        this.muzzleFlash.visible = false;
        this.weaponGroup.add(this.muzzleFlash);

        // Muzzle flash sprite (basic material - always visible)
        const flashGeometry = new THREE.PlaneGeometry(0.2, 0.2);
        const flashMaterial = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide
        });
        this.flashSprite = new THREE.Mesh(flashGeometry, flashMaterial);
        this.flashSprite.position.set(0, -0.12, -0.75);
        this.flashSprite.visible = false;
        this.weaponGroup.add(this.flashSprite);
    }

    attachToCamera(camera) {
        if (this.weaponGroup) {
            camera.add(this.weaponGroup);
            console.log('✓ Weapon attached to camera');
            console.log('  Position:', this.weaponGroup.position);
            console.log('  Scale:', this.weaponGroup.scale);
            console.log('  Children:', this.weaponGroup.children.length);
        } else {
            console.error('✗ Weapon group not created!');
        }
    }

    // Attempt to fire weapon
    fire(currentTime) {
        // Check if can fire
        if (this.isReloading) return false;
        if (this.currentAmmo <= 0) {
            // Auto reload if out of ammo
            this.reload(currentTime);
            return false;
        }
        if (currentTime - this.lastFireTime < this.fireDelay) return false;

        // Fire!
        this.currentAmmo--;
        this.lastFireTime = currentTime;
        this.shotsFired++;

        // Visual feedback
        this.showMuzzleFlash();
        this.triggerRecoil();

        // Audio feedback
        if (this.audioSystem) {
            this.audioSystem.playGunshot();
        }

        this.updateAmmoUI();
        return true;
    }

    // Start reload
    reload(currentTime) {
        if (this.isReloading) return false;
        if (this.currentAmmo === this.magazineSize) return false;
        if (this.reserveAmmo <= 0) return false;

        this.isReloading = true;
        this.reloadStartTime = currentTime;
        this.reloadAnimProgress = 0;

        // Show reload UI
        const reloadText = document.getElementById('reloadText');
        if (reloadText) reloadText.style.display = 'block';

        // Audio feedback
        if (this.audioSystem) {
            this.audioSystem.playReload();
        }

        // Complete reload after delay
        setTimeout(() => {
            this.completeReload();
        }, this.reloadTime);

        return true;
    }

    completeReload() {
        const ammoNeeded = this.magazineSize - this.currentAmmo;
        const ammoToReload = Math.min(ammoNeeded, this.reserveAmmo);

        this.currentAmmo += ammoToReload;
        this.reserveAmmo -= ammoToReload;
        this.isReloading = false;
        this.reloadAnimProgress = 0;

        // Hide reload UI
        const reloadText = document.getElementById('reloadText');
        if (reloadText) reloadText.style.display = 'none';

        this.updateAmmoUI();
    }

    // Muzzle flash effect
    showMuzzleFlash() {
        if (this.muzzleFlash && this.flashSprite) {
            this.muzzleFlash.visible = true;
            this.flashSprite.visible = true;

            // Random rotation for variety
            this.flashSprite.rotation.z = Math.random() * Math.PI * 2;

            setTimeout(() => {
                if (this.muzzleFlash && this.flashSprite) {
                    this.muzzleFlash.visible = false;
                    this.flashSprite.visible = false;
                }
            }, 50);
        }
    }

    // Recoil animation
    triggerRecoil() {
        this.recoilAmount = 1;
    }

    // Add ammo pickup
    addAmmo(amount) {
        this.reserveAmmo = Math.min(this.reserveAmmo + amount, this.maxReserveAmmo);
        this.updateAmmoUI();
    }

    // Register hit
    registerHit() {
        this.shotsHit++;
    }

    // Get accuracy percentage
    getAccuracy() {
        if (this.shotsFired === 0) return 0;
        return Math.round((this.shotsHit / this.shotsFired) * 100);
    }

    // Update ammo display
    updateAmmoUI() {
        const currentAmmoEl = document.getElementById('currentAmmo');
        const reserveAmmoEl = document.getElementById('reserveAmmo');

        if (currentAmmoEl) {
            currentAmmoEl.textContent = this.currentAmmo;
            // Change color if low on ammo
            if (this.currentAmmo <= 10) {
                currentAmmoEl.style.color = '#ff4444';
            } else {
                currentAmmoEl.style.color = '#00ff88';
            }
        }

        if (reserveAmmoEl) {
            reserveAmmoEl.textContent = this.reserveAmmo;
        }
    }

    // Reset weapon for new game/level
    reset() {
        this.currentAmmo = this.magazineSize;
        this.reserveAmmo = 90;
        this.isReloading = false;
        this.shotsFired = 0;
        this.shotsHit = 0;
        this.lastFireTime = 0;
        this.recoilAmount = 0;
        this.reloadAnimProgress = 0;

        const reloadText = document.getElementById('reloadText');
        if (reloadText) reloadText.style.display = 'none';

        this.updateAmmoUI();
    }

    // Update method called each frame
    update(deltaTime) {
        if (!this.weaponGroup) return;

        this.animationTime += deltaTime;

        // Idle sway animation
        if (!this.isReloading && this.recoilAmount <= 0) {
            this.idleSway += deltaTime * 2;
            this.weaponGroup.rotation.z = Math.sin(this.idleSway) * 0.003;
            this.weaponGroup.rotation.x = Math.sin(this.idleSway * 0.5) * 0.004;
            this.weaponGroup.position.y = -0.3 + Math.sin(this.idleSway * 0.7) * 0.005;
        }

        // Recoil animation
        if (this.recoilAmount > 0) {
            this.weaponGroup.rotation.x = -this.recoilAmount * 0.15;
            this.weaponGroup.position.z = -0.7 + this.recoilAmount * 0.08;
            this.recoilAmount -= deltaTime * 10;
            if (this.recoilAmount < 0) this.recoilAmount = 0;
        }

        // Reload animation
        if (this.isReloading) {
            this.reloadAnimProgress += deltaTime / (this.reloadTime / 1000);
            this.reloadAnimProgress = Math.min(this.reloadAnimProgress, 1);

            // Magazine drops and comes back up
            if (this.reloadAnimProgress < 0.4) {
                // Magazine going down
                this.magazine.position.y = -0.25 - (this.reloadAnimProgress / 0.4) * 0.3;
                this.weaponGroup.rotation.x = (this.reloadAnimProgress / 0.4) * 0.4;
            } else if (this.reloadAnimProgress < 0.6) {
                // Magazine at bottom
                this.magazine.position.y = -0.55;
                this.weaponGroup.rotation.x = 0.4;
            } else {
                // Magazine coming back up
                const progress = (this.reloadAnimProgress - 0.6) / 0.4;
                this.magazine.position.y = -0.55 + progress * 0.3;
                this.weaponGroup.rotation.x = 0.4 - progress * 0.4;
            }

            // Left hand animation
            this.leftHand.position.y = -0.2 - Math.sin(this.reloadAnimProgress * Math.PI) * 0.15;
        } else {
            // Reset positions
            this.magazine.position.y = -0.25;
            this.leftHand.position.y = -0.2;
        }
    }
}
