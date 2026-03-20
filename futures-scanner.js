// ================================================
// CRYPTO MARKET PULSE v4.0 - FUTURES SCANNER
// All-pair scanning, sector mapping, correlation,
// opportunity detection, market breadth
// ================================================
(function () {

    const FAPI = 'https://fapi.binance.com';

    // ---------- Sector Classification ----------
    const SECTOR_MAP = {
        // Layer 1s
        BTCUSDT: { sector: 'L1', name: 'Bitcoin', short: 'BTC', icon: '₿' },
        ETHUSDT: { sector: 'L1', name: 'Ethereum', short: 'ETH', icon: 'Ξ' },
        SOLUSDT: { sector: 'L1', name: 'Solana', short: 'SOL', icon: '◎' },
        BNBUSDT: { sector: 'L1', name: 'BNB', short: 'BNB', icon: '◆' },
        ADAUSDT: { sector: 'L1', name: 'Cardano', short: 'ADA', icon: '♦' },
        AVAXUSDT: { sector: 'L1', name: 'Avalanche', short: 'AVAX', icon: '▲' },
        NEARUSDT: { sector: 'L1', name: 'NEAR', short: 'NEAR', icon: 'Ⓝ' },
        APTUSDT: { sector: 'L1', name: 'Aptos', short: 'APT', icon: '⬡' },
        SUIUSDT: { sector: 'L1', name: 'Sui', short: 'SUI', icon: '◇' },
        ATOMUSDT: { sector: 'L1', name: 'Cosmos', short: 'ATOM', icon: '⚛' },
        TONUSDT: { sector: 'L1', name: 'Toncoin', short: 'TON', icon: '◈' },
        TRXUSDT: { sector: 'L1', name: 'TRON', short: 'TRX', icon: '▽' },
        XRPUSDT: { sector: 'L1', name: 'XRP', short: 'XRP', icon: '✕' },
        ICPUSDT: { sector: 'L1', name: 'ICP', short: 'ICP', icon: '∞' },
        SEIUSDT: { sector: 'L1', name: 'Sei', short: 'SEI', icon: '◻' },
        TIAUSDT: { sector: 'L1', name: 'Celestia', short: 'TIA', icon: '☆' },
        INJUSDT: { sector: 'L1', name: 'Injective', short: 'INJ', icon: '⧫' },

        // DeFi
        LINKUSDT: { sector: 'DeFi', name: 'Chainlink', short: 'LINK', icon: '⬡' },
        UNIUSDT: { sector: 'DeFi', name: 'Uniswap', short: 'UNI', icon: '🦄' },
        AAVEUSDT: { sector: 'DeFi', name: 'Aave', short: 'AAVE', icon: '👻' },
        MKRUSDT: { sector: 'DeFi', name: 'Maker', short: 'MKR', icon: 'Ⓜ' },
        SNXUSDT: { sector: 'DeFi', name: 'Synthetix', short: 'SNX', icon: 'Ⓢ' },
        CRVUSDT: { sector: 'DeFi', name: 'Curve', short: 'CRV', icon: '⌒' },
        COMPUSDT: { sector: 'DeFi', name: 'Compound', short: 'COMP', icon: '◉' },
        LDOUSDT: { sector: 'DeFi', name: 'Lido', short: 'LDO', icon: '▼' },
        JUPUSDT: { sector: 'DeFi', name: 'Jupiter', short: 'JUP', icon: '♃' },
        PENDLEUSDT: { sector: 'DeFi', name: 'Pendle', short: 'PENDLE', icon: '⟳' },
        '1INCHUSDT': { sector: 'DeFi', name: '1inch', short: '1INCH', icon: '🔷' },
        ENAUSDT: { sector: 'DeFi', name: 'Ethena', short: 'ENA', icon: '◈' },

        // Gaming & Metaverse
        MANAUSDT: { sector: 'Gaming', name: 'Decentraland', short: 'MANA', icon: '🎮' },
        SANDUSDT: { sector: 'Gaming', name: 'Sandbox', short: 'SAND', icon: '🏖' },
        AXSUSDT: { sector: 'Gaming', name: 'Axie Infinity', short: 'AXS', icon: '🎮' },
        GALAUSDT: { sector: 'Gaming', name: 'Gala', short: 'GALA', icon: '🎲' },
        IMXUSDT: { sector: 'Gaming', name: 'Immutable X', short: 'IMX', icon: '⬢' },
        ENJUSDT: { sector: 'Gaming', name: 'Enjin', short: 'ENJ', icon: '🎯' },
        PIXELUSDT: { sector: 'Gaming', name: 'Pixels', short: 'PIXEL', icon: '🟦' },

        // AI & Data
        FETUSDT: { sector: 'AI', name: 'Fetch.ai', short: 'FET', icon: '🤖' },
        RENDERUSDT: { sector: 'AI', name: 'Render', short: 'RENDER', icon: '🎨' },
        TAOUSDT: { sector: 'AI', name: 'Bittensor', short: 'TAO', icon: '🧠' },
        ARKMUSDT: { sector: 'AI', name: 'Arkham', short: 'ARKM', icon: '🔍' },
        WLDUSDT: { sector: 'AI', name: 'Worldcoin', short: 'WLD', icon: '🌐' },

        // Meme
        DOGEUSDT: { sector: 'Meme', name: 'Dogecoin', short: 'DOGE', icon: 'Ð' },
        SHIBUSDT: { sector: 'Meme', name: 'Shiba Inu', short: 'SHIB', icon: '🐕' },
        PEPEUSDT: { sector: 'Meme', name: 'Pepe', short: 'PEPE', icon: '🐸' },
        FLOKIUSDT: { sector: 'Meme', name: 'Floki', short: 'FLOKI', icon: '🐶' },
        BONKUSDT: { sector: 'Meme', name: 'Bonk', short: 'BONK', icon: '🦴' },
        WIFUSDT: { sector: 'Meme', name: 'dogwifhat', short: 'WIF', icon: '🎩' },
        BOMEUSDT: { sector: 'Meme', name: 'BookOfMeme', short: 'BOME', icon: '📖' },
        MEMEUSDT: { sector: 'Meme', name: 'Memecoin', short: 'MEME', icon: '🃏' },

        // Infrastructure
        POLUSDT: { sector: 'Infra', name: 'Polygon', short: 'POL', icon: '⬠' },
        ARBUSDT: { sector: 'Infra', name: 'Arbitrum', short: 'ARB', icon: '🔵' },
        OPUSDT: { sector: 'Infra', name: 'Optimism', short: 'OP', icon: '🔴' },
        FILUSDT: { sector: 'Infra', name: 'Filecoin', short: 'FIL', icon: '📁' },
        STXUSDT: { sector: 'Infra', name: 'Stacks', short: 'STX', icon: '◧' },
        GRTUSDT: { sector: 'Infra', name: 'The Graph', short: 'GRT', icon: '📊' },
        RUNEUSDT: { sector: 'Infra', name: 'THORChain', short: 'RUNE', icon: 'ᚱ' },
        ORDIUSDT: { sector: 'Infra', name: 'ORDI', short: 'ORDI', icon: '⊙' },
        CFXUSDT: { sector: 'Infra', name: 'Conflux', short: 'CFX', icon: '◬' },
        STRKUSDT: { sector: 'Infra', name: 'Starknet', short: 'STRK', icon: '⧖' },
        ETHFIUSDT: { sector: 'Infra', name: 'EtherFi', short: 'ETHFI', icon: '🎯' },
        WUSDT: { sector: 'Infra', name: 'Wormhole', short: 'W', icon: '🕳' },
        DOTUSDT: { sector: 'Infra', name: 'Polkadot', short: 'DOT', icon: '●' },
    };

    const SECTORS = [
        { id: 'all', label: 'All', icon: '🌐' },
        { id: 'L1', label: 'Layer 1', icon: '⛓️' },
        { id: 'DeFi', label: 'DeFi', icon: '🏦' },
        { id: 'Gaming', label: 'Gaming', icon: '🎮' },
        { id: 'AI', label: 'AI', icon: '🤖' },
        { id: 'Meme', label: 'Meme', icon: '🐸' },
        { id: 'Infra', label: 'Infra', icon: '🔧' },
        { id: 'other', label: 'Other', icon: '📦' }
    ];

    const SECTOR_COLORS = {
        L1: '#818cf8',
        DeFi: '#34d399',
        Gaming: '#fb923c',
        AI: '#a78bfa',
        Meme: '#fbbf24',
        Infra: '#22d3ee',
        other: '#64748b'
    };

    let cachedScanData = null;
    let lastScanTime = null;
    let cachedMarketBreadth = null;
    let isFetching = false;

    // ---------- Fetch 15m Klines in Batches ----------
    async function fetch15mKlines(symbols) {
        const results = {};
        const chunkSize = 20;
        let dynamicDelay = 300; // Start with 300ms base delay
        
        for (let i = 0; i < symbols.length; i += chunkSize) {
            const chunk = symbols.slice(i, i + chunkSize);
            const promises = chunk.map(async sym => {
                let retryDelay = 1000;
                for (let retry = 0; retry < 3; retry++) {
                    try {
                        const res = await fetch(`${FAPI}/fapi/v1/klines?symbol=${sym}&interval=15m&limit=2`);
                        if (res.status === 429) {
                            console.warn(`Scanner rate limit (429) on ${sym}. Retrying...`);
                            dynamicDelay = Math.min(2000, dynamicDelay * 1.5); // Increase global delay
                            await new Promise(r => setTimeout(r, retryDelay));
                            retryDelay *= 2;
                            continue;
                        }
                        if (!res.ok) return null;
                        const data = await res.json();
                        if (data.length < 2) return null;
                        
                        const prevClose = parseFloat(data[0][4]);
                        const currentClose = parseFloat(data[1][4]);
                        const currentVol = parseFloat(data[1][7]);
                        const change15m = ((currentClose - prevClose) / prevClose) * 100;
                        
                        results[sym] = {
                            price: currentClose,
                            change15m: change15m,
                            volume15m: currentVol
                        };
                        return; // Success, break retry loop
                    } catch (e) {
                        if (retry === 2) return null;
                        await new Promise(r => setTimeout(r, retryDelay));
                        retryDelay *= 2;
                    }
                }
            });
            await Promise.all(promises);
            await new Promise(r => setTimeout(r, dynamicDelay));
        }
        return results;
    }

    // ---------- Fetch All Futures Data ----------
    async function scanAll() {
        if (isFetching) return cachedScanData;
        isFetching = true;
        
        try {
            let premiumRes;
            for (let i = 0; i < 3; i++) {
                premiumRes = await fetch(`${FAPI}/fapi/v1/premiumIndex`);
                if (premiumRes.status === 429) {
                    console.warn('Scanner premiumIndex 429... waiting');
                    await new Promise(r => setTimeout(r, 2000 * Math.pow(2, i)));
                    continue;
                }
                break;
            }
            if (!premiumRes || !premiumRes.ok) throw new Error('premiumIndex: ' + (premiumRes ? premiumRes.status : 'failed'));
            const premiumAll = await premiumRes.json();

            const trackedSymbols = Object.keys(SECTOR_MAP);
            if (!trackedSymbols.includes('BTCUSDT')) trackedSymbols.push('BTCUSDT');

            const klineData = await fetch15mKlines(trackedSymbols);

            const btcData = klineData['BTCUSDT'];
            const btcChange = btcData ? btcData.change15m : 0;
            const btcVolume = btcData ? btcData.volume15m : 0;

            const coins = trackedSymbols.map(sym => {
                const p = premiumAll.find(x => x.symbol === sym);
                const kline = klineData[sym];
                
                if (!p || !kline) return null;

                const meta = SECTOR_MAP[sym];
                
                const fundingRate = parseFloat(p.lastFundingRate);
                const fundingPct = (fundingRate * 100);
                const markPrice = parseFloat(p.markPrice);
                
                const change15m = kline.change15m;
                const volume = kline.volume15m;

                const correlation = computeCorrelation(change15m, btcChange);
                const opportunity = computeOpportunity(fundingPct, change15m, btcChange, volume, btcVolume);

                return {
                    symbol: sym,
                    ...meta,
                    price: kline.price,
                    change15m: change15m,
                    volume: volume,
                    fundingRate: fundingPct.toFixed(4),
                    fundingRaw: fundingPct,
                    markPrice,
                    correlation,
                    opportunity,
                    isPreMove: opportunity.isPreMove
                };
            }).filter(Boolean);

            const opportunities = [...coins]
                .sort((a, b) => b.opportunity.score - a.opportunity.score)
                .slice(0, 5);

            const sectorStats = computeSectorStats(coins);
            
            // Compute market breadth
            cachedMarketBreadth = computeMarketBreadth(coins);

            cachedScanData = {
                coins,
                opportunities,
                sectorStats,
                marketBreadth: cachedMarketBreadth,
                totalPairs: coins.length,
                btcChange,
                timestamp: Date.now()
            };

            lastScanTime = new Date();
            return cachedScanData;
        } catch (err) {
            console.warn('Scanner fetch failed:', err);
            return cachedScanData;
        } finally {
            isFetching = false;
        }
    }

    // ---------- Market Breadth ----------
    function computeMarketBreadth(coins) {
        if (!coins || coins.length === 0) return { up: 0, down: 0, neutral: 0, total: 0, upPct: 50, downPct: 50, sentiment: 'Neutral', color: '#fbbf24' };
        
        const up = coins.filter(c => c.change15m > 0.1).length;
        const down = coins.filter(c => c.change15m < -0.1).length;
        const neutral = coins.length - up - down;
        const total = coins.length;
        const upPct = Math.round((up / total) * 100);
        const downPct = Math.round((down / total) * 100);
        
        let sentiment, color;
        if (upPct >= 70) { sentiment = 'Strong Bullish'; color = '#34d399'; }
        else if (upPct >= 55) { sentiment = 'Bullish'; color = '#86efac'; }
        else if (upPct >= 45) { sentiment = 'Neutral'; color = '#fbbf24'; }
        else if (upPct >= 30) { sentiment = 'Bearish'; color = '#fb923c'; }
        else { sentiment = 'Strong Bearish'; color = '#f87171'; }
        
        return { up, down, neutral, total, upPct, downPct, sentiment, color };
    }

    // ---------- Micro-Correlation with BTC ----------
    function computeCorrelation(coinChange, btcChange) {
        const diff = coinChange - btcChange;
        const absDiff = Math.abs(diff);
        const sameDirection = (coinChange >= 0 && btcChange >= 0) || (coinChange < 0 && btcChange < 0);

        let type, label, color, icon;

        if (sameDirection && absDiff < 0.2) {
            type = 'aligned';
            label = 'Aligned (15m)';
            color = '#34d399';
            icon = '🔗';
        } else if (sameDirection && absDiff >= 0.2) {
            type = coinChange > btcChange ? 'outperform' : 'underperform';
            label = type === 'outperform' ? 'Leading' : 'Lagging';
            color = type === 'outperform' ? '#22d3ee' : '#fb923c';
            icon = type === 'outperform' ? '🚀' : '🐢';
        } else {
            type = 'diverge';
            label = 'Inverse (15m)';
            color = '#f87171';
            icon = '🔀';
        }

        return { type, label, color, icon, diff: diff.toFixed(2) };
    }

    // ---------- Opportunity Scoring ----------
    function computeOpportunity(fundingPct, change15m, btcChange, volume, btcVolume) {
        let score = 0;
        const reasons = [];
        let isPreMove = false;

        const absFunding = Math.abs(fundingPct);
        if (absFunding >= 0.1) {
            score += 35;
            const dir = fundingPct > 0 ? 'SHORT squeeze' : 'LONG squeeze';
            reasons.push(`Extreme funding (${fundingPct.toFixed(4)}%) → ${dir} potential`);
        } else if (absFunding >= 0.05) {
            score += 20;
            reasons.push(`High funding (${fundingPct.toFixed(4)}%) → squeeze risk`);
        }

        const absBtcChange = Math.abs(btcChange);
        const absCoinChange = Math.abs(change15m);
        
        if (absBtcChange > 0.4 && absCoinChange < 0.1) {
            score += 40;
            isPreMove = true;
            reasons.push(`PRE-MOVE ALERT: Lagging ${btcChange > 0 ? 'bullish' : 'bearish'} BTC spike`);
        } else if (absBtcChange > 0.25 && absCoinChange < 0.1) {
            score += 25;
            isPreMove = true;
            reasons.push(`Pre-move setup: Diverging from BTC trend`);
        }

        if (absCoinChange >= 1.5) {
            score += 25;
            reasons.push(`High 15m momentum: ${change15m > 0 ? '+' : ''}${change15m.toFixed(2)}%`);
        } else if (absCoinChange >= 0.8) {
            score += 15;
            reasons.push(`Active trading: ${change15m > 0 ? '+' : ''}${change15m.toFixed(2)}% in 15m`);
        }

        score = Math.min(100, score);

        let level, color;
        if (score >= 70) { level = 'HOT'; color = '#f87171'; }
        else if (score >= 45) { level = 'WARM'; color = '#fb923c'; }
        else if (score >= 25) { level = 'MILD'; color = '#fbbf24'; }
        else { level = 'COLD'; color = '#64748b'; }

        return { score, level, color, reasons, isPreMove };
    }

    // ---------- Sector Statistics ----------
    function computeSectorStats(coins) {
        const stats = {};
        SECTORS.forEach(s => {
            if (s.id === 'all') return;
            const sectorCoins = coins.filter(c => c.sector === s.id);
            if (sectorCoins.length === 0) return;
            const avgChange = sectorCoins.reduce((sum, c) => sum + c.change15m, 0) / sectorCoins.length;
            const totalVol = sectorCoins.reduce((sum, c) => sum + c.volume, 0);
            const avgFunding = sectorCoins.reduce((sum, c) => sum + c.fundingRaw, 0) / sectorCoins.length;
            stats[s.id] = {
                count: sectorCoins.length,
                avgChange: avgChange.toFixed(2),
                totalVolume: totalVol,
                avgFunding: avgFunding.toFixed(4),
                topOpportunity: sectorCoins.sort((a, b) => b.opportunity.score - a.opportunity.score)[0]
            };
        });
        return stats;
    }

    // ---------- Sort & Filter Helpers ----------
    function filterBySector(coins, sector) {
        if (sector === 'all') return coins;
        return coins.filter(c => c.sector === sector);
    }

    function sortCoins(coins, sortBy = 'score', ascending = false) {
        const sorted = [...coins];
        const multiplier = ascending ? 1 : -1;

        sorted.sort((a, b) => {
            switch (sortBy) {
                case 'score': return (a.opportunity.score - b.opportunity.score) * multiplier;
                case 'funding': return (Math.abs(a.fundingRaw) - Math.abs(b.fundingRaw)) * multiplier;
                case 'change': return (a.change15m - b.change15m) * multiplier;
                case 'volume': return (a.volume - b.volume) * multiplier;
                case 'name': return a.short.localeCompare(b.short) * multiplier;
                default: return 0;
            }
        });
        return sorted;
    }

    // ---------- Format Helpers ----------
    function formatVol(vol) {
        if (vol >= 1e9) return '$' + (vol / 1e9).toFixed(1) + 'B';
        if (vol >= 1e6) return '$' + (vol / 1e6).toFixed(1) + 'M';
        if (vol >= 1e3) return '$' + (vol / 1e3).toFixed(0) + 'K';
        return '$' + vol.toFixed(0);
    }

    function formatPx(price) {
        if (price >= 1000) return '$' + price.toLocaleString(undefined, { maximumFractionDigits: 0 });
        if (price >= 1) return '$' + price.toFixed(2);
        if (price >= 0.01) return '$' + price.toFixed(4);
        return '$' + price.toFixed(6);
    }

    function getMarketBreadth() { return cachedMarketBreadth; }

    window.FuturesScanner = {
        scanAll,
        filterBySector,
        sortCoins,
        formatVol,
        formatPx,
        getMarketBreadth,
        getCachedData: () => cachedScanData,
        getLastScanTime: () => lastScanTime,
        SECTORS,
        SECTOR_MAP,
        SECTOR_COLORS
    };
})();
