// handlers/buttonInterface.js

let bot, shrimpManager, portfolioManager, tvPro, watchlistManager;

function initialize(telegramBot, shrimpMgr, portfolioMgr, tvProIntegration, watchlistMgr) {
    bot = telegramBot;
    shrimpManager = shrimpMgr;
    portfolioManager = portfolioMgr;
    tvPro = tvProIntegration;
    watchlistManager = watchlistMgr;
    
    setupCallbackHandlers();
}

// 메인 메뉴 버튼
function getMainMenuKeyboard() {
    return {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: '📊 빠른 분석', callback_data: 'quick_analysis' },
                    { text: '📋 Watchlist', callback_data: 'watchlist_menu' }
                ],
                [
                    { text: '💼 포트폴리오', callback_data: 'portfolio_menu' },
                    { text: '🔍 고급 분석', callback_data: 'advanced_analysis' }
                ],
                [
                    { text: '⚙️ 설정', callback_data: 'settings_menu' },
                    { text: '💻 시스템 상태', callback_data: 'system_status' }
                ]
            ]
        }
    };
}

// 콜백 쿼리 처리
function setupCallbackHandlers() {
    bot.on('callback_query', async (callbackQuery) => {
        const data = callbackQuery.data;
        const chatId = callbackQuery.message.chat.id;
        
        try {
            switch (data) {
                case 'quick_analysis':
                    await showQuickAnalysisMenu(chatId);
                    break;
                case 'watchlist_menu':
                    await showWatchlistMenu(chatId);
                    break;
                case 'portfolio_menu':
                    await showPortfolioMenu(chatId);
                    break;
                case 'advanced_analysis':
                    await showAdvancedAnalysisMenu(chatId);
                    break;
                case 'settings_menu':
                    await showSettingsMenu(chatId);
                    break;
                case 'system_status':
                    await showSystemStatus(chatId);
                    break;
                case 'back_main':
                    await bot.sendMessage(chatId, '📱 메인 메뉴', getMainMenuKeyboard());
                    break;
                default:
                    await handleSpecificCallbacks(callbackQuery);
            }
            
            await bot.answerCallbackQuery(callbackQuery.id);
            
        } catch (error) {
            console.error('콜백 처리 오류:', error);
            await bot.answerCallbackQuery(callbackQuery.id, { text: '처리 중 오류가 발생했습니다.' });
        }
    });
}

// 빠른 분석 메뉴
async function showQuickAnalysisMenu(chatId) {
    const keyboard = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: '📈 ES 분석', callback_data: 'analyze_ES' },
                    { text: '📊 NQ 분석', callback_data: 'analyze_NQ' }
                ],
                [
                    { text: '🥇 GC 분석', callback_data: 'analyze_GC' },
                    { text: '🛢️ CL 분석', callback_data: 'analyze_CL' }
                ],
                [
                    { text: '💱 EUR 분석', callback_data: 'analyze_EUR' },
                    { text: '🔙 메인 메뉴', callback_data: 'back_main' }
                ]
            ]
        }
    };
    
    await bot.sendMessage(chatId, '📊 빠른 분석\n원하는 종목을 선택하세요:', keyboard);
}

// Watchlist 메뉴
async function showWatchlistMenu(chatId) {
    const keyboard = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: '📋 선물 메인', callback_data: 'preset_futures_main' },
                    { text: '🥇 원자재', callback_data: 'preset_commodities' }
                ],
                [
                    { text: '💱 통화', callback_data: 'preset_currencies' },
                    { text: '📜 채권', callback_data: 'preset_bonds' }
                ],
                [
                    { text: '📝 내 Watchlist', callback_data: 'my_watchlists' },
                    { text: '🔙 메인 메뉴', callback_data: 'back_main' }
                ]
            ]
        }
    };
    
    await bot.sendMessage(chatId, '📋 Watchlist 관리\n원하는 옵션을 선택하세요:', keyboard);
}

// 포트폴리오 메뉴
async function showPortfolioMenu(chatId) {
    const keyboard = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: '💰 50K 초기화', callback_data: 'portfolio_50k' },
                    { text: '💰 100K 초기화', callback_data: 'portfolio_100k' }
                ],
                [
                    { text: '💰 200K 초기화', callback_data: 'portfolio_200k' },
                    { text: '💰 커스텀', callback_data: 'portfolio_custom' }
                ],
                [
                    { text: '📊 현재 상태', callback_data: 'portfolio_status' },
                    { text: '🔙 메인 메뉴', callback_data: 'back_main' }
                ]
            ]
        }
    };
    
    await bot.sendMessage(chatId, '💼 포트폴리오 관리\n원하는 옵션을 선택하세요:', keyboard);
}

// 고급 분석 메뉴
async function showAdvancedAnalysisMenu(chatId) {
    const keyboard = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: '📊 오더플로우', callback_data: 'orderflow_menu' },
                    { text: '📈 볼륨 프로파일', callback_data: 'volume_profile_menu' }
                ],
                [
                    { text: '⏰ 다중 시간대', callback_data: 'timeframe_menu' },
                    { text: '⚠️ 리스크 분석', callback_data: 'risk_menu' }
                ],
                [
                    { text: '🔙 메인 메뉴', callback_data: 'back_main' }
                ]
            ]
        }
    };
    
    await bot.sendMessage(chatId, '🔍 고급 분석\n원하는 분석을 선택하세요:', keyboard);
}

// 설정 메뉴
async function showSettingsMenu(chatId) {
    const keyboard = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: '🔗 TradingView 연동', callback_data: 'tradingview_setup' },
                    { text: '📚 사용법', callback_data: 'help_guide' }
                ],
                [
                    { text: '🔙 메인 메뉴', callback_data: 'back_main' }
                ]
            ]
        }
    };
    
    await bot.sendMessage(chatId, '⚙️ 설정\n원하는 설정을 선택하세요:', keyboard);
}

// 특정 콜백 처리
async function handleSpecificCallbacks(callbackQuery) {
    const data = callbackQuery.data;
    const chatId = callbackQuery.message.chat.id;
    
    // 빠른 분석
    if (data.startsWith('analyze_')) {
        const symbol = data.replace('analyze_', '');
        await performQuickAnalysis(chatId, symbol);
    }
    
    // 프리셋 watchlist
    else if (data.startsWith('preset_')) {
        const preset = data.replace('preset_', '');
        await loadPresetWatchlist(chatId, preset);
    }
    
    // 포트폴리오 초기화
    else if (data.startsWith('portfolio_')) {
        const amount = data.replace('portfolio_', '');
        await initializePortfolio(chatId, amount);
    }
    
    // 고급 분석 메뉴들
    else if (data.endsWith('_menu')) {
        await showAnalysisTypeMenu(chatId, data);
    }
    
    // 설정 관련
    else if (data === 'tradingview_setup') {
        await showTradingViewSetup(chatId);
    }
    else if (data === 'help_guide') {
        await showHelpGuide(chatId);
    }
    
    // 개별 분석
    else if (data.startsWith('flow_')) {
        const symbol = data.replace('flow_', '');
        await handleFlowAnalysis(chatId, symbol);
    }
    else if (data.startsWith('vp_')) {
        const symbol = data.replace('vp_', '');
        await handleVolumeProfile(chatId, symbol);
    }
    else if (data.startsWith('mtf_')) {
        const symbol = data.replace('mtf_', '');
        await handleMultiTimeframe(chatId, symbol);
    }
}

// 빠른 분석 실행
async function performQuickAnalysis(chatId, symbol) {
    await bot.sendMessage(chatId, `🔍 ${symbol} 빠른 분석 중...`);
    
    try {
        const orderFlow = portfolioManager.analyzeOrderFlow(symbol);
        
        let message = `📊 ${symbol} 빠른 분석 결과\n\n`;
        message += `매수 압력: ${orderFlow.buyPressure.strength}\n`;
        message += `매도 압력: ${orderFlow.sellPressure.strength}\n`;
        message += `시장 심리: ${orderFlow.sentiment.sentiment}\n`;
        message += `추천: ${orderFlow.sentiment.recommendation}`;
        
        const keyboard = {
            reply_markup: {
                inline_keyboard: [
                    [
                        { text: `📈 ${symbol} 볼륨 프로파일`, callback_data: `vp_${symbol}` },
                        { text: `⏰ ${symbol} 다중 시간대`, callback_data: `mtf_${symbol}` }
                    ],
                    [
                        { text: '🔍 다른 종목 분석', callback_data: 'quick_analysis' },
                        { text: '🔙 메인 메뉴', callback_data: 'back_main' }
                    ]
                ]
            }
        };
        
        await bot.sendMessage(chatId, message, keyboard);
        
    } catch (error) {
        await bot.sendMessage(chatId, `❌ ${symbol} 분석 실패: ${error.message}`);
    }
}

// 프리셋 Watchlist 로드
async function loadPresetWatchlist(chatId, preset) {
    try {
        const watchlist = watchlistManager.loadPredefinedWatchlist(preset);
        
        let message = `📋 ${preset} Watchlist 로드 완료\n\n`;
        message += `종목들: ${watchlist.symbols.join(', ')}`;
        
        const keyboard = {
            reply_markup: {
                inline_keyboard: [
                    [
                        { text: '🔍 전체 분석', callback_data: `analyze_watchlist_${preset}` },
                        { text: '📋 다른 Watchlist', callback_data: 'watchlist_menu' }
                    ],
                    [
                        { text: '🔙 메인 메뉴', callback_data: 'back_main' }
                    ]
                ]
            }
        };
        
        await bot.sendMessage(chatId, message, keyboard);
        
    } catch (error) {
        await bot.sendMessage(chatId, `❌ Watchlist 로드 실패: ${error.message}`);
    }
}

// 포트폴리오 초기화
async function initializePortfolio(chatId, amount) {
    let capital;
    
    switch (amount) {
        case '50k': capital = 50000; break;
        case '100k': capital = 100000; break;
        case '200k': capital = 200000; break;
        case 'custom':
            await bot.sendMessage(chatId, '💰 원하는 금액을 입력하세요:\n\n예: /portfolio_init 150000');
            return;
        default: return;
    }
    
    await bot.sendMessage(chatId, `💼 ${capital.toLocaleString()} 포트폴리오 초기화 중...`);
    
    try {
        const recommendation = portfolioManager.setInitialCapital(capital);
        
        let message = `✅ 포트폴리오 초기화 완료\n\n`;
        message += `💰 자본: ${capital.toLocaleString()}\n`;
        message += `📊 추천 포지션: ${recommendation.suggestedPositions.length}개`;
        
        const keyboard = {
            reply_markup: {
                inline_keyboard: [
                    [
                        { text: '📊 상세 보기', callback_data: 'portfolio_details' },
                        { text: '💼 포트폴리오 메뉴', callback_data: 'portfolio_menu' }
                    ],
                    [
                        { text: '🔙 메인 메뉴', callback_data: 'back_main' }
                    ]
                ]
            }
        };
        
        await bot.sendMessage(chatId, message, keyboard);
        
    } catch (error) {
        await bot.sendMessage(chatId, `❌ 포트폴리오 초기화 실패: ${error.message}`);
    }
}

// 고급 분석 타입 메뉴
async function showAnalysisTypeMenu(chatId, menuType) {
    const symbols = ['ES', 'NQ', 'GC', 'CL', 'EUR'];
    const analysisType = menuType.replace('_menu', '');
    
    const keyboard = {
        reply_markup: {
            inline_keyboard: [
                ...symbols.map(symbol => [{
                    text: `${symbol} ${analysisType}`, 
                    callback_data: `${analysisType}_${symbol}`
                }]),
                [{ text: '🔙 고급 분석', callback_data: 'advanced_analysis' }]
            ]
        }
    };
    
    const titles = {
        'orderflow': '📊 오더플로우 분석',
        'volume_profile': '📈 볼륨 프로파일',
        'timeframe': '⏰ 다중 시간대 분석',
        'risk': '⚠️ 리스크 분석'
    };
    
    await bot.sendMessage(chatId, `${titles[analysisType]}\n종목을 선택하세요:`, keyboard);
}

// TradingView 설정 가이드
async function showTradingViewSetup(chatId) {
    const message = `🔗 TradingView 연동 설정\n\n` +
                   `1️⃣ ngrok 실행\n` +
                   `2️⃣ TradingView에서 알림 생성\n` +
                   `3️⃣ 웹훅 URL 설정\n` +
                   `4️⃣ 메시지 형식 설정\n\n` +
                   `자세한 가이드는 /alert_setup을 입력하세요.`;
    
    const keyboard = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: '📚 상세 가이드', callback_data: 'detailed_guide' },
                    { text: '🔙 설정 메뉴', callback_data: 'settings_menu' }
                ]
            ]
        }
    };
    
    await bot.sendMessage(chatId, message, keyboard);
}

// 시스템 상태 표시
async function showSystemStatus(chatId) {
    const activeTasks = Array.from(shrimpManager.tasks.values())
        .filter(task => task.status === 'running').length;
    const pendingTasks = Array.from(shrimpManager.tasks.values())
        .filter(task => task.status === 'pending').length;
    
    const message = `💻 시스템 상태\n\n` +
                   `🔄 실행 중: ${activeTasks}개\n` +
                   `⏳ 대기 중: ${pendingTasks}개\n` +
                   `⚡ 가동시간: ${Math.floor(process.uptime() / 60)}분`;
    
    const keyboard = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: '📝 작업 대기열', callback_data: 'show_queue' },
                    { text: '🔄 새로고침', callback_data: 'system_status' }
                ],
                [
                    { text: '🔙 메인 메뉴', callback_data: 'back_main' }
                ]
            ]
        }
    };
    
    await bot.sendMessage(chatId, message, keyboard);
}

// 도움말 가이드
async function showHelpGuide(chatId) {
    const keyboard = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: '📊 분석 사용법', callback_data: 'help_analysis' },
                    { text: '📋 Watchlist 사용법', callback_data: 'help_watchlist' }
                ],
                [
                    { text: '💼 포트폴리오 사용법', callback_data: 'help_portfolio' },
                    { text: '🔗 TradingView 연동', callback_data: 'help_tradingview' }
                ],
                [
                    { text: '🔙 설정 메뉴', callback_data: 'settings_menu' }
                ]
            ]
        }
    };
    
    await bot.sendMessage(chatId, '📚 도움말 가이드\n원하는 주제를 선택하세요:', keyboard);
}

// 개별 분석 핸들러들
async function handleFlowAnalysis(chatId, symbol) {
    await bot.sendMessage(chatId, `📊 ${symbol} 오더플로우 분석 중...`);
    
    const orderFlow = portfolioManager.analyzeOrderFlow(symbol);
    
    let message = `📊 <b>${symbol} 오더플로우</b>\n\n`;
    message += `매수 압력: ${orderFlow.buyPressure.strength} (${orderFlow.buyPressure.ratio})\n`;
    message += `매도 압력: ${orderFlow.sellPressure.strength} (${orderFlow.sellPressure.ratio})\n`;
    message += `시장 심리: ${orderFlow.sentiment.sentiment}\n`;
    message += `추천: ${orderFlow.sentiment.recommendation}`;
    
    await bot.sendMessage(chatId, message, { parse_mode: 'HTML' });
}

async function handleVolumeProfile(chatId, symbol) {
    await bot.sendMessage(chatId, `📈 ${symbol} 볼륨 프로파일 분석 중...`);
    
    const vp = await tvPro.getVolumeProfile(symbol);
    
    let message = `📈 <b>${symbol} 볼륨 프로파일</b>\n\n`;
    message += `POC: ${vp.poc.price} (${vp.poc.significance}%)\n`;
    message += `가치영역: ${vp.valueArea.low} - ${vp.valueArea.high}\n`;
    message += `거래량 비중: ${vp.valueArea.volume_percentage}%`;
    
    await bot.sendMessage(chatId, message, { parse_mode: 'HTML' });
}

async function handleMultiTimeframe(chatId, symbol) {
    await bot.sendMessage(chatId, `⏰ ${symbol} 다중 시간대 분석 중...`);
    
    const mtf = await tvPro.getMultiTimeframeAnalysis(symbol);
    
    let message = `⏰ <b>${symbol} 다중 시간대</b>\n\n`;
    message += `강세 일치: ${mtf.confluence.bullish_alignment}%\n`;
    message += `약세 일치: ${mtf.confluence.bearish_alignment}%\n`;
    message += `추천: ${mtf.recommendation.action} (${mtf.recommendation.confidence})`;
    
    await bot.sendMessage(chatId, message, { parse_mode: 'HTML' });
}

module.exports = {
    initialize,
    getMainMenuKeyboard
};