// server.js - 메인 서버 파일
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const TelegramBot = require('node-telegram-bot-api');

// 환경변수 확인
if (!process.env.TELEGRAM_BOT_TOKEN) {
    console.error('❌ TELEGRAM_BOT_TOKEN이 .env 파일에 설정되지 않았습니다.');
    process.exit(1);
}

const app = express();
const port = process.env.PORT || 3000;

// 미들웨어 설정
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 텔레그램 봇 초기화
const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: true });

// 시스템 모듈 import
const { ShrimpTaskManager } = require('./modules/ShrimpTaskManager');
const { FuturesPortfolioManager } = require('./modules/FuturesPortfolioManager');
const { TradingViewProIntegration } = require('./modules/TradingViewProIntegration');
const { TradingViewWatchlist } = require('./modules/TradingViewWatchlist');

// 핸들러 모듈 import
const webhookHandler = require('./handlers/webhookHandler');
const buttonInterface = require('./handlers/buttonInterface');
const commandHandlers = require('./handlers/commandHandlers');

// 전역 시스템 인스턴스
const shrimpManager = new ShrimpTaskManager();
const portfolioManager = new FuturesPortfolioManager();
const tvPro = new TradingViewProIntegration();
const watchlistManager = new TradingViewWatchlist(portfolioManager, shrimpManager);

// 활성 분석 추적
const activeAnalyses = new Map();

// 핸들러 초기화
webhookHandler.initialize(shrimpManager, portfolioManager, activeAnalyses, bot);
buttonInterface.initialize(bot, shrimpManager, portfolioManager, tvPro, watchlistManager);
commandHandlers.initialize(bot, shrimpManager, portfolioManager, tvPro, watchlistManager, activeAnalyses);

console.log('🚀 금융 분석 시스템 시작 중...');

// 기본 라우트
app.get('/', (req, res) => {
    res.json({
        status: 'success',
        message: '금융 분석 시스템이 정상 동작 중입니다',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// 헬스체크 라우트
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        activeTasks: shrimpManager.currentTasks,
        activeAnalyses: activeAnalyses.size
    });
});

// TradingView 웹훅
app.post('/webhook/tradingview', webhookHandler.handleWebhook);

// 오류 처리
bot.on('polling_error', (error) => {
    console.error('Telegram polling error:', error);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    process.exit(1);
});

// 서버 시작
app.listen(port, () => {
    console.log(`✅ 서버가 포트 ${port}에서 실행 중입니다`);
    console.log(`📱 텔레그램 봇이 활성화되었습니다`);
    console.log(`🔗 웹훅 URL: http://localhost:${port}/webhook/tradingview`);
    console.log(`📊 헬스체크: http://localhost:${port}/health`);
});

// 모듈 export
module.exports = {
    app,
    bot,
    shrimpManager,
    portfolioManager,
    tvPro,
    watchlistManager
};