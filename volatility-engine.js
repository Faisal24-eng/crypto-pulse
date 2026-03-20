// ================================================
// CRYPTO MARKET PULSE - VOLATILITY ENGINE v2.0
// Historical volatility patterns, sessions & strength
// All times in Pakistan Standard Time (UTC+5)
// ================================================

const PKT_OFFSET = 5;

/**
 * Average BTC hourly volatility index (0-100 scale), indexed by UTC hour
 * Based on aggregated Kaiko/Skew/CoinMetrics historical data
 */
const HOURLY_VOLATILITY_UTC = [
    42, 38, 35, 32, 30, 28,  // 00-05 UTC — Asia winding down
    35, 45, 55, 62, 65, 60,  // 06-11 UTC — Europe opening
    70, 78, 88, 92, 85, 75,  // 12-17 UTC — US overlap (peak)
    65, 58, 52, 48, 45, 43   // 18-23 UTC — US session, cooldown
];

const DAILY_VOLATILITY = [
    { day: 'Sunday', short: 'Sun', volatility: 35, label: 'Low', description: 'Weekend — thin liquidity, flash wicks possible', tips: 'Avoid large entries; spreads widen' },
    { day: 'Monday', short: 'Mon', volatility: 72, label: 'High', description: 'Week opens — institutional flow returns', tips: 'Watch for gap fills, strong directional moves' },
    { day: 'Tuesday', short: 'Tue', volatility: 80, label: 'Very High', description: 'Peak — CPI/PPI releases, heavy US volume', tips: 'Best day for breakout trades' },
    { day: 'Wednesday', short: 'Wed', volatility: 78, label: 'Very High', description: 'FOMC days, mid-week momentum', tips: 'Pre-FOMC chop, post-FOMC explosion' },
    { day: 'Thursday', short: 'Thu', volatility: 68, label: 'High', description: 'NFP eve, jobless claims, continuations', tips: 'Trend continuation or reversal setups' },
    { day: 'Friday', short: 'Fri', volatility: 55, label: 'Medium', description: 'Position squaring, NFP, lower PM vol', tips: 'NFP morning volatile, afternoon quiet' },
    { day: 'Saturday', short: 'Sat', volatility: 30, label: 'Low', description: 'Weekend — low volume, algo noise', tips: 'Minimal trading; accumulation zone' }
];

const WEEKLY_PATTERNS = [
    { week: 'Week 1 (1st–7th)', volatility: 75, description: 'NFP Friday, ISM data — strong directional moves', keyEvents: 'NFP, ISM Manufacturing/Services' },
    { week: 'Week 2 (8th–14th)', volatility: 85, description: 'CPI release week — highest crypto volatility', keyEvents: 'CPI, PPI, Core Inflation' },
    { week: 'Week 3 (15th–21st)', volatility: 65, description: 'Options expiry, FOMC meetings (every 6 weeks)', keyEvents: 'FOMC, Options Expiry, Retail Sales' },
    { week: 'Week 4 (22nd–31st)', volatility: 55, description: 'Month-end rebalancing, lower vol into close', keyEvents: 'GDP, PCE, Month-End Flows' }
];

const SESSIONS = [
    { name: 'Sydney', icon: '🇦🇺', openPKT: 2, closePKT: 9, volatility: 'Low', volScore: 25, desc: 'Thin liquidity, AUD pairs' },
    { name: 'Tokyo', icon: '🇯🇵', openPKT: 4, closePKT: 13, volatility: 'Medium', volScore: 45, desc: 'JPY flows, Asian altcoin action' },
    { name: 'London', icon: '🇬🇧', openPKT: 13, closePKT: 22, volatility: 'High', volScore: 72, desc: 'EUR/GBP, institutional volume surge' },
    { name: 'New York', icon: '🇺🇸', openPKT: 18, closePKT: 3, volatility: 'Very High', volScore: 90, desc: 'Peak volume, macro data, US equities correlation' }
];

// Time-based market insights
const TIME_INSIGHTS = [
    { hourPKT: 0, insight: '🌙 Late night — NY winding down, low volume period ahead' },
    { hourPKT: 4, insight: '🌅 Early morning — Tokyo session opening, Asian altcoins active' },
    { hourPKT: 9, insight: '☀️ Morning — Sydney closing, pre-London quiet period' },
    { hourPKT: 13, insight: '🔥 Afternoon — London opening! Volatility picking up' },
    { hourPKT: 17, insight: '🚀 Peak hours — US pre-market + London overlap. Maximum volatility!' },
    { hourPKT: 18, insight: '⚡ US Open — Wall Street enters. Highest volume of the day' },
    { hourPKT: 20, insight: '📊 US session — Data releases, earnings, heavy institutional flow' },
    { hourPKT: 22, insight: '🌆 Evening — London closing, US carries momentum' }
];

function getHourlyVolatilityPKT() {
    const result = [];
    for (let pktHour = 0; pktHour < 24; pktHour++) {
        const utcHour = ((pktHour - PKT_OFFSET) + 24) % 24;
        const vol = HOURLY_VOLATILITY_UTC[utcHour];
        let level;
        if (vol >= 80) level = 'extreme';
        else if (vol >= 65) level = 'high';
        else if (vol >= 45) level = 'medium';
        else if (vol >= 30) level = 'low';
        else level = 'very-low';

        const ampm = pktHour === 0 ? '12AM' : pktHour < 12 ? `${pktHour}AM` : pktHour === 12 ? '12PM' : `${pktHour - 12}PM`;
        result.push({ hour: pktHour, label: ampm, volatility: vol, level });
    }
    return result;
}

function getDailyVolatility() { return DAILY_VOLATILITY; }
function getWeeklyPatterns() { return WEEKLY_PATTERNS; }

function getActiveSessions() {
    const now = new Date();
    const pktHour = (now.getUTCHours() + PKT_OFFSET) % 24;
    return SESSIONS.map(s => {
        let isActive;
        if (s.closePKT > s.openPKT) isActive = pktHour >= s.openPKT && pktHour < s.closePKT;
        else isActive = pktHour >= s.openPKT || pktHour < s.closePKT;
        return { ...s, isActive };
    });
}

function getCurrentPKTTime() {
    const now = new Date();
    const h = (now.getUTCHours() + PKT_OFFSET) % 24;
    const m = now.getUTCMinutes();
    const s = now.getUTCSeconds();
    const ampm = h >= 12 ? 'PM' : 'AM';
    return `${h % 12 || 12}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} ${ampm}`;
}

function getCurrentPKTDate() {
    const now = new Date();
    const pktMs = now.getTime() + (PKT_OFFSET * 3600000);
    const pkt = new Date(pktMs);
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${days[pkt.getUTCDay()]}, ${months[pkt.getUTCMonth()]} ${pkt.getUTCDate()}, ${pkt.getUTCFullYear()}`;
}

function getCurrentVolatility() {
    return HOURLY_VOLATILITY_UTC[new Date().getUTCHours()];
}

function getMarketStrength(change24h) {
    const clamped = Math.max(-10, Math.min(10, change24h));
    const score = Math.round(((clamped + 10) / 20) * 100);
    let label, color;
    if (score >= 80) { label = 'Extreme Greed'; color = '#00d26a'; }
    else if (score >= 60) { label = 'Greed'; color = '#7dd87d'; }
    else if (score >= 45) { label = 'Neutral'; color = '#d29922'; }
    else if (score >= 25) { label = 'Fear'; color = '#f0833a'; }
    else { label = 'Extreme Fear'; color = '#ff4757'; }
    return { score, label, color };
}

function getTodayPattern() {
    return DAILY_VOLATILITY[new Date().getDay()];
}

function getCurrentWeekPattern() {
    const day = new Date().getDate();
    if (day <= 7) return WEEKLY_PATTERNS[0];
    if (day <= 14) return WEEKLY_PATTERNS[1];
    if (day <= 21) return WEEKLY_PATTERNS[2];
    return WEEKLY_PATTERNS[3];
}

function getCurrentInsight() {
    const now = new Date();
    const pktHour = (now.getUTCHours() + PKT_OFFSET) % 24;
    // Find the closest insight at or before current hour
    let best = TIME_INSIGHTS[0];
    for (const ins of TIME_INSIGHTS) {
        if (ins.hourPKT <= pktHour) best = ins;
    }
    return best.insight;
}

window.VolatilityEngine = {
    getHourlyVolatilityPKT, getDailyVolatility, getWeeklyPatterns,
    getActiveSessions, getCurrentPKTTime, getCurrentPKTDate,
    getCurrentVolatility, getMarketStrength, getTodayPattern,
    getCurrentWeekPattern, getCurrentInsight, PKT_OFFSET
};
