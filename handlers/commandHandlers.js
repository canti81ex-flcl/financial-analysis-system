// handlers/commandHandlers.js

let bot, shrimpManager, portfolioManager, tvPro, watchlistManager, activeAnalyses;
let buttonInterface;

function initialize(telegramBot, shrimpMgr, portfolioMgr, tvProIntegration, watchlistMgr, activeAnalysesMap) {
    bot = telegramBot;
    shrimpManager = shrimpMgr;
    portfolioManager = portfolioMgr;
    tvPro = tvProIntegration;
    watchlistManager = watchlistMgr;
    activeAnalyses = activeAnalysesMap;
    
    buttonInterface = require('./buttonInterface');
    
    // 모든 명령어 핸들러 설정
    setupStartCommands();
    setupPortfolioCommands();
    setupAnalysisCommands();
    setupWatchlistCommands();
    setupSystemCommands();
    setupHelpCommands();
}

function setupStartCommands() {
    bot.onText(/\/start/, async (msg) => {
        const chatId = msg.chat.id;
        const welcomeMessage = `🎉 금융 분석 시스템에 오신걸 환영합니다!\n\n` +
                              `아래 버튼을 눌러 원하는 기능을 선택하세요:`;
        
        await bot.sendMessage(chatId, welcomeMessage, buttonInterface.getMainMenuKeyboard());
    });

    bot.onText(/\/menu/, async (msg) => {
        const chatId = msg.chat.id;
        await bot.sendMessage(chatId, '📱 메인 메뉴', buttonInterface.getMainMenuKeyboard());
    });
}

function setupPortfolioCommands() {
    bot.onText(/\/portfolio_init (\d+)/, async (msg, match) => {
        const chatId = msg.chat.id;
        const capital = parseInt(match[1]);
        
        if (capital < 10000) {
            await bot.sendMessage(chatId, '⚠️ 최소 자본은 $10,000입니다.');
            return;
        }
        
        try {
            await bot.sendMessage(chatId, '⏳ 포트폴리오 분석 중...');
            
            const recommendation = portfolioManager.setInitialCapital(capital);
            
            let message = `💼 포트폴리오 초기화 완료\n\n`;
            message += `💰 초기 자본: $${capital.toLocaleString()}\n`;
            message += `📊 추천 포지션: ${recommendation.suggestedPositions.length}개\n\n`;
            
            message += `📈 주요 추천 포지션\n`;
            recommendation.suggestedPositions.slice(0, 3).forEach((pos, i) => {
                message += `${i+1}. ${pos.symbol} ${pos.contracts}계약\n`;
                message += `   진입: $${pos.entryTarget.aggressive.toFixed(2)}\n`;
                message += `   손절: $${pos.stopLoss.standard.toFixed(2)}\n`;
                message += `   익절: $${pos.takeProfit.target1.toFixed(2)}\n`;
                message += `   리스크: ${pos.riskPercentage}%\n\n`;
            });
            
            message += `⚠️ 리스크 관리\n`;
            message += `최대 손실: ${recommendation.riskMetrics.maxDrawdownLimit}\n`;
            message += `일일 VaR: ${recommendation.riskMetrics.dailyVaR}`;
            
            await bot.sendMessage(chatId, message);
            
        } catch (error) {
            await bot.sendMessage(chatId, `❌ 포트폴리오 초기화 실패: ${error.message}`);
        }
    });
}

function setupAnalysisCommands() {
    bot.onText(/\/comprehensive(?:\s+(.+))?/, async (msg, match) => {
        const chatId = msg.chat.id;
        const symbolsInput = match[1] || 'ES,NQ';
        const symbols = symbolsInput.split(',').map(s => s.trim().toUpperCase());
        
        try {
            await bot.sendMessage(chatId, `🚀 종합 분석 시작: ${symbols.join(', ')}\n⏳ 예상 소요시간: 2-3분`);
            
            for (const symbol of symbols) {
                const tasks = [
                    { type: 'financial_data_collection', data: { symbol, timeframe: '1h' } },
                    { type: 'technical_analysis', data: { symbol } },
                    { type: 'risk_analysis', data: { symbol } }
                ];
                
                await shrimpManager.createWorkflow(`analysis_${symbol}`, tasks);
            }
            
            setTimeout(async () => {
                const results = await generateAnalysisResults(symbols);
                await bot.sendMessage(chatId, results, { parse_mode: 'HTML' });
            }, 10000);
            
        } catch (error) {
            await bot.sendMessage(chatId, `❌ 종합 분석 실패: ${error.message}`);
        }
    });

    bot.onText(/\/flow (\w+)/, async (msg, match) => {
        const chatId = msg.chat.id;
        const symbol = match[1].toUpperCase();
        
        try {
            await bot.sendMessage(chatId, `📊 ${symbol} 오더플로우 분석 중...`);
            
            const orderFlow = portfolioManager.analyzeOrderFlow(symbol);
            
            let message = `📊 ${symbol} 오더플로우 분석\n\n`;
            message += `📈 매수 압력: ${orderFlow.buyPressure.strength}\n`;
            message += `   └ 비율: ${orderFlow.buyPressure.ratio}\n`;
            message += `   └ 어그레시브: ${orderFlow.buyPressure.aggressiveness}\n\n`;
            
            message += `📉 매도 압력: ${orderFlow.sellPressure.strength}\n`;
            message += `   └ 비율: ${orderFlow.sellPressure.ratio}\n`;
            message += `   └ 어그레시브: ${orderFlow.sellPressure.aggressiveness}\n\n`;
            
            message += `🧠 시장 심리: ${orderFlow.sentiment.sentiment}\n`;
            message += `🎯 신뢰도: ${orderFlow.sentiment.confidence}\n`;
            message += `💡 추천: ${orderFlow.sentiment.recommendation}\n\n`;
            
            message += `📊 거래량 분석\n`;
            message += `   └ VWAP: $${orderFlow.volumeProfile.vwap}\n`;
            message += `   └ POC: $${orderFlow.volumeProfile.poc}`;
            
            await bot.sendMessage(chatId, message);
            
        } catch (error) {
            await bot.sendMessage(chatId, `❌ 오더플로우 분석 실패: ${error.message}`);
        }
    });

    bot.onText(/\/vp (\w+)/, async (msg, match) => {
        const chatId = msg.chat.id;
        const symbol = match[1].toUpperCase();
        
        try {
            await bot.sendMessage(chatId, `📊 ${symbol} 볼륨 프로파일 분석 중...`);
            
            const volumeProfile = await tvPro.getVolumeProfile(symbol);
            
            let message = `📊 ${symbol} 볼륨 프로파일\n\n`;
            message += `🎯 POC (Point of Control)\n`;
            message += `가격: $${volumeProfile.poc.price}\n`;
            message += `비중: ${volumeProfile.poc.significance}%\n\n`;
            
            message += `📈 가치영역 (Value Area)\n`;
            message += `상단: $${volumeProfile.valueArea.high}\n`;
            message += `하단: $${volumeProfile.valueArea.low}\n`;
            message += `거래량 비중: ${volumeProfile.valueArea.volume_percentage}%`;
            
            await bot.sendMessage(chatId, message);
            
        } catch (error) {
            await bot.sendMessage(chatId, `❌ 볼륨 프로파일 분석 실패: ${error.message}`);
        }
    });
}

function setupWatchlistCommands() {
    bot.onText(/\/preset (\w+)/, async (msg, match) => {
        const chatId = msg.chat.id;
        const presetName = match[1].toLowerCase();
        
        try {
            const watchlist = watchlistManager.loadPredefinedWatchlist(presetName);
            
            let message = `📋 Preset Watchlist 로드 완료\n\n`;
            message += `이름: ${watchlist.name}\n`;
            message += `종목 수: ${watchlist.symbols.length}개\n`;
            message += `종목들: ${watchlist.symbols.join(', ')}\n\n`;
            message += `사용법:\n`;
            message += `/watchlist analyze ${watchlist.name} - 전체 분석`;
            
            await bot.sendMessage(chatId, message);
            
        } catch (error) {
            const available = Object.keys(watchlistManager.predefinedWatchlists).join(', ');
            await bot.sendMessage(chatId, `❌ 알 수 없는 preset: ${presetName}\n\n사용 가능한 preset:\n${available}`);
        }
    });

    bot.onText(/\/watchlist create (\w+) (.+)/, async (msg, match) => {
        const chatId = msg.chat.id;
        const name = match[1];
        const symbolsInput = match[2];
        const symbols = symbolsInput.split(',').map(s => s.trim().toUpperCase());
        
        try {
            const watchlist = watchlistManager.createWatchlist(name, symbols);
            
            let message = `✅ Watchlist 생성 완료\n\n`;
            message += `이름: ${name}\n`;
            message += `종목 수: ${symbols.length}개\n`;
            message += `종목들: ${symbols.join(', ')}\n\n`;
            message += `다음 명령어로 분석할 수 있습니다:\n`;
            message += `/watchlist analyze ${name}`;
            
            await bot.sendMessage(chatId, message);
            
        } catch (error) {
            await bot.sendMessage(chatId, `❌ Watchlist 생성 실패: ${error.message}`);
        }
    });

    bot.onText(/\/watchlist analyze (\w+)(?:\s+(\w+))?/, async (msg, match) => {
        const chatId = msg.chat.id;
        const watchlistName = match[1];
        const analysisType = match[2] || 'comprehensive';
        
        try {
            await bot.sendMessage(chatId, `🚀 ${watchlistName} Watchlist 분석 시작...\n분석 유형: ${analysisType}`);
            
            const analysisId = await watchlistManager.analyzeWatchlist(watchlistName, analysisType);
            
            setTimeout(async () => {
                const result = watchlistManager.getAnalysisResult(analysisId);
                if (result && result.summary) {
                    await sendWatchlistAnalysisResult(chatId, result);
                }
            }, 5000);
            
        } catch (error) {
            await bot.sendMessage(chatId, `❌ Watchlist 분석 실패: ${error.message}`);
        }
    });

    bot.onText(/\/watchlist list/, async (msg) => {
        const chatId = msg.chat.id;
        
        const watchlists = watchlistManager.getAllWatchlists();
        
        if (watchlists.length === 0) {
            await bot.sendMessage(chatId, '📋 생성된 watchlist가 없습니다.\n\n/preset futures_main 으로 시작해보세요!');
            return;
        }
        
        let message = `📋 Watchlist 목록\n\n`;
        
        watchlists.forEach((wl, index) => {
            message += `${index + 1}. ${wl.name}\n`;
            message += `   종목: ${wl.symbols.length}개 (${wl.symbols.slice(0, 3).join(', ')}${wl.symbols.length > 3 ? '...' : ''})\n`;
            message += `   생성: ${wl.created.toLocaleDateString('ko-KR')}\n`;
            message += `   분석 횟수: ${wl.analysisCount}회\n\n`;
        });
        
        await bot.sendMessage(chatId, message);
    });
}

function setupSystemCommands() {
    bot.onText(/\/status/, async (msg) => {
        const chatId = msg.chat.id;
        
        const activeTasks = Array.from(shrimpManager.tasks.values())
            .filter(task => task.status === 'running').length;
        const pendingTasks = Array.from(shrimpManager.tasks.values())
            .filter(task => task.status === 'pending').length;
        const completedToday = Array.from(shrimpManager.tasks.values())
            .filter(task => task.status === 'completed' && 
                   task.completedAt > Date.now() - 24*60*60*1000).length;
        
        const message = `💻 시스템 상태\n\n` +
                       `🔄 실행 중: ${activeTasks}개\n` +
                       `⏳ 대기 중: ${pendingTasks}개\n` +
                       `✅ 오늘 완료: ${completedToday}개\n` +
                       `📊 활성 분석: ${activeAnalyses.size}개\n` +
                       `⚡ 서버 가동시간: ${Math.floor(process.uptime() / 60)}분\n\n` +
                       `⏰ ${new Date().toLocaleString('ko-KR')}`;
        
        await bot.sendMessage(chatId, message);
    });

    bot.onText(/\/queue/, async (msg) => {
        const chatId = msg.chat.id;
        
        const tasks = Array.from(shrimpManager.tasks.values())
            .filter(task => task.status === 'pending' || task.status === 'running')
            .sort((a, b) => shrimpManager.getPriorityValue(b.priority) - shrimpManager.getPriorityValue(a.priority));
        
        if (tasks.length === 0) {
            await bot.sendMessage(chatId, '📝 현재 대기열이 비어있습니다.');
            return;
        }
        
        let message = `📝 작업 대기열 (${tasks.length}개)\n\n`;
        
        tasks.slice(0, 10).forEach((task, index) => {
            const statusEmoji = task.status === 'running' ? '🔄' : '⏳';
            const priorityEmoji = task.priority === 'urgent' ? '🔥' : 
                                task.priority === 'high' ? '⚡' : 
                                task.priority === 'medium' ? '📊' : '📋';
            
            message += `${statusEmoji} ${priorityEmoji} ${task.type}\n`;
            if (task.data.symbol) {
                message += `   └ ${task.data.symbol}\n`;
            }
        });
        
        if (tasks.length > 10) {
            message += `\n... 외 ${tasks.length - 10}개 작업`;
        }
        
        await bot.sendMessage(chatId, message);
    });
}

function setupHelpCommands() {
    bot.onText(/\/alert_setup/, async (msg) => {
        const chatId = msg.chat.id;
        
        const message = `🔔 TradingView 알림 설정 가이드\n\n` +
                       `1️⃣ 차트에서 알림 생성\n` +
                       `- 차트 우클릭 → "Add Alert"\n` +
                       `- 또는 단축키: Alt + A\n\n` +
                       
                       `2️⃣ 알림 조건 설정\n` +
                       `- 조건: Price crosses, RSI, MACD 등\n` +
                       `- 값: 원하는 가격이나 지표 값\n\n` +
                       
                       `3️⃣ 웹훅 설정\n` +
                       `- Notifications 탭 클릭\n` +
                       `- "Webhook URL" 체크\n` +
                       `- URL 입력: http://your-domain.com/webhook/tradingview\n\n` +
                       
                       `4️⃣ 메시지 형식\n` +
                       `{"symbol": "{{ticker}}", "action": "{{strategy.order.action}}", "price": {{close}}}\n\n` +
                       
                       `📝 ngrok 사용법 (로컬 테스트)\n` +
                       `ngrok http 3000\n` +
                       `생성된 HTTPS URL을 TradingView에 입력`;
        
        await bot.sendMessage(chatId, message);
    });

    bot.onText(/\/help/, async (msg) => {
        const chatId = msg.chat.id;
        const helpMessage = `📚 상세 도움말\n\n` +
                           `🔸 포트폴리오 관리\n` +
                           `/portfolio_init 100000 - 10만달러로 초기화\n\n` +
                           `🔸 분석 기능\n` +
                           `/comprehensive ES,NQ - 여러 종목 종합 분석\n` +
                           `/flow ES - ES 오더플로우 분석\n` +
                           `/vp GC - 금 선물 볼륨 프로파일\n\n` +
                           `🔸 Watchlist 기능\n` +
                           `/preset futures_main - 미리 정의된 watchlist\n` +
                           `/watchlist create [이름] [종목들] - watchlist 생성\n` +
                           `/watchlist analyze [이름] - watchlist 분석\n` +
                           `/watchlist list - 모든 watchlist 조회\n\n` +
                           `🔸 시스템 정보\n` +
                           `/status - 전체 시스템 상태\n` +
                           `/queue - 실행 중인 작업들\n` +
                           `/menu - 버튼 메뉴 표시\n\n` +
                           `⚠️ 주의: 이 시스템은 참고용이며 실제 투자 결정은 신중히 하세요.`;
        
        await bot.sendMessage(chatId, helpMessage);
    });
}

// Watchlist 분석 결과 전송
async function sendWatchlistAnalysisResult(chatId, result) {
    const summary = result.summary;
    
    let message = `📊 ${result.watchlistName} 분석 완료\n\n`;
    
    message += `📈 시장 심리\n`;
    message += `강세: ${summary.bullishCount}개 (${(summary.bullishCount/summary.totalSymbols*100).toFixed(0)}%)\n`;
    message += `약세: ${summary.bearishCount}개 (${(summary.bearishCount/summary.totalSymbols*100).toFixed(0)}%)\n`;
    message += `중립: ${summary.neutralCount}개\n\n`;
    
    message += `⚠️ 리스크 분포\n`;
    message += `고위험: ${summary.highRiskCount}개\n`;
    message += `중위험: ${summary.mediumRiskCount}개\n`;
    message += `저위험: ${summary.lowRiskCount}개\n\n`;
    
    if (summary.topPerformers.length > 0) {
        message += `🏆 상위 종목\n`;
        summary.topPerformers.slice(0, 3).forEach((perf, index) => {
            message += `${index + 1}. ${perf.symbol} (점수: ${perf.score})\n`;
        });
    }
    
    message += `\n⏰ 분석 시간: ${new Date(result.completedTime).toLocaleString('ko-KR')}`;
    
    await bot.sendMessage(chatId, message);
}

// 분석 결과 생성 (시뮬레이션)
async function generateAnalysisResults(symbols) {
    let message = `✅ 종합 분석 완료\n\n`;
    
    for (const symbol of symbols) {
        message += `📊 ${symbol}\n`;
        message += `🔍 기술적: RSI ${(Math.random() * 100).toFixed(1)}\n`;
        message += `💼 추천: ${Math.random() > 0.5 ? '매수' : '매도'}\n`;
        message += `⚠️ 리스크: ${Math.random() > 0.5 ? '중간' : '낮음'}\n\n`;
    }
    
    message += `⏰ 분석 완료: ${new Date().toLocaleString('ko-KR')}`;
    return message;
}

module.exports = {
    initialize
};