document.addEventListener('DOMContentLoaded', () => {
    // --- ELEMEN DOM ---
    const playerCardsEl = document.getElementById('player-cards');
    const opponentCardsEl = document.getElementById('opponent-cards');
    const opponent2CardsEl = document.getElementById('opponent2-cards');
    const communityCardsEl = document.getElementById('community-cards');
    const potEl = document.getElementById('pot-amount');
    const playerChipsEl = document.getElementById('player-chips');
    const opponentChipsEl = document.getElementById('opponent-chips');
    const opponent2ChipsEl = document.getElementById('opponent2-chips');
    const statusEl = document.getElementById('status-message');
    const playerResultEl = document.getElementById('player-result');
    const opponentResultEl = document.getElementById('opponent-result');
    const opponent2ResultEl = document.getElementById('opponent2-result');
    const playerStatusEl = document.getElementById('player-status');
    const opponentStatusEl = document.getElementById('opponent-status');
    const opponent2StatusEl = document.getElementById('opponent2-status');

    const startBtn = document.getElementById('start-game-btn');
    const checkBtn = document.getElementById('check-btn');
    const betBtn = document.getElementById('bet-btn');
    const allinBtn = document.getElementById('allin-btn');
    const foldBtn = document.getElementById('fold-btn');
    const emoteBtns = document.querySelectorAll('.emote-btn');

    // --- STATE PERMAINAN ---
    const suits = ['H', 'D', 'C', 'S'];
    const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    const suitSymbols = { 'H': '♥', 'D': '♦', 'C': '♣', 'S': '♠' };
    const handRanks = { 'HIGH_CARD': 1, 'PAIR': 2, 'TWO_PAIR': 3, 'THREE_OF_A_KIND': 4, 'STRAIGHT': 5, 'FLUSH': 6, 'FULL_HOUSE': 7, 'FOUR_OF_A_KIND': 8, 'STRAIGHT_FLUSH': 9, 'ROYAL_FLUSH': 10 };
    const rankValues = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };

    let deck = [];
    let playerHand = [];
    let opponentHand = [];
    let opponent2Hand = [];
    let communityCards = [];
    let pot = 0;
    let playerChips = 1000;
    let opponentChips = 1000;
    let opponent2Chips = 1000;
    let currentBet = 0;
    let gamePhase = 'waiting';
    let isEmoteActive = false;
    let activePlayers = ['player', 'opponent', 'opponent2'];
    let isAllIn = false;

    // --- MANAJER SUARA ---
    const sounds = {
        deal: new Audio('sounds/deal.mp3'),
        chips: new Audio('sounds/chips.mp3'),
        win: new Audio('sounds/win.mp3'),
        lose: new Audio('sounds/lose.mp3'),
        click: new Audio('sounds/click.mp3')
    };
    function playSound(soundName) {
        if (sounds[soundName]) {
            sounds[soundName].currentTime = 0;
            sounds[soundName].play().catch(e => console.error("Error playing sound:", e));
        }
    }

    // --- FUNGSI-FUNGSI HELPER ---
    function createDeck() {
        const deck = [];
        for (const suit of suits) {
            for (const rank of ranks) {
                deck.push({ rank, suit });
            }
        }
        return deck;
    }

    function shuffleDeck(deckToShuffle) {
        for (let i = deckToShuffle.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [deckToShuffle[i], deckToShuffle[j]] = [deckToShuffle[j], deckToShuffle[i]];
        }
    }

    function getCardHTML(card, isHidden = false) {
        const isRed = card.suit === 'H' || card.suit === 'D';
        const cardClass = `card ${isRed ? 'red' : ''} ${isHidden ? 'hidden' : ''}`;
        return `<div class="${cardClass}"><span class="rank">${card.rank}</span><span class="suit">${suitSymbols[card.suit]}</span></div>`;
    }
    
    function animateElement(element) {
        element.classList.add('updating');
        setTimeout(() => element.classList.remove('updating'), 300);
    }

    function createConfetti() {
        const gameContainer = document.querySelector('.game-container');
        for (let i = 0; i < 50; i++) {
            const confetti = document.createElement('div');
            confetti.classList.add('confetti');
            confetti.style.left = Math.random() * 100 + '%';
            confetti.style.animationDelay = Math.random() * 2 + 's';
            gameContainer.appendChild(confetti);
            setTimeout(() => confetti.remove(), 2000);
        }
    }

    // --- LOGIKA EVALUASI TANGAN (LENGKAP) ---
    function evaluateHand(cards) {
        const cardRanks = cards.map(c => rankValues[c.rank]);
        const cardSuits = cards.map(c => c.suit);
        const rankCounts = {};
        cardRanks.forEach(rank => rankCounts[rank] = (rankCounts[rank] || 0) + 1);

        const isFlush = cardSuits.every(suit => suit === cardSuits[0]);
        const sortedRanks = [...new Set(cardRanks)].sort((a, b) => a - b);
        const isStraight = sortedRanks.length === 5 && (
            (sortedRanks[4] - sortedRanks[0] === 4) ||
            (sortedRanks[0] === 2 && sortedRanks[1] === 3 && sortedRanks[2] === 4 && sortedRanks[3] === 5 && sortedRanks[4] === 14) // A-2-3-4-5 straight
        );

        // Check for Royal Flush (A-K-Q-J-10 same suit)
        const royalFlushRanks = [10, 11, 12, 13, 14]; // 10, J, Q, K, A
        const isRoyalFlush = isFlush && sortedRanks.length === 5 &&
            royalFlushRanks.every(rank => sortedRanks.includes(rank));

        const counts = Object.values(rankCounts).sort((a, b) => b - a);

        let handRank, handName, highCard;

        if (isRoyalFlush) {
            handRank = handRanks.ROYAL_FLUSH;
            handName = 'ROYAL FLUSH';
            highCard = 'A';
        } else if (isStraight && isFlush) {
            handRank = handRanks.STRAIGHT_FLUSH;
            handName = 'STRAIGHT FLUSH';
            highCard = cards.find(c => rankValues[c.rank] === sortedRanks[4]).rank;
        } else if (counts[0] === 4) {
            handRank = handRanks.FOUR_OF_A_KIND;
            handName = 'EMPAT SEKARANG';
            const fourRank = Object.keys(rankCounts).find(key => rankCounts[key] === 4);
            highCard = cards.find(c => rankValues[c.rank] == fourRank).rank;
        } else if (counts[0] === 3 && counts[1] === 2) {
            handRank = handRanks.FULL_HOUSE;
            handName = 'FULL HOUSE';
            const threeRank = Object.keys(rankCounts).find(key => rankCounts[key] === 3);
            highCard = cards.find(c => rankValues[c.rank] == threeRank).rank;
        } else if (isFlush) {
            handRank = handRanks.FLUSH;
            handName = 'FLUSH';
            highCard = cards.sort((a, b) => rankValues[b.rank] - rankValues[a.rank])[0].rank;
        } else if (isStraight) {
            handRank = handRanks.STRAIGHT;
            handName = 'STRAIGHT';
            highCard = cards.find(c => rankValues[c.rank] === sortedRanks[4]).rank;
        } else if (counts[0] === 3) {
            handRank = handRanks.THREE_OF_A_KIND;
            handName = 'TIGA SEKARANG';
            const threeRank = Object.keys(rankCounts).find(key => rankCounts[key] === 3);
            highCard = cards.find(c => rankValues[c.rank] == threeRank).rank;
        } else if (counts[0] === 2 && counts[1] === 2) {
            handRank = handRanks.TWO_PAIR;
            handName = 'DUA PASANG';
            const pairRanks = Object.keys(rankCounts).filter(key => rankCounts[key] === 2).map(r => parseInt(r)).sort((a,b) => b-a);
            highCard = cards.find(c => rankValues[c.rank] === pairRanks[0]).rank;
        } else if (counts[0] === 2) {
            handRank = handRanks.PAIR;
            handName = 'PASANGAN';
            const pairRank = Object.keys(rankCounts).find(key => rankCounts[key] === 2);
            highCard = cards.find(c => rankValues[c.rank] == pairRank).rank;
        } else {
            handRank = handRanks.HIGH_CARD;
            handName = 'KARTU TINGGI';
            highCard = cards.sort((a, b) => rankValues[b.rank] - rankValues[a.rank])[0].rank;
        }

        return { rank: handRank, name: handName, highCard: highCard };
    }

    function getBestHand(hand, community) {
        const allCards = [...hand, ...community];
        if (allCards.length < 5) return null;
        if (allCards.length === 5) return evaluateHand(allCards);

        let bestHand = null;
        for (let i = 0; i < allCards.length - 4; i++) {
            for (let j = i + 1; j < allCards.length - 3; j++) {
                const fiveCards = allCards.filter((_, index) => index !== i && index !== j);
                const currentHand = evaluateHand(fiveCards);
                if (!bestHand || currentHand.rank > bestHand.rank || (currentHand.rank === bestHand.rank && rankValues[currentHand.highCard] > rankValues[bestHand.highCard])) {
                    bestHand = currentHand;
                }
            }
        }
        return bestHand;
    }

    // --- LOGIKA PERMAINAN UTAMA ---
    function updateUI() {
        let statusAlreadySet = false;

        playerCardsEl.innerHTML = playerHand.map(card => getCardHTML(card)).join('');
        opponentCardsEl.innerHTML = opponentHand.map(card => getCardHTML(card, gamePhase !== 'showdown')).join('');
        opponent2CardsEl.innerHTML = opponent2Hand.map(card => getCardHTML(card, gamePhase !== 'showdown')).join('');
        communityCardsEl.innerHTML = communityCards.map(card => getCardHTML(card)).join('');

        potEl.textContent = pot;
        playerChipsEl.textContent = playerChips;
        opponentChipsEl.textContent = opponentChips;
        opponent2ChipsEl.textContent = opponent2Chips;

        playerResultEl.textContent = '';
        opponentResultEl.textContent = '';
        opponent2ResultEl.textContent = '';

        if (gamePhase === 'showdown') {
            const activeHands = [];
            if (activePlayers.includes('player')) {
                const playerBest = getBestHand(playerHand, communityCards);
                playerResultEl.textContent = playerBest.name;
                activeHands.push({ name: 'player', hand: playerBest });
            }
            if (activePlayers.includes('opponent')) {
                const opponentBest = getBestHand(opponentHand, communityCards);
                opponentResultEl.textContent = opponentBest.name;
                activeHands.push({ name: 'opponent', hand: opponentBest });
            }
            if (activePlayers.includes('opponent2')) {
                const opponent2Best = getBestHand(opponent2Hand, communityCards);
                opponent2ResultEl.textContent = opponent2Best.name;
                activeHands.push({ name: 'opponent2', hand: opponent2Best });
            }

            const winner = determineWinnerActive(activeHands);
            if (winner.winner === 'player') {
                playerChips += pot;
                playSound('win');
                // Trigger win animation
                playerChipsEl.classList.add('win');
                setTimeout(() => playerChipsEl.classList.remove('win'), 1500);
                // Add confetti
                createConfetti();
            } else if (winner.winner === 'opponent') {
                opponentChips += pot;
                playSound('lose');
            } else if (winner.winner === 'opponent2') {
                opponent2Chips += pot;
                playSound('lose');
            } else {
                // Split pot logic for ties
                const splitAmount = Math.floor(pot / winner.winners.length);
                winner.winners.forEach(w => {
                    if (w === 'player') playerChips += splitAmount;
                    else if (w === 'opponent') opponentChips += splitAmount;
                    else if (w === 'opponent2') opponent2Chips += splitAmount;
                });
            }
            pot = 0;

            // Set gamePhase kembali ke waiting setelah showdown
            gamePhase = 'waiting';

            // Aktifkan tombol mulai untuk ronde baru
            if (playerChips > 0 && opponentChips > 0 && opponent2Chips > 0) {
                statusEl.textContent = winner.message + ' Klik "Mulai Permainan" untuk ronde berikutnya.';
                startBtn.disabled = false;
            } else {
                statusEl.textContent = 'Game Over! Salah satu pemain kehabisan chip.';
                startBtn.disabled = false;
            }
            statusAlreadySet = true;
        } else if (gamePhase !== 'waiting') {
            statusEl.textContent = `Giliran Anda (Taruhan saat ini: ${currentBet})`;
        } else if (!statusAlreadySet) {
            statusEl.textContent = 'Klik "Mulai Permainan" untuk memulai';
        }
    }

    function startNewRound() {
        if (playerChips <= 0 || opponentChips <= 0 || opponent2Chips <= 0) {
            statusEl.textContent = 'Game Over! Salah satu pemain kehabisan chip.';
            startBtn.disabled = false;
            return;
        }
        playSound('deal');
        deck = createDeck();
        shuffleDeck(deck);
        playerHand = [deck.pop(), deck.pop()];
        opponentHand = [deck.pop(), deck.pop()];
        opponent2Hand = [deck.pop(), deck.pop()];
        communityCards = [];
        pot = 0; currentBet = 0; gamePhase = 'preflop';
        playerChips -= 10; opponentChips -= 10; opponent2Chips -= 10; pot = 30; currentBet = 10;
        activePlayers = ['player', 'opponent', 'opponent2'];
        playerStatusEl.textContent = '';
        opponentStatusEl.textContent = '';
        opponent2StatusEl.textContent = '';
        updateUI();
        enableActionButtons();
    }

    function nextPhase() {
        currentBet = 0;
        isAllIn = false;
        if (gamePhase === 'preflop') { gamePhase = 'flop'; communityCards.push(deck.pop(), deck.pop(), deck.pop()); playSound('deal'); }
        else if (gamePhase === 'flop') { gamePhase = 'turn'; communityCards.push(deck.pop()); playSound('deal'); }
        else if (gamePhase === 'turn') { gamePhase = 'river'; communityCards.push(deck.pop()); playSound('deal'); }
        else if (gamePhase === 'river') { gamePhase = 'showdown'; disableActionButtons(); updateUI(); return; }
        updateUI();
        setTimeout(() => { if (gamePhase !== 'showdown') startBettingRound(); }, 1500);
    }
    
    function handlePlayerAction(action) {
        playSound('click');
        disableActionButtons();
        let betAmount = 0;
        if (action === 'check') {
            if (currentBet > 0) {
                statusEl.textContent = 'Tidak bisa check karena ada taruhan!';
                enableActionButtons();
                return;
            }
            playerStatusEl.textContent = 'Check';
            statusEl.textContent = 'Pemain 1 Check.';
        } else if (action === 'bet') {
            betAmount = 50;
            if (playerChips < betAmount) {
                statusEl.textContent = 'Chip tidak cukup untuk bet!';
                enableActionButtons();
                return;
            }
            playerStatusEl.textContent = 'Bet 50';
            statusEl.textContent = 'Pemain 1 Bet 50.';
        } else if (action === 'allin') {
            betAmount = playerChips;
            playerStatusEl.textContent = 'All-In';
            statusEl.textContent = 'Pemain 1 All-In!';
            isAllIn = true;
        } else if (action === 'fold') {
            playerStatusEl.textContent = 'Fold';
            activePlayers = activePlayers.filter(p => p !== 'player');
            if (activePlayers.length === 1) {
                statusEl.textContent = 'Pemain 1 Fold. Permainan berlanjut dengan pemain aktif.';
                setTimeout(() => nextPhase(), 1000);
            } else {
                statusEl.textContent = 'Pemain 1 Fold. Giliran Pemain 2.';
                setTimeout(() => opponentTurn(), 1000);
            }
            return;
        }

        playerChips -= betAmount;
        pot += betAmount;
        currentBet = Math.max(currentBet, betAmount);
        animateElement(playerChipsEl);
        animateElement(potEl);
        playSound('chips');
        updateUI();
        setTimeout(() => opponentTurn(), isAllIn ? 0 : 1000);
    }

    function opponentTurn() {
        if (!activePlayers.includes('opponent')) return;
        // ... (logika AI sedikit ditingkatkan, bisa call all-in) ...
        const randomChoice = Math.random();
        const callAmount = currentBet;
        const canCall = opponentChips >= callAmount;

        if (callAmount > 0 && canCall) {
            if (isAllIn || randomChoice < 0.8) { opponentStatusEl.textContent = `Call ${callAmount}`; statusEl.textContent = `Pemain 2 Call ${callAmount}.`; opponentChips -= callAmount; pot += callAmount; }
            else {
                opponentStatusEl.textContent = 'Fold';
                activePlayers = activePlayers.filter(p => p !== 'opponent');
                if (activePlayers.length === 1) {
                    statusEl.textContent = 'Pemain 2 Fold. Permainan berlanjut dengan pemain aktif.';
                    setTimeout(() => nextPhase(), 1000);
                } else {
                    statusEl.textContent = 'Pemain 2 Fold. Giliran Pemain 3.';
                    setTimeout(() => opponent2Turn(), 1000);
                }
                return;
            }
        } else if (callAmount > 0) { // Lawan all-in
            opponentStatusEl.textContent = 'All-In'; statusEl.textContent = `Pemain 2 All-In!`; pot += opponentChips; opponentChips = 0;
        } else { // Tidak ada taruhan
            if (randomChoice < 0.6) { opponentStatusEl.textContent = 'Check'; statusEl.textContent = 'Pemain 2 Check.'; }
            else { opponentStatusEl.textContent = 'Bet 50'; statusEl.textContent = 'Pemain 2 Bet 50.'; opponentChips -= 50; pot += 50; currentBet = 50; }
        }
        animateElement(opponentChipsEl); animateElement(potEl); playSound('chips');
        updateUI();
        setTimeout(() => { opponent2Turn(); }, isAllIn ? 0 : 1500);
    }

    function opponent2Turn() {
        if (!activePlayers.includes('opponent2')) return;
        // ... (logika AI untuk lawan 2) ...
        const randomChoice = Math.random();
        const callAmount = currentBet;
        const canCall = opponent2Chips >= callAmount;

        if (callAmount > 0 && canCall) {
            if (isAllIn || randomChoice < 0.8) { opponent2StatusEl.textContent = `Call ${callAmount}`; statusEl.textContent = `Pemain 3 Call ${callAmount}.`; opponent2Chips -= callAmount; pot += callAmount; }
            else {
                opponent2StatusEl.textContent = 'Fold';
                activePlayers = activePlayers.filter(p => p !== 'opponent2');
                if (activePlayers.length === 1) {
                    statusEl.textContent = 'Pemain 3 Fold. Permainan berlanjut dengan pemain aktif.';
                    setTimeout(() => nextPhase(), 1000);
                } else {
                    statusEl.textContent = 'Pemain 3 Fold. Giliran Pemain 1.';
                    setTimeout(() => enableActionButtons(), 1000);
                }
                return;
            }
        } else if (callAmount > 0) { // Lawan 2 all-in
            opponent2StatusEl.textContent = 'All-In'; statusEl.textContent = `Pemain 3 All-In!`; pot += opponent2Chips; opponent2Chips = 0;
        } else { // Tidak ada taruhan
            if (randomChoice < 0.6) { opponent2StatusEl.textContent = 'Check'; statusEl.textContent = 'Pemain 3 Check.'; }
            else { opponent2StatusEl.textContent = 'Bet 50'; statusEl.textContent = 'Pemain 3 Bet 50.'; opponent2Chips -= 50; pot += 50; currentBet = 50; }
        }
        animateElement(opponent2ChipsEl); animateElement(potEl); playSound('chips');
        updateUI();
        setTimeout(() => { nextPhase(); if (gamePhase !== 'showdown') enableActionButtons(); }, 1500);
    }

    function determineWinner(playerBest, opponentBest) {
        if (playerBest.rank > opponentBest.rank) return { winner: 'player', message: `Anda menang dengan ${playerBest.name}!` };
        if (opponentBest.rank > playerBest.rank) return { winner: 'opponent', message: `Lawan menang dengan ${opponentBest.name}!` };
        // Jika rank sama, bandingkan kartu tinggi
        if (ranks.indexOf(playerBest.highCard) > ranks.indexOf(opponentBest.highCard)) return { winner: 'player', message: `Anda menang dengan ${playerBest.name}!` };
        if (ranks.indexOf(opponentBest.highCard) > ranks.indexOf(playerBest.highCard)) return { winner: 'opponent', message: `Lawan menang dengan ${opponentBest.name}!` };
        return { winner: 'tie', message: 'Seri! Pot dibagi.' };
    }

    function determineWinnerActive(activeHands) {
        activeHands.sort((a, b) => {
            if (a.hand.rank !== b.hand.rank) return b.hand.rank - a.hand.rank;
            return rankValues[b.hand.highCard] - rankValues[a.hand.highCard];
        });
        const bestRank = activeHands[0].hand.rank;
        const winners = activeHands.filter(h => h.hand.rank === bestRank && rankValues[h.hand.highCard] === rankValues[activeHands[0].hand.highCard]);
        if (winners.length === 1) {
            const winner = winners[0];
            const winnerText = winner.name === 'player' ? 'Anda' : (winner.name === 'opponent' ? 'Pemain 2' : 'Pemain 3');
            return { winner: winner.name, message: `${winnerText} menang dengan ${winner.hand.name}!` };
        } else {
            return { winner: 'tie', winners: winners.map(w => w.name), message: 'Seri! Pot dibagi.' };
        }
    }

    function enableActionButtons() {
        if (!activePlayers.includes('player')) return;
        checkBtn.disabled = false;
        betBtn.disabled = false;
        allinBtn.disabled = false;
        foldBtn.disabled = false;
    }

    function startBettingRound() {
        const playerOrder = ['player', 'opponent', 'opponent2'];
        const firstActive = playerOrder.find(p => activePlayers.includes(p));
        if (firstActive === 'player') {
            enableActionButtons();
        } else if (firstActive === 'opponent') {
            opponentTurn();
        } else if (firstActive === 'opponent2') {
            opponent2Turn();
        }
    }

    function disableActionButtons() {
        checkBtn.disabled = true;
        betBtn.disabled = true;
        allinBtn.disabled = true;
        foldBtn.disabled = true;
    }

    // --- EVENT LISTENERS ---
    startBtn.addEventListener('click', () => { startBtn.disabled = true; startNewRound(); });
    checkBtn.addEventListener('click', () => handlePlayerAction('check'));
    betBtn.addEventListener('click', () => handlePlayerAction('bet'));
    allinBtn.addEventListener('click', () => handlePlayerAction('allin'));
    foldBtn.addEventListener('click', () => handlePlayerAction('fold'));

    emoteBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (isEmoteActive) return; // Prevent multiple emotes at once
            isEmoteActive = true;
            const emote = btn.dataset.emote;
            const previousMessage = statusEl.textContent;
            statusEl.textContent = `Anda: ${emote}`;
            playSound('click');
            setTimeout(() => {
                statusEl.textContent = previousMessage;
                isEmoteActive = false;
            }, 2000);
        });
    });

    updateUI();
});