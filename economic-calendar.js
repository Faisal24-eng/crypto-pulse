// ================================================
// CRYPTO MARKET PULSE - US ECONOMIC CALENDAR v2.0
// Major US economic events + crypto events
// All times converted to PKT (UTC+5)
// ================================================
(function () {

    const PKT_OFFSET = 5;

    const ECONOMIC_EVENTS = [
        // ===== MARCH 2026 (from today onwards) =====
        { name: 'CPI Report', date: '2026-03-11', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Consumer Price Index — key inflation gauge' },
        { name: 'PPI Report', date: '2026-03-12', timeET: '08:30', impact: 'medium', category: 'inflation', description: 'Producer Price Index — wholesale inflation' },
        { name: 'Michigan Sentiment', date: '2026-03-13', timeET: '10:00', impact: 'medium', category: 'consumer', description: 'University of Michigan Consumer Sentiment (Preliminary)' },
        { name: 'Retail Sales', date: '2026-03-17', timeET: '08:30', impact: 'medium', category: 'consumer', description: 'Monthly retail sales — consumer spending health' },
        { name: 'Industrial Production', date: '2026-03-17', timeET: '09:15', impact: 'medium', category: 'economy', description: 'Factory output and capacity utilization' },
        { name: 'Housing Starts', date: '2026-03-18', timeET: '08:30', impact: 'medium', category: 'housing', description: 'New residential construction & building permits' },
        { name: 'FOMC Decision', date: '2026-03-18', timeET: '14:00', impact: 'high', category: 'fed', description: 'Fed rate decision + dot plot + press conference' },
        { name: 'Jobless Claims', date: '2026-03-19', timeET: '08:30', impact: 'medium', category: 'employment', description: 'Weekly initial unemployment claims' },
        { name: 'Existing Home Sales', date: '2026-03-20', timeET: '10:00', impact: 'medium', category: 'housing', description: 'Existing home sales — housing demand indicator' },
        { name: 'Durable Goods', date: '2026-03-25', timeET: '08:30', impact: 'medium', category: 'economy', description: 'Durable goods orders — manufacturing demand' },
        { name: 'GDP (Q4 Final)', date: '2026-03-26', timeET: '08:30', impact: 'high', category: 'economy', description: 'Final Q4 GDP revision — economic growth' },
        { name: 'PCE Price Index', date: '2026-03-27', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Fed\'s preferred inflation measure — Personal Consumption Expenditures' },
        { name: 'Consumer Confidence', date: '2026-03-31', timeET: '10:00', impact: 'medium', category: 'consumer', description: 'Conference Board Consumer Confidence Index' },

        // ===== APRIL 2026 =====
        { name: 'ISM Manufacturing', date: '2026-04-01', timeET: '10:00', impact: 'medium', category: 'economy', description: 'ISM Manufacturing PMI — factory sector health' },
        { name: 'JOLTS Job Openings', date: '2026-04-02', timeET: '10:00', impact: 'medium', category: 'employment', description: 'Job Openings and Labor Turnover Survey' },
        { name: 'NFP (Jobs Report)', date: '2026-04-03', timeET: '08:30', impact: 'high', category: 'employment', description: 'Non-Farm Payrolls — monthly jobs data' },
        { name: 'ISM Services', date: '2026-04-03', timeET: '10:00', impact: 'medium', category: 'economy', description: 'ISM Services PMI — services sector health' },
        { name: 'Trade Balance', date: '2026-04-07', timeET: '08:30', impact: 'medium', category: 'economy', description: 'International trade deficit/surplus' },
        { name: 'FOMC Minutes', date: '2026-04-08', timeET: '14:00', impact: 'high', category: 'fed', description: 'Minutes from March FOMC session' },
        { name: 'CPI Report', date: '2026-04-14', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Consumer Price Index — monthly inflation' },
        { name: 'PPI Report', date: '2026-04-15', timeET: '08:30', impact: 'medium', category: 'inflation', description: 'Producer Price Index — wholesale prices' },
        { name: 'Retail Sales', date: '2026-04-15', timeET: '08:30', impact: 'medium', category: 'consumer', description: 'Monthly retail sales' },
        { name: 'Housing Starts', date: '2026-04-16', timeET: '08:30', impact: 'medium', category: 'housing', description: 'New residential construction' },
        { name: 'Michigan Sentiment', date: '2026-04-17', timeET: '10:00', impact: 'medium', category: 'consumer', description: 'Consumer sentiment preliminary' },
        { name: 'Existing Home Sales', date: '2026-04-22', timeET: '10:00', impact: 'medium', category: 'housing', description: 'Existing home sales' },
        { name: 'Durable Goods', date: '2026-04-24', timeET: '08:30', impact: 'medium', category: 'economy', description: 'Durable goods orders' },
        { name: 'Consumer Confidence', date: '2026-04-28', timeET: '10:00', impact: 'medium', category: 'consumer', description: 'Conference Board Consumer Confidence' },
        { name: 'GDP (Q1 Advance)', date: '2026-04-29', timeET: '08:30', impact: 'high', category: 'economy', description: 'First estimate of Q1 GDP' },
        { name: 'PCE Price Index', date: '2026-04-30', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Personal Consumption Expenditures' },

        // ===== MAY 2026 =====
        { name: 'NFP (Jobs Report)', date: '2026-05-01', timeET: '08:30', impact: 'high', category: 'employment', description: 'Non-Farm Payrolls' },
        { name: 'ISM Manufacturing', date: '2026-05-01', timeET: '10:00', impact: 'medium', category: 'economy', description: 'ISM Manufacturing PMI' },
        { name: 'FOMC Decision', date: '2026-05-06', timeET: '14:00', impact: 'high', category: 'fed', description: 'Fed rate decision + press conference' },
        { name: 'Trade Balance', date: '2026-05-07', timeET: '08:30', impact: 'medium', category: 'economy', description: 'International trade balance' },
        { name: 'CPI Report', date: '2026-05-12', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Consumer Price Index' },
        { name: 'PPI Report', date: '2026-05-13', timeET: '08:30', impact: 'medium', category: 'inflation', description: 'Producer Price Index' },
        { name: 'Retail Sales', date: '2026-05-15', timeET: '08:30', impact: 'medium', category: 'consumer', description: 'Monthly retail sales' },
        { name: 'Housing Starts', date: '2026-05-19', timeET: '08:30', impact: 'medium', category: 'housing', description: 'New residential construction' },
        { name: 'PCE Price Index', date: '2026-05-29', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Personal Consumption Expenditures' },

        // ===== JUNE 2026 =====
        { name: 'NFP (Jobs Report)', date: '2026-06-05', timeET: '08:30', impact: 'high', category: 'employment', description: 'Non-Farm Payrolls' },
        { name: 'CPI Report', date: '2026-06-10', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Consumer Price Index' },
        { name: 'PPI Report', date: '2026-06-11', timeET: '08:30', impact: 'medium', category: 'inflation', description: 'Producer Price Index' },
        { name: 'FOMC Decision', date: '2026-06-17', timeET: '14:00', impact: 'high', category: 'fed', description: 'Fed rate decision + press conference' },
        { name: 'GDP (Q1 Final)', date: '2026-06-25', timeET: '08:30', impact: 'high', category: 'economy', description: 'Final Q1 GDP revision' },
        { name: 'PCE Price Index', date: '2026-06-26', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Personal Consumption Expenditures' },
        { name: 'Consumer Confidence', date: '2026-06-30', timeET: '10:00', impact: 'medium', category: 'consumer', description: 'Conference Board Consumer Confidence' },

        // ===== JULY 2026 =====
        { name: 'NFP (Jobs Report)', date: '2026-07-02', timeET: '08:30', impact: 'high', category: 'employment', description: 'Non-Farm Payrolls' },
        { name: 'FOMC Minutes', date: '2026-07-08', timeET: '14:00', impact: 'high', category: 'fed', description: 'Minutes from June session' },
        { name: 'CPI Report', date: '2026-07-14', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Consumer Price Index' },
        { name: 'FOMC Decision', date: '2026-07-29', timeET: '14:00', impact: 'high', category: 'fed', description: 'Fed rate decision' },
        { name: 'GDP (Q2 Advance)', date: '2026-07-30', timeET: '08:30', impact: 'high', category: 'economy', description: 'First Q2 GDP estimate' },
        { name: 'PCE Price Index', date: '2026-07-31', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Personal Consumption Expenditures' },

        // ===== AUGUST 2026 =====
        { name: 'NFP (Jobs Report)', date: '2026-08-07', timeET: '08:30', impact: 'high', category: 'employment', description: 'Non-Farm Payrolls' },
        { name: 'CPI Report', date: '2026-08-12', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Consumer Price Index' },
        { name: 'FOMC Minutes', date: '2026-08-19', timeET: '14:00', impact: 'high', category: 'fed', description: 'Minutes from July session' },
        { name: 'PCE Price Index', date: '2026-08-28', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Personal Consumption Expenditures' },

        // ===== SEPTEMBER 2026 =====
        { name: 'NFP (Jobs Report)', date: '2026-09-04', timeET: '08:30', impact: 'high', category: 'employment', description: 'Non-Farm Payrolls' },
        { name: 'CPI Report', date: '2026-09-11', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Consumer Price Index' },
        { name: 'FOMC Decision', date: '2026-09-16', timeET: '14:00', impact: 'high', category: 'fed', description: 'Fed rate decision' },
        { name: 'GDP (Q2 Final)', date: '2026-09-24', timeET: '08:30', impact: 'high', category: 'economy', description: 'Final Q2 GDP revision' },
        { name: 'PCE Price Index', date: '2026-09-25', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Personal Consumption Expenditures' },

        // ===== OCTOBER 2026 =====
        { name: 'NFP (Jobs Report)', date: '2026-10-02', timeET: '08:30', impact: 'high', category: 'employment', description: 'Non-Farm Payrolls' },
        { name: 'FOMC Minutes', date: '2026-10-07', timeET: '14:00', impact: 'high', category: 'fed', description: 'Minutes from September session' },
        { name: 'CPI Report', date: '2026-10-13', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Consumer Price Index' },
        { name: 'GDP (Q3 Advance)', date: '2026-10-29', timeET: '08:30', impact: 'high', category: 'economy', description: 'First Q3 GDP estimate' },
        { name: 'PCE Price Index', date: '2026-10-30', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Personal Consumption Expenditures' },

        // ===== NOVEMBER 2026 =====
        { name: 'FOMC Decision', date: '2026-11-04', timeET: '14:00', impact: 'high', category: 'fed', description: 'Fed rate decision' },
        { name: 'NFP (Jobs Report)', date: '2026-11-06', timeET: '08:30', impact: 'high', category: 'employment', description: 'Non-Farm Payrolls' },
        { name: 'CPI Report', date: '2026-11-12', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Consumer Price Index' },
        { name: 'PCE Price Index', date: '2026-11-25', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Personal Consumption Expenditures' },

        // ===== DECEMBER 2026 =====
        { name: 'NFP (Jobs Report)', date: '2026-12-04', timeET: '08:30', impact: 'high', category: 'employment', description: 'Non-Farm Payrolls' },
        { name: 'CPI Report', date: '2026-12-10', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Consumer Price Index' },
        { name: 'FOMC Decision', date: '2026-12-16', timeET: '14:00', impact: 'high', category: 'fed', description: 'Last Fed decision of 2026' },
        { name: 'GDP (Q3 Final)', date: '2026-12-23', timeET: '08:30', impact: 'high', category: 'economy', description: 'Final Q3 GDP revision' },
        { name: 'PCE Price Index', date: '2026-12-23', timeET: '08:30', impact: 'high', category: 'inflation', description: 'Personal Consumption Expenditures' }
    ];

    // Crypto-specific events
    const CRYPTO_EVENTS = [
        { name: 'BTC Monthly Options Expiry', date: '2026-03-28', timeET: '08:00', impact: 'high', category: 'crypto', description: 'Major BTC options expiry — high volatility expected' },
        { name: 'ETH Monthly Options Expiry', date: '2026-03-28', timeET: '08:00', impact: 'medium', category: 'crypto', description: 'ETH options expiry on Deribit' },
        { name: 'BTC Quarterly Futures Expiry', date: '2026-03-27', timeET: '08:00', impact: 'high', category: 'crypto', description: 'CME Bitcoin quarterly futures settle' },
        { name: 'BTC Monthly Options Expiry', date: '2026-04-24', timeET: '08:00', impact: 'high', category: 'crypto', description: 'Major BTC options expiry' },
        { name: 'BTC Monthly Options Expiry', date: '2026-05-29', timeET: '08:00', impact: 'high', category: 'crypto', description: 'Major BTC options expiry' },
        { name: 'BTC Quarterly Futures Expiry', date: '2026-06-26', timeET: '08:00', impact: 'high', category: 'crypto', description: 'CME Bitcoin Q2 futures settle' },
        { name: 'BTC Monthly Options Expiry', date: '2026-06-26', timeET: '08:00', impact: 'high', category: 'crypto', description: 'Major BTC options expiry' },
        { name: 'BTC Monthly Options Expiry', date: '2026-07-31', timeET: '08:00', impact: 'high', category: 'crypto', description: 'Major BTC options expiry' },
        { name: 'BTC Monthly Options Expiry', date: '2026-08-28', timeET: '08:00', impact: 'high', category: 'crypto', description: 'Major BTC options expiry' },
        { name: 'BTC Quarterly Futures Expiry', date: '2026-09-25', timeET: '08:00', impact: 'high', category: 'crypto', description: 'CME Bitcoin Q3 futures settle' },
        { name: 'BTC Monthly Options Expiry', date: '2026-09-25', timeET: '08:00', impact: 'high', category: 'crypto', description: 'Major BTC options expiry' },
        { name: 'BTC Monthly Options Expiry', date: '2026-10-30', timeET: '08:00', impact: 'high', category: 'crypto', description: 'Major BTC options expiry' },
        { name: 'BTC Monthly Options Expiry', date: '2026-11-27', timeET: '08:00', impact: 'high', category: 'crypto', description: 'Major BTC options expiry' },
        { name: 'BTC Quarterly Futures Expiry', date: '2026-12-25', timeET: '08:00', impact: 'high', category: 'crypto', description: 'CME Bitcoin Q4 futures settle — year-end' },
        { name: 'BTC Monthly Options Expiry', date: '2026-12-25', timeET: '08:00', impact: 'high', category: 'crypto', description: 'Major BTC options expiry — year-end' }
    ];

    function getAllEvents() {
        return [...ECONOMIC_EVENTS, ...CRYPTO_EVENTS].sort((a, b) => a.date.localeCompare(b.date));
    }

    function etTimeToPKT(timeET, dateStr) {
        const [hours, minutes] = timeET.split(':').map(Number);
        const month = new Date(dateStr + 'T00:00:00').getMonth();
        const isDST = month >= 2 && month <= 10;
        const offset = isDST ? 9 : 10;
        let pktHours = hours + offset;
        let dayShift = 0;
        if (pktHours >= 24) { pktHours -= 24; dayShift = 1; }
        const ampm = pktHours >= 12 ? 'PM' : 'AM';
        const h12 = pktHours % 12 || 12;
        return { time: `${h12}:${String(minutes).padStart(2, '0')} ${ampm} PKT`, pktHours, dayShift };
    }

    function getEventDatePKT(event) {
        const pktTime = etTimeToPKT(event.timeET, event.date);
        const d = new Date(event.date + 'T00:00:00');
        if (pktTime.dayShift) d.setDate(d.getDate() + 1);
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${days[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
    }

    function getUpcomingEvents(count = 20) {
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        return getAllEvents().filter(e => e.date >= todayStr).slice(0, count).map(event => {
            const pktTime = etTimeToPKT(event.timeET, event.date);
            const datePKT = getEventDatePKT(event);
            const eventDate = new Date(event.date + 'T' + event.timeET + ':00');
            const diffMs = eventDate.getTime() - now.getTime();
            const daysUntil = Math.ceil(diffMs / 86400000);
            let countdown;
            if (daysUntil <= 0) countdown = 'TODAY';
            else if (daysUntil === 1) countdown = 'TMRW';
            else if (daysUntil <= 7) countdown = `${daysUntil}d`;
            else countdown = `${Math.ceil(daysUntil / 7)}w`;
            return { ...event, timePKT: pktTime.time, datePKT, daysUntil, countdown };
        });
    }

    function getTodayEvents() {
        const todayStr = new Date().toISOString().split('T')[0];
        return getAllEvents().filter(e => e.date === todayStr).map(event => {
            const pktTime = etTimeToPKT(event.timeET, event.date);
            return { ...event, timePKT: pktTime.time };
        });
    }

    function getEventsByCategory(category) {
        return getUpcomingEvents(50).filter(e => e.category === category);
    }

    function getCategoryIcon(cat) {
        return {
            inflation: '📊', employment: '👷', fed: '🏛️', economy: '📈',
            consumer: '🛒', housing: '🏠', crypto: '₿'
        }[cat] || '📋';
    }

    function getCategoryColor(cat) {
        return {
            inflation: '#f87171', employment: '#60a5fa', fed: '#a78bfa', economy: '#34d399',
            consumer: '#fbbf24', housing: '#fb923c', crypto: '#f59e0b'
        }[cat] || '#94a3b8';
    }

    window.EconomicCalendar = {
        getUpcomingEvents, getTodayEvents, getEventsByCategory,
        getCategoryIcon, getCategoryColor, etTimeToPKT, getEventDatePKT
    };
})();
