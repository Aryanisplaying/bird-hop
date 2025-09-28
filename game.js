// Flappy Bird Game - Main Class
class FlappyBirdGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        // Game state
        this.gameState = 'start';
        this.score = 0;
        this.bestScore = localStorage.getItem('flappyBirdBestScore') || 0;
        
        // Game objects
        this.bird = new Bird(this.width / 4, this.height / 2);
        this.pipes = [];
        this.pipeTimer = 0;
        this.pipeInterval = 100;
        
        // Game settings
        this.gravity = 0.4;
        this.pipeSpeed = 1.8;
        this.pipeGap = 180;
        
        // Audio context for sound effects
        this.audioContext = null;
        this.sounds = {};
        
        // Performance optimization flags
        this.backgroundDrawn = false;
        this.lastTime = 0;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.updateUI();
        this.gameLoop();
    }
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                this.handleInput();
            }
        });
        
        this.canvas.addEventListener('click', () => this.handleInput());
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.handleInput();
        });
        
        document.getElementById('startButton').addEventListener('click', () => this.startGame());
        document.getElementById('restartButton').addEventListener('click', () => this.restartGame());
        document.getElementById('homeButton').addEventListener('click', () => this.goHome());
    }
    
    handleInput() {
        if (this.gameState === 'start') {
            this.startGame();
        } else if (this.gameState === 'playing') {
            this.bird.jump();
        } else if (this.gameState === 'gameOver') {
            this.restartGame();
        }
    }
    
    startGame() {
        this.gameState = 'playing';
        this.score = 0;
        this.bird.reset(this.width / 4, this.height / 2);
        this.pipes = [];
        this.pipeTimer = 0;
        this.updateUI();
    }
    
    restartGame() {
        this.startGame();
    }
    
    goHome() {
        this.gameState = 'start';
        this.bird.reset(this.width / 4, this.height / 2);
        this.pipes = [];
        this.pipeTimer = 0;
        this.updateUI();
    }
    
    gameLoop(currentTime = 0) {
        // Throttle the game loop to 60 FPS
        if (!this.lastTime) this.lastTime = currentTime;
        const deltaTime = currentTime - this.lastTime;
        
        if (deltaTime >= 16.67) { // ~60 FPS
            this.update(deltaTime);
            this.render();
            this.lastTime = currentTime;
        }
        
        requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    update(deltaTime) {
        if (this.gameState !== 'playing') return;
        
        this.bird.update(this.gravity);
        this.updatePipes();
        this.checkCollisions();
        this.updateScore();
    }
    
    updatePipes() {
        this.pipeTimer++;
        if (this.pipeTimer >= this.pipeInterval) {
            this.addPipe();
            this.pipeTimer = 0;
        }
        
        // Optimize pipe updates - only process visible pipes
        for (let i = this.pipes.length - 1; i >= 0; i--) {
            const pipe = this.pipes[i];
            pipe.update(this.pipeSpeed);
            
            // Remove pipes that are completely off screen
            if (pipe.x + pipe.width < -50) {
                this.pipes.splice(i, 1);
            }
        }
    }
    
    addPipe() {
        // Limit number of pipes for performance (allow more pipes for higher scores)
        if (this.pipes.length > 8) {
            return;
        }
        
        const pipeHeight = Math.random() * (this.height - this.pipeGap - 120) + 60;
        this.pipes.push(new Pipe(this.width, pipeHeight, this.pipeGap));
    }
    
    checkCollisions() {
        // Check ground collision (accounting for ground height of 50px)
        if (this.bird.y + this.bird.height >= this.height - 50 || this.bird.y <= 0) {
            this.gameOver();
            return;
        }
        
        // Only check collision with pipes that are near the bird
        for (let pipe of this.pipes) {
            // Skip collision check if pipe is too far away
            if (pipe.x > this.bird.x + 100 || pipe.x + pipe.width < this.bird.x - 50) {
                continue;
            }
            
            if (this.bird.collidesWith(pipe)) {
                this.gameOver();
                return;
            }
        }
    }
    
    updateScore() {
        for (let pipe of this.pipes) {
            if (!pipe.scored && pipe.x + pipe.width < this.bird.x) {
                pipe.scored = true;
                this.score++;
                this.updateUI();
            }
        }
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            localStorage.setItem('flappyBirdBestScore', this.bestScore);
        }
        this.updateUI();
        
        // Force show game over screen
        const gameOverScreen = document.getElementById('gameOverScreen');
        if (gameOverScreen) {
            gameOverScreen.style.display = 'block';
            gameOverScreen.style.visibility = 'visible';
            gameOverScreen.style.opacity = '1';
        }
    }
    
    updateUI() {
        document.getElementById('current-score').textContent = this.score;
        document.getElementById('best-score').textContent = this.bestScore;
        document.getElementById('final-score').textContent = this.score;
        document.getElementById('final-best-score').textContent = this.bestScore;
        
        const startScreen = document.getElementById('startScreen');
        const gameOverScreen = document.getElementById('gameOverScreen');
        const body = document.body;
        
        // Remove all game state classes
        body.classList.remove('game-playing', 'game-over');
        
        if (this.gameState === 'start') {
            startScreen.style.display = 'block';
            gameOverScreen.style.display = 'none';
        } else if (this.gameState === 'playing') {
            body.classList.add('game-playing');
            startScreen.style.display = 'none';
            gameOverScreen.style.display = 'none';
        } else if (this.gameState === 'gameOver') {
            body.classList.add('game-over');
            startScreen.style.display = 'none';
            gameOverScreen.style.display = 'block';
        }
    }
    
    render() {
        // Clear canvas with background
        this.ctx.fillStyle = '#87CEEB';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Draw static background elements
        this.drawBackground();
        
        // Draw pipes
        for (let pipe of this.pipes) {
            pipe.render(this.ctx);
        }
        
        // Draw bird
        this.bird.render(this.ctx);
    }
    
    drawBackground() {
        // Draw ground
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(0, this.height - 50, this.width, 50);
        
        // Draw grass
        this.ctx.fillStyle = '#228B22';
        this.ctx.fillRect(0, this.height - 50, this.width, 10);
        
        // Draw clouds (only if not already drawn)
        if (!this.backgroundDrawn) {
            this.drawClouds();
            this.backgroundDrawn = true;
        }
    }
    
    drawClouds() {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        const clouds = [
            { x: 50, y: 80, size: 30 },
            { x: 200, y: 60, size: 25 },
            { x: 320, y: 100, size: 35 }
        ];
        
        for (let cloud of clouds) {
            this.ctx.beginPath();
            this.ctx.arc(cloud.x, cloud.y, cloud.size, 0, Math.PI * 2);
            this.ctx.arc(cloud.x + cloud.size * 0.5, cloud.y, cloud.size * 0.8, 0, Math.PI * 2);
            this.ctx.arc(cloud.x + cloud.size, cloud.y, cloud.size * 0.6, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
}

// Pipe class
class Pipe {
    constructor(x, topHeight, gap) {
        this.x = x;
        this.width = 50;
        this.topHeight = topHeight;
        this.gap = gap;
        this.bottomY = topHeight + gap;
        this.bottomHeight = 600 - this.bottomY; // Use canvas height (600) instead of 400
        this.scored = false;
    }
    
    get y() {
        return 0;
    }
    
    get height() {
        return this.topHeight;
    }
    
    update(speed) {
        this.x -= speed;
    }
    
    render(ctx) {
        // Draw top pipe
        ctx.fillStyle = '#228B22';
        ctx.fillRect(this.x, 0, this.width, this.topHeight);
        
        // Draw top pipe cap
        ctx.fillStyle = '#32CD32';
        ctx.fillRect(this.x - 5, this.topHeight - 20, this.width + 10, 20);
        
        // Draw bottom pipe
        ctx.fillStyle = '#228B22';
        ctx.fillRect(this.x, this.bottomY, this.width, this.bottomHeight);
        
        // Draw bottom pipe cap
        ctx.fillStyle = '#32CD32';
        ctx.fillRect(this.x - 5, this.bottomY, this.width + 10, 20);
    }
}

// Bird class
class Bird {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 25;
        this.height = 20;
        this.velocity = 0;
        this.rotation = 0;
    }
    
    update(gravity) {
        this.velocity += gravity;
        this.y += this.velocity;
        this.rotation = Math.min(Math.max(this.velocity * 3, -30), 30);
    }
    
    jump() {
        this.velocity = -7;
    }
    
    reset(x, y) {
        this.x = x;
        this.y = y;
        this.velocity = 0;
        this.rotation = 0;
    }
    
    collidesWith(pipe) {
        // Check collision with top pipe
        if (this.x < pipe.x + pipe.width &&
            this.x + this.width > pipe.x &&
            this.y < pipe.topHeight &&
            this.y + this.height > 0) {
            return true;
        }
        
        // Check collision with bottom pipe
        if (this.x < pipe.x + pipe.width &&
            this.x + this.width > pipe.x &&
            this.y < pipe.bottomY + pipe.bottomHeight &&
            this.y + this.height > pipe.bottomY) {
            return true;
        }
        
        return false;
    }
    
    render(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.rotation * Math.PI / 180);
        
        // Draw bird body (simplified for better performance)
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        
        // Draw bird head
        ctx.fillStyle = '#FFA500';
        ctx.beginPath();
        ctx.arc(this.width / 4, -this.height / 4, this.width / 3, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw eye
        ctx.fillStyle = '#000';
        ctx.fillRect(this.width / 3 - 2, -this.height / 3 - 2, 4, 4);
        
        // Draw beak (simplified)
        ctx.fillStyle = '#FF8C00';
        ctx.fillRect(this.width / 2, -this.height / 6, 8, 4);
        
        // Draw wing (simplified)
        ctx.fillStyle = '#FFA500';
        ctx.fillRect(-this.width / 6, -this.height / 6, this.width / 2, this.height / 2);
        
        ctx.restore();
    }
}

// Initialize game when page loads
window.addEventListener('load', () => {
    new FlappyBirdGame();
});