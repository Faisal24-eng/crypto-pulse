// ================================================
// CRYPTO MARKET PULSE v4.0 - MARKET DATA MODULE
// Fetches & processes top coin data from Binance API
// ================================================
(function () {

    const TRACKED_COINS = [
        { symbol: 'BTCUSDT', name: 'Bitcoin', short: 'BTC', icon: '₿', rank: 1 },
        { symbol: 'ETHUSDT', name: 'Ethereum', short: 'ETH', icon: 'Ξ', rank: 2 },
        { symbol: 'BNBUSDT', name: 'BNB', short: 'BNB', icon: '◆', rank: 3 },
        { symbol: 'SOLUSDT', name: 'Solana', short: 'SOL', icon: '◎', rank: 4 },
        { symbol: 'XRPUSDT', name: 'XRP', short: 'XRP', icon: '✕', rank: 5 },
        { symbol: 'ADAUSDT', name: 'Cardano', short: 'ADA', icon: '♦', rank: 6 },
        { symbol: 'AVAXUSDT', name: 'Avalanche', short: 'AVAX', icon: '▲', rank: 7 },
        { symbol: 'DOGEUSDT', name: 'Dogecoin', short: 'DOGE', icon: 'Ð', rank: 8 },
        { symbol: 'TONUSDT', name: 'Toncoin', short: 'TON', icon: '◈', rank: 9 },
        { symbol: 'LINKUSDT', name: 'Chainlink', short: 'LINK', icon: '⬡', rank: 10 },
        { symbol: 'SUIUSDT', name: 'Sui', short: 'SUI', icon: '◇', rank: 11 },
        { symbol: 'POLUSDT', name: 'Polygon', short: 'POL', icon: '⬠', rank: 12 }
    ];

    let cachedData = null;
    let lastFetchTime = null;
    let fetchError = null;
    let previousPrices = {};

    // Retry wrapper with exponential backoff
    async function fetchWithRetry(url, retries = 3, delay = 500) {
        for (let i = 0; i < retries; i++) {
            try {
                const response = await fetch(url);
                if (response.status === 429) {
                    console.warn(`Rate limit hit (429) on ${url}. Retrying in ${delay}ms...`);
                    await new Promise(r => setTimeout(r, delay * Math.pow(2, i)));
                    continue;
                }
                if (!response.ok) throw new Error('HTTP ' + response.status);
                return response;
            } catch (err) {
                if (i === retries - 1) throw err;
                await new Promise(r => setTimeout(r, delay * Math.pow(2, i)));
            }
        }
    }

    async function fetchAllCoins() {
        try {
            const response = await fetchWithRetry('https://api.binance.com/api/v3/ticker/24hr');
            const allTickers = await response.json();

            const tickerMap = {};
            allTickers.forEach(t => { tickerMap[t.symbol] = t; });

            // Store previous prices for flash animation
            if (cachedData) {
                cachedData.coins.forEach(c => {
                    previousPrices[c.short] = c.price;
                });
            }

            const coins = TRACKED_COINS.map(coin => {
                const ticker = tickerMap[coin.symbol];
                if (!ticker) return { ...coin, error: true };

                const price = parseFloat(ticker.lastPrice);
                const change = parseFloat(ticker.priceChangePercent);
                const volume = parseFloat(ticker.quoteVolume);
                const high = parseFloat(ticker.highPrice);
                const low = parseFloat(ticker.lowPrice);
                const prevClose = parseFloat(ticker.prevClosePrice);
                const trades = parseInt(ticker.count);
                const prevPrice = previousPrices[coin.short] || price;
                const priceDirection = price > prevPrice ? 'up' : price < prevPrice ? 'down' : 'flat';

                return {
                    ...coin,
                    price,
                    change,
                    volume,
                    high,
                    low,
                    prevClose,
                    trades,
                    priceDirection,
                    error: false
                };
            }).filter(c => !c.error);

            cachedData = processMarketData(coins);
            lastFetchTime = new Date();
            fetchError = null;
            return cachedData;
        } catch (err) {
            console.warn('MarketData fetch failed:', err);
            fetchError = err.message;
            return cachedData; // Return cached if available
        }
    }

    function processMarketData(coins) {
        const sorted = [...coins].sort((a, b) => a.rank - b.rank);
        const gainers = [...coins].sort((a, b) => b.change - a.change).slice(0, 3);
        const losers = [...coins].sort((a, b) => a.change - b.change).slice(0, 3);

        const coinsUp = coins.filter(c => c.change >= 0).length;
        const coinsDown = coins.filter(c => c.change < 0).length;
        const avgChange = coins.reduce((s, c) => s + c.change, 0) / coins.length;
        const totalVolume = coins.reduce((s, c) => s + c.volume, 0);

        // BTC dominance estimation from tracked coins
        const btc = coins.find(c => c.short === 'BTC');
        const btcVolume = btc ? btc.volume : 0;
        const btcDominance = totalVolume > 0 ? ((btcVolume / totalVolume) * 100).toFixed(1) : '--';

        // Fear & Greed estimation from price movements
        const fearGreed = computeFearGreed(coins, avgChange);

        return {
            coins: sorted,
            gainers,
            losers,
            coinsUp,
            coinsDown,
            avgChange: avgChange.toFixed(2),
            totalVolume,
            btcDominance,
            fearGreed,
            totalCoins: coins.length
        };
    }

    function computeFearGreed(coins, avgChange) {
        const btc = coins.find(c => c.short === 'BTC');
        const btcChange = btc ? btc.change : 0;

        const changeFactor = Math.max(-10, Math.min(10, avgChange));
        const ratioFactor = (coins.filter(c => c.change >= 0).length / coins.length) * 100;
        const btcFactor = Math.max(-10, Math.min(10, btcChange));

        const raw = (((changeFactor + 10) / 20) * 40) +
                     (ratioFactor * 0.3) +
                     (((btcFactor + 10) / 20) * 30);

        const score = Math.round(Math.max(0, Math.min(100, raw)));

        let label, color, emoji;
        if (score >= 80) { label = 'Extreme Greed'; color = '#00d26a'; emoji = '🤑'; }
        else if (score >= 60) { label = 'Greed'; color = '#7dd87d'; emoji = '😀'; }
        else if (score >= 45) { label = 'Neutral'; color = '#d29922'; emoji = '😐'; }
        else if (score >= 25) { label = 'Fear'; color = '#f0833a'; emoji = '😟'; }
        else { label = 'Extreme Fear'; color = '#ff4757'; emoji = '😱'; }

        return { score, label, color, emoji };
    }

    function formatPrice(price, coin) {
        if (price >= 1000) return '$' + price.toLocaleString(undefined, { maximumFractionDigits: 0 });
        if (price >= 1) return '$' + price.toLocaleString(undefined, { maximumFractionDigits: 2 });
        return '$' + price.toLocaleString(undefined, { maximumFractionDigits: 4 });
    }

    function formatVolume(vol) {
        if (vol >= 1e9) return '$' + (vol / 1e9).toFixed(2) + 'B';
        if (vol >= 1e6) return '$' + (vol / 1e6).toFixed(1) + 'M';
        if (vol >= 1e3) return '$' + (vol / 1e3).toFixed(0) + 'K';
        return '$' + vol.toFixed(0);
    }

    function formatChange(change) {
        const sign = change >= 0 ? '+' : '';
        return sign + change.toFixed(2) + '%';
    }

    function getLastFetchTime() {
        if (!lastFetchTime) return 'Never';
        const h = lastFetchTime.getHours() % 12 || 12;
        const m = String(lastFetchTime.getMinutes()).padStart(2, '0');
        const s = String(lastFetchTime.getSeconds()).padStart(2, '0');
        const ampm = lastFetchTime.getHours() >= 12 ? 'PM' : 'AM';
        return `${h}:${m}:${s} ${ampm}`;
    }

    function getCachedData() { return cachedData; }
    function getFetchError() { return fetchError; }

    window.MarketData = {
        fetchAllCoins,
        fetchWithRetry,
        getCachedData,
        getLastFetchTime,
        getFetchError,
        formatPrice,
        formatVolume,
        formatChange,
        TRACKED_COINS
    };
})();
