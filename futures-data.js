// ================================================
// CRYPTO MARKET PULSE v4.0 - FUTURES DATA MODULE
// Binance Futures API: funding rates, OI, L/S ratios,
// liquidation feed
// ================================================
(function () {

    const FAPI_BASE = 'https://fapi.binance.com';

    const TRACKED_FUTURES = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT'];

    let cachedPremiumIndex = null;
    let cachedOpenInterest = {};
    let cachedLongShortRatio = {};
    let cachedTopTraderRatio = {};
    let cachedLiquidations = [];
    let lastFetchTime = null;
    let fetchError = null;

    // Retry wrapper
    async function fetchRetry(url, retries = 4, delay = 1000) {
        for (let i = 0; i < retries; i++) {
            try {
                const res = await fetch(url);
                if (res.status === 429) {
                    console.warn(`Rate limit hit (429) on ${url}. Retrying in ${delay}ms...`);
                    await new Promise(r => setTimeout(r, delay * Math.pow(2, i)));
                    continue;
                }
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res;
            } catch (err) {
                if (i === retries - 1) throw err;
                await new Promise(r => setTimeout(r, delay * Math.pow(2, i)));
            }
        }
    }

    // ---------- Premium Index (Funding Rate + Mark Price) ----------
    async function fetchPremiumIndex() {
        try {
            const results = {};
            const promises = TRACKED_FUTURES.map(async (symbol) => {
                const res = await fetchRetry(`${FAPI_BASE}/fapi/v1/premiumIndex?symbol=${symbol}`);
                const data = await res.json();
                results[symbol] = {
                    symbol,
                    markPrice: parseFloat(data.markPrice),
                    indexPrice: parseFloat(data.indexPrice),
                    lastFundingRate: parseFloat(data.lastFundingRate),
                    nextFundingTime: data.nextFundingTime,
                    interestRate: parseFloat(data.interestRate || 0),
                    fundingRatePercent: (parseFloat(data.lastFundingRate) * 100).toFixed(4),
                    fundingAnnualized: (parseFloat(data.lastFundingRate) * 100 * 3 * 365).toFixed(2),
                    markIndexSpread: ((parseFloat(data.markPrice) - parseFloat(data.indexPrice)) / parseFloat(data.indexPrice) * 100).toFixed(4),
                    fundingDirection: parseFloat(data.lastFundingRate) > 0 ? 'longs-pay' : 'shorts-pay'
                };
            });
            await Promise.all(promises);
            cachedPremiumIndex = results;
            return results;
        } catch (err) {
            console.warn('PremiumIndex fetch failed:', err);
            fetchError = err.message;
            return cachedPremiumIndex;
        }
    }

    // ---------- Open Interest ----------
    async function fetchOpenInterest() {
        try {
            const results = {};
            const promises = TRACKED_FUTURES.map(async (symbol) => {
                const res = await fetchRetry(`${FAPI_BASE}/fapi/v1/openInterest?symbol=${symbol}`);
                const data = await res.json();
                const oi = parseFloat(data.openInterest);
                const prev = cachedOpenInterest[symbol]?.oi || oi;
                const change = prev > 0 ? ((oi - prev) / prev * 100) : 0;
                results[symbol] = {
                    symbol,
                    oi,
                    oiFormatted: formatOI(oi, symbol),
                    change: change.toFixed(2),
                    direction: change > 0.1 ? 'up' : change < -0.1 ? 'down' : 'flat',
                    prevOI: prev
                };
            });
            await Promise.all(promises);
            cachedOpenInterest = results;
            return results;
        } catch (err) {
            console.warn('OpenInterest fetch failed:', err);
            return cachedOpenInterest;
        }
    }

    // ---------- Global Long/Short Account Ratio ----------
    async function fetchLongShortRatio() {
        try {
            const results = {};
            const promises = TRACKED_FUTURES.map(async (symbol) => {
                const res = await fetchRetry(`${FAPI_BASE}/futures/data/globalLongShortAccountRatio?symbol=${symbol}&period=5m&limit=1`);
                const data = await res.json();
                if (data.length > 0) {
                    const d = data[0];
                    results[symbol] = {
                        symbol,
                        longAccount: (parseFloat(d.longAccount) * 100).toFixed(1),
                        shortAccount: (parseFloat(d.shortAccount) * 100).toFixed(1),
                        longShortRatio: parseFloat(d.longShortRatio).toFixed(3),
                        timestamp: d.timestamp
                    };
                }
            });
            await Promise.all(promises);
            cachedLongShortRatio = results;
            return results;
        } catch (err) {
            console.warn('L/S ratio fetch failed:', err);
            return cachedLongShortRatio;
        }
    }

    // ---------- Top Trader Long/Short Position Ratio ----------
    async function fetchTopTraderRatio() {
        try {
            const results = {};
            const promises = TRACKED_FUTURES.map(async (symbol) => {
                const res = await fetchRetry(`${FAPI_BASE}/futures/data/topLongShortPositionRatio?symbol=${symbol}&period=5m&limit=1`);
                const data = await res.json();
                if (data.length > 0) {
                    const d = data[0];
                    results[symbol] = {
                        symbol,
                        longAccount: (parseFloat(d.longAccount) * 100).toFixed(1),
                        shortAccount: (parseFloat(d.shortAccount) * 100).toFixed(1),
                        longShortRatio: parseFloat(d.longShortRatio).toFixed(3),
                        timestamp: d.timestamp
                    };
                }
            });
            await Promise.all(promises);
            cachedTopTraderRatio = results;
            return results;
        } catch (err) {
            console.warn('Top trader ratio fetch failed:', err);
            return cachedTopTraderRatio;
        }
    }

    // ---------- Recent Liquidations ----------
    async function fetchRecentLiquidations() {
        try {
            const allLiqs = [];
            const promises = TRACKED_FUTURES.map(async (symbol) => {
                try {
                    const res = await fetchRetry(`${FAPI_BASE}/fapi/v1/allForceOrders?symbol=${symbol}&limit=5`);
                    const data = await res.json();
                    data.forEach(liq => {
                        const qty = parseFloat(liq.originalQty || liq.executedQty || 0);
                        const price = parseFloat(liq.averagePrice || liq.price || 0);
                        const value = qty * price;
                        const coin = symbol.replace('USDT', '');
                        allLiqs.push({
                            symbol,
                            coin,
                            side: liq.side === 'BUY' ? 'SHORT' : 'LONG',
                            sideIcon: liq.side === 'BUY' ? '🔴' : '🟢',
                            sideColor: liq.side === 'BUY' ? '#f87171' : '#34d399',
                            price: price,
                            qty: qty,
                            value: value,
                            valueFormatted: formatLiqValue(value),
                            time: liq.time,
                            timeAgo: getTimeAgo(liq.time)
                        });
                    });
                } catch (e) {
                    // Individual symbol failure is OK
                }
            });
            await Promise.all(promises);

            // Sort by time desc, keep latest 10
            allLiqs.sort((a, b) => b.time - a.time);
            cachedLiquidations = allLiqs.slice(0, 10);
            return cachedLiquidations;
        } catch (err) {
            console.warn('Liquidation fetch failed:', err);
            return cachedLiquidations;
        }
    }

    function formatLiqValue(val) {
        if (val >= 1e6) return '$' + (val / 1e6).toFixed(2) + 'M';
        if (val >= 1e3) return '$' + (val / 1e3).toFixed(1) + 'K';
        return '$' + val.toFixed(0);
    }

    function getTimeAgo(timestamp) {
        const diff = Date.now() - timestamp;
        const mins = Math.floor(diff / 60000);
        if (mins < 1) return 'Just now';
        if (mins < 60) return mins + 'm ago';
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return hrs + 'h ago';
        return Math.floor(hrs / 24) + 'd ago';
    }

    // ---------- Fetch All Futures Data ----------
    async function fetchAll() {
        const [premium, oi, ls, topTrader, liquidations] = await Promise.all([
            fetchPremiumIndex(),
            fetchOpenInterest(),
            fetchLongShortRatio(),
            fetchTopTraderRatio(),
            fetchRecentLiquidations()
        ]);
        lastFetchTime = new Date();
        fetchError = null;
        return { premium, oi, ls, topTrader, liquidations };
    }

    // ---------- Funding Countdown ----------
    function getFundingCountdown(symbol = 'BTCUSDT') {
        if (!cachedPremiumIndex || !cachedPremiumIndex[symbol]) {
            return { hours: '--', minutes: '--', seconds: '--', text: '--:--:--', totalSeconds: 0 };
        }
        const nextTime = cachedPremiumIndex[symbol].nextFundingTime;
        const now = Date.now();
        const diff = Math.max(0, nextTime - now);

        const totalSeconds = Math.floor(diff / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        return {
            hours: String(hours).padStart(2, '0'),
            minutes: String(minutes).padStart(2, '0'),
            seconds: String(seconds).padStart(2, '0'),
            text: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
            totalSeconds
        };
    }

    // ---------- Funding Rate Assessment ----------
    function getFundingAssessment(ratePercent) {
        const rate = parseFloat(ratePercent);
        const absRate = Math.abs(rate);
        if (absRate >= 0.1) return { level: 'extreme', label: 'EXTREME', color: '#f87171', tip: 'High funding — reversal likely. Consider counter-trade.' };
        if (absRate >= 0.05) return { level: 'high', label: 'HIGH', color: '#fb923c', tip: 'Elevated funding — watch for squeeze potential.' };
        if (absRate >= 0.02) return { level: 'moderate', label: 'MODERATE', color: '#fbbf24', tip: 'Normal market conditions.' };
        return { level: 'low', label: 'LOW', color: '#34d399', tip: 'Calm funding — balanced market.' };
    }

    // ---------- Helpers ----------
    function formatOI(oi, symbol) {
        if (symbol.includes('BTC')) {
            return oi >= 1000 ? (oi / 1000).toFixed(1) + 'K BTC' : oi.toFixed(0) + ' BTC';
        }
        if (oi >= 1e6) return (oi / 1e6).toFixed(1) + 'M';
        if (oi >= 1e3) return (oi / 1e3).toFixed(1) + 'K';
        return oi.toFixed(0);
    }

    function getCachedData() {
        return {
            premium: cachedPremiumIndex,
            oi: cachedOpenInterest,
            ls: cachedLongShortRatio,
            topTrader: cachedTopTraderRatio,
            liquidations: cachedLiquidations
        };
    }

    function getCachedLiquidations() { return cachedLiquidations; }
    function getLastFetchTime() { return lastFetchTime; }
    function getFetchError() { return fetchError; }

    window.FuturesData = {
        fetchAll,
        fetchPremiumIndex,
        fetchOpenInterest,
        fetchLongShortRatio,
        fetchTopTraderRatio,
        fetchRecentLiquidations,
        getFundingCountdown,
        getFundingAssessment,
        getCachedData,
        getCachedLiquidations,
        getLastFetchTime,
        getFetchError,
        TRACKED_FUTURES
    };
})();
