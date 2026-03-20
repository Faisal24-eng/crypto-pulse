// ================================================
// CRYPTO MARKET PULSE v4.0 - POPUP CONTROLLER
// ================================================

const VE = window.VolatilityEngine;
const EC = window.EconomicCalendar;
const MD = window.MarketData;
const FD = window.FuturesData;
const SE = window.ScalpingEngine;
const FS = window.FuturesScanner;

let clockInterval = null;
let priceInterval = null;
let scalperInterval = null;
let scannerInterval = null;
let countdownInterval = null;
let activeFilter = 'all';
let activeSector = 'all';
let activeSort = 'score';
let lastCalcResult = null;

// ---------- Init ----------
document.addEventListener('DOMContentLoaded', () => {
    initSessions();
    initHeatmap();
    initDailyChart();
    initWeeklyList();
    initTodayOutlook();
    initCalendar();
    initTabs();
    initTodayEvents();
    initScalpHours();
    initPositionCalculator();
    initScannerControls();
    updateClock();
    updateVolBanner();
    updateInsight();
    fetchAllMarketData();
    fetchScalperData();
    fetchScannerData();

    clockInterval = setInterval(() => {
        updateClock();
        updateVolBanner();
        initSessions();
    }, 1000);

    countdownInterval = setInterval(updateFundingCountdown, 1000);
    priceInterval = setInterval(fetchAllMarketData, 30000);
    scalperInterval = setInterval(fetchScalperData, 5000);
    scannerInterval = setInterval(fetchScannerData, 15000);
});

// ---------- Clock ----------
function updateClock() {
    document.getElementById('pktClock').textContent = VE.getCurrentPKTTime();
    document.getElementById('pktDate').textContent = VE.getCurrentPKTDate();
}

// ---------- Insight ----------
function updateInsight() {
    document.getElementById('insightText').textContent = VE.getCurrentInsight();
}

// ---------- Volatility Banner ----------
function updateVolBanner() {
    const vol = VE.getCurrentVolatility();
    document.getElementById('currentVol').textContent = vol;
    const fill = document.getElementById('volBarFill');
    fill.style.width = vol + '%';

    const valEl = document.getElementById('currentVol');
    if (vol >= 80) valEl.style.color = '#f87171';
    else if (vol >= 65) valEl.style.color = '#fb923c';
    else if (vol >= 45) valEl.style.color = '#fbbf24';
    else valEl.style.color = '#34d399';
}

// ---------- Sessions ----------
function initSessions() {
    const sessions = VE.getActiveSessions();
    const grid = document.getElementById('sessionsGrid');
    grid.innerHTML = sessions.map(s => `
        <div class="session-badge ${s.isActive ? 'active' : ''}" title="${s.desc}">
            <span class="session-icon">${s.icon}</span>
            <span class="session-name">${s.name}</span>
            <span class="session-vol">${s.volatility}</span>
        </div>
    `).join('');
}

// ==========================================
// SCALPER DASHBOARD
// ==========================================

async function fetchScalperData() {
    try {
        const futuresData = await FD.fetchAll();
        const microVol = await SE.fetchMicroVolatility('BTCUSDT');
        const signals = SE.generateSignals(futuresData, microVol);
        const scalpScore = SE.getScalpScore(futuresData, microVol);

        renderFundingRates(futuresData.premium);
        renderOpenInterest(futuresData.oi);
        renderLongShortRatio(futuresData.ls, futuresData.topTrader);
        renderSignals(signals);
        renderLiquidations(futuresData.liquidations);
        renderMicroVolatility(microVol);
        updateScalpScore(scalpScore);
        updateFooter();
    } catch (err) {
        console.warn('Scalper data fetch failed:', err);
    }
}

// ---------- Funding Rates ----------
function renderFundingRates(premium) {
    if (!premium) return;
    const grid = document.getElementById('fundingGrid');
    grid.innerHTML = FD.TRACKED_FUTURES.map(symbol => {
        const data = premium[symbol];
        if (!data) return '';
        const assessment = FD.getFundingAssessment(data.fundingRatePercent);
        const dirLabel = data.fundingDirection === 'longs-pay' ? 'Longs Pay' : 'Shorts Pay';
        const dirIcon = data.fundingDirection === 'longs-pay' ? '🔴' : '🟢';
        const coin = symbol.replace('USDT', '');

        return `
            <div class="funding-item">
                <div class="funding-header">
                    <span class="funding-coin">${coin}</span>
                    <span class="funding-assessment" style="color:${assessment.color}">${assessment.label}</span>
                </div>
                <div class="funding-rate" style="color:${assessment.color}">
                    ${data.fundingRatePercent}%
                </div>
                <div class="funding-details">
                    <span class="funding-dir">${dirIcon} ${dirLabel}</span>
                    <span class="funding-annual">${data.fundingAnnualized}% APR</span>
                </div>
                <div class="funding-spread">
                    Mark-Index: ${data.markIndexSpread}%
                </div>
                <div class="funding-tip">${assessment.tip}</div>
            </div>
        `;
    }).join('');
}

function updateFundingCountdown() {
    const countdown = FD.getFundingCountdown('BTCUSDT');
    const timer = document.getElementById('fundingTimer');
    if (timer) {
        timer.textContent = countdown.text;
        if (countdown.totalSeconds < 300) {
            timer.style.color = '#f87171';
            timer.classList.add('countdown-urgent');
        } else if (countdown.totalSeconds < 1800) {
            timer.style.color = '#fb923c';
            timer.classList.remove('countdown-urgent');
        } else {
            timer.style.color = '#22d3ee';
            timer.classList.remove('countdown-urgent');
        }
    }
}

// ---------- Open Interest ----------
function renderOpenInterest(oi) {
    if (!oi) return;
    const grid = document.getElementById('oiGrid');
    grid.innerHTML = FD.TRACKED_FUTURES.map(symbol => {
        const data = oi[symbol];
        if (!data) return '';
        const coin = symbol.replace('USDT', '');
        const dirIcon = data.direction === 'up' ? '▲' : data.direction === 'down' ? '▼' : '●';
        const dirColor = data.direction === 'up' ? '#34d399' : data.direction === 'down' ? '#f87171' : '#64748b';

        return `
            <div class="oi-item">
                <span class="oi-coin">${coin}</span>
                <span class="oi-value">${data.oiFormatted}</span>
                <span class="oi-change" style="color:${dirColor}">${dirIcon} ${data.change}%</span>
            </div>
        `;
    }).join('');
}

// ---------- Long/Short Ratio ----------
function renderLongShortRatio(ls, topTrader) {
    if (!ls) return;
    const grid = document.getElementById('lsGrid');
    grid.innerHTML = FD.TRACKED_FUTURES.map(symbol => {
        const data = ls[symbol];
        const top = topTrader?.[symbol];
        if (!data) return '';
        const coin = symbol.replace('USDT', '');
        const longPct = parseFloat(data.longAccount);
        const shortPct = parseFloat(data.shortAccount);

        let topHtml = '';
        if (top) {
            topHtml = `
                <div class="ls-top-trader">
                    <span class="ls-label">Top Traders:</span>
                    <span class="ls-long">${top.longAccount}%</span>
                    <span class="ls-vs">vs</span>
                    <span class="ls-short">${top.shortAccount}%</span>
                </div>
            `;
        }

        return `
            <div class="ls-item">
                <div class="ls-header">
                    <span class="ls-coin">${coin}</span>
                    <span class="ls-ratio">Ratio: ${data.longShortRatio}</span>
                </div>
                <div class="ls-bar-container">
                    <div class="ls-bar">
                        <div class="ls-bar-long" style="width:${longPct}%">${longPct}%</div>
                        <div class="ls-bar-short" style="width:${shortPct}%">${shortPct}%</div>
                    </div>
                    <div class="ls-labels">
                        <span class="ls-long-label">Longs</span>
                        <span class="ls-short-label">Shorts</span>
                    </div>
                </div>
                ${topHtml}
            </div>
        `;
    }).join('');
}

// ---------- Scalp Signals ----------
function renderSignals(signals) {
    if (!signals || signals.length === 0) return;
    const list = document.getElementById('signalsList');
    list.innerHTML = signals.map(s => {
        const signalClass = s.signal === 'strong' ? 'signal-strong' : s.signal === 'moderate' ? 'signal-moderate' : 'signal-neutral';
        return `
            <div class="signal-item ${signalClass}">
                <div class="signal-header">
                    <span class="signal-icon">${s.icon}</span>
                    <span class="signal-name">${s.name}</span>
                    <span class="signal-dot" style="background:${s.color}"></span>
                </div>
                <div class="signal-desc">${s.description}</div>
                <div class="signal-action">💡 ${s.action}</div>
            </div>
        `;
    }).join('');
}

// ---------- Liquidation Feed ----------
function renderLiquidations(liquidations) {
    const feed = document.getElementById('liqFeed');
    if (!liquidations || liquidations.length === 0) {
        feed.innerHTML = '<div class="liq-empty">No recent liquidations detected.</div>';
        return;
    }

    feed.innerHTML = liquidations.map(liq => `
        <div class="liq-item">
            <div class="liq-side" style="color:${liq.sideColor}">
                ${liq.sideIcon} ${liq.side}
            </div>
            <div class="liq-info">
                <span class="liq-coin">${liq.coin}</span>
                <span class="liq-value">${liq.valueFormatted}</span>
            </div>
            <div class="liq-meta">
                <span class="liq-price">@ $${liq.price.toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
                <span class="liq-time">${liq.timeAgo}</span>
            </div>
        </div>
    `).join('');
}

// ---------- Micro-Volatility ----------
function renderMicroVolatility(microVol) {
    if (!microVol) return;
    const el = document.getElementById('microVol');
    el.innerHTML = `
        <div class="micro-vol-header">
            <span class="micro-vol-emoji">${microVol.level.emoji}</span>
            <span class="micro-vol-score">${microVol.avgVol}</span>
            <span class="micro-vol-suffix">/100</span>
            <span class="micro-vol-label" style="color:${microVol.level.color}">${microVol.level.label}</span>
            ${microVol.volumeSpike ? '<span class="vol-spike-badge">🔊 SPIKE!</span>' : ''}
        </div>
        <div class="micro-vol-bars">
            <div class="micro-bar-row">
                <span class="micro-bar-label">1m</span>
                <div class="micro-bar-track">
                    <div class="micro-bar-fill" style="width:${microVol.vol1m}%; background:${getVolBarColor(microVol.vol1m)}"></div>
                </div>
                <span class="micro-bar-val">${microVol.vol1m}</span>
            </div>
            <div class="micro-bar-row">
                <span class="micro-bar-label">5m</span>
                <div class="micro-bar-track">
                    <div class="micro-bar-fill" style="width:${microVol.vol5m}%; background:${getVolBarColor(microVol.vol5m)}"></div>
                </div>
                <span class="micro-bar-val">${microVol.vol5m}</span>
            </div>
            <div class="micro-bar-row">
                <span class="micro-bar-label">15m</span>
                <div class="micro-bar-track">
                    <div class="micro-bar-fill" style="width:${microVol.vol15m}%; background:${getVolBarColor(microVol.vol15m)}"></div>
                </div>
                <span class="micro-bar-val">${microVol.vol15m}</span>
            </div>
        </div>
    `;
}

function getVolBarColor(vol) {
    if (vol >= 80) return '#f87171';
    if (vol >= 60) return '#fb923c';
    if (vol >= 40) return '#fbbf24';
    if (vol >= 20) return '#34d399';
    return '#64748b';
}

// ---------- Scalp Score Badge ----------
function updateScalpScore(score) {
    const badge = document.getElementById('scalpScoreBadge');
    const info = SE.getScalpScoreLabel(score);
    badge.textContent = `${info.emoji} ${score}`;
    badge.style.color = info.color;
    badge.style.borderColor = info.color;
    badge.title = `Scalp Score: ${score}/100 — ${info.label}`;
}

// ---------- Position Calculator ----------
function initPositionCalculator() {
    document.getElementById('calcBtn').addEventListener('click', () => {
        const entry = parseFloat(document.getElementById('calcEntry').value);
        const stop = parseFloat(document.getElementById('calcStop').value);
        const account = parseFloat(document.getElementById('calcAccount').value);
        const risk = parseFloat(document.getElementById('calcRisk').value);

        const result = SE.calculatePosition(entry, stop, account, risk);
        lastCalcResult = result;
        const resultEl = document.getElementById('calcResult');

        if (!result) {
            resultEl.innerHTML = '<div class="calc-error">Please fill all fields correctly.</div>';
            return;
        }

        const dirColor = result.direction === 'LONG' ? '#34d399' : '#f87171';

        resultEl.innerHTML = `
            <div class="calc-output">
                <div class="calc-direction" style="color:${dirColor}">
                    ${result.direction === 'LONG' ? '🟢' : '🔴'} ${result.direction}
                </div>
                <div class="calc-grid">
                    <div class="calc-stat">
                        <span class="calc-stat-label">Position Size</span>
                        <span class="calc-stat-value">${result.positionSize}</span>
                    </div>
                    <div class="calc-stat">
                        <span class="calc-stat-label">Position Value</span>
                        <span class="calc-stat-value">$${result.positionValue}</span>
                    </div>
                    <div class="calc-stat">
                        <span class="calc-stat-label">Leverage</span>
                        <span class="calc-stat-value">${result.leverage}x</span>
                    </div>
                    <div class="calc-stat">
                        <span class="calc-stat-label">Risk Amount</span>
                        <span class="calc-stat-value" style="color:#f87171">$${result.riskAmount}</span>
                    </div>
                    <div class="calc-stat">
                        <span class="calc-stat-label">Stop Distance</span>
                        <span class="calc-stat-value">${result.stopPercent}%</span>
                    </div>
                    <div class="calc-stat">
                        <span class="calc-stat-label">Stop Diff</span>
                        <span class="calc-stat-value">$${result.priceDiff}</span>
                    </div>
                </div>
                <div class="calc-targets">
                    <div class="calc-tp">
                        <span class="calc-tp-label">TP1 (1.5R)</span>
                        <span class="calc-tp-price">$${result.tp1}</span>
                        <span class="calc-tp-pnl" style="color:#34d399">+$${result.rr15PnL}</span>
                    </div>
                    <div class="calc-tp">
                        <span class="calc-tp-label">TP2 (2.0R)</span>
                        <span class="calc-tp-price">$${result.tp2}</span>
                        <span class="calc-tp-pnl" style="color:#34d399">+$${result.rr20PnL}</span>
                    </div>
                    <div class="calc-tp tp-highlight">
                        <span class="calc-tp-label">TP3 (3.0R)</span>
                        <span class="calc-tp-price">$${result.tp3}</span>
                        <span class="calc-tp-pnl" style="color:#00d26a">+$${result.rr30PnL}</span>
                    </div>
                </div>
                <button class="copy-setup-btn" id="copySetupBtn" title="Copy trade setup to clipboard">📋 Copy Setup</button>
            </div>
        `;

        // Wire copy button
        document.getElementById('copySetupBtn').addEventListener('click', () => {
            copyTradeSetup();
        });
    });
}

function copyTradeSetup() {
    if (!lastCalcResult) return;
    const text = SE.formatTradeSetup(lastCalcResult);
    navigator.clipboard.writeText(text).then(() => {
        const btn = document.getElementById('copySetupBtn');
        btn.textContent = '✅ Copied!';
        btn.classList.add('copied');
        setTimeout(() => {
            btn.textContent = '📋 Copy Setup';
            btn.classList.remove('copied');
        }, 2000);
    }).catch(() => {
        // Fallback for extensions
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        const btn = document.getElementById('copySetupBtn');
        btn.textContent = '✅ Copied!';
        setTimeout(() => { btn.textContent = '📋 Copy Setup'; }, 2000);
    });
}

// ---------- Scalp Hours ----------
function initScalpHours() {
    const hours = SE.getBestScalpHours();
    const el = document.getElementById('scalpHours');
    el.innerHTML = hours.map(h => {
        const stars = '★'.repeat(h.rating) + '☆'.repeat(5 - h.rating);
        const starColor = h.rating >= 4 ? '#34d399' : h.rating >= 3 ? '#fbbf24' : h.rating >= 2 ? '#fb923c' : '#f87171';
        return `
            <div class="scalp-hour-item">
                <div class="scalp-hour-time">${h.label}</div>
                <div class="scalp-hour-stars" style="color:${starColor}">${stars}</div>
                <div class="scalp-hour-desc">${h.desc}</div>
            </div>
        `;
    }).join('');
}

// ==========================================
// EXISTING FEATURES
// ==========================================

// ---------- Fetch All Market Data ----------
async function fetchAllMarketData() {
    const data = await MD.fetchAllCoins();
    if (data) {
        renderMarketOverview(data);
        renderMovers(data);
        renderTopCoins(data);
        updateBTCETHStrength(data);
        updateFooter();
    }
}

// ---------- Market Overview ----------
function renderMarketOverview(data) {
    document.getElementById('coinsUp').textContent = data.coinsUp;
    document.getElementById('coinsDown').textContent = data.coinsDown;
    document.getElementById('btcDominance').textContent = data.btcDominance + '%';

    document.getElementById('fgScore').textContent = data.fearGreed.score;
    document.getElementById('fgLabel').textContent = data.fearGreed.label;
    document.getElementById('fgEmoji').textContent = data.fearGreed.emoji;
    document.getElementById('fgScore').style.color = data.fearGreed.color;

    // Market Breadth
    const breadth = FS.getMarketBreadth();
    if (breadth) {
        document.getElementById('breadthValue').textContent = breadth.upPct + '%';
        document.getElementById('breadthValue').style.color = breadth.color;
        document.getElementById('breadthLabel').textContent = breadth.sentiment;
    }
}

// ---------- Market Movers ----------
function renderMovers(data) {
    const gainersList = document.getElementById('gainersList');
    gainersList.innerHTML = data.gainers.map(c => `
        <div class="mover-item">
            <span class="mover-rank">${c.icon}</span>
            <span class="mover-name">${c.short}</span>
            <span class="mover-change gainer">${MD.formatChange(c.change)}</span>
        </div>
    `).join('');

    const losersList = document.getElementById('losersList');
    losersList.innerHTML = data.losers.map(c => `
        <div class="mover-item">
            <span class="mover-rank">${c.icon}</span>
            <span class="mover-name">${c.short}</span>
            <span class="mover-change loser">${MD.formatChange(c.change)}</span>
        </div>
    `).join('');
}

// ---------- Top Coins ----------
function renderTopCoins(data) {
    const list = document.getElementById('coinsList');
    list.innerHTML = data.coins.map((c, i) => {
        const changeClass = c.change >= 0 ? 'positive' : 'negative';
        const changeIcon = c.change >= 0 ? '▲' : '▼';
        const volBarWidth = Math.min(100, (c.volume / data.totalVolume) * 100 * data.coins.length);
        const flashClass = c.priceDirection === 'up' ? 'flash-green' : c.priceDirection === 'down' ? 'flash-red' : '';
        return `
            <div class="coin-row ${flashClass}">
                <div class="coin-rank">#${c.rank}</div>
                <div class="coin-icon-badge">${c.icon}</div>
                <div class="coin-info">
                    <div class="coin-row-name">${c.short}</div>
                    <div class="coin-row-fullname">${c.name}</div>
                </div>
                <div class="coin-data">
                    <div class="coin-row-price">${MD.formatPrice(c.price, c.short)}</div>
                    <div class="coin-row-change ${changeClass}">${changeIcon} ${MD.formatChange(c.change)}</div>
                </div>
                <div class="coin-vol-mini">
                    <div class="coin-vol-bar-track">
                        <div class="coin-vol-bar-fill" style="width:${volBarWidth}%"></div>
                    </div>
                    <span class="coin-vol-label">${MD.formatVolume(c.volume)}</span>
                </div>
            </div>
        `;
    }).join('');
}

// ---------- BTC & ETH Strength ----------
function updateBTCETHStrength(data) {
    const btc = data.coins.find(c => c.short === 'BTC');
    const eth = data.coins.find(c => c.short === 'ETH');

    if (btc) {
        updateCoinStrength('btc', {
            lastPrice: String(btc.price),
            priceChangePercent: String(btc.change)
        });
    }
    if (eth) {
        updateCoinStrength('eth', {
            lastPrice: String(eth.price),
            priceChangePercent: String(eth.change)
        });
    }
}

function updateCoinStrength(coin, data) {
    const price = parseFloat(data.lastPrice);
    const change = parseFloat(data.priceChangePercent);
    const strength = VE.getMarketStrength(change);

    document.getElementById(`${coin}Price`).textContent = '$' + price.toLocaleString(undefined, { maximumFractionDigits: coin === 'btc' ? 0 : 2 });

    const changeEl = document.getElementById(`${coin}Change`);
    changeEl.textContent = (change >= 0 ? '+' : '') + change.toFixed(2) + '%';
    changeEl.className = 'coin-change ' + (change >= 0 ? 'positive' : 'negative');

    const fill = document.getElementById(`${coin}MeterFill`);
    fill.style.width = strength.score + '%';
    fill.style.background = strength.color;

    document.getElementById(`${coin}MeterLabel`).textContent = strength.label;
    document.getElementById(`${coin}MeterLabel`).style.color = strength.color;
}

// ---------- Heatmap ----------
function initHeatmap() {
    const data = VE.getHourlyVolatilityPKT();
    const now = new Date();
    const currentPKTHour = (now.getUTCHours() + VE.PKT_OFFSET) % 24;

    const grid = document.getElementById('heatmapGrid');
    grid.innerHTML = data.map(d => `
        <div class="heatmap-cell ${d.level} ${d.hour === currentPKTHour ? 'current-hour' : ''}" title="${d.label} PKT — Volatility: ${d.volatility}/100">
            <span class="cell-hour">${d.label}</span>
            <span class="cell-vol">${d.volatility}</span>
        </div>
    `).join('');
}

// ---------- Daily Chart ----------
function initDailyChart() {
    const days = VE.getDailyVolatility();
    const today = new Date().getDay();

    const chart = document.getElementById('dailyChart');
    chart.innerHTML = days.map((d, i) => {
        const color = getVolColor(d.volatility);
        return `
            <div class="day-row ${i === today ? 'today' : ''}" title="${d.tips || ''}">
                <span class="day-label">${d.short}</span>
                <div class="day-bar-track">
                    <div class="day-bar-fill" style="width:${d.volatility}%; background:${color}" data-desc="${d.label}">
                        ${d.volatility}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ---------- Weekly List ----------
function initWeeklyList() {
    const weeks = VE.getWeeklyPatterns();
    const currentWeek = VE.getCurrentWeekPattern();

    const list = document.getElementById('weeklyList');
    list.innerHTML = weeks.map(w => {
        const isCurrent = w.week === currentWeek.week;
        const color = getVolColor(w.volatility);
        return `
            <div class="week-item ${isCurrent ? 'current-week' : ''}">
                <div class="week-vol-badge" style="background:${color}20; color:${color}">
                    ${w.volatility}
                </div>
                <div class="week-info">
                    <div class="week-name">${w.week}${isCurrent ? ' ← NOW' : ''}</div>
                    <div class="week-desc">${w.description}</div>
                    ${w.keyEvents ? `<div class="week-events">📌 ${w.keyEvents}</div>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// ---------- Today Outlook ----------
function initTodayOutlook() {
    const today = VE.getTodayPattern();
    const color = getVolColor(today.volatility);

    document.getElementById('todayOutlook').innerHTML = `
        <div class="today-vol-circle" style="background:${color}20; color:${color}; border: 2px solid ${color}40">
            ${today.volatility}
        </div>
        <div class="today-info">
            <div class="today-day">${today.day}</div>
            <div class="today-label" style="color:${color}">${today.label} Volatility</div>
            <div class="today-desc">${today.description}</div>
            ${today.tips ? `<div class="today-tips">💡 ${today.tips}</div>` : ''}
        </div>
    `;
}

// ---------- Today's Events ----------
function initTodayEvents() {
    const todayEvents = EC.getTodayEvents();
    const card = document.getElementById('todayEventsCard');
    const list = document.getElementById('todayEventsList');

    if (todayEvents.length === 0) {
        card.style.display = 'none';
        return;
    }

    card.style.display = 'block';
    list.innerHTML = todayEvents.map(e => `
        <div class="today-event-item ${e.impact === 'high' ? 'high-impact' : 'medium-impact'}">
            <span class="today-event-icon">${EC.getCategoryIcon(e.category)}</span>
            <span class="today-event-name">${e.name}</span>
            <span class="today-event-time">${e.timePKT}</span>
        </div>
    `).join('');
}

// ---------- Economic Calendar ----------
function initCalendar() {
    renderEvents();
    document.getElementById('calendarFilter').addEventListener('click', (e) => {
        if (!e.target.classList.contains('filter-btn')) return;
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        activeFilter = e.target.dataset.filter;
        renderEvents();
    });
}

function renderEvents() {
    const events = EC.getUpcomingEvents(30);
    const filtered = activeFilter === 'all' ? events : events.filter(e => e.category === activeFilter);

    const list = document.getElementById('eventsList');
    if (filtered.length === 0) {
        list.innerHTML = '<div style="text-align:center;color:var(--text-muted);padding:20px;font-size:11px;">No upcoming events in this category.</div>';
        return;
    }

    list.innerHTML = filtered.slice(0, 20).map(e => {
        const countdownClass = e.daysUntil <= 0 ? 'today' : e.daysUntil <= 3 ? 'soon' : 'later';
        const impactClass = e.impact === 'high' ? 'high-impact' : 'medium-impact';
        const isToday = e.daysUntil <= 0;

        return `
            <div class="event-item ${impactClass} ${isToday ? 'today-event' : ''}">
                <span class="event-countdown ${countdownClass}">${e.countdown}</span>
                <span class="event-icon">${EC.getCategoryIcon(e.category)}</span>
                <div class="event-info">
                    <div class="event-name">${e.name}</div>
                    <div class="event-desc">${e.description}</div>
                </div>
                <div class="event-time-block">
                    <div class="event-date">${e.datePKT}</div>
                    <div class="event-time">${e.timePKT}</div>
                </div>
            </div>
        `;
    }).join('');
}

// ---------- Tabs ----------
function initTabs() {
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById('tab' + capitalize(tab.dataset.tab)).classList.add('active');
        });
    });
}

// ---------- Footer ----------
function updateFooter() {
    const time = MD.getLastFetchTime();
    const dot = document.getElementById('statusDot');
    const text = document.getElementById('lastUpdated');

    if (MD.getFetchError()) {
        dot.className = 'status-dot error';
        text.textContent = 'Error — retrying...';
    } else {
        dot.className = 'status-dot live';
        text.textContent = `Last updated: ${time}`;
    }
}

// ---------- Helpers ----------
function getVolColor(vol) {
    if (vol >= 80) return '#f87171';
    if (vol >= 65) return '#fb923c';
    if (vol >= 45) return '#fbbf24';
    if (vol >= 30) return '#34d399';
    return '#86efac';
}

function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}

// ==========================================
// FUTURES SCANNER DASHBOARD
// ==========================================

function initScannerControls() {
    const filterContainer = document.getElementById('sectorFilter');
    filterContainer.innerHTML = FS.SECTORS.map(s => 
        `<button class="sector-btn ${s.id === 'all' ? 'active' : ''}" data-sector="${s.id}">
            ${s.icon} ${s.label}
        </button>`
    ).join('');

    filterContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.sector-btn');
        if (!btn) return;
        
        document.querySelectorAll('.sector-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeSector = btn.dataset.sector;
        
        const data = FS.getCachedData();
        if (data) renderScannerTable(data.coins);
    });

    document.querySelector('.sort-controls').addEventListener('click', (e) => {
        if (!e.target.classList.contains('sort-btn')) return;
        
        document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        activeSort = e.target.dataset.sort;
        
        const data = FS.getCachedData();
        if (data) renderScannerTable(data.coins);
    });
}

async function fetchScannerData() {
    try {
        const data = await FS.scanAll();
        if (data) {
            renderScannerAlerts(data.opportunities);
            renderScannerTable(data.coins);
        }
    } catch (err) {
        console.warn('Scanner fetch failed:', err);
    }
}

function renderScannerAlerts(opportunities) {
    const container = document.getElementById('oppAlerts');
    if (!opportunities || opportunities.length === 0) {
        container.innerHTML = '<div style="padding:10px;text-align:center;color:var(--text-muted);font-size:11px;">No major opportunities detected right now.</div>';
        return;
    }

    container.innerHTML = opportunities.map(opp => {
        const reasons = opp.opportunity.reasons.slice(0, 2).map(r => `<div>• ${r}</div>`).join('');
        return `
            <div class="opp-card">
                <div class="opp-header">
                    <div class="opp-coin">
                        <span class="opp-icon">${opp.icon}</span>
                        <span class="opp-name">${opp.short}</span>
                    </div>
                    <div class="opp-score" style="color:${opp.opportunity.color}">
                        ${opp.opportunity.score} <span class="opp-score-suffix">/100</span>
                    </div>
                </div>
                <div class="opp-reasons">
                    ${reasons}
                </div>
            </div>
        `;
    }).join('');
}

function renderScannerTable(allCoins) {
    const list = document.getElementById('scannerTable');
    const countEl = document.getElementById('scannerCount');
    
    let coins = FS.filterBySector(allCoins, activeSector);
    coins = FS.sortCoins(coins, activeSort, false);
    
    countEl.textContent = `${coins.length} pairs`;

    if (coins.length === 0) {
        list.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:12px;">No pairs found in this sector.</div>';
        return;
    }

    list.innerHTML = coins.map(c => {
        const changeClass = c.change15m >= 0 ? 'positive' : 'negative';
        const changeIcon = c.change15m >= 0 ? '▲' : '▼';
        const fundColor = (typeof FD !== 'undefined' && FD.getFundingAssessment) ? 
                          FD.getFundingAssessment(c.fundingRate).color : '#94a3b8';
        const sectorColor = FS.SECTOR_COLORS[c.sector] || '#64748b';
        
        let preMoveHtml = '';
        if (c.isPreMove) {
            preMoveHtml = `<div class="pre-move-badge" title="Pre-Move Alert: Lagging BTC">📡</div>`;
        }
        
        return `
            <div class="scan-row ${c.isPreMove ? 'pre-move-row' : ''}">
                <div class="scan-cell-main">
                    <div class="scan-coin">
                        <span class="scan-icon">${c.icon}</span>
                        <span class="scan-symbol">${c.short}</span>
                        ${preMoveHtml}
                    </div>
                    <div class="scan-sector" style="color:${sectorColor}; border-color:${sectorColor}40; background:${sectorColor}15">
                        ${c.sector}
                    </div>
                </div>
                <div class="scan-cell-price">
                    <div class="scan-px">${FS.formatPx(c.price)}</div>
                    <div class="scan-chg ${changeClass}">${changeIcon} ${c.change15m.toFixed(2)}%</div>
                </div>
                <div class="scan-cell-funding">
                    <div class="scan-fund-val" style="color:${fundColor}">${c.fundingRate}%</div>
                    <div class="scan-vol">Vol: ${FS.formatVol(c.volume)}</div>
                </div>
                <div class="scan-cell-corr" title="${c.correlation.label}">
                    <div class="corr-badge" style="color:${c.correlation.color}; background:${c.correlation.color}15; border-color:${c.correlation.color}40">
                        ${c.correlation.icon} ${c.correlation.diff > 0 ? '+' : ''}${c.correlation.diff}%
                    </div>
                    <div class="scan-score-badge" style="color:${c.opportunity.color}; border-color:${c.opportunity.color}">
                        ${c.opportunity.score}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}
