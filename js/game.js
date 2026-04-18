// Main Game Class - Neon Snake
// Основной игровой цикл и логика

class Game {
    constructor() {
        // Canvas и рендерер
        this.canvas = document.getElementById('gameCanvas');
        this.renderer = new Renderer(this.canvas);
        
        // Аудио
        this.audioManager = new AudioManager();
        
        // Игровые объекты
        this.gridSize = { width: 30, height: 20 };
        this.snake = null;
        this.food = null;
        this.portal = null;
        this.powerUp = null;
        this.obstacles = [];
        
        // Системы
        this.particleSystem = new ParticleSystem();
        this.comboSystem = new ComboSystem();
        
        // Игровое состояние
        this.state = 'menu'; // menu, playing, paused, gameover
        this.score = 0;
        this.level = 1;
        this.bestScore = parseInt(localStorage.getItem('neonSnakeBestScore')) || 0;
        
        // Время
        this.lastTime = 0;
        this.accumulator = 0;
        this.updateInterval = 0.15; // Базовая скорость обновления
        
        // Активные эффекты
        this.activeEffects = {
            ghost: false,
            magnet: false,
            slow: false,
            speed: false
        };
        this.effectTimers = {};
        
        // Статистика
        this.stats = this.loadStats();
        
        // Всплывающие тексты очков
        this.scorePopups = [];
        
        // Привязка событий
        this.bindEvents();
        
        // Обновить отображение рекорда
        this.updateBestScoreDisplay();
    }
    
    // Загрузить статистику
    loadStats() {
        const saved = localStorage.getItem('neonSnakeStats');
        return saved ? JSON.parse(saved) : {
            totalGames: 0,
            totalFood: 0,
            totalPortals: 0,
            bestCombo: 1.0,
            totalTime: 0
        };
    }
    
    // Сохранить статистику
    saveStats() {
        localStorage.setItem('neonSnakeStats', JSON.stringify(this.stats));
    }
    
    // Привязать события
    bindEvents() {
        // Клавиатура
        document.addEventListener('keydown', (e) => this.handleInput(e));
        
        // Кнопки меню
        document.getElementById('start-btn').addEventListener('click', () => this.startGame());
        document.getElementById('settings-btn').addEventListener('click', () => this.showSettings());
        document.getElementById('stats-btn').addEventListener('click', () => this.showStats());
        document.getElementById('settings-back').addEventListener('click', () => this.showMenu());
        document.getElementById('stats-back').addEventListener('click', () => this.showMenu());
        
        // Кнопки паузы
        document.getElementById('resume-btn').addEventListener('click', () => this.resumeGame());
        document.getElementById('quit-btn').addEventListener('click', () => this.quitToMenu());
        
        // Кнопки game over
        document.getElementById('restart-btn').addEventListener('click', () => this.restartGame());
        document.getElementById('menu-btn').addEventListener('click', () => this.quitToMenu());
        
        // Настройки
        document.getElementById('music-volume').addEventListener('input', (e) => {
            this.audioManager.setMusicVolume(e.target.value);
            document.getElementById('music-value').textContent = e.target.value + '%';
        });
        
        document.getElementById('sfx-volume').addEventListener('input', (e) => {
            this.audioManager.setSFXVolume(e.target.value);
            document.getElementById('sfx-value').textContent = e.target.value + '%';
        });
        
        document.getElementById('screen-shake').addEventListener('change', (e) => {
            this.renderer.setScreenShake(e.target.checked);
        });
        
        document.getElementById('particle-quality').addEventListener('change', (e) => {
            this.particleSystem.setQuality(e.target.value);
        });
        
        // Изменение размера окна
        window.addEventListener('resize', () => this.renderer.resize());
    }
    
    // Обработка ввода
    handleInput(e) {
        if (this.state !== 'playing') {
            // Пауза по Escape или P
            if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && this.state === 'playing') {
                this.pauseGame();
            }
            return;
        }
        
        const controlScheme = document.getElementById('control-scheme').value;
        let dir = null;
        
        if (controlScheme === 'arrows') {
            switch(e.key) {
                case 'ArrowUp': dir = { x: 0, y: -1 }; break;
                case 'ArrowDown': dir = { x: 0, y: 1 }; break;
                case 'ArrowLeft': dir = { x: -1, y: 0 }; break;
                case 'ArrowRight': dir = { x: 1, y: 0 }; break;
            }
        } else {
            switch(e.key.toLowerCase()) {
                case 'w': dir = { x: 0, y: -1 }; break;
                case 's': dir = { x: 0, y: 1 }; break;
                case 'a': dir = { x: -1, y: 0 }; break;
                case 'd': dir = { x: 1, y: 0 }; break;
            }
        }
        
        if (dir) {
            e.preventDefault();
            this.snake.setDirection(new Vector2(dir.x, dir.y));
        }
        
        // Пауза
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
            this.pauseGame();
        }
    }
    
    // Начать игру
    startGame() {
        this.resetGame();
        this.state = 'playing';
        this.showScreen('game-screen');
        this.audioManager.startMusic();
        this.lastTime = performance.now();
        requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    // Сбросить игру
    resetGame() {
        // Создать змейку
        this.snake = new Snake(this.gridSize);
        
        // Создать еду
        this.food = new Food(this.gridSize, 'normal');
        
        // Создать порталы
        this.portal = new Portal(this.gridSize);
        this.portal.spawn(this.snake.body);
        
        // Очистить препятствия
        this.obstacles = [];
        
        // Сбросить системы
        this.particleSystem.clear();
        this.comboSystem.reset();
        this.scorePopups = [];
        
        // Сбросить счет и уровень
        this.score = 0;
        this.level = 1;
        this.updateInterval = 0.15;
        
        // Сбросить эффекты
        this.activeEffects = { ghost: false, magnet: false, slow: false, speed: false };
        this.effectTimers = {};
        
        // Обновить HUD
        this.updateHUD();
    }
    
    // Игровой цикл
    gameLoop(currentTime) {
        if (this.state !== 'playing') return;
        
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;
        
        // Обновить тряску экрана
        this.renderer.updateShake(deltaTime);
        
        // Накопить время для фиксированного шага обновления
        let speedMultiplier = this.activeEffects.speed ? 1.5 : (this.activeEffects.slow ? 0.6 : 1.0);
        const currentInterval = this.updateInterval / speedMultiplier;
        
        this.accumulator += deltaTime;
        
        while (this.accumulator >= currentInterval) {
            this.update(currentInterval);
            this.accumulator -= currentInterval;
        }
        
        // Рендеринг (независимо от логики)
        this.render(currentTime / 1000);
        
        // Продолжить цикл
        requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    // Обновление игры
    update(deltaTime) {
        // Обновить комбо
        this.comboSystem.update(Date.now() / 1000);
        
        // Обновить змейку
        this.snake.update();
        
        // Проверить телепортацию через портал
        if (this.portal.teleport(this.snake)) {
            this.audioManager.playSFX('portal');
            this.stats.totalPortals++;
            
            // Эффект частиц при телепортации
            const offsetX = (this.canvas.width - this.gridSize.width * this.renderer.cellSize) / 2;
            const offsetY = (this.canvas.height - this.gridSize.height * this.renderer.cellSize) / 2;
            const head = this.snake.body[0];
            this.particleSystem.explode(
                offsetX + head.x * this.renderer.cellSize,
                offsetY + head.y * this.renderer.cellSize,
                '#0ff',
                15
            );
        }
        
        // Обновить порталы
        this.portal.update(deltaTime);
        
        // Обновить еду
        this.food.update(deltaTime);
        
        // Обновить бонусы
        if (this.powerUp) {
            this.powerUp.update(deltaTime);
            
            // Удалить истекший бонус
            if (this.powerUp.isExpired()) {
                this.powerUp = null;
            }
        }
        
        // Обновить препятствия
        this.obstacles.forEach(obs => obs.update(deltaTime));
        
        // Обновить таймеры эффектов
        this.updateEffectTimers(deltaTime);
        
        // Проверить столкновения
        if (!this.activeEffects.ghost && this.snake.checkCollision(this.obstacles)) {
            this.gameOver();
            return;
        }
        
        // Проверить поедание еды
        this.checkFoodCollision();
        
        // Проверить подбор бонуса
        this.checkPowerUpCollision();
        
        // Случайное появление бонуса
        this.trySpawnPowerUp();
        
        // Обновить частицы
        this.particleSystem.update(deltaTime);
        
        // Обновить всплывающие тексты
        this.updateScorePopups(deltaTime);
        
        // Предупреждение о близости к стене
        this.checkWallProximity();
    }
    
    // Проверить столкновение с едой
    checkFoodCollision() {
        const head = this.snake.body[0];
        
        if (head.equals(this.food.pos)) {
            // Съесть еду
            this.snake.grow();
            
            // Добавить очки с учетом комбо
            const currentTime = Date.now() / 1000;
            const multiplier = this.comboSystem.addCombo(currentTime);
            const points = Math.floor(this.food.points * multiplier);
            this.score += points;
            
            // Звуковой эффект
            if (this.food.type === 'bonus') {
                this.audioManager.playSFX('bonus');
            } else {
                this.audioManager.playSFX('eat');
            }
            
            // Эффект частиц
            const offsetX = (this.canvas.width - this.gridSize.width * this.renderer.cellSize) / 2;
            const offsetY = (this.canvas.height - this.gridSize.height * this.renderer.cellSize) / 2;
            const foodX = offsetX + this.food.pos.x * this.renderer.cellSize + this.renderer.cellSize / 2;
            const foodY = offsetY + this.food.pos.y * this.renderer.cellSize + this.renderer.cellSize / 2;
            this.particleSystem.explode(foodX, foodY, this.food.color, 20);
            
            // Всплывающий текст очков
            this.addScorePopup(points, foodX, foodY);
            
            // Комбо звук
            if (multiplier > 1.5) {
                this.audioManager.playSFX('combo');
            }
            
            // Статистика
            this.stats.totalFood++;
            
            // Новая еда
            this.food.randomizePosition(this.snake.body);
            
            // Проверить повышение уровня
            this.checkLevelUp();
            
            // Обновить HUD
            this.updateHUD();
        }
    }
    
    // Проверить подбор бонуса
    checkPowerUpCollision() {
        if (!this.powerUp) return;
        
        const head = this.snake.body[0];
        
        if (head.equals(this.powerUp.pos)) {
            // Активировать бонус
            this.activatePowerUp(this.powerUp.type);
            
            // Звук
            this.audioManager.playSFX('powerup');
            
            // Частицы
            const offsetX = (this.canvas.width - this.gridSize.width * this.renderer.cellSize) / 2;
            const offsetY = (this.canvas.height - this.gridSize.height * this.renderer.cellSize) / 2;
            const powerUpX = offsetX + this.powerUp.pos.x * this.renderer.cellSize + this.renderer.cellSize / 2;
            const powerUpY = offsetY + this.powerUp.pos.y * this.renderer.cellSize + this.renderer.cellSize / 2;
            this.particleSystem.explode(powerUpX, powerUpY, this.powerUp.color, 25);
            
            // Удалить бонус
            this.powerUp = null;
        }
    }
    
    // Активировать бонус
    activatePowerUp(type) {
        this.activeEffects[type] = true;
        this.effectTimers[type] = 8; // 8 секунд действия
        
        // Показать таймер
        this.updatePowerUpTimer(type, 8);
    }
    
    // Обновить таймеры эффектов
    updateEffectTimers(deltaTime) {
        for (const type in this.effectTimers) {
            if (this.effectTimers[type] > 0) {
                this.effectTimers[type] -= deltaTime;
                
                if (this.effectTimers[type] <= 0) {
                    this.activeEffects[type] = false;
                    delete this.effectTimers[type];
                    
                    // Скрыть таймер если нет активных эффектов
                    if (Object.keys(this.effectTimers).length === 0) {
                        document.getElementById('powerup-timer').classList.add('hidden');
                    }
                } else {
                    // Обновить отображение
                    this.updatePowerUpTimer(type, this.effectTimers[type]);
                }
            }
        }
    }
    
    // Обновить отображение таймера бонуса
    updatePowerUpTimer(type, timeLeft) {
        const timerElement = document.getElementById('powerup-timer');
        timerElement.classList.remove('hidden');
        timerElement.textContent = `${this.getPowerUpName(type)}: ${Math.ceil(timeLeft)}с`;
    }
    
    // Получить название бонуса
    getPowerUpName(type) {
        const names = {
            ghost: 'Призрак',
            magnet: 'Магнит',
            slow: 'Замедление',
            speed: 'Ускорение'
        };
        return names[type] || type;
    }
    
    // Попытка создать бонус
    trySpawnPowerUp() {
        // Шанс появления бонуса: 1% каждый апдейт
        if (!this.powerUp && Math.random() < 0.01) {
            const types = ['ghost', 'magnet', 'slow', 'speed'];
            const randomType = types[Math.floor(Math.random() * types.length)];
            this.powerUp = new PowerUp(this.gridSize, randomType);
        }
    }
    
    // Проверить повышение уровня
    checkLevelUp() {
        const newLevel = Math.floor(this.score / 100) + 1;
        
        if (newLevel > this.level) {
            this.level = newLevel;
            
            // Увеличить скорость
            this.updateInterval = Math.max(0.08, 0.15 - (this.level - 1) * 0.005);
            
            // Звук повышения уровня
            this.audioManager.playSFX('levelup');
            
            // Тряска экрана
            this.renderer.shake(8, 0.5);
            
            // Добавить препятствия на высоких уровнях
            if (this.level >= 7 && this.obstacles.length < this.level - 6) {
                this.addObstacle();
            }
            
            // Обновить HUD
            this.updateHUD();
        }
    }
    
    // Добавить препятствие
    addObstacle() {
        const x = Math.floor(Math.random() * this.gridSize.width);
        const y = Math.floor(Math.random() * this.gridSize.height);
        
        // Не создавать на змейке
        if (!this.snake.body.some(segment => segment.x === x && segment.y === y)) {
            const type = this.level >= 11 ? 'moving' : 'static';
            this.obstacles.push(new Obstacle(x, y, type));
        }
    }
    
    // Проверить близость к стене
    checkWallProximity() {
        const head = this.snake.body[0];
        const margin = 2;
        
        if (head.x < margin || head.x >= this.gridSize.width - margin ||
            head.y < margin || head.y >= this.gridSize.height - margin) {
            // Воспроизвести предупреждающий звук (не слишком часто)
            if (Math.random() < 0.05) {
                this.audioManager.playSFX('wall');
            }
        }
    }
    
    // Добавить всплывающий текст очков
    addScorePopup(points, x, y) {
        this.scorePopups.push({
            text: `+${points}`,
            x: x,
            y: y,
            age: 0
        });
    }
    
    // Обновить всплывающие тексты
    updateScorePopups(deltaTime) {
        this.scorePopups.forEach(popup => {
            popup.age += deltaTime;
        });
        
        // Удалить старые
        this.scorePopups = this.scorePopups.filter(popup => popup.age < 1.0);
    }
    
    // Рендеринг
    render(time) {
        // Очистить экран
        this.renderer.clear();
        
        // Нарисовать сетку
        this.renderer.drawGrid(time);
        
        // Нарисовать препятствия
        this.renderer.drawObstacles(this.obstacles);
        
        // Нарисовать порталы
        this.renderer.drawPortals(this.portal, time);
        
        // Нарисовать бонусы
        this.renderer.drawPowerUps(this.powerUp, time);
        
        // Нарисовать еду
        this.renderer.drawFood(this.food, time);
        
        // Нарисовать змейку
        this.renderer.drawSnake(this.snake, time);
        
        // Нарисовать частицы
        this.renderer.drawParticles(this.particleSystem.particles);
        
        // Нарисовать всплывающие тексты
        this.scorePopups.forEach(popup => {
            this.renderer.drawScorePopup(popup.text, popup.x, popup.y, popup.age);
        });
    }
    
    // Обновить HUD
    updateHUD() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
        document.getElementById('combo').textContent = `x${this.comboSystem.multiplier.toFixed(1)}`;
    }
    
    // Игра окончена
    gameOver() {
        this.state = 'gameover';
        
        // Звук смерти
        this.audioManager.playSFX('death');
        
        // Тряска экрана
        this.renderer.shake(15, 0.8);
        
        // Взрыв частиц
        const head = this.snake.body[0];
        const offsetX = (this.canvas.width - this.gridSize.width * this.renderer.cellSize) / 2;
        const offsetY = (this.canvas.height - this.gridSize.height * this.renderer.cellSize) / 2;
        this.particleSystem.explode(
            offsetX + head.x * this.renderer.cellSize,
            offsetY + head.y * this.renderer.cellSize,
            '#f00',
            40
        );
        
        // Обновить рекорд
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            localStorage.setItem('neonSnakeBestScore', this.bestScore);
            this.updateBestScoreDisplay();
        }
        
        // Обновить статистику
        this.stats.totalGames++;
        if (this.comboSystem.maxCombo > this.stats.bestCombo) {
            this.stats.bestCombo = this.comboSystem.maxCombo;
        }
        this.saveStats();
        
        // Показать экран game over
        setTimeout(() => {
            document.getElementById('final-score').textContent = this.score;
            document.getElementById('final-length').textContent = this.snake.length;
            document.getElementById('final-level').textContent = this.level;
            document.getElementById('final-combo').textContent = `x${this.comboSystem.maxCombo.toFixed(1)}`;
            document.getElementById('game-over').classList.remove('hidden');
        }, 500);
    }
    
    // Пауза
    pauseGame() {
        if (this.state === 'playing') {
            this.state = 'paused';
            document.getElementById('pause-menu').classList.remove('hidden');
        }
    }
    
    // Возобновить
    resumeGame() {
        if (this.state === 'paused') {
            this.state = 'playing';
            document.getElementById('pause-menu').classList.add('hidden');
            this.lastTime = performance.now();
            requestAnimationFrame((time) => this.gameLoop(time));
        }
    }
    
    // Перезапустить игру
    restartGame() {
        document.getElementById('game-over').classList.add('hidden');
        this.startGame();
    }
    
    // Выйти в меню
    quitToMenu() {
        this.state = 'menu';
        document.getElementById('pause-menu').classList.add('hidden');
        document.getElementById('game-over').classList.add('hidden');
        this.showMenu();
    }
    
    // Показать экран меню
    showMenu() {
        this.showScreen('main-menu');
        this.updateBestScoreDisplay();
    }
    
    // Показать настройки
    showSettings() {
        this.showScreen('settings-screen');
    }
    
    // Показать статистику
    showStats() {
        document.getElementById('total-games').textContent = this.stats.totalGames;
        document.getElementById('total-food').textContent = this.stats.totalFood;
        document.getElementById('total-portals').textContent = this.stats.totalPortals;
        document.getElementById('best-combo').textContent = `x${this.stats.bestCombo.toFixed(1)}`;
        document.getElementById('total-time').textContent = `${Math.floor(this.stats.totalTime / 60)}м`;
        
        this.showScreen('stats-screen');
    }
    
    // Показать определенный экран
    showScreen(screenId) {
        // Скрыть все меню
        document.querySelectorAll('.menu').forEach(menu => {
            menu.classList.add('hidden');
            menu.classList.remove('active');
        });
        
        // Скрыть игровой экран
        document.getElementById('game-screen').style.display = 'none';
        
        // Показать нужный экран
        if (screenId === 'game-screen') {
            document.getElementById('game-screen').style.display = 'block';
        } else {
            const screen = document.getElementById(screenId);
            screen.classList.remove('hidden');
            screen.classList.add('active');
        }
    }
    
    // Обновить отображение рекорда
    updateBestScoreDisplay() {
        document.getElementById('menu-best-score').textContent = this.bestScore;
    }
}
