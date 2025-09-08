// handlers/webhookHandler.js

let shrimpManager, portfolioManager, activeAnalyses, bot;

function initialize(shrimpMgr, portfolioMgr, activeAnalysesMap, telegramBot) {
    shrimpManager = shrimpMgr;
    portfolioManager = portfolioMgr;
    activeAnalyses = activeAnalysesMap;
    bot = telegramBot;
}

// TradingView 웹훅 처리
async function handleWebhook(req, res) {
    try {
        console.log('📊 TradingView 알림 수신:', req.body);
        
        const alertData = parseAlertMessage(req.body.message || req.body.text || JSON.stringify(req.body));
        
        if (alertData) {
            await sendTelegramAlert(alertData);
            await startAutomaticAnalysis(alertData);
        }
        
        res.json({ status: 'success', message: '알림 처리 완료' });
    } catch (error) {
        console.error('웹훅 처리 오류:', error);
        res.status(500).json({ error: error.message });
    }
}

// 알림 메시지 파싱
function parseAlertMessage(message) {
    try {
        if (message.startsWith('{')) {
            return JSON.parse(message);
        }
        
        const alertData = {
            symbol: extractSymbol(message),
            action: extractAction(message),
            price: extractPrice(message),
            timestamp: new Date().toISOString()
        };
        
        return alertData.symbol ? alertData : null;
    } catch (error) {
        console.error('알림 파싱 오류:', error);
        return null;
    }
}

function extractSymbol(message) {
    const match = message.match(/(?:ES|NQ|YM|GC|CL|ZN|EUR)\b/i);
    return match ? match[0].toUpperCase() : null;
}

function extractAction(message) {
    if (/buy|long|매수/i.test(message)) return 'BUY';
    if (/sell|short|매도/i.test(message)) return 'SELL';
    return 'SIGNAL';
}

function extractPrice(message) {
    const match = message.match(/\$?(\d+(?:\.\d+)?)/);
    return match ? parseFloat(match[1]) : null;
}

// 텔레그램 알림 전송
async function sendTelegramAlert(alertData) {
    const message = `🚨 <b>TradingView 알림</b>\n\n` +
                   `📊 종목: ${alertData.symbol}\n` +
                   `🎯 액션: ${alertData.action}\n` +
                   `💰 가격: $${alertData.price || '미확인'}\n` +
                   `⏰ 시간: ${new Date().toLocaleString('ko-KR')}`;
    
    const chatIds = process.env.TELEGRAM_CHAT_IDS ? 
        process.env.TELEGRAM_CHAT_IDS.split(',') : [];
    
    for (const chatId of chatIds) {
        try {
            await bot.sendMessage(chatId, message, { parse_mode: 'HTML' });
        } catch (error) {
            console.error(`텔레그램 전송 실패 (${chatId}):`, error.message);
        }
    }
}

// 자동 분석 시작
async function startAutomaticAnalysis(alertData) {
    const symbol = alertData.symbol;
    
    try {
        console.log(`🔍 ${symbol} 자동 분석 시작`);
        
        const analysisId = `auto_${symbol}_${Date.now()}`;
        
        const tasks = [
            {
                type: 'financial_data_collection',
                data: { 
                    symbol: symbol,
                    timeframe: '5m',
                    alertContext: alertData,
                    autoAnalysis: true
                },
                options: { priority: 'urgent' }
            },
            {
                type: 'technical_analysis',
                data: { 
                    symbol: symbol,
                    alertContext: alertData,
                    autoAnalysis: true
                },
                options: { priority: 'urgent' }
            },
            {
                type: 'risk_analysis',
                data: { 
                    symbol: symbol,
                    alertContext: alertData,
                    autoAnalysis: true
                },
                options: { priority: 'urgent' }
            }
        ];
        
        const workflowId = await shrimpManager.createWorkflow(
            `auto_analysis_${symbol}`,
            tasks
        );
        
        activeAnalyses.set(analysisId, {
            workflowId,
            symbol: symbol,
            type: 'automatic',
            alertData: alertData,
            startTime: Date.now()
        });
        
        monitorAnalysisProgress(analysisId);
        
        console.log(`⚡ ${symbol} 자동 분석 워크플로우 시작: ${workflowId}`);
        
    } catch (error) {
        console.error(`${symbol} 자동 분석 실패:`, error);
        await notifyAnalysisError(alertData, error);
    }
}

// 분석 진행상황 모니터링
function monitorAnalysisProgress(analysisId) {
    const analysis = activeAnalyses.get(analysisId);
    if (!analysis) return;
    
    const checkProgress = async () => {
        try {
            const workflow = shrimpManager.workflows.get(analysis.workflowId);
            if (!workflow) return;
            
            const completedTasks = workflow.tasks.filter(taskId => {
                const task = shrimpManager.tasks.get(taskId);
                return task && task.status === 'completed';
            });
            
            const totalTasks = workflow.tasks.length;
            const progress = completedTasks.length / totalTasks;
            
            if (progress >= 0.5 && !analysis.midUpdate) {
                analysis.midUpdate = true;
                await sendProgressUpdate(analysis, '50% 완료');
            }
            
            if (progress >= 1.0) {
                await sendFinalAnalysisResult(analysis);
                activeAnalyses.delete(analysisId);
                return;
            }
            
            setTimeout(checkProgress, 5000);
            
        } catch (error) {
            console.error('분석 모니터링 오류:', error);
        }
    };
    
    setTimeout(checkProgress, 3000);
}

// 진행상황 업데이트 전송
async function sendProgressUpdate(analysis, message) {
    const chatIds = process.env.TELEGRAM_CHAT_IDS ? 
        process.env.TELEGRAM_CHAT_IDS.split(',') : [];
    
    const updateMessage = `🔄 <b>${analysis.symbol} 분석 진행중</b>\n\n` +
                         `📊 상태: ${message}\n` +
                         `⏱️ 예상 완료: 1-2분 내`;
    
    for (const chatId of chatIds) {
        try {
            await bot.sendMessage(chatId, updateMessage, { parse_mode: 'HTML' });
        } catch (error) {
            console.error(`진행상황 전송 실패 (${chatId}):`, error.message);
        }
    }
}

// 최종 분석 결과 전송
async function sendFinalAnalysisResult(analysis) {
    try {
        const results = await collectAnalysisResults(analysis.workflowId);
        const analysisReport = generateComprehensiveReport(analysis, results);
        
        const chatIds = process.env.TELEGRAM_CHAT_IDS ? 
            process.env.TELEGRAM_CHAT_IDS.split(',') : [];
        
        for (const chatId of chatIds) {
            try {
                await bot.sendMessage(chatId, analysisReport, { parse_mode: 'HTML' });
                await sendAdditionalAnalysisOptions(chatId, analysis.symbol);
            } catch (error) {
                console.error(`결과 전송 실패 (${chatId}):`, error.message);
            }
        }
        
        console.log(`✅ ${analysis.symbol} 자동 분석 완료`);
        
    } catch (error) {
        console.error('최종 결과 전송 실패:', error);
        await notifyAnalysisError(analysis.alertData, error);
    }
}

// 분석 결과 수집
async function collectAnalysisResults(workflowId) {
    const workflow = shrimpManager.workflows.get(workflowId);
    if (!workflow) return {};
    
    const results = {};
    
    for (const taskId of workflow.tasks) {
        const task = shrimpManager.tasks.get(taskId);
        if (task && task.status === 'completed') {
            results[task.type] = task.result;
        }
    }
    
    return results;
}

// 종합 분석 리포트 생성
function generateComprehensiveReport(analysis, results) {
    const symbol = analysis.symbol;
    const alertData = analysis.alertData;
    
    let report = `✅ <b>${symbol} 자동 분석 완료</b>\n\n`;
    
    report += `🚨 <b>TradingView 알림</b>\n`;
    report += `액션: ${alertData.action}\n`;
    if (alertData.price) {
        report += `가격: $${alertData.price}\n`;
    }
    report += `시간: ${new Date(alertData.timestamp).toLocaleString('ko-KR')}\n\n`;
    
    if (results.technical_analysis) {
        const ta = results.technical_analysis;
        report += `📈 <b>기술적 분석</b>\n`;
        report += `RSI: ${ta.rsi.toFixed(1)}\n`;
        report += `추세: ${ta.trend === 'bullish' ? '🟢 강세' : ta.trend === 'bearish' ? '🔴 약세' : '🟡 중립'}\n`;
        report += `신뢰도: ${ta.confidence.toFixed(0)}%\n\n`;
    }
    
    if (results.risk_analysis) {
        const ra = results.risk_analysis;
        report += `⚠️ <b>리스크 분석</b>\n`;
        report += `전체 리스크: ${ra.overallRisk}\n`;
        report += `기술적 리스크: ${ra.technicalRisk}/100\n`;
        report += `추천: ${ra.recommendation}\n\n`;
    }
    
    const tradingRecommendation = generateTradingRecommendation(alertData, results);
    report += `💡 <b>거래 추천</b>\n${tradingRecommendation}\n\n`;
    
    const analysisTime = Math.round((Date.now() - analysis.startTime) / 1000);
    report += `⏱️ 분석 소요시간: ${analysisTime}초`;
    
    return report;
}

// 거래 추천 생성
function generateTradingRecommendation(alertData, results) {
    let recommendation = '';
    
    const ta = results.technical_analysis;
    const ra = results.risk_analysis;
    
    const alertBullish = alertData.action === 'BUY' || alertData.action === 'LONG';
    const taBullish = ta && ta.trend === 'bullish';
    
    if (alertBullish && taBullish) {
        recommendation += '✅ 매수 신호 일치 - 긍정적\n';
        if (ra && ra.overallRisk === 'low') {
            recommendation += '🟢 저위험으로 진입 고려 가능';
        } else {
            recommendation += '🟡 중위험 - 신중한 진입';
        }
    } else if (!alertBullish && !taBullish) {
        recommendation += '✅ 매도 신호 일치 - 긍정적\n';
        recommendation += '🔴 약세 확인 - 숏 포지션 고려';
    } else {
        recommendation += '⚠️ 신호 불일치 - 추가 확인 필요\n';
        recommendation += '⏳ 관망 후 재진입 타이밍 대기';
    }
    
    return recommendation;
}

// 추가 분석 옵션 제공
async function sendAdditionalAnalysisOptions(chatId, symbol) {
    const keyboard = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: `📊 ${symbol} 오더플로우`, callback_data: `flow_${symbol}` },
                    { text: `📈 볼륨 프로파일`, callback_data: `vp_${symbol}` }
                ],
                [
                    { text: `⏰ 다중 시간대`, callback_data: `mtf_${symbol}` },
                    { text: '🔙 메인 메뉴', callback_data: 'back_main' }
                ]
            ]
        }
    };
    
    await bot.sendMessage(chatId, `🔍 <b>${symbol} 추가 분석</b>\n원하는 분석을 선택하세요:`, {
        parse_mode: 'HTML',
        ...keyboard
    });
}

// 분석 오류 알림
async function notifyAnalysisError(alertData, error) {
    const chatIds = process.env.TELEGRAM_CHAT_IDS ? 
        process.env.TELEGRAM_CHAT_IDS.split(',') : [];
    
    const errorMessage = `❌ <b>${alertData.symbol} 자동 분석 실패</b>\n\n` +
                        `오류: ${error.message}\n` +
                        `시간: ${new Date().toLocaleString('ko-KR')}`;
    
    for (const chatId of chatIds) {
        try {
            await bot.sendMessage(chatId, errorMessage, { parse_mode: 'HTML' });
        } catch (err) {
            console.error(`오류 알림 전송 실패:`, err);
        }
    }
}

module.exports = {
    initialize,
    handleWebhook
};