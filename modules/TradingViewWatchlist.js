
class TradingViewWatchlist {
    constructor(portfolioManager, shrimpManager) {
        this.portfolioManager = portfolioManager;
        this.shrimpManager = shrimpManager;
        this.watchlists = new Map();
        this.scanResults = new Map();
        this.analysisResults = new Map();
        
        // 미리 정의된 watchlist들
        this.predefinedWatchlists = {
            'futures_main': ['ES', 'NQ', 'YM', 'RTY'],
            'commodities': ['GC', 'SI', 'CL', 'NG'],
            'currencies': ['EUR', 'GBP', 'JPY', 'AUD'],
            'bonds': ['ZN', 'ZB', 'ZF', 'ZT']
        };
        
        console.log('📊 TradingView Watchlist 모듈 초기화 완료');
    }
    
    // watchlist 생성/업데이트
    createWatchlist(name, symbols, description = '') {
        const watchlist = {
            name: name,
            symbols: symbols.map(s => s.toUpperCase()),
            description: description,
            created: new Date(),
            lastAnalyzed: null,
            analysisCount: 0
        };
        
        this.watchlists.set(name, watchlist);
        console.log(`📋 Watchlist 생성: ${name} (${symbols.length}개 종목)`);
        
        return watchlist;
    }
    
    // 미리 정의된 watchlist 로드
    loadPredefinedWatchlist(name) {
        if (this.predefinedWatchlists[name]) {
            return this.createWatchlist(
                name, 
                this.predefinedWatchlists[name],
                `미리 정의된 ${name} watchlist`
            );
        }
        throw new Error(`알 수 없는 watchlist: ${name}`);
    }
    
    // watchlist 전체 분석
    async analyzeWatchlist(watchlistName, analysisType = 'comprehensive') {
        const watchlist = this.watchlists.get(watchlistName);
        if (!watchlist) {
            throw new Error(`Watchlist를 찾을 수 없습니다: ${watchlistName}`);
        }
        
        console.log(`🔍 Watchlist 분석 시작: ${watchlistName} (${watchlist.symbols.length}개 종목)`);
        
        const analysisId = `watchlist_${watchlistName}_${Date.now()}`;
        const analysisResults = {
            id: analysisId,
            watchlistName: watchlistName,
            analysisType: analysisType,
            symbols: watchlist.symbols,
            startTime: Date.now(),
            results: new Map(),
            summary: null,
            ranking: null,
            alerts: []
        };
        
        // 각 종목별 분석 작업 생성
        for (const symbol of watchlist.symbols) {
            try {
                await this.analyzeSymbol(symbol, analysisType, analysisId);
            } catch (error) {
                console.error(`${symbol} 분석 실패:`, error.message);
            }
        }
        
        // 분석 완료 후 결과 수집 (3초 후)
        setTimeout(async () => {
            await this.generateWatchlistSummary(analysisId);
        }, 3000);
        
        this.analysisResults.set(analysisId, analysisResults);
        watchlist.lastAnalyzed = new Date();
        watchlist.analysisCount++;
        
        return analysisId;
    }
    
    // 개별 종목 분석
    async analyzeSymbol(symbol, analysisType, analysisId) {
        const tasks = [];
        
        tasks.push({
            type: 'financial_data_collection',
            data: { 
                symbol: symbol, 
                timeframe: '1h',
                analysisId: analysisId
            }
        });
        
        if (analysisType === 'comprehensive' || analysisType === 'technical') {
            tasks.push({
                type: 'technical_analysis',
                data: { 
                    symbol: symbol,
                    analysisId: analysisId
                }
            });
        }
        
        if (analysisType === 'comprehensive' || analysisType === 'risk') {
            tasks.push({
                type: 'risk_analysis',
                data: { 
                    symbol: symbol,
                    analysisId: analysisId
                }
            });
        }
        
        const workflowId = await this.shrimpManager.createWorkflow(
            `watchlist_${symbol}_${analysisId}`,
            tasks
        );
        
        return workflowId;
    }
    
    // watchlist 요약 생성
    async generateWatchlistSummary(analysisId) {
        const analysis = this.analysisResults.get(analysisId);
        if (!analysis) return;
        
        const completedTasks = Array.from(this.shrimpManager.tasks.values())
            .filter(task => task.data.analysisId === analysisId && task.status === 'completed');
        
        const symbolResults = new Map();
        
        completedTasks.forEach(task => {
            const symbol = task.data.symbol;
            if (!symbolResults.has(symbol)) {
                symbolResults.set(symbol, {});
            }
            symbolResults.get(symbol)[task.type] = task.result;
        });
        
        const summary = {
            totalSymbols: analysis.symbols.length,
            analyzedSymbols: symbolResults.size,
            bullishCount: 0,
            bearishCount: 0,
            neutralCount: 0,
            highRiskCount: 0,
            mediumRiskCount: 0,
            lowRiskCount: 0,
            topPerformers: [],
            alerts: []
        };
        
        for (const [symbol, results] of symbolResults) {
            if (results.technical_analysis) {
                const trend = results.technical_analysis.trend;
                if (trend === 'bullish') summary.bullishCount++;
                else if (trend === 'bearish') summary.bearishCount++;
                else summary.neutralCount++;
            }
            
            if (results.risk_analysis) {
                const risk = results.risk_analysis.overallRisk;
                if (risk === 'high') summary.highRiskCount++;
                else if (risk === 'medium') summary.mediumRiskCount++;
                else summary.lowRiskCount++;
            }
        }
        
        const rankedSymbols = Array.from(symbolResults.entries())
            .map(([symbol, results]) => ({
                symbol: symbol,
                score: this.calculateSymbolScore(results),
                trend: results.technical_analysis?.trend || 'neutral',
                risk: results.risk_analysis?.overallRisk || 'medium'
            }))
            .sort((a, b) => b.score - a.score);
        
        summary.topPerformers = rankedSymbols.slice(0, 5);
        
        analysis.summary = summary;
        analysis.ranking = rankedSymbols;
        analysis.completedTime = Date.now();
        
        console.log(`📊 Watchlist 분석 완료: ${analysis.watchlistName}`);
        
        return summary;
    }
    
    // 종목 점수 계산
    calculateSymbolScore(results) {
        let score = 50;
        
        if (results.technical_analysis) {
            const ta = results.technical_analysis;
            if (ta.trend === 'bullish') score += 20;
            else if (ta.trend === 'bearish') score -= 10;
            
            if (ta.rsi > 30 && ta.rsi < 70) score += 10;
            else if (ta.rsi < 30) score += 15;
            else if (ta.rsi > 70) score -= 5;
            
            if (ta.confidence > 70) score += 10;
        }
        
        if (results.risk_analysis) {
            const ra = results.risk_analysis;
            if (ra.overallRisk === 'low') score += 15;
            else if (ra.overallRisk === 'medium') score += 5;
            else score -= 10;
        }
        
        return Math.max(0, Math.min(100, score));
    }
    
    // 결과 조회 메서드들
    getWatchlist(name) {
        return this.watchlists.get(name);
    }
    
    getAllWatchlists() {
        return Array.from(this.watchlists.values());
    }
    
    getAnalysisResult(analysisId) {
        return this.analysisResults.get(analysisId);
    }
}

module.exports = { TradingViewWatchlist };