// Audio System - Procedural audio generation for game sounds
class AudioSystem {
    constructor() {
        this.audioContext = null;
        this.masterVolume = 0.3;
        this.enabled = true;
        this.initialize();
    }

    initialize() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Web Audio API not supported');
            this.enabled = false;
        }
    }

    // Play gunshot sound
    playGunshot() {
        if (!this.enabled) return;

        const ctx = this.audioContext;
        const currentTime = ctx.currentTime;

        // Create noise for gunshot
        const bufferSize = ctx.sampleRate * 0.1;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        // Filter for gunshot character
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 300;
        filter.Q.value = 1;

        // Envelope
        const gainNode = ctx.createGain();
        gainNode.gain.value = this.masterVolume * 0.4;
        gainNode.gain.exponentialRampToValueAtTime(0.01, currentTime + 0.1);

        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);

        noise.start(currentTime);
        noise.stop(currentTime + 0.1);
    }

    // Play hit marker sound
    playHitMarker() {
        if (!this.enabled) return;

        const ctx = this.audioContext;
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.value = 800;

        gainNode.gain.value = this.masterVolume * 0.2;
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.start();
        oscillator.stop(ctx.currentTime + 0.05);
    }

    // Play enemy death sound
    playEnemyDeath() {
        if (!this.enabled) return;

        const ctx = this.audioContext;
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(300, ctx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.3);

        gainNode.gain.value = this.masterVolume * 0.3;
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.start();
        oscillator.stop(ctx.currentTime + 0.3);
    }

    // Play player damage sound
    playPlayerDamage() {
        if (!this.enabled) return;

        const ctx = this.audioContext;
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.type = 'square';
        oscillator.frequency.value = 150;

        gainNode.gain.value = this.masterVolume * 0.4;
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.start();
        oscillator.stop(ctx.currentTime + 0.2);
    }

    // Play reload sound
    playReload() {
        if (!this.enabled) return;

        const ctx = this.audioContext;

        // Click sound 1
        setTimeout(() => {
            const osc1 = ctx.createOscillator();
            const gain1 = ctx.createGain();
            osc1.frequency.value = 200;
            gain1.gain.value = this.masterVolume * 0.2;
            gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
            osc1.connect(gain1);
            gain1.connect(ctx.destination);
            osc1.start();
            osc1.stop(ctx.currentTime + 0.05);
        }, 0);

        // Click sound 2
        setTimeout(() => {
            const osc2 = ctx.createOscillator();
            const gain2 = ctx.createGain();
            osc2.frequency.value = 250;
            gain2.gain.value = this.masterVolume * 0.2;
            gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
            osc2.connect(gain2);
            gain2.connect(ctx.destination);
            osc2.start();
            osc2.stop(ctx.currentTime + 0.05);
        }, 300);
    }

    // Play footstep sound
    playFootstep() {
        if (!this.enabled) return;

        const ctx = this.audioContext;
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.value = 80;

        gainNode.gain.value = this.masterVolume * 0.1;
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.start();
        oscillator.stop(ctx.currentTime + 0.08);
    }

    // Play level complete sound
    playLevelComplete() {
        if (!this.enabled) return;

        const ctx = this.audioContext;
        const notes = [523.25, 659.25, 783.99]; // C, E, G

        notes.forEach((freq, index) => {
            setTimeout(() => {
                const oscillator = ctx.createOscillator();
                const gainNode = ctx.createGain();

                oscillator.type = 'sine';
                oscillator.frequency.value = freq;

                gainNode.gain.value = this.masterVolume * 0.3;
                gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

                oscillator.connect(gainNode);
                gainNode.connect(ctx.destination);

                oscillator.start();
                oscillator.stop(ctx.currentTime + 0.3);
            }, index * 150);
        });
    }

    // Play game over sound
    playGameOver() {
        if (!this.enabled) return;

        const ctx = this.audioContext;
        const notes = [392, 349.23, 293.66, 261.63]; // G, F, D, C

        notes.forEach((freq, index) => {
            setTimeout(() => {
                const oscillator = ctx.createOscillator();
                const gainNode = ctx.createGain();

                oscillator.type = 'sine';
                oscillator.frequency.value = freq;

                gainNode.gain.value = this.masterVolume * 0.3;
                gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);

                oscillator.connect(gainNode);
                gainNode.connect(ctx.destination);

                oscillator.start();
                oscillator.stop(ctx.currentTime + 0.4);
            }, index * 200);
        });
    }

    // Play button click sound
    playButtonClick() {
        if (!this.enabled) return;

        const ctx = this.audioContext;
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.value = 600;

        gainNode.gain.value = this.masterVolume * 0.15;
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.start();
        oscillator.stop(ctx.currentTime + 0.05);
    }
}
