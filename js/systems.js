// Game Systems - Neon Snake
// Системы рендеринга, частиц, комбо и эффектов

class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.cellSize = 0;
        this.shakeOffset = { x: 0, y: 0 };
        this.shakeDuration = 0;
        this.screenShakeEnabled = true;
        
        this.resize();
    }
    
    // Изменить размер canvas
    resize() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
        
        // Вычислить размер ячейки сетки
        this.cellSize = Math.min(
            this.canvas.width / 30,
            this.canvas.height / 20
        );
    }
    
    // Включить/выключить тряску экрана
    setScreenShake(enabled) {
        this.screenShakeEnabled = enabled;
    }
    
    // Активировать тряску экрана
    shake(intensity = 5, duration = 0.3) {
        if (!this.screenShakeEnabled) return;
        this.shakeIntensity = intensity;
        this.shakeDuration = duration;
    }
    
    // Обновить тряску
    updateShake(deltaTime) {
        if (this.shakeDuration > 0) {
            this.shakeDuration -= deltaTime;
            this.shakeOffset.x = (Math.random() - 0.5) * this.shakeIntensity;
            this.shakeOffset.y = (Math.random() - 0.5) * this.shakeIntensity;
        } else {
            this.shakeOffset.x = 0;
            this.shakeOffset.y = 0;
        }
    }
    
    // Очистить экран
    clear() {
        this.ctx.save();
        this.ctx.translate(this.shakeOffset.x, this.shakeOffset.y);
        
        // Градиентный фон
        const gradient = this.ctx.createRadialGradient(
            this.canvas.width / 2, this.canvas.height / 2, 0,
            this.canvas.width / 2, this.canvas.height / 2, this.canvas.width
        );
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(1, '#0a0a0a');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.restore();
    }
    
    // Нарисовать анимированную сетку
    drawGrid(time) {
        this.ctx.save();
        this.ctx.translate(this.shakeOffset.x, this.shakeOffset.y);
        
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        // Пульсирующие линии сетки
        this.ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;
        
        // Вертикальные линии
        for (let x = 0; x <= width; x += this.cellSize) {
            const pulse = Math.sin(time * 2 + x * 0.01) * 0.05 + 0.1;
            this.ctx.strokeStyle = `rgba(0, 255, 255, ${pulse})`;
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, height);
            this.ctx.stroke();
        }
        
        // Горизонтальные линии
        for (let y = 0; y <= height; y += this.cellSize) {
            const pulse = Math.sin(time * 2 + y * 0.01) * 0.05 + 0.1;
            this.ctx.strokeStyle = `rgba(0, 255, 255, ${pulse})`;
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(width, y);
            this.ctx.stroke();
        }
        
        this.ctx.restore();
    }
    
    // Нарисовать змейку
    drawSnake(snake, time) {
        this.ctx.save();
        this.ctx.translate(this.shakeOffset.x, this.shakeOffset.y);
        
        const offsetX = (this.canvas.width - snake.gridSize.width * this.cellSize) / 2;
        const offsetY = (this.canvas.height - snake.gridSize.height * this.cellSize) / 2;
        
        // Нарисовать след
        snake.trailEffect.forEach(trail => {
            const x = offsetX + trail.pos.x * this.cellSize;
            const y = offsetY + trail.pos.y * this.cellSize;
            
            this.ctx.globalAlpha = trail.alpha * 0.3;
            this.ctx.fillStyle = '#09f';
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = '#09f';
            this.ctx.beginPath();
            this.ctx.arc(x + this.cellSize / 2, y + this.cellSize / 2, this.cellSize / 3, 0, Math.PI * 2);
            this.ctx.fill();
        });
        
        this.ctx.globalAlpha = 1;
        
        // Нарисовать тело змейки (сужающееся к хвосту)
        snake.body.forEach((segment, index) => {
            const x = offsetX + segment.x * this.cellSize;
            const y = offsetY + segment.y * this.cellSize;
            
            // Размер сегмента уменьшается к хвосту
            const sizeRatio = 1 - (index / snake.body.length) * 0.4;
            const size = this.cellSize * sizeRatio;
            
            // Цвет градиентом от головы к хвосту
            const hue = 180 + (index * 5) % 60; // От голубого к синему
            const color = `hsl(${hue}, 100%, 50%)`;
            
            this.ctx.fillStyle = color;
            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = color;
            
            // Скругленные прямоугольники для тела
            this.roundRect(x + (this.cellSize - size) / 2, y + (this.cellSize - size) / 2, 
                          size, size, size / 4);
            this.ctx.fill();
        });
        
        // Нарисовать голову с глазами
        const head = snake.body[0];
        const headX = offsetX + head.x * this.cellSize;
        const headY = offsetY + head.y * this.cellSize;
        
        // Голова
        this.ctx.fillStyle = '#0ff';
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = '#0ff';
        this.ctx.beginPath();
        this.ctx.arc(headX + this.cellSize / 2, headY + this.cellSize / 2, 
                    this.cellSize / 2, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Глаза
        this.drawEyes(headX, headY, snake.eyeRotation);
        
        this.ctx.restore();
    }
    
    // Нарисовать глаза змейки
    drawEyes(x, y, rotation) {
        this.ctx.save();
        this.ctx.translate(x + this.cellSize / 2, y + this.cellSize / 2);
        this.ctx.rotate(rotation);
        
        const eyeOffset = this.cellSize / 4;
        const eyeSize = this.cellSize / 6;
        
        // Белки глаз
        this.ctx.fillStyle = '#fff';
        this.ctx.shadowBlur = 5;
        this.ctx.shadowColor = '#fff';
        
        // Левый глаз
        this.ctx.beginPath();
        this.ctx.arc(-eyeOffset, -eyeOffset / 2, eyeSize, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Правый глаз
        this.ctx.beginPath();
        this.ctx.arc(eyeOffset, -eyeOffset / 2, eyeSize, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Зрачки
        this.ctx.fillStyle = '#000';
        this.ctx.shadowBlur = 0;
        
        this.ctx.beginPath();
        this.ctx.arc(-eyeOffset, -eyeOffset / 2, eyeSize / 2, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.arc(eyeOffset, -eyeOffset / 2, eyeSize / 2, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.restore();
    }
    
    // Нарисовать еду
    drawFood(food, time) {
        this.ctx.save();
        this.ctx.translate(this.shakeOffset.x, this.shakeOffset.y);
        
        const offsetX = (this.canvas.width - food.gridSize.width * this.cellSize) / 2;
        const offsetY = (this.canvas.height - food.gridSize.height * this.cellSize) / 2;
        
        const x = offsetX + food.pos.x * this.cellSize + this.cellSize / 2;
        const y = offsetY + food.pos.y * this.cellSize + this.cellSize / 2;
        
        // Анимация появления
        const spawnScale = food.spawnAnimation > 0 ? 
            Math.sin(food.spawnAnimation * Math.PI) : 1;
        
        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate(food.rotation);
        this.ctx.scale(spawnScale, spawnScale);
        
        // Свечение
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = food.color;
        
        if (food.type === 'bonus') {
            // Бонусная еда - золотая звезда
            this.ctx.fillStyle = '#f0f';
            this.drawStar(0, 0, 5, this.cellSize / 2, this.cellSize / 4);
        } else {
            // Обычная еда - вращающийся ромб
            this.ctx.fillStyle = food.color;
            this.ctx.beginPath();
            this.ctx.moveTo(0, -this.cellSize / 3);
            this.ctx.lineTo(this.cellSize / 3, 0);
            this.ctx.lineTo(0, this.cellSize / 3);
            this.ctx.lineTo(-this.cellSize / 3, 0);
            this.ctx.closePath();
            this.ctx.fill();
        }
        
        this.ctx.restore();
        this.ctx.restore();
    }
    
    // Нарисовать звезду
    drawStar(cx, cy, spikes, outerRadius, innerRadius) {
        let rot = Math.PI / 2 * 3;
        let step = Math.PI / spikes;
        
        this.ctx.beginPath();
        this.ctx.moveTo(cx, cy - outerRadius);
        
        for (let i = 0; i < spikes; i++) {
            let x = cx + Math.cos(rot) * outerRadius;
            let y = cy + Math.sin(rot) * outerRadius;
            this.ctx.lineTo(x, y);
            rot += step;
            
            x = cx + Math.cos(rot) * innerRadius;
            y = cy + Math.sin(rot) * innerRadius;
            this.ctx.lineTo(x, y);
            rot += step;
        }
        
        this.ctx.lineTo(cx, cy - outerRadius);
        this.ctx.closePath();
        this.ctx.fill();
    }
    
    // Нарисовать порталы
    drawPortals(portal, time) {
        if (!portal.entry || !portal.exit) return;
        
        this.ctx.save();
        this.ctx.translate(this.shakeOffset.x, this.shakeOffset.y);
        
        const offsetX = (this.canvas.width - portal.gridSize.width * this.cellSize) / 2;
        const offsetY = (this.canvas.height - portal.gridSize.height * this.cellSize) / 2;
        
        [portal.entry, portal.exit].forEach((pos, index) => {
            const x = offsetX + pos.x * this.cellSize + this.cellSize / 2;
            const y = offsetY + pos.y * this.cellSize + this.cellSize / 2;
            
            // Вихревой эффект
            const alpha = portal.active ? 0.8 : 0.3;
            this.ctx.globalAlpha = alpha;
            
            // Внешнее свечение
            this.ctx.shadowBlur = 30;
            this.ctx.shadowColor = '#0ff';
            
            // Концентрические круги
            for (let i = 3; i >= 0; i--) {
                const radius = (this.cellSize / 2) * (1 + i * 0.3);
                const rotation = portal.rotation * (i + 1) * (index === 0 ? 1 : -1);
                
                this.ctx.save();
                this.ctx.translate(x, y);
                this.ctx.rotate(rotation);
                
                this.ctx.strokeStyle = `rgba(0, 255, 255, ${0.3 - i * 0.05})`;
                this.ctx.lineWidth = 2;
                this.ctx.beginPath();
                this.ctx.arc(0, 0, radius, 0, Math.PI * 2);
                this.ctx.stroke();
                
                this.ctx.restore();
            }
            
            // Центральный вихрь
            this.ctx.fillStyle = 'rgba(0, 255, 255, 0.5)';
            this.ctx.beginPath();
            this.ctx.arc(x, y, this.cellSize / 4, 0, Math.PI * 2);
            this.ctx.fill();
        });
        
        this.ctx.restore();
    }
    
    // Нарисовать бонусы
    drawPowerUps(powerUps, time) {
        if (!powerUps) return;
        
        this.ctx.save();
        this.ctx.translate(this.shakeOffset.x, this.shakeOffset.y);
        
        const offsetX = (this.canvas.width - powerUps.gridSize.width * this.cellSize) / 2;
        const offsetY = (this.canvas.height - powerUps.gridSize.height * this.cellSize) / 2;
        
        const floatY = Math.sin(powerUps.floatOffset) * 3;
        
        const x = offsetX + powerUps.pos.x * this.cellSize + this.cellSize / 2;
        const y = offsetY + powerUps.pos.y * this.cellSize + this.cellSize / 2 + floatY;
        
        // Мигающий эффект при истечении времени
        const blink = powerUps.timer < 3 ? Math.sin(time * 10) > 0 : 1;
        this.ctx.globalAlpha = blink;
        
        // Свечение
        this.ctx.shadowBlur = 25;
        this.ctx.shadowColor = powerUps.color;
        this.ctx.fillStyle = powerUps.color;
        
        // Уникальная форма для каждого бонуса
        switch (powerUps.type) {
            case 'ghost':
                // Призрачная форма
                this.ctx.beginPath();
                this.ctx.arc(x, y - 5, this.cellSize / 3, Math.PI, 0);
                this.ctx.lineTo(x + this.cellSize / 3, y + this.cellSize / 3);
                this.ctx.lineTo(x - this.cellSize / 3, y + this.cellSize / 3);
                this.ctx.closePath();
                this.ctx.fill();
                break;
                
            case 'magnet':
                // Подкова
                this.ctx.beginPath();
                this.ctx.arc(x, y, this.cellSize / 3, 0, Math.PI, false);
                this.ctx.lineWidth = 4;
                this.ctx.strokeStyle = powerUps.color;
                this.ctx.stroke();
                break;
                
            case 'slow':
                // Песочные часы
                this.ctx.beginPath();
                this.ctx.moveTo(x - this.cellSize / 4, y - this.cellSize / 3);
                this.ctx.lineTo(x + this.cellSize / 4, y - this.cellSize / 3);
                this.ctx.lineTo(x, y);
                this.ctx.lineTo(x + this.cellSize / 4, y + this.cellSize / 3);
                this.ctx.lineTo(x - this.cellSize / 4, y + this.cellSize / 3);
                this.ctx.lineTo(x, y);
                this.ctx.closePath();
                this.ctx.fill();
                break;
                
            case 'speed':
                // Молния
                this.ctx.beginPath();
                this.ctx.moveTo(x, y - this.cellSize / 3);
                this.ctx.lineTo(x + this.cellSize / 4, y);
                this.ctx.lineTo(x, y);
                this.ctx.lineTo(x + this.cellSize / 4, y + this.cellSize / 3);
                this.ctx.lineTo(x - this.cellSize / 4, y);
                this.ctx.lineTo(x, y);
                this.ctx.closePath();
                this.ctx.fill();
                break;
        }
        
        this.ctx.restore();
    }
    
    // Нарисовать препятствия
    drawObstacles(obstacles) {
        if (!obstacles || obstacles.length === 0) return;
        
        this.ctx.save();
        this.ctx.translate(this.shakeOffset.x, this.shakeOffset.y);
        
        const offsetX = (this.canvas.width - 30 * this.cellSize) / 2;
        const offsetY = (this.canvas.height - 20 * this.cellSize) / 2;
        
        obstacles.forEach(obstacle => {
            const x = offsetX + obstacle.pos.x * this.cellSize;
            const y = offsetY + obstacle.pos.y * this.cellSize;
            
            // Пульсирующее свечение опасности
            const pulse = Math.sin(Date.now() * 0.005) * 0.3 + 0.7;
            this.ctx.fillStyle = `rgba(255, 80, 0, ${pulse})`;
            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = '#f50';
            
            this.ctx.fillRect(x, y, this.cellSize, this.cellSize);
        });
        
        this.ctx.restore();
    }
    
    // Нарисовать частицы
    drawParticles(particles) {
        this.ctx.save();
        this.ctx.translate(this.shakeOffset.x, this.shakeOffset.y);
        
        particles.forEach(particle => {
            this.ctx.globalAlpha = particle.alpha;
            this.ctx.fillStyle = particle.color;
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = particle.color;
            
            this.ctx.beginPath();
            this.ctx.arc(particle.pos.x, particle.pos.y, particle.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
        
        this.ctx.restore();
    }
    
    // Нарисовать всплывающий текст очков
    drawScorePopup(text, x, y, age) {
        this.ctx.save();
        this.ctx.translate(this.shakeOffset.x, this.shakeOffset.y);
        
        const alpha = 1 - age / 1.0;
        const offsetY = age * 50;
        
        this.ctx.globalAlpha = alpha;
        this.ctx.fillStyle = '#0f0';
        this.ctx.font = 'bold 20px Courier New';
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = '#0f0';
        this.ctx.textAlign = 'center';
        
        this.ctx.fillText(text, x, y - offsetY);
        
        this.ctx.restore();
    }
    
    // Вспомогательная функция для скругленных прямоугольников
    roundRect(x, y, width, height, radius) {
        this.ctx.beginPath();
        this.ctx.moveTo(x + radius, y);
        this.ctx.lineTo(x + width - radius, y);
        this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        this.ctx.lineTo(x + width, y + height - radius);
        this.ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        this.ctx.lineTo(x + radius, y + height);
        this.ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        this.ctx.lineTo(x, y + radius);
        this.ctx.quadraticCurveTo(x, y, x + radius, y);
        this.ctx.closePath();
    }
}

// Система частиц
class ParticleSystem {
    constructor() {
        this.particles = [];
        this.quality = 'medium'; // low, medium, high
    }
    
    // Установить качество
    setQuality(quality) {
        this.quality = quality;
    }
    
    // Получить максимальное количество частиц
    getMaxParticles() {
        switch (this.quality) {
            case 'low': return 50;
            case 'medium': return 100;
            case 'high': return 200;
            default: return 100;
        }
    }
    
    // Создать взрыв частиц
    explode(x, y, color, count = 20) {
        const maxParticles = this.getMaxParticles();
        
        if (this.particles.length >= maxParticles) {
            // Удалить старые частицы
            this.particles.splice(0, count);
        }
        
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count;
            const speed = Math.random() * 100 + 50;
            const velocity = {
                x: Math.cos(angle) * speed,
                y: Math.sin(angle) * speed
            };
            
            const lifetime = Math.random() * 0.5 + 0.5;
            this.particles.push(new Particle(x, y, color, velocity, lifetime));
        }
    }
    
    // Создать поток частиц
    stream(fromX, fromY, toX, toY, color, count = 10) {
        for (let i = 0; i < count; i++) {
            const t = i / count;
            const x = fromX + (toX - fromX) * t;
            const y = fromY + (toY - fromY) * t;
            
            const velocity = {
                x: (toX - fromX) * 2,
                y: (toY - fromY) * 2
            };
            
            this.particles.push(new Particle(x, y, color, velocity, 0.3));
        }
    }
    
    // Обновить все частицы
    update(deltaTime) {
        this.particles.forEach(p => p.update(deltaTime));
        this.particles = this.particles.filter(p => p.isAlive());
    }
    
    // Очистить все частицы
    clear() {
        this.particles = [];
    }
}

// Система комбо
class ComboSystem {
    constructor() {
        this.combo = 0;
        this.multiplier = 1.0;
        this.lastEatTime = 0;
        this.comboTimeout = 2.0; // секунд до сброса комбо
        this.maxCombo = 0;
    }
    
    // Добавить комбо
    addCombo(currentTime) {
        const timeSinceLastEat = currentTime - this.lastEatTime;
        
        if (timeSinceLastEat < this.comboTimeout && this.lastEatTime > 0) {
            this.combo++;
        } else {
            this.combo = 1;
        }
        
        this.lastEatTime = currentTime;
        this.multiplier = 1.0 + (this.combo - 1) * 0.5;
        
        if (this.multiplier > this.maxCombo) {
            this.maxCombo = this.multiplier;
        }
        
        return this.multiplier;
    }
    
    // Обновить (проверка на истечение)
    update(currentTime) {
        if (this.lastEatTime > 0 && currentTime - this.lastEatTime > this.comboTimeout) {
            this.combo = 0;
            this.multiplier = 1.0;
        }
    }
    
    // Сбросить
    reset() {
        this.combo = 0;
        this.multiplier = 1.0;
        this.lastEatTime = 0;
    }
}

// Экспортируем классы
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Renderer, ParticleSystem, ComboSystem };
}
