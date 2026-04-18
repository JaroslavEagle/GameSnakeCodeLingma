// Game Entities - Neon Snake
// Классы для всех игровых объектов

class Vector2 {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }
    
    equals(other) {
        return this.x === other.x && this.y === other.y;
    }
    
    add(other) {
        return new Vector2(this.x + other.x, this.y + other.y);
    }
}

// Класс Змейки
class Snake {
    constructor(gridSize) {
        this.gridSize = gridSize;
        this.reset();
    }
    
    reset() {
        // Начальная позиция в центре
        const centerX = Math.floor(this.gridSize.width / 2);
        const centerY = Math.floor(this.gridSize.height / 2);
        
        this.body = [
            new Vector2(centerX, centerY),
            new Vector2(centerX - 1, centerY),
            new Vector2(centerX - 2, centerY)
        ];
        
        this.direction = new Vector2(1, 0); // Движение вправо
        this.nextDirection = new Vector2(1, 0);
        this.growPending = 0;
        this.alive = true;
        
        // Визуальные эффекты
        this.trailEffect = []; // След от движения
        this.eyeRotation = 0; // Поворот глаз
    }
    
    // Изменить направление
    setDirection(dir) {
        // Запрет разворота на 180 градусов
        if (dir.x !== -this.direction.x || dir.y !== -this.direction.y) {
            this.nextDirection = dir;
            
            // Обновить поворот глаз
            if (dir.x === 1) this.eyeRotation = 0;
            else if (dir.x === -1) this.eyeRotation = Math.PI;
            else if (dir.y === -1) this.eyeRotation = -Math.PI / 2;
            else if (dir.y === 1) this.eyeRotation = Math.PI / 2;
        }
    }
    
    // Обновление змейки
    update() {
        if (!this.alive) return;
        
        // Применить новое направление
        this.direction = this.nextDirection;
        
        // Сохранить след (для визуальных эффектов)
        const head = this.body[0];
        this.trailEffect.push({
            pos: new Vector2(head.x, head.y),
            alpha: 1.0
        });
        
        // Ограничить длину следа
        if (this.trailEffect.length > 10) {
            this.trailEffect.shift();
        }
        
        // Уменьшить прозрачность следа
        this.trailEffect.forEach(trail => {
            trail.alpha -= 0.1;
        });
        this.trailEffect = this.trailEffect.filter(t => t.alpha > 0);
        
        // Вычислить новую позицию головы
        const newHead = head.add(this.direction);
        
        // Добавить новую голову
        this.body.unshift(newHead);
        
        // Удалить хвост, если не растем
        if (this.growPending > 0) {
            this.growPending--;
        } else {
            this.body.pop();
        }
    }
    
    // Проверка столкновений
    checkCollision(obstacles = []) {
        const head = this.body[0];
        
        // Столкновение со стенами
        if (head.x < 0 || head.x >= this.gridSize.width ||
            head.y < 0 || head.y >= this.gridSize.height) {
            return true;
        }
        
        // Столкновение с собой
        for (let i = 1; i < this.body.length; i++) {
            if (head.equals(this.body[i])) {
                return true;
            }
        }
        
        // Столкновение с препятствиями
        for (const obstacle of obstacles) {
            if (head.equals(obstacle.pos)) {
                return true;
            }
        }
        
        return false;
    }
    
    // Увеличить змейку
    grow(amount = 1) {
        this.growPending += amount;
    }
    
    // Получить длину
    get length() {
        return this.body.length;
    }
}

// Класс Еды
class Food {
    constructor(gridSize, type = 'normal') {
        this.gridSize = gridSize;
        this.type = type; // 'normal' или 'bonus'
        this.pos = null;
        this.rotation = 0;
        this.spawnAnimation = 0;
        
        this.randomizePosition([]);
    }
    
    // Случайная позиция (не на змейке)
    randomizePosition(snakeBody) {
        let valid = false;
        while (!valid) {
            this.pos = new Vector2(
                Math.floor(Math.random() * this.gridSize.width),
                Math.floor(Math.random() * this.gridSize.height)
            );
            
            // Проверить, что не на змейке
            valid = !snakeBody.some(segment => segment.equals(this.pos));
        }
        
        this.spawnAnimation = 1.0;
    }
    
    // Обновление анимации
    update(deltaTime) {
        this.rotation += deltaTime * 2;
        
        if (this.spawnAnimation > 0) {
            this.spawnAnimation -= deltaTime * 2;
        }
    }
    
    // Получить очки за еду
    get points() {
        return this.type === 'bonus' ? 50 : 10;
    }
    
    // Цвет еды
    get color() {
        return this.type === 'bonus' ? '#f0f' : '#0f0';
    }
}

// Класс Портала
class Portal {
    constructor(gridSize) {
        this.gridSize = gridSize;
        this.entry = null;
        this.exit = null;
        this.cooldown = 0;
        this.maxCooldown = 3; // секунды
        this.active = true;
        this.rotation = 0;
    }
    
    // Создать пару порталов
    spawn(snakeBody) {
        // Входной портал
        this.entry = this.randomPosition(snakeBody);
        
        // Выходной портал (достаточно далеко от входного)
        do {
            this.exit = this.randomPosition(snakeBody);
        } while (this.distance(this.entry, this.exit) < 5);
        
        this.cooldown = 0;
        this.active = true;
    }
    
    // Случайная позиция
    randomPosition(exclude) {
        let valid = false;
        let pos;
        
        while (!valid) {
            pos = new Vector2(
                Math.floor(Math.random() * this.gridSize.width),
                Math.floor(Math.random() * this.gridSize.height)
            );
            
            valid = !exclude.some(segment => segment.equals(pos));
        }
        
        return pos;
    }
    
    // Расстояние между порталами
    distance(a, b) {
        return Math.sqrt(Math.pow(b.x - a.x, 2) + Math.pow(b.y - a.y, 2));
    }
    
    // Обновление
    update(deltaTime) {
        this.rotation += deltaTime * 3;
        
        if (this.cooldown > 0) {
            this.cooldown -= deltaTime;
            if (this.cooldown <= 0) {
                this.active = true;
            }
        }
    }
    
    // Телепортировать змейку
    teleport(snake) {
        if (!this.active || this.cooldown > 0) return false;
        
        const head = snake.body[0];
        
        // Проверить вход в портал
        if (head.equals(this.entry)) {
            snake.body[0] = this.exit;
            this.cooldown = this.maxCooldown;
            return true;
        } else if (head.equals(this.exit)) {
            snake.body[0] = this.entry;
            this.cooldown = this.maxCooldown;
            return true;
        }
        
        return false;
    }
}

// Класс Бонуса
class PowerUp {
    constructor(gridSize, type) {
        this.gridSize = gridSize;
        this.type = type; // 'ghost', 'magnet', 'slow', 'speed'
        this.pos = null;
        this.lifetime = 10; // секунд
        this.timer = this.lifetime;
        this.floatOffset = 0;
        
        this.spawn();
    }
    
    // Появление бонуса
    spawn() {
        this.pos = new Vector2(
            Math.floor(Math.random() * this.gridSize.width),
            Math.floor(Math.random() * this.gridSize.height)
        );
        this.timer = this.lifetime;
    }
    
    // Обновление
    update(deltaTime) {
        this.timer -= deltaTime;
        this.floatOffset += deltaTime * 3;
    }
    
    // Проверка истечения времени
    isExpired() {
        return this.timer <= 0;
    }
    
    // Цвет бонуса
    get color() {
        switch (this.type) {
            case 'ghost': return '#80f';
            case 'magnet': return '#f00';
            case 'slow': return '#09f';
            case 'speed': return '#ff0';
            default: return '#fff';
        }
    }
    
    // Название бонуса
    get name() {
        switch (this.type) {
            case 'ghost': return 'Призрак';
            case 'magnet': return 'Магнит';
            case 'slow': return 'Замедление';
            case 'speed': return 'Ускорение';
            default: return 'Бонус';
        }
    }
}

// Класс Частицы
class Particle {
    constructor(x, y, color, velocity, lifetime = 1.0) {
        this.pos = new Vector2(x, y);
        this.velocity = velocity;
        this.color = color;
        this.lifetime = lifetime;
        this.age = 0;
        this.size = Math.random() * 4 + 2;
    }
    
    // Обновление частицы
    update(deltaTime) {
        this.pos.x += this.velocity.x * deltaTime;
        this.pos.y += this.velocity.y * deltaTime;
        this.age += deltaTime;
        this.velocity.x *= 0.98; // трение
        this.velocity.y *= 0.98;
    }
    
    // Проверка жизни
    isAlive() {
        return this.age < this.lifetime;
    }
    
    // Прозрачность
    get alpha() {
        return 1 - (this.age / this.lifetime);
    }
}

// Класс Препятствия
class Obstacle {
    constructor(x, y, type = 'static') {
        this.pos = new Vector2(x, y);
        this.type = type; // 'static' или 'moving'
        this.direction = new Vector2(1, 0);
        this.moveRange = 3;
        this.startPos = new Vector2(x, y);
        this.moveTimer = 0;
    }
    
    // Обновление движущихся препятствий
    update(deltaTime) {
        if (this.type === 'moving') {
            this.moveTimer += deltaTime;
            
            // Движение вперед-назад
            const offset = Math.sin(this.moveTimer) * this.moveRange;
            this.pos.x = this.startPos.x + offset * this.direction.x;
            this.pos.y = this.startPos.y + offset * this.direction.y;
        }
    }
}

// Экспортируем классы
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Vector2, Snake, Food, Portal, PowerUp, Particle, Obstacle };
}
