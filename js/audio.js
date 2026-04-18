// Audio System - Neon Snake
// Синтезированные звуковые эффекты и фоновая музыка

class AudioManager {
    constructor() {
        this.audioContext = null;
        this.musicVolume = 0.5;
        this.sfxVolume = 0.7;
        this.musicEnabled = true;
        this.sfxEnabled = true;
        this.currentMusic = null;
        
        this.init();
    }
    
    init() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Web Audio API not supported');
        }
    }
    
    // Воспроизвести звуковой эффект
    playSFX(type) {
        if (!this.sfxEnabled || !this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        switch (type) {
            case 'eat':
                // Звук поедания еды
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(1200, this.audioContext.currentTime + 0.1);
                gainNode.gain.setValueAtTime(this.sfxVolume * 0.3, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.1);
                break;
                
            case 'bonus':
                // Звук бонусной еды
                oscillator.type = 'triangle';
                oscillator.frequency.setValueAtTime(600, this.audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(1800, this.audioContext.currentTime + 0.2);
                gainNode.gain.setValueAtTime(this.sfxVolume * 0.4, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.2);
                break;
                
            case 'powerup':
                // Звук подбора бонуса
                oscillator.type = 'square';
                oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
                oscillator.frequency.linearRampToValueAtTime(800, this.audioContext.currentTime + 0.15);
                gainNode.gain.setValueAtTime(this.sfxVolume * 0.3, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.15);
                break;
                
            case 'portal':
                // Звук портала
                oscillator.type = 'sawtooth';
                oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(600, this.audioContext.currentTime + 0.3);
                gainNode.gain.setValueAtTime(this.sfxVolume * 0.25, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.3);
                break;
                
            case 'death':
                // Звук смерти
                oscillator.type = 'sawtooth';
                oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.5);
                gainNode.gain.setValueAtTime(this.sfxVolume * 0.5, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.5);
                break;
                
            case 'levelup':
                // Звук повышения уровня
                this.playToneSequence([523.25, 659.25, 783.99, 1046.50], 0.1);
                break;
                
            case 'combo':
                // Звук комбо
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(1000, this.audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(1500, this.audioContext.currentTime + 0.1);
                gainNode.gain.setValueAtTime(this.sfxVolume * 0.3, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.1);
                break;
                
            case 'wall':
                // Предупреждение о близости к стене
                oscillator.type = 'square';
                oscillator.frequency.setValueAtTime(300, this.audioContext.currentTime);
                gainNode.gain.setValueAtTime(this.sfxVolume * 0.15, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.05);
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.05);
                break;
        }
    }
    
    // Проиграть последовательность тонов
    playToneSequence(frequencies, duration) {
        frequencies.forEach((freq, index) => {
            setTimeout(() => {
                const oscillator = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(this.audioContext.destination);
                
                oscillator.type = 'sine';
                oscillator.frequency.value = freq;
                gainNode.gain.setValueAtTime(this.sfxVolume * 0.3, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
                
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + duration);
            }, index * duration * 1000);
        });
    }
    
    // Запустить фоновую музыку (синтвейв)
    startMusic() {
        if (!this.musicEnabled || !this.audioContext) return;
        
        // Простая зацикленная мелодия
        const baseFreq = 110; // A2
        const melody = [
            { freq: baseFreq * 1, duration: 0.5 },
            { freq: baseFreq * 1.5, duration: 0.5 },
            { freq: baseFreq * 2, duration: 0.5 },
            { freq: baseFreq * 1.5, duration: 0.5 },
        ];
        
        let time = this.audioContext.currentTime;
        
        const playLoop = () => {
            melody.forEach(note => {
                const oscillator = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(this.audioContext.destination);
                
                oscillator.type = 'sawtooth';
                oscillator.frequency.value = note.freq;
                
                // Фильтр для более мягкого звука
                const filter = this.audioContext.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.value = 800;
                oscillator.disconnect();
                oscillator.connect(filter);
                filter.connect(gainNode);
                
                gainNode.gain.setValueAtTime(this.musicVolume * 0.1, time);
                gainNode.gain.linearRampToValueAtTime(this.musicVolume * 0.15, time + note.duration * 0.3);
                gainNode.gain.linearRampToValueAtTime(this.musicVolume * 0.1, time + note.duration * 0.8);
                gainNode.gain.linearRampToValueAtTime(0, time + note.duration);
                
                oscillator.start(time);
                oscillator.stop(time + note.duration);
                
                time += note.duration;
            });
            
            // Повторить через небольшую паузу
            setTimeout(playLoop, melody.length * 500 + 200);
        };
        
        playLoop();
    }
    
    // Остановить музыку
    stopMusic() {
        // В данной реализации музыка автоматически затухает
    }
    
    // Установить громкость музыки
    setMusicVolume(volume) {
        this.musicVolume = volume / 100;
    }
    
    // Установить громкость эффектов
    setSFXVolume(volume) {
        this.sfxVolume = volume / 100;
    }
}

// Экспортируем класс
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AudioManager;
}
