// ================================================
// CRYPTO MARKET PULSE v4.0 - SCALPING ENGINE
// Micro-volatility, scalp signals, position calc
// ================================================
(function () {

    const FAPI_BASE = 'https://fapi.binance.com';
    const PKT_OFFSET = 5;

    let cachedMicroVol = {};
    let cachedSignals = {};

    // ---------- Micro-Volatility (from recent klines) ----------
    async function fetchMicroVolatility(symbol = 'BTCUSDT') {
        try {
            const [k1m, k5m, k15m] = await Promise.all([
                fetchKlines(symbol, '1m', 20),
                fetchKlines(symbol, '5m', 12),
                fetchKlines(symbol, '15m', 8)
            ]);

            const vol1m = computeVolatility(k1m);
            const vol5m = computeVolatility(k5m);
            const vol15m = computeVolatility(k15m);

            const avgVol = (vol1m + vol5m + vol15m) / 3;
            const volumeSpike = detectVolumeSpike(k1m);

            cachedMicroVol[symbol] = {
                vol1m: Math.round(vol1m),
                vol5m: Math.round(vol5m),
                vol15m: Math.round(vol15m),
                avgVol: Math.round(avgVol),
                volumeSpike,
                level: getVolLevel(avgVol),
                timestamp: Date.now()
            };

            return cachedMicroVol[symbol];
        } catch (err) {
            console.warn('MicroVol fetch failed:', err);
            return cachedMicroVol[symbol] || null;
        }
    }

    async function fetchKlines(symbol, interval, limit, retries = 3, delay = 1000) {
        for (let i = 0; i < retries; i++) {
            try {
                const res = await fetch(`${FAPI_BASE}/fapi/v1/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`);
                if (res.status === 429) {
                    console.warn(`Rate limit hit (429) on ${symbol} ${interval}. Retrying in ${delay}ms...`);
                    await new Promise(r => setTimeout(r, delay * Math.pow(2, i)));
                    continue;
                }
                if (!res.ok) throw new Error(`Klines ${symbol} ${interval}: ${res.status}`);
                return await res.json();
            } catch (err) {
                if (i === retries - 1) throw err;
                await new Promise(r => setTimeout(r, delay * Math.pow(2, i)));
            }
        }
    }

    function computeVolatility(klines) {
        if (!klines || klines.length < 3) return 0;
        const ranges = klines.map(k => {
            const high = parseFloat(k[2]);
            const low = parseFloat(k[3]);
            const close = parseFloat(k[4]);
            return ((high - low) / close) * 100;
        });
        const avg = ranges.reduce((a, b) => a + b, 0) / ranges.length;
        return Math.min(100, avg * 200);
    }

    function detectVolumeSpike(klines) {
        if (!klines || klines.length < 5) return false;
        const volumes = klines.map(k => parseFloat(k[5]));
        const recent = volumes[volumes.length - 1];
        const avgPrev = volumes.slice(0, -1).reduce((a, b) => a + b, 0) / (volumes.length - 1);
        return recent > avgPrev * 2;
    }

    function getVolLevel(vol) {
        if (vol >= 80) return { label: 'EXTREME', color: '#f87171', emoji: '🔴' };
        if (vol >= 60) return { label: 'HIGH', color: '#fb923c', emoji: '🟠' };
        if (vol >= 40) return { label: 'MODERATE', color: '#fbbf24', emoji: '🟡' };
        if (vol >= 20) return { label: 'LOW', color: '#34d399', emoji: '🟢' };
        return { label: 'DEAD', color: '#64748b', emoji: '⚪' };
    }

    // ---------- Scalp Signals ----------
    function generateSignals(futuresData, microVol) {
        const signals = [];

        // 1. Funding Rate Signal
        if (futuresData?.premium?.BTCUSDT) {
            const fr = futuresData.premium.BTCUSDT;
            const absRate = Math.abs(parseFloat(fr.fundingRatePercent));
            if (absRate >= 0.05) {
                const direction = fr.fundingDirection === 'longs-pay' ? 'SHORT' : 'LONG';
                signals.push({
                    name: 'Funding Squeeze',
                    signal: absRate >= 0.1 ? 'strong' : 'moderate',
                    color: absRate >= 0.1 ? '#f87171' : '#fb923c',
                    icon: '💰',
                    description: `High funding (${fr.fundingRatePercent}%). Potential ${direction} squeeze.`,
                    action: `Consider ${direction} scalp after funding`
                });
            } else {
                signals.push({
                    name: 'Funding Rate',
                    signal: 'neutral',
                    color: '#34d399',
                    icon: '💰',
                    description: `Normal funding (${fr.fundingRatePercent}%).`,
                    action: 'No funding-based signal'
                });
            }
        }

        // 2. OI Change Signal
        if (futuresData?.oi?.BTCUSDT) {
            const oiData = futuresData.oi.BTCUSDT;
            const oiChange = parseFloat(oiData.change);
            if (Math.abs(oiChange) > 2) {
                signals.push({
                    name: 'OI Surge',
                    signal: 'strong',
                    color: '#f87171',
                    icon: '📊',
                    description: `OI changed ${oiChange > 0 ? '+' : ''}${oiChange}%. New positions entering.`,
                    action: 'High volatility incoming — scalp with tight stops'
                });
            } else if (Math.abs(oiChange) > 0.5) {
                signals.push({
                    name: 'OI Shift',
                    signal: 'moderate',
                    color: '#fbbf24',
                    icon: '📊',
                    description: `OI shifted ${oiChange > 0 ? '+' : ''}${oiChange}%.`,
                    action: 'Monitor for breakout'
                });
            } else {
                signals.push({
                    name: 'Open Interest',
                    signal: 'neutral',
                    color: '#34d399',
                    icon: '📊',
                    description: 'OI stable — no significant position changes.',
                    action: 'Range-bound conditions'
                });
            }
        }

        // 3. L/S Ratio Signal
        if (futuresData?.ls?.BTCUSDT) {
            const ls = futuresData.ls.BTCUSDT;
            const ratio = parseFloat(ls.longShortRatio);
            if (ratio > 2.0 || ratio < 0.5) {
                const side = ratio > 2.0 ? 'LONGS' : 'SHORTS';
                signals.push({
                    name: 'L/S Imbalance',
                    signal: 'strong',
                    color: '#f87171',
                    icon: '⚖️',
                    description: `${side} dominate (${ls.longShortRatio}). Squeeze risk!`,
                    action: `Potential ${side === 'LONGS' ? 'long' : 'short'} squeeze — trade carefully`
                });
            } else if (ratio > 1.5 || ratio < 0.67) {
                const side = ratio > 1.5 ? 'long-heavy' : 'short-heavy';
                signals.push({
                    name: 'L/S Tilt',
                    signal: 'moderate',
                    color: '#fbbf24',
                    icon: '⚖️',
                    description: `Market is ${side} (${ls.longShortRatio}).`,
                    action: 'Watch for counter-moves'
                });
            } else {
                signals.push({
                    name: 'L/S Ratio',
                    signal: 'neutral',
                    color: '#34d399',
                    icon: '⚖️',
                    description: `Balanced positioning (${ls.longShortRatio}).`,
                    action: 'No directional bias'
                });
            }
        }

        // 4. Volume Spike Signal
        if (microVol) {
            if (microVol.volumeSpike) {
                signals.push({
                    name: 'Volume Spike',
                    signal: 'strong',
                    color: '#f87171',
                    icon: '🔊',
                    description: 'Volume spike detected on 1m candles!',
                    action: 'High probability scalp — ride the momentum'
                });
            } else if (microVol.avgVol >= 60) {
                signals.push({
                    name: 'High Volatility',
                    signal: 'moderate',
                    color: '#fb923c',
                    icon: '🔊',
                    description: `Micro-vol at ${microVol.avgVol}/100.`,
                    action: 'Good scalping conditions'
                });
            } else {
                signals.push({
                    name: 'Volume',
                    signal: 'neutral',
                    color: '#34d399',
                    icon: '🔊',
                    description: `Micro-vol at ${microVol.avgVol}/100. Low activity.`,
                    action: 'Wait for setup'
                });
            }
        }

        // 5. Liquidation Signal
        if (futuresData?.liquidations && futuresData.liquidations.length > 0) {
            const recentLiqs = futuresData.liquidations.filter(l => (Date.now() - l.time) < 300000); // last 5 min
            const bigLiqs = recentLiqs.filter(l => l.value >= 100000);
            if (bigLiqs.length >= 2) {
                signals.push({
                    name: 'Liquidation Cascade',
                    signal: 'strong',
                    color: '#f87171',
                    icon: '💥',
                    description: `${bigLiqs.length} large liquidations in 5m! Cascade risk.`,
                    action: 'Wait for dust to settle before entering'
                });
            } else if (recentLiqs.length > 0) {
                signals.push({
                    name: 'Liquidations Active',
                    signal: 'moderate',
                    color: '#fb923c',
                    icon: '💥',
                    description: `${recentLiqs.length} recent liquidation(s) detected.`,
                    action: 'Increased volatility — use tight stops'
                });
            }
        }

        cachedSignals = signals;
        return signals;
    }

    // ---------- Scalp Score (0-100) ----------
    function getScalpScore(futuresData, microVol) {
        let score = 50;

        if (microVol) {
            if (microVol.avgVol >= 60) score += 15;
            else if (microVol.avgVol >= 40) score += 8;
            else if (microVol.avgVol < 20) score -= 15;
            if (microVol.volumeSpike) score += 10;
        }

        if (futuresData?.premium?.BTCUSDT) {
            const absRate = Math.abs(parseFloat(futuresData.premium.BTCUSDT.fundingRatePercent));
            if (absRate >= 0.05) score += 10;
            if (absRate >= 0.1) score += 5;
        }

        if (futuresData?.oi?.BTCUSDT) {
            const absChange = Math.abs(parseFloat(futuresData.oi.BTCUSDT.change));
            if (absChange > 2) score += 10;
            else if (absChange > 0.5) score += 5;
        }

        const now = new Date();
        const pktHour = (now.getUTCHours() + PKT_OFFSET) % 24;
        if (pktHour >= 17 && pktHour <= 22) score += 10;
        else if (pktHour >= 13 && pktHour < 17) score += 5;
        else if (pktHour >= 0 && pktHour <= 4) score -= 10;

        return Math.max(0, Math.min(100, Math.round(score)));
    }

    function getScalpScoreLabel(score) {
        if (score >= 80) return { label: 'PRIME', color: '#00d26a', emoji: '🔥' };
        if (score >= 60) return { label: 'GOOD', color: '#34d399', emoji: '✅' };
        if (score >= 40) return { label: 'FAIR', color: '#fbbf24', emoji: '⚡' };
        if (score >= 20) return { label: 'POOR', color: '#fb923c', emoji: '⚠️' };
        return { label: 'AVOID', color: '#f87171', emoji: '🛑' };
    }

    // ---------- Position Size Calculator ----------
    function calculatePosition(entryPrice, stopLoss, accountSize, riskPercent = 1) {
        if (!entryPrice || !stopLoss || !accountSize || entryPrice === stopLoss) {
            return null;
        }

        const riskAmount = accountSize * (riskPercent / 100);
        const priceDiff = Math.abs(entryPrice - stopLoss);
        const stopPercent = (priceDiff / entryPrice) * 100;
        const positionSize = riskAmount / priceDiff;
        const positionValue = positionSize * entryPrice;
        const leverage = positionValue / accountSize;
        const direction = entryPrice > stopLoss ? 'LONG' : 'SHORT';

        // Target prices (1:1.5, 1:2 and 1:3 RR)
        const tp1 = direction === 'LONG'
            ? entryPrice + (priceDiff * 1.5)
            : entryPrice - (priceDiff * 1.5);
        const tp2 = direction === 'LONG'
            ? entryPrice + (priceDiff * 2)
            : entryPrice - (priceDiff * 2);
        const tp3 = direction === 'LONG'
            ? entryPrice + (priceDiff * 3)
            : entryPrice - (priceDiff * 3);

        return {
            direction,
            positionSize: positionSize.toFixed(4),
            positionValue: positionValue.toFixed(2),
            riskAmount: riskAmount.toFixed(2),
            riskPercent,
            leverage: leverage.toFixed(1),
            stopPercent: stopPercent.toFixed(2),
            priceDiff: priceDiff.toFixed(2),
            tp1: tp1.toFixed(2),
            tp2: tp2.toFixed(2),
            tp3: tp3.toFixed(2),
            rr15PnL: (riskAmount * 1.5).toFixed(2),
            rr20PnL: (riskAmount * 2).toFixed(2),
            rr30PnL: (riskAmount * 3).toFixed(2),
            entryPrice: entryPrice.toFixed(2),
            stopLoss: stopLoss.toFixed(2)
        };
    }

    // ---------- Format Trade Setup for Clipboard ----------
    function formatTradeSetup(result) {
        if (!result) return '';
        return [
            `📋 TRADE SETUP`,
            `━━━━━━━━━━━━━━━━━━`,
            `Direction: ${result.direction === 'LONG' ? '🟢' : '🔴'} ${result.direction}`,
            `Entry: $${result.entryPrice}`,
            `Stop Loss: $${result.stopLoss} (${result.stopPercent}%)`,
            `Position: ${result.positionSize} units ($${result.positionValue})`,
            `Leverage: ${result.leverage}x`,
            `Risk: $${result.riskAmount} (${result.riskPercent}%)`,
            `━━━━━━━━━━━━━━━━━━`,
            `TP1 (1.5R): $${result.tp1} → +$${result.rr15PnL}`,
            `TP2 (2.0R): $${result.tp2} → +$${result.rr20PnL}`,
            `TP3 (3.0R): $${result.tp3} → +$${result.rr30PnL}`,
            `━━━━━━━━━━━━━━━━━━`,
            `⚡ Crypto Market Pulse v4.0`
        ].join('\n');
    }

    // ---------- Best Scalping Hours (PKT) ----------
    function getBestScalpHours() {
        return [
            { label: '5:30 PM - 7:00 PM PKT', rating: 5, desc: 'US market open + London overlap. PEAK scalping.' },
            { label: '7:00 PM - 10:00 PM PKT', rating: 4, desc: 'US session active. High volume, trend moves.' },
            { label: '1:00 PM - 5:00 PM PKT', rating: 3, desc: 'London session. Good setups, moderate vol.' },
            { label: '10:00 PM - 12:00 AM PKT', rating: 2, desc: 'US session winding down. Reduced vol.' },
            { label: '4:00 AM - 9:00 AM PKT', rating: 2, desc: 'Tokyo session. Altcoin scalps possible.' },
            { label: '12:00 AM - 4:00 AM PKT', rating: 1, desc: 'Low volume. Avoid scalping — wide spreads.' }
        ];
    }

    window.ScalpingEngine = {
        fetchMicroVolatility,
        generateSignals,
        getScalpScore,
        getScalpScoreLabel,
        calculatePosition,
        formatTradeSetup,
        getBestScalpHours,
        getCachedMicroVol: () => cachedMicroVol,
        getCachedSignals: () => cachedSignals
    };
})();
