(function() {
    // REGISTRO DO SERVICE WORKER (PWA)
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js')

            .then(registration => {
                    console.log('Service Worker registrado com sucesso:', registration.scope);
                })
                .catch(error => {

                     console.log('Falha ao registrar Service Worker:', error);
                });
        });
    }

    // -------------------------------------------------------------
    // LOGICA DE INSTALAÇÃO PWA (BEFOREINSTALLPROMPT + APP INSTALADO)
    // -------------------------------------------------------------

    const installButton = document.getElementById('pwa-install-btn');
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        installButton.hidden = false;
        installButton.onclick = () => {
            installButton.hidden = true;
            event.prompt();
        };
    });
    window.addEventListener('appinstalled', () => { installButton.hidden = true; });

    const loader = document.getElementById('mobile-loader-overlay');
    const cover = new Image();
    cover.src = './selecaojogo.webp';
    Promise.race([cover.decode().catch(() => {}), new Promise(resolve => setTimeout(resolve, 3000))])
        .then(() => {
            loader.classList.remove('active');
            loader.style.opacity = '0';
            setTimeout(() => loader.remove(), 1000);
        });

    const SUPABASE_URL = 'https://qvsjlvdiuxuotlmdmtzr.supabase.co';
    const PUBLISHABLE_KEY = 'sb_publishable_qIXXO75f78mVL-tNm9VytA_2TuJHueC';
    const MODE_RUNNER = 'RUNNER';
    const MODE_FLAPPY = 'FLAPPY_SOLO';
    let selectedGameMode = MODE_RUNNER;
    let activeMode = 'runner';
    let roundId = 0;

    async function rankingRpc(action, params) {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${action}`, {
            method: 'POST',
            headers: { apikey: PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify(params)
        });
        if (!response.ok) throw new Error('Ranking: ' + response.status);
        return response.json();
    }

    let playerName = "";
    let cachedRanking = [];
    let rankingAvailable = false;

    // CORREÇÃO: Gravidades independentes solicitadas
    const GRAVITY_RUNNER = 0.95;
    const GRAVITY_FLAPPY = 0.70;

    const JUMP_POWER = 17;
    const FLAPPY_JUMP_POWER = 9;
    const GROUND_HEIGHT = 50;
    const REACTION_BUFFER_FRAMES = 12;

    const FLAPPY_LEVEL_START_RUNNER = 11;
    let lastTime = 0;
    const TARGET_FPS = 60;

    const LEVEL_CONFIG = {
        1:  { targetSpeed: 6.0, densityFactor: 1.8 },
        2:  { targetSpeed: 7.0, densityFactor: 2.0 },
        3:  { targetSpeed: 7.5, densityFactor: 2.2 },
        4:  { targetSpeed: 8.0, densityFactor: 2.5 },
        5:  { targetSpeed: 9.0, densityFactor: 2.8 },
        6:  { targetSpeed: 9.5, densityFactor: 3.2 },
        7:  { targetSpeed: 10.0, densityFactor: 3.8 },
        8:  { targetSpeed: 10.5, densityFactor: 4.2 },
        9:  { targetSpeed: 11.0, densityFactor: 4.8 },
        10: { targetSpeed: 11.5, densityFactor: 5.0 }
    };

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const gameContainer = document.getElementById('gameContainer');

    const bgMusic = document.getElementById('bgMusic');

    const introScreen = document.getElementById('introScreen');
    const startScreen = document.getElementById('startScreen');
    const startScreenFlappy = document.getElementById('startScreenFlappy');
    const countdownScreen = document.getElementById('countdownScreen');

    const introStartBtn = document.getElementById('introStartBtn');
    const introFlappyBtn = document.getElementById('introFlappyBtn');
    const introClickZoneLeft = document.getElementById('introClickZoneLeft'); // ZONA PLACA ESQUERDA
    const introClickZoneRight = document.getElementById('introClickZoneRight'); // ZONA PLACA DIREITA

    const startBtn = document.getElementById('startBtn');
    const startBtnFlappy = document.getElementById('startBtnFlappy');
    const countdownElement = document.getElementById('countdown');
    const gameMessage = document.getElementById('gameMessage');
    const scoreDisplay = document.getElementById('score');
    const highScoreDisplay = document.getElementById('highScore');
    const levelDisplay = document.getElementById('level');
    const nameModal = document.getElementById('nameModal');
    const playerNameInput = document.getElementById('playerNameInput');
    const confirmNameBtn = document.getElementById('confirmNameBtn');
    const newGameOverModal = document.getElementById('newGameOverModal');
    const finalPlayerName = document.getElementById('finalPlayerName');
    const finalScoreDisplay = document.getElementById('finalScoreDisplay');
    const modalRestartBtn = document.getElementById('modalRestartBtn');
    const rankingList = document.getElementById('rankingList');

    async function fetchRankingToCache() {
        const round = ++roundId;
        cachedRanking = [];
        rankingAvailable = false;
        try {
            const data = await rankingRpc('games_top10', { p_modo: activeMode });
            if (round === roundId && Array.isArray(data)) {
                cachedRanking = data;
                rankingAvailable = true;
            }
        } catch (err) {
            console.warn('Ranking indisponível:', err);
        }
    }

    async function salvarPontuacao(nome, pontos) {
        const round = roundId;
        if (cachedRanking.length >= 10 && pontos <= cachedRanking[9].pontos) return;
        const nickname = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-zA-Z0-9 ]/g, '').trim().slice(0, 12) || 'Jogador';
        try {
            const accepted = await rankingRpc('games_submit', {
                p_modo: activeMode, p_nome: nickname, p_pontos: pontos
            });
            if (!accepted && round === roundId) {
                document.getElementById('playerRankDisplay').style.display = 'none';
            }
        } catch (err) {
            if (round === roundId) showLocalRecord();
            console.warn('Falha ao salvar pontuação:', err);
        }
    }

    function showLocalRecord() {
        document.getElementById('playerRankDisplay').style.display = 'none';
        document.querySelector('.ranking-title').textContent = 'Ranking indisponível';
        rankingList.textContent = 'Recorde neste dispositivo: ' + highScore;
    }

    function showInstantMixedRanking(currentScore, currentPlayerName) {
        if (!rankingList) return;
        rankingList.innerHTML = '';
        let mixedRanking = [...cachedRanking];
        const currentPlayerEntry = { nome: currentPlayerName, pontos: currentScore };
        mixedRanking.push(currentPlayerEntry);
        mixedRanking.sort((a, b) => b.pontos - a.pontos);

        const rankDisplay = document.getElementById('playerRankDisplay');
        if (rankDisplay) {
            const myRankIndex = mixedRanking.indexOf(currentPlayerEntry);
            const myRankPosition = myRankIndex + 1;

            if (myRankIndex !== -1 && myRankPosition <= 3) {
                rankDisplay.textContent = `${myRankPosition}ª POSIÇÃO DO RANKING!`;
                rankDisplay.style.display = 'block';
                rankDisplay.style.animation = 'pulseVolume 1s infinite';
            } else {
                rankDisplay.style.display = 'none';
            }
        }

        const top3 = mixedRanking.slice(0, 3);
        if (top3.length > 0) {
            top3.forEach((rank, index) => {
                const li = document.createElement('li');
                const isCurrentPlayerEntry = (rank === currentPlayerEntry);
                if (isCurrentPlayerEntry) li.className = 'ranking-item current-player-rank';

                else li.className = 'ranking-item';

                const pontosFormatados = Math.floor(rank.pontos).toLocaleString('pt-BR');
                const name = document.createElement('span');
                name.textContent = `#${index+1} ${rank.nome}`;
                const points = document.createElement('span');
                points.textContent = pontosFormatados;
                li.append(name, points);

                 rankingList.appendChild(li);
            });
        } else {
            rankingList.innerHTML = '<li style="color:#888;">Seja o primeiro!</li>';
        }
    }

    let audioCtx;
    let isAudioInitialized = false;

    function initAudio() {
        try {
            if (!isAudioInitialized) {
                const AudioContext = window.AudioContext ||
                window.webkitAudioContext;
                audioCtx = new AudioContext();
                isAudioInitialized = true;
            }

            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
        } catch(e) {
            console.warn("Audio init warning:", e);
        }

        playMusicSafe();
    }

    function unlockAudio() {
        try {
            if (!isAudioInitialized) {
                const AudioContext = window.AudioContext ||
                window.webkitAudioContext;
                audioCtx = new AudioContext();
                isAudioInitialized = true;
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            const buffer = audioCtx.createBuffer(1, 1, 22050);
            const source = audioCtx.createBufferSource();
            source.buffer = buffer;
            source.connect(audioCtx.destination);
            source.start(0);

            playMusicSafe();

            document.removeEventListener('click', unlockAudio);
            document.removeEventListener('touchstart', unlockAudio);
        } catch(e) {
            console.warn("Unlock audio warning:", e);
        }
    }

    function playMusicSafe() {
        if (!bgMusic) return;
        bgMusic.volume = 0.4;
        if (!bgMusic.paused) return;
        var playPromise = bgMusic.play();
        if (playPromise !== undefined) {
            playPromise.then(_ => {}).catch(error => {
                console.log("Aguardando interação para áudio.");
            });
        }
    }

    function playSound(type) {
        if (!audioCtx) return;
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        const now = audioCtx.currentTime;

        if (type === 'jump') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.linearRampToValueAtTime(600, now + 0.1);
            gainNode.gain.setValueAtTime(1.0, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            osc.start(now); osc.stop(now + 0.1);
        }
        else if (type === 'levelup') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(600, now);
            osc.frequency.setValueAtTime(800, now + 0.1);
            gainNode.gain.setValueAtTime(0.3, now);
            gainNode.gain.linearRampToValueAtTime(0.01, now + 0.5);
            osc.start(now); osc.stop(now + 0.5);
        }
        else if (type === 'gameover') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(40, now + 0.5);
            gainNode.gain.setValueAtTime(0.5, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
            osc.start(now); osc.stop(now + 0.5);
        }
        else if (type === 'ui-click') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(800, now);
            gainNode.gain.setValueAtTime(0.1, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
            osc.start(now); osc.stop(now + 0.05);
        }
        else if (type === 'start') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(200, now);
            osc.frequency.linearRampToValueAtTime(600, now + 0.3);
            gainNode.gain.setValueAtTime(0.3, now);
            gainNode.gain.linearRampToValueAtTime(0.01, now + 0.3);
            osc.start(now); osc.stop(now + 0.3);
        }
    }

    function resizeCanvas() {
        if (!gameContainer || !canvas) return;
        const containerWidth = gameContainer.clientWidth;
        const containerHeight = gameContainer.clientHeight;
        if (containerWidth === 0 || containerHeight === 0) return;
        const dpr = window.devicePixelRatio || 1;
        canvas.width = containerWidth * dpr;
        canvas.height = containerHeight * dpr;
        ctx.scale(dpr, dpr);
        canvas.style.width = containerWidth + 'px';
        canvas.style.height = containerHeight + 'px';
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
    }

    resizeCanvas();
    window.addEventListener('load', resizeCanvas);
    window.addEventListener('resize', resizeCanvas);

    let gameRunning = false;
    let score = 0;
    let highScore = 0;
    let currentLevel = 1;
    let gameSpeed = 4.0;
    let nextLevelScore = 500;
    let deathCount = 0;
    let currentDensityFactor = 1.0;
    let gameLoopId;
    const player = {
        x: 10, y: 0, width: 70, height: 80,
        hitboxWidth: 30, hitboxHeight: 40, hitboxOffsetX: 20, hitboxOffsetY: 30,
        velocityY: 0, jumpPower: JUMP_POWER, grounded: false,
        image: new Image(), loaded: false
    };
    player.image.onload = () => { player.loaded = true; };

    const flappyPlayerImage = new Image();
    flappyPlayerImage.onload = () => { flappyPlayerImage.loaded = true; };
    flappyPlayerImage.onerror = () => { console.warn("Erro ao carregar imagem Flappy"); };

    const backgroundImage = new Image();
    backgroundImage.onload = () => { backgroundImage.loaded = true; };
    let backgroundPosition = 0;
    let obstacles = [];
    let clouds = [];
    let groundPosition = 0;
    let gameStartTime = 0;
    let firstObstacleCreated = false;

    let gameState = 'RUNNER';

    let transitionPhase = 'none';
    let transitionTimer = 0;
    let transitionAlpha = 0;
    let transitionCountdown = 3;

    function calculateSafeGap() {
        // Usa gravidade do Runner pois essa função é específica do modo Runner
        const jumpDurationFrames = (2 * player.jumpPower) / GRAVITY_RUNNER;
        const jumpDistance = jumpDurationFrames * gameSpeed;
        const safetyMargin = (REACTION_BUFFER_FRAMES * gameSpeed) + player.width;
        return jumpDistance + safetyMargin;
    }

    function calculateDifficultyParams(deltaFactor) {

        if (gameState === 'FLAPPY' || gameState === 'WAITING_FLAPPY_START' || selectedGameMode === MODE_FLAPPY) {
            // CORREÇÃO 1: PROGRESSÃO DE DIFICULDADE FLAPPY
            // Antes: gameSpeed = 4.0;

            // Agora: Velocidade começa em 4.0 e sobe lentamente até o teto de 6.0
            // Aumenta 0.1 a cada 50 pontos de score
            const speedBonus = Math.min((score / 1000) * 2.0, 2.0);
            gameSpeed = 4.0 + speedBonus;

            currentDensityFactor = 2.0;
            return;
        }

        // --- NOVA LÓGICA: RUNNER INFINITO ---
        let targetSpeed, density;

        if (currentLevel <= 9) {
            // Até o nível 9, segue a configuração manual
            const config = LEVEL_CONFIG[currentLevel];
            targetSpeed = config.targetSpeed;
            density = config.densityFactor;
        } else {
            // A partir do nível 10: Velocidade aumenta +0.7 por nível infinitamente
            // Base nível 10 é 11.5
            const baseSpeed = LEVEL_CONFIG[10].targetSpeed;
            const extraLevels = currentLevel - 10;
            targetSpeed = baseSpeed + (extraLevels * 0.7);

            // CORREÇÃO 2: HARD CAP DE VELOCIDADE PARA O RUNNER
            // Impede que a velocidade ultrapasse 16.0 para evitar impossibilidade física
            targetSpeed = Math.min(targetSpeed, 16.0);

            // Mantém a densidade máxima do nível 10 para não tornar impossível
            density = LEVEL_CONFIG[10].densityFactor;
        }

        if (gameSpeed < targetSpeed) gameSpeed += 0.005 * deltaFactor;
        else gameSpeed = targetSpeed;

        currentDensityFactor = density;

        if (deathCount > 3) {
            currentDensityFactor *= 0.8;
            if (Math.random() < (0.001 * deltaFactor)) deathCount = 0;
        }
    }

    // --- NOVA FUNÇÃO OBRIGATÓRIA: RESET GERAL ---
    // Limpa completamente os assets e estados visuais do jogo anterior.
    function resetGameAssets() {
        // 1. Para o loop de jogo imediatamente
        gameRunning = false;
        if (gameLoopId) cancelAnimationFrame(gameLoopId);

        // 2. Limpa o Canvas visualmente (remove o mascote do jogo anterior)
        // Isso garante que a tela de nome não mostre lixo do jogo passado
        if(ctx && canvas) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }

        // 3. Limpa arrays de objetos
        obstacles = [];
        clouds = [];

        // 4. Reseta posição do jogador para evitar renderização residual
        player.y = -500; // Move para fora da tela
        player.velocityY = 0;

        // 5. Define um estado neutro para evitar que o renderPlayer desenhe algo errado
        gameState = 'IDLE_MENU';

        // 6. Reseta mensagens de UI
        if(gameMessage) gameMessage.style.display = 'none';

        // 7. Reseta transições
        transitionPhase = 'none';
    }
    // --------------------------------------------

    function initGame() {
        // resetGameAssets já foi chamado antes, mas reiniciamos variáveis de jogo aqui
        score = 0;
        currentLevel = 1;
        nextLevelScore = 500;
        gameSpeed = LEVEL_CONFIG[1].targetSpeed;
        currentDensityFactor = LEVEL_CONFIG[1].densityFactor;

        resizeCanvas();
        player.y = canvas.height / (window.devicePixelRatio || 1) - GROUND_HEIGHT - player.height;
        player.velocityY = 0;
        player.grounded = true;
        obstacles = [];
        clouds = [];
        groundPosition = 0;
        backgroundPosition = 0;
        gameStartTime = Date.now();
        firstObstacleCreated = false;
        if (selectedGameMode === MODE_FLAPPY) {
            gameState = 'WAITING_FLAPPY_START';
            activeMode = 'flappy';
            highScore = localStorage.getItem('pentecaHighScoreFlappy') || 0;

            player.y = (canvas.height / (window.devicePixelRatio || 1)) / 3;
            player.velocityY = 0;
            gameMessage.textContent = "TOQUE PARA VOAR!";
            gameMessage.style.display = 'block';

        } else {
            gameState = 'RUNNER';
            activeMode = 'runner';
            highScore = localStorage.getItem('pentecaHighScore') || 0;
        }
        highScoreDisplay.textContent = Math.floor(highScore);
        transitionPhase = 'none';
        if (bgMusic) bgMusic.volume = 0.4;

        updateUI();
        for (let i = 0; i < 5; i++) createCloud();
        playMusicSafe();
        fetchRankingToCache();
    }

    function createCloud() {
        clouds.push({
            x: canvas.width / (window.devicePixelRatio || 1) + Math.random() * 200,
            y: Math.random() * (canvas.height / (window.devicePixelRatio || 1) / 3),
            width: 60 +
            Math.random() * 40,
            height: 30 + Math.random() * 20,
            speed: 1 + Math.random() * 2
        });
    }

    function createObstacle() {
        const canvasHeight = canvas.height / (window.devicePixelRatio || 1);
        const obstacleSize = 35 + Math.random() * 10;
        let xPosition = canvas.width / (window.devicePixelRatio || 1);
        if (obstacles.length === 0 && firstObstacleCreated) {
            xPosition = Math.max(xPosition, player.x + 400);
        }
        obstacles.push({
            type: 'rock',
            x: xPosition,
            y: canvasHeight - GROUND_HEIGHT - obstacleSize,
            width: obstacleSize,

            height: obstacleSize,
            rotation: Math.random() * Math.PI * 2,
            glowIntensity: 0.5 + Math.random() * 0.5
        });
    }

    function createFlappyObstacle() {
        const width = 60;

        // CORREÇÃO 1 (CONTINUAÇÃO): GAP DINÂMICO
        // Antes: const gapSize = 180;

        // Agora: Diminui o gap conforme o score.
        // Começa em 180. Reduz 1 pixel a cada 25 pontos.
        // Teto mínimo (segurança) de 140.
        const reduction = Math.floor(score / 25);
        const gapSize = Math.max(140, 180 - reduction);

        const canvasHeight = canvas.height / (window.devicePixelRatio || 1);
        const groundY = canvasHeight - GROUND_HEIGHT;
        const minPipeHeight = 50;

        const availableHeight = canvasHeight;
        const maxTopHeight = Math.max(50, availableHeight - minPipeHeight - gapSize);
        const topHeight = Math.max(minPipeHeight, Math.random() * maxTopHeight);

        const bottomY = topHeight + gapSize;
        obstacles.push({
            type: 'pipe',
            x: canvas.width / (window.devicePixelRatio || 1),
            width: width,
            topHeight: topHeight,
            bottomY: bottomY,

             bottomHeight: availableHeight - bottomY + 100
        });
    }

    function updateUI() {
        scoreDisplay.textContent = Math.floor(score);
        levelDisplay.textContent = currentLevel;
    }

    function showMessage(text, duration = 3000) {
        gameMessage.textContent = text;
        gameMessage.style.display = 'block';
        if (duration > 0) {
            setTimeout(() => { gameMessage.style.display = 'none'; }, duration);
        }
    }

    function jump() {
        if (!gameRunning) return;
        if (gameState === 'TRANSITION') return;

        if (gameState === 'WAITING_FLAPPY_START') {
            gameState = 'FLAPPY';
            player.velocityY = -FLAPPY_JUMP_POWER;
            playSound('jump');
            gameMessage.style.display = 'none';
            return;
        }

        if (gameState === 'FLAPPY') {
            player.velocityY = -FLAPPY_JUMP_POWER;
            player.grounded = false;
            playSound('jump');
        } else if (gameState === 'RUNNER') {
            if (player.grounded) {
                player.velocityY = -player.jumpPower;
                player.grounded = false;
                playSound('jump');
            }
        }
    }

    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); jump(); }, {passive: false});
    canvas.addEventListener('mousedown', jump);

    // Ativa o desbloqueio de áudio em qualquer toque na página
    document.addEventListener('touchstart', unlockAudio);
    document.addEventListener('click', unlockAudio);

    let introDismissed = false;

    function checkScreenSizeAndInit() {
        try {
            resizeCanvas();
            if (introDismissed || gameRunning) return;

            introScreen.style.display = 'flex';
            startScreen.style.display = 'none';
            startScreenFlappy.style.display = 'none';
        } catch (e) {
            console.error("Erro na inicialização da UI:", e);
            if (startScreen) startScreen.style.display = 'flex';
        }
    }

    // Função auxiliar para adicionar listeners híbridos (Touch + Click)
    function addBtnListener(element, callback) {
        if (!element) return;
        // O click é padrão
        element.addEventListener('click', (e) => {
            e.preventDefault();
            callback(e);
        });
        // O touchstart garante resposta imediata no mobile
        element.addEventListener('touchstart', (e) => {
            e.preventDefault();
            callback(e);
        }, {passive: false});
    }

    // --- CORREÇÃO 1: FUNÇÃO PARA RESETAR ANIMAÇÃO DO INTRO ---
    function restartIntroAnimation() {
        const wrapper = document.getElementById('introWrapper');
        if (wrapper) {
            // Adiciona a classe que remove a animação
            wrapper.classList.add('anim-reset');
            // Força um reflow (recalculo de layout) para o navegador perceber a mudança
            void wrapper.offsetWidth;
            // Remove a classe para reiniciar a animação
            wrapper.classList.remove('anim-reset');
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        checkScreenSizeAndInit();


        // --- LÓGICA DE INÍCIO DOS JOGOS (Reutilizada para Botões e Placas) ---

        const iniciarRunner = () => {
            if (!backgroundImage.src) backgroundImage.src = "./cenario.webp";
            if (!player.image.src) player.image.src = "./mascote.webp";
            initAudio();
            playSound('ui-click');
            resetGameAssets();
            introDismissed = true;
            selectedGameMode = MODE_RUNNER;

            introScreen.style.display = 'none';
            startScreenFlappy.style.display = 'none';
            if (startScreen) startScreen.style.display = 'flex';
        };

        const iniciarFlappy = () => {
            if (!flappyPlayerImage.src) flappyPlayerImage.src = encodeURI('./mascoteaviao.webp');
            initAudio();
            playSound('ui-click');
            resetGameAssets();
            introDismissed = true;
            selectedGameMode = MODE_FLAPPY;

            introScreen.style.display = 'none';
            startScreen.style.display = 'none';
            if (startScreenFlappy) startScreenFlappy.style.display = 'flex';
        };

        // BOTÕES VISÍVEIS
        addBtnListener(introStartBtn, iniciarRunner);
        addBtnListener(introFlappyBtn, iniciarFlappy);

        // PLACAS INVISÍVEIS (Zonas de Clique do Fundo)
        if(introClickZoneLeft) addBtnListener(introClickZoneLeft, iniciarRunner);
        if(introClickZoneRight) addBtnListener(introClickZoneRight, iniciarFlappy);

        // ---------------------------------------------------------------------

        addBtnListener(startBtn, () => {
            handleStartClick();
        });
        addBtnListener(startBtnFlappy, () => {
            handleStartClick();
        });

        // --- CORREÇÃO 2: LISTENERS PARA OS NOVOS BOTÕES DE RETORNO NAS DESCRIÇÕES ---
        const btnReturnRunner = document.getElementById('btnReturnToMenuRunner');
        if(btnReturnRunner) {
            addBtnListener(btnReturnRunner, () => {
                playSound('ui-click');
                // Esconde telas de descrição
                document.getElementById('startScreen').style.display = 'none';
                // Mostra Intro
                document.getElementById('introScreen').style.display = 'flex';
                // Reseta estado para não esconder no resize
                introDismissed = false;
                // Reseta animações
                restartIntroAnimation();
            });
        }

        const btnReturnFlappy = document.getElementById('btnReturnToMenuFlappy');
        if(btnReturnFlappy) {
            addBtnListener(btnReturnFlappy, () => {
                playSound('ui-click');
                document.getElementById('startScreenFlappy').style.display = 'none';
                document.getElementById('introScreen').style.display = 'flex';
                introDismissed = false;
                restartIntroAnimation();
            });
        }
        // -----------------------------------------------------------------------------

        addBtnListener(confirmNameBtn, () => {
            const name = playerNameInput.value.trim();
            if (name === "") {
                // Alert pode bloquear em alguns iOS, melhor usar log ou nada
                console.log("Nome vazio");

              return;
            }
            playSound('ui-click');
            playerName = name;
            nameModal.style.display = 'none';
            startCountdown();

           });
        addBtnListener(modalRestartBtn, () => {
            playSound('ui-click');

            // --- CORREÇÃO: Limpa assets antes de reiniciar ---
            resetGameAssets();
            // -------------------------------------------------

            restartGame();
        });
        // --- FUNCIONALIDADE: RETORNAR AO MENU ---
        const returnMenuBtn = document.getElementById('returnMenuBtn');
        const returnConfirmationModal = document.getElementById('returnConfirmationModal');
        const confirmReturnBtn = document.getElementById('confirmReturnBtn');
        const cancelReturnBtn = document.getElementById('cancelReturnBtn');
        let pausedForMenu = false;
        if(returnMenuBtn) {
            addBtnListener(returnMenuBtn, () => {
                // Pausa o jogo se estiver rodando para evitar que o player morra enquanto decide
                if (gameRunning) {

                    gameRunning = false;
                    cancelAnimationFrame(gameLoopId);
                    pausedForMenu = true;
                } else {
                    pausedForMenu =
                    false;
                }
                returnConfirmationModal.style.display = 'flex';
            });
        }

        if(confirmReturnBtn) {
            addBtnListener(confirmReturnBtn, () => {
                playSound('ui-click');
                returnConfirmationModal.style.display = 'none';

                // --- CORREÇÃO 2: Esconder botão ao voltar ao menu ---
                document.getElementById('returnMenuBtn').style.display = 'none';

                // --- CORREÇÃO: CHAMA A LIMPEZA GERAL ---
                // Isso limpa o canvas e evita que o mascote antigo fique na tela
                resetGameAssets();
                // ---------------------------------------

                // Reseta estados de UI para mostrar o Intro
                introDismissed = false;

                // Esconde telas de jogo
                if(startScreen) startScreen.style.display = 'none';

                  if(startScreenFlappy) startScreenFlappy.style.display = 'none';
                if(newGameOverModal) newGameOverModal.style.display = 'none';
                if(countdownScreen) countdownScreen.style.display = 'none';
                if(nameModal) nameModal.style.display = 'none';

                  if(gameMessage) gameMessage.style.display = 'none';
                // Mostra intro
                if(introScreen) introScreen.style.display = 'flex';

                // --- CORREÇÃO 1: GARANTE QUE A ANIMAÇÃO REINICIE TAMBÉM AQUI ---
                restartIntroAnimation();
            });
        }

        if(cancelReturnBtn) {
            addBtnListener(cancelReturnBtn, () => {
                playSound('ui-click');
                returnConfirmationModal.style.display = 'none';


                // Se estava rodando antes, volta a rodar
                if (pausedForMenu) {
                    gameRunning = true;
                    lastTime = performance.now();

                    gameLoopId = requestAnimationFrame(gameLoop);
                }
            });
        }
    });

    function handleStartClick() {
        initAudio();
        playSound('ui-click');

        // --- CORREÇÃO: PARA O LOOP DO JOGO COMPLETAMENTE ---
        gameRunning = false;
        cancelAnimationFrame(gameLoopId);
        // ---------------------------------------------------

        startScreen.style.display = 'none';
        startScreenFlappy.style.display = 'none';

        if (nameModal) {
            nameModal.style.display = 'flex';
            if (playerNameInput) playerNameInput.focus();
        } else {
            startGame();
        }
    }

    window.addEventListener('resize', checkScreenSizeAndInit);
    function startCountdown() {
        startScreen.style.display = 'none';
        startScreenFlappy.style.display = 'none';
        nameModal.style.display = 'none';
        newGameOverModal.style.display = 'none';
        countdownScreen.style.display = 'flex';
        let count = 3;
        countdownElement.textContent = count;
        playSound('start');
        const countdownInterval = setInterval(() => {
            count--;
            if (count > 0) {
                countdownElement.textContent = count;
                playSound('ui-click');

            } else {
                clearInterval(countdownInterval);
                countdownScreen.style.display = 'none';
                startGame();
            }
        }, 1000);
    }

    function startGame() {
        if (gameLoopId) cancelAnimationFrame(gameLoopId);
        initGame();

        // CORREÇÃO 3: Mostrar botão apenas quando jogo inicia
        const returnBtn = document.getElementById('returnMenuBtn');
        if(returnBtn) returnBtn.style.display = 'block';

        gameRunning = true;
        lastTime = performance.now();
        gameLoopId = requestAnimationFrame(gameLoop);
    }

    function startLevelTransition() {
        gameState = 'TRANSITION';
        transitionPhase = 'fade-out';
        transitionTimer = 0;
        transitionAlpha = 0;

        if (bgMusic) bgMusic.volume = 0.1;
    }

    function updateTransition(deltaFactor) {
        const dt = deltaFactor / 60;
        if (transitionPhase === 'fade-out') {
            transitionAlpha += dt * 2;
            if (transitionAlpha >= 1) {
                transitionAlpha = 1;
                transitionPhase = 'fade-in';

                currentLevel++;
                nextLevelScore += 500;
                obstacles = [];
                player.y = (canvas.height / (window.devicePixelRatio || 1)) / 2;
                player.velocityY = 0;
            }
        } else if (transitionPhase === 'fade-in') {
            transitionAlpha -= dt * 2;
            if (transitionAlpha <= 0) {
                transitionAlpha = 0;
                transitionPhase = 'countdown';
                transitionCountdown = 3;
                transitionTimer = 0;
            }
        } else if (transitionPhase === 'countdown') {
            transitionTimer += dt;
            if (transitionTimer >= 1.0) {
                transitionCountdown--;
                transitionTimer = 0;
                if (transitionCountdown > 0) {
                     playSound('ui-click');
                } else {
                    gameState = 'WAITING_FLAPPY_START';
                    transitionPhase = 'none';
                    lastTime = performance.now();
                    if (bgMusic) bgMusic.volume = 0.4;
                    gameMessage.textContent = "TOQUE PARA VOAR!";
                    gameMessage.style.display = 'block';
                }
            }
        }
    }

    function renderTransition() {
        if (gameState !== 'TRANSITION') return;
        const width = canvas.width / (window.devicePixelRatio || 1);
        const height = canvas.height / (window.devicePixelRatio || 1);
        if (transitionPhase === 'fade-out' || transitionPhase === 'fade-in') {
            ctx.fillStyle = `rgba(0, 0, 0, ${transitionAlpha})`;
            ctx.fillRect(0, 0, width, height);
        }

        if (transitionPhase === 'countdown') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.fillRect(0, 0, width, height);

            ctx.save();
            ctx.fillStyle = '#FFD700';
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 4;
            ctx.font = 'bold 100px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.shadowColor = 'black';
            ctx.shadowBlur = 20;
            ctx.strokeText(transitionCountdown, width / 2, height / 2);
            ctx.fillText(transitionCountdown, width / 2, height / 2);

            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 24px Arial';
            ctx.shadowBlur = 5;
            ctx.fillText("PREPARE-SE...", width / 2, height / 2 + 80);
            ctx.restore();
        }
    }

    function renderSkyBackground() {
        const width = canvas.width / (window.devicePixelRatio || 1);
        const height = canvas.height / (window.devicePixelRatio || 1);

        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, '#4facfe');
        gradient.addColorStop(1, '#00f2fe');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
    }

    function gameLoop(timestamp) {
        if (!gameRunning) return;
        if (!timestamp) timestamp = performance.now();

        const deltaTimeInSeconds = (timestamp - lastTime) / 1000;
        lastTime = timestamp;
        const safeDeltaTime = Math.min(deltaTimeInSeconds, 0.1);
        const deltaFactor = safeDeltaTime * TARGET_FPS;

        // Keep the last frame visible behind the result dialog on collision.
        if (gameState === 'TRANSITION') {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            updateTransition(deltaFactor);
            if (transitionAlpha > 0.9) {
            } else if (transitionPhase === 'fade-out') {
                renderBackground();
                renderClouds();
                renderGround();
                renderPlayer();
            } else {
                renderSkyBackground();
                renderClouds();
                renderPlayer();
            }

            renderTransition();
        } else if (gameState === 'WAITING_FLAPPY_START') {
            renderSkyBackground();
            updateClouds(deltaFactor * 0.2);
            renderClouds();
            renderPlayer();

        } else {

            calculateDifficultyParams(deltaFactor);
            updatePlayer(deltaFactor);
            if (!gameRunning) return;
            updateObstacles(deltaFactor);
            updateClouds(deltaFactor);

            if (gameState === 'RUNNER') {
                updateGround(deltaFactor);
                updateBackground(deltaFactor);
                checkLevelProgression();
            }

            checkCollisions();
            if (!gameRunning) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (gameState === 'RUNNER') {
                renderBackground();
                renderClouds();
                renderGround();
                renderPlayer();
                renderObstacles();
            } else {
                renderSkyBackground();
                renderClouds();
                renderPlayer();
                renderObstacles();
            }

            score += 1 * deltaFactor;
        }

        updateUI();
        gameLoopId = requestAnimationFrame(gameLoop);
    }

    function updatePlayer(deltaFactor) {
        if (gameState === 'WAITING_FLAPPY_START') return;

        // CORREÇÃO: Aplica gravidade específica por modo
        const currentGravity = (gameState === 'FLAPPY') ? GRAVITY_FLAPPY : GRAVITY_RUNNER;

        player.velocityY += currentGravity * deltaFactor;
        player.y += player.velocityY * deltaFactor;
        const groundY = canvas.height / (window.devicePixelRatio || 1) - GROUND_HEIGHT - player.height;
        if (gameState === 'FLAPPY' || gameState === 'WAITING_FLAPPY_START') {
            const deathY = canvas.height / (window.devicePixelRatio || 1);
            if (player.y > deathY) {
                gameOver();
            }
            if (player.y < -50) {
                player.y = -50;
                player.velocityY = 0;
            }
        } else {
            if (player.y > groundY) {
                player.y = groundY;
                player.velocityY = 0;
                player.grounded = true;
            }
        }
    }

    function updateObstacles(deltaFactor) {
        if (gameState === 'WAITING_FLAPPY_START') return;
        const elapsedTime = (Date.now() - gameStartTime) / 1000;
        const canvasWidth = canvas.width / (window.devicePixelRatio || 1);
        if (gameState === 'FLAPPY') {
            if (obstacles.length === 0) {
                createFlappyObstacle();
            } else {
                const lastObstacle = obstacles[obstacles.length - 1];
                const distanceToRight = canvasWidth - lastObstacle.x;
                const pipeGap = 350;
                if (distanceToRight > pipeGap) {
                    createFlappyObstacle();
                }
            }
        } else if (gameState === 'RUNNER') {
            if (!firstObstacleCreated && elapsedTime >= 3) {
                createObstacle();
                firstObstacleCreated = true;
            }
            if (firstObstacleCreated) {
                if (obstacles.length === 0) {
                    createObstacle();
                } else {
                    const lastObstacle = obstacles[obstacles.length - 1];
                    const distanceToRight = canvasWidth - lastObstacle.x;
                    const minSafeGap = calculateSafeGap();
                    // --- AJUSTE LEVEL 7+: VARIAÇÃO DE OBSTÁCULOS ---
                    let maxGap = Math.max(minSafeGap + 100, 600 / currentDensityFactor);
                    if (currentLevel >= 7) {
                        const randomVariation = Math.random() * 200;
                        maxGap += randomVariation;
                    }

                    if (distanceToRight > minSafeGap) {
                        const gapProgress = (distanceToRight - minSafeGap) / (maxGap - minSafeGap);
                        let chance = 0.30 + (gapProgress * 0.3);
                        if (distanceToRight > maxGap) chance = 1.0;
                        if (Math.random() < chance) createObstacle();
                    }
                }
            }
        }

        for (let i = obstacles.length - 1; i >= 0; i--) {
            obstacles[i].x -= gameSpeed * deltaFactor;
            if (obstacles[i].x + obstacles[i].width < 0) obstacles.splice(i, 1);
        }
    }

    function updateClouds(deltaFactor) {
        const maxClouds = (gameState === 'WAITING_FLAPPY_START') ?
        8 : 5;

        if (clouds.length < maxClouds && Math.random() < 0.02) createCloud();
        for (let i = clouds.length - 1; i >= 0; i--) {
            clouds[i].x -= clouds[i].speed * deltaFactor;
            if (clouds[i].x + clouds[i].width < 0) clouds.splice(i, 1);
        }
    }

    function updateGround(deltaFactor) {
        groundPosition -= gameSpeed * deltaFactor;
        if (groundPosition <= -40) groundPosition = 0;
    }

    function updateBackground(deltaFactor) {
        backgroundPosition -= gameSpeed * 0.5 * deltaFactor;
        const width = canvas.width / (window.devicePixelRatio || 1);
        if (backgroundPosition <= -width) backgroundPosition = 0;
    }

    function checkLevelProgression() {
        if (selectedGameMode === MODE_RUNNER && score >= nextLevelScore) {

            // --- ALTERAÇÃO: REMOVIDA A TRANSIÇÃO PARA FLAPPY ---
            // O jogo agora é infinito no modo Runner.

            currentLevel++;
            nextLevelScore += 500;
            showMessage(`NÍVEL ${currentLevel}!`, 2000);
            playSound('levelup');
        }
    }

    function checkCollisions() {
        if (gameState === 'WAITING_FLAPPY_START') return;
        for (let i = 0; i < obstacles.length; i++) {
            const obs = obstacles[i];
            const pX = player.x + player.hitboxOffsetX;
            const pY = player.y + player.hitboxOffsetY;
            const pW = player.hitboxWidth;
            const pH = player.hitboxHeight;
            if (obs.type === 'rock') {
                if (pX < obs.x + obs.width && pX + pW > obs.x &&
                    pY < obs.y + obs.height && pY + pH > obs.y) {
                    gameOver();
                    return;
                }
            } else if (obs.type === 'pipe') {
                if (pX < obs.x + obs.width && pX + pW > obs.x && pY < obs.topHeight) {
                    gameOver();
                    return;
                }
                if (pX < obs.x + obs.width && pX + pW > obs.x && pY + pH > obs.bottomY) {
                    gameOver();
                    return;
                }
            }
        }
    }

    function gameOver() {
        if (!gameRunning) return;
        updateUI();
        gameRunning = false;
        gameState = 'GAME_OVER';
        cancelAnimationFrame(gameLoopId);
        deathCount++;
        playSound('gameover');
        if (bgMusic && !bgMusic.paused) bgMusic.pause();

        let finalScore = Math.floor(score);
        if (selectedGameMode === MODE_FLAPPY) {
            if (finalScore > highScore) {
                highScore = finalScore;
                localStorage.setItem('pentecaHighScoreFlappy', highScore);
                highScoreDisplay.textContent = highScore;
            }
        } else {
            if (finalScore > highScore) {
                highScore = finalScore;
                localStorage.setItem('pentecaHighScore', highScore);
                highScoreDisplay.textContent = highScore;
            }
        }

        gameMessage.style.display = 'none';
        finalPlayerName.textContent = playerName || "JOGADOR";
        finalScoreDisplay.textContent = finalScore.toLocaleString('pt-BR');

        if (newGameOverModal) newGameOverModal.style.display = 'flex';
        try {
            const title = document.querySelector('.ranking-title');
            if (rankingAvailable) {
                title.textContent = '🏆 TOP 3 RANKING';
                showInstantMixedRanking(finalScore, playerName);
                salvarPontuacao(playerName, finalScore);
            } else {
                showLocalRecord();
            }
        } catch (e) {
            console.error("Erro ao processar ranking:", e);
        }
    }

    function restartGame() {
        newGameOverModal.style.display = 'none';
        setTimeout(() => {
            startGame();
        }, 100);
    }

    function renderBackground() {
        const width = canvas.width / (window.devicePixelRatio || 1);
        const height = canvas.height / (window.devicePixelRatio || 1);
        if (backgroundImage.loaded) {
            ctx.drawImage(backgroundImage, backgroundPosition, 0, width, height);
            ctx.drawImage(backgroundImage, backgroundPosition + width, 0, width, height);
        } else {
            const gradient = ctx.createLinearGradient(0, 0, 0, height);
            gradient.addColorStop(0, '#87CEEB'); gradient.addColorStop(1, '#1E90FF');
            ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
        }
    }

    function renderGround() {
        const height = canvas.height / (window.devicePixelRatio || 1);
        const width = canvas.width / (window.devicePixelRatio || 1);
        ctx.fillStyle = '#333333'; ctx.fillRect(0, height - GROUND_HEIGHT, width, GROUND_HEIGHT);
        ctx.fillStyle = '#FFD700';
        for (let i = groundPosition; i < width; i += 40) ctx.fillRect(i, height - GROUND_HEIGHT + 10, 20, 5);
        ctx.strokeStyle = '#555555'; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = groundPosition; i < width; i += 20) {
            ctx.moveTo(i, height - GROUND_HEIGHT/2);
            ctx.lineTo(i + 10, height - GROUND_HEIGHT/2);
        }
        ctx.stroke();
    }

    function renderClouds() {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        clouds.forEach(cloud => {
            ctx.beginPath();
            ctx.arc(cloud.x, cloud.y, cloud.height / 2, 0, Math.PI * 2);
            ctx.arc(cloud.x + cloud.width * 0.25, cloud.y - cloud.height * 0.2, cloud.height * 0.6, 0, Math.PI * 2);
            ctx.arc(cloud.x + cloud.width * 0.5, cloud.y, cloud.height * 0.7, 0,
            Math.PI * 2);
            ctx.arc(cloud.x + cloud.width * 0.75, cloud.y - cloud.height * 0.1, cloud.height * 0.5, 0, Math.PI * 2);
            ctx.arc(cloud.x + cloud.width, cloud.y, cloud.height / 2, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    function renderPlayer() {
        // Se estiver em estado de menu, não desenha nada para evitar glitches
        if (gameState === 'IDLE_MENU') return;

        ctx.save();
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        // REMOVED SHADOW BLUR FOR PERFORMANCE
        if (gameState === 'FLAPPY' || gameState === 'WAITING_FLAPPY_START' || (gameState === 'TRANSITION' && transitionPhase !== 'fade-out')) {
            const flappyWidth = 90;
            const flappyHeight = 100;

            if (flappyPlayerImage.loaded) {
                ctx.drawImage(flappyPlayerImage, player.x, player.y, flappyWidth, flappyHeight);
            } else {
                ctx.fillStyle = '#FF4500';
                ctx.fillRect(player.x, player.y, flappyWidth, flappyHeight);
            }
        } else {
            if (player.loaded) {
                ctx.drawImage(player.image, player.x, player.y, player.width, player.height);
            } else {
                ctx.fillStyle = '#FFA500';
                ctx.fillRect(player.x, player.y, player.width, player.height);
                ctx.fillStyle = 'white'; ctx.font = '16px Arial'; ctx.textAlign = 'center';
                ctx.fillText('Penteca', player.x + player.width/2, player.y + player.height/2 + 5);
            }
        }
        ctx.restore();
    }

    function renderObstacles() {
        obstacles.forEach(obstacle => {
            ctx.save();

            if (obstacle.type === 'rock') {

                 ctx.translate(obstacle.x + obstacle.width/2, obstacle.y + obstacle.height/2);
                ctx.rotate(obstacle.rotation);
                // REMOVED SHADOW BLUR FOR PERFORMANCE
                ctx.fillStyle = '#C0C0C0'; ctx.beginPath();
                ctx.moveTo(-obstacle.width/2, -obstacle.height/3); ctx.lineTo(-obstacle.width/3, -obstacle.height/2);

                ctx.lineTo(obstacle.width/4, -obstacle.height/2.5); ctx.lineTo(obstacle.width/2, -obstacle.height/4);
                ctx.lineTo(obstacle.width/2.2, obstacle.height/6); ctx.lineTo(obstacle.width/3, obstacle.height/2.5);
                ctx.lineTo(0, obstacle.height/2); ctx.lineTo(-obstacle.width/3, obstacle.height/3);
                ctx.lineTo(-obstacle.width/2.2, obstacle.height/8);
                ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#A9A9A9';
                ctx.beginPath(); ctx.arc(-obstacle.width/4, -obstacle.height/6, obstacle.width/8, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath();
                ctx.arc(obstacle.width/5, obstacle.height/8, obstacle.width/10, 0, Math.PI * 2); ctx.fill();

            } else if (obstacle.type === 'pipe') {
                // REMOVED SHADOW BLUR FOR PERFORMANCE
                ctx.fillStyle = '#228B22';
                ctx.fillRect(obstacle.x, 0, obstacle.width, obstacle.topHeight);
                ctx.fillStyle = '#006400';
                ctx.fillRect(obstacle.x - 5, obstacle.topHeight - 20, obstacle.width + 10, 20);

                ctx.fillStyle = '#228B22';
                ctx.fillRect(obstacle.x, obstacle.bottomY, obstacle.width, obstacle.bottomHeight);
                ctx.fillStyle = '#006400';
                ctx.fillRect(obstacle.x - 5, obstacle.bottomY, obstacle.width + 10, 20);
            }

            ctx.restore();
        });
    }

    // -----------------------------------------------------------------
    // CONTROLE DE ÁUDIO EM SEGUNDO PLANO (SOLICITADO)
    // -----------------------------------------------------------------
    let audioPausedBySystem = false;

    function handleSystemPause() {
        if (bgMusic && !bgMusic.paused) {
            bgMusic.pause();
            audioPausedBySystem = true;
            console.log("Música pausada automaticamente (Background/Blur).");
        }
    }

    function handleSystemResume() {
        // Só retoma se foi o sistema que pausou E se há interação do usuário
        if (bgMusic && audioPausedBySystem) {
            // O play() deve ser chamado dentro de um evento de usuário,
            // que é o caso aqui (chamado pelo listener de click/touch)
            bgMusic.play().catch(e => console.log("Resume falhou:", e));
            audioPausedBySystem = false;
            console.log("Música retomada por interação.");
        }
    }

    // Eventos de saída/ocultação
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === 'hidden') {
            handleSystemPause();
        }
    });

    window.addEventListener("blur", handleSystemPause);
    window.addEventListener("pagehide", handleSystemPause);

    // Eventos de retorno (Interação obrigatória)
    // Nota: O clique retoma a música SE ela foi pausada pelo sistema.
    document.addEventListener("click", handleSystemResume);
    document.addEventListener("touchstart", handleSystemResume, {passive: true});
    document.addEventListener("keydown", handleSystemResume);
    // -----------------------------------------------------------------
})();
