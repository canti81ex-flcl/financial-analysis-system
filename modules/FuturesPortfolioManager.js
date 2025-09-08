// modules/FuturesPortfolioManager.js

class FuturesPortfolioManager {
    constructor() {
        this.initialCapital = 0;
        this.currentCapital = 0;
        this.positions = new Map();
        this.riskParameters = {
            maxRiskPerTrade: 0.02,
            maxPortfolioRisk: 0.06,
            maxDrawdown: 0.15,
            targetReturn: 0.25,
            correlationLimit: 0.7
        };
        
        this.futuresSpecs = {
            'ES': {
                name: 'E-mini S&P 500',
                tickSize: 0.25,
                tickValue: 12.5,
                marginReq: 13200,
                volatility: 0.18,
                sector: 'equity_index',
                tradingHours: '23:00-22:00'
            },
            'NQ': {
                name: 'E-mini NASDAQ-100',
                tickSize: 0.25,
                tickValue: 5,
                marginReq: 17600,
                volatility: 0.22,
                sector: 'equity_index',
                tradingHours: '23:00-22:00'
            },
            'YM': {
                name: 'E-mini Dow Jones',
                tickSize: 1,
                tickValue: 5,
                marginReq: 11500,
                volatility: 0.16,
                sector: 'equity_index',
                tradingHours: '23:00-22:00'
            },
            'GC': {
                name: 'Gold Futures',
                tickSize: 0.1,
                tickValue: 10,
                marginReq: 9900,
                volatility: 0.20,
                sector: 'precious_metals',
                tradingHours: '23:00-22:00'
            },
            'CL': {
                name: 'Crude Oil Futures',
                tickSize: 0.01,
                tickValue: 10,
                marginReq: 5060,
                volatility: 0.35,
                sector: 'energy',
                tradingHours: '23:00-22:00'
            },
            'ZN': {
                name: '10-Year Treasury Note',
                tickSize: 0.015625,
                tickValue: 15.625,
                marginReq: 1650,
                volatility: 0.08,
                sector: 'fixed_income',
                tradingHours: '23:00-22:00'
            },
            'EUR': {
                name: 'Euro FX',
                tickSize: 0.00005,
                tickValue: 6.25,
                marginReq: 2200,
                volatility: 0.12,
                sector: 'currency',
                tradingHours: '23:00-22:00'
            }
        };
        
        console.log('💼 Futures Portfolio Manager 초기화 완료');
    }
    
    setInitialCapital(amount) {
        this.initialCapital = amount;
        this.currentCapital = amount;
        console.log(`💰 초기 자본 설정: $${amount.toLocaleString()}`);
        
        this.adjustRiskParameters(amount);
        return this.generatePortfolioRecommendation();
    }
    
    adjustRiskParameters(capital) {
        if (capital < 50000) {
            this.riskParameters.maxRiskPerTrade = 0.015;
            this.riskParameters.maxPortfolioRisk = 0.05;
            this.riskParameters.targetReturn = 0.20;
        } else if (capital < 200000) {
            this.riskParameters.maxRiskPerTrade = 0.02;
            this.riskParameters.maxPortfolioRisk = 0.06;
            this.riskParameters.targetReturn = 0.25;
        } else {
            this.riskParameters.maxRiskPerTrade = 0.025;
            this.riskParameters.maxPortfolioRisk = 0.08;
            this.riskParameters.targetReturn = 0.30;
        }
    }
    
    generatePortfolioRecommendation() {
        const recommendation = {
            totalCapital: this.currentCapital,
            availableMargin: this.calculateAvailableMargin(),
            suggestedPositions: [],
            riskMetrics: this.calculateRiskMetrics(),
            diversificationPlan: this.createDiversificationPlan()
        };
        
        const sectorAllocations = this.calculateSectorAllocations();
        
        for (const [sector, allocation] of Object.entries(sectorAllocations)) {
            const sectorFutures = this.getFuturesBySector(sector);
            const sectorRecommendations = this.generateSectorRecommendations(
                sectorFutures, 
                allocation.targetAmount
            );
            
            recommendation.suggestedPositions.push(...sectorRecommendations);
        }
        
        return recommendation;
    }
    
    calculateSectorAllocations() {
        const allocations = {};
        
        if (this.currentCapital >= 100000) {
            allocations.equity_index = { 
                percentage: 0.40, 
                targetAmount: this.currentCapital * 0.40 
            };
            allocations.precious_metals = { 
                percentage: 0.25, 
                targetAmount: this.currentCapital * 0.25 
            };
            allocations.energy = { 
                percentage: 0.20, 
                targetAmount: this.currentCapital * 0.20 
            };
            allocations.currency = { 
                percentage: 0.10, 
                targetAmount: this.currentCapital * 0.10 
            };
            allocations.fixed_income = { 
                percentage: 0.05, 
                targetAmount: this.currentCapital * 0.05 
            };
        } else if (this.currentCapital >= 50000) {
            allocations.equity_index = { 
                percentage: 0.50, 
                targetAmount: this.currentCapital * 0.50 
            };
            allocations.precious_metals = { 
                percentage: 0.30, 
                targetAmount: this.currentCapital * 0.30 
            };
            allocations.energy = { 
                percentage: 0.20, 
                targetAmount: this.currentCapital * 0.20 
            };
        } else {
            allocations.equity_index = { 
                percentage: 0.60, 
                targetAmount: this.currentCapital * 0.60 
            };
            allocations.precious_metals = { 
                percentage: 0.40, 
                targetAmount: this.currentCapital * 0.40 
            };
        }
        
        return allocations;
    }
    
    getFuturesBySector(sector) {
        return Object.entries(this.futuresSpecs)
            .filter(([symbol, spec]) => spec.sector === sector)
            .map(([symbol, spec]) => ({ symbol, ...spec }));
    }
    
    generateSectorRecommendations(futures, targetAmount) {
        const recommendations = [];
        
        futures.forEach(future => {
            const positionSize = this.calculateOptimalPositionSize(
                future.symbol, 
                targetAmount / futures.length
            );
            
            if (positionSize.contracts > 0) {
                const recommendation = {
                    symbol: future.symbol,
                    name: future.name,
                    action: 'BUY',
                    contracts: positionSize.contracts,
                    entryTarget: this.calculateEntryTarget(future.symbol),
                    stopLoss: this.calculateStopLoss(future.symbol),
                    takeProfit: this.calculateTakeProfit(future.symbol),
                    riskAmount: positionSize.riskAmount,
                    marginRequired: future.marginReq * positionSize.contracts,
                    riskPercentage: (positionSize.riskAmount / this.currentCapital * 100).toFixed(2),
                    rationale: this.generateRationale(future.symbol)
                };
                
                recommendations.push(recommendation);
            }
        });
        
        return recommendations;
    }
    
    calculateOptimalPositionSize(symbol, targetAmount) {
        const spec = this.futuresSpecs[symbol];
        const maxRiskAmount = this.currentCapital * this.riskParameters.maxRiskPerTrade;
        
        const atrDistance = this.estimateATRDistance(symbol);
        const stopLossDistance = atrDistance * 2;
        
        const riskBasedContracts = Math.floor(maxRiskAmount / (stopLossDistance * spec.tickValue));
        const marginBasedContracts = Math.floor(targetAmount / spec.marginReq);
        
        const contracts = Math.min(riskBasedContracts, marginBasedContracts);
        
        return {
            contracts: Math.max(0, contracts),
            riskAmount: contracts * stopLossDistance * spec.tickValue,
            marginRequired: contracts * spec.marginReq
        };
    }
    
    estimateATRDistance(symbol) {
        const estimatedATR = {
            'ES': 25, 'NQ': 80, 'YM': 200,
            'GC': 15, 'CL': 1.2, 'ZN': 8, 'EUR': 0.008
        };
        return estimatedATR[symbol] || 10;
    }
    
    calculateEntryTarget(symbol) {
        const currentPrice = this.getCurrentPrice(symbol);
        const atr = this.estimateATRDistance(symbol);
        
        return {
            aggressive: currentPrice - (atr * 0.5),
            conservative: currentPrice - (atr * 1.0),
            current: currentPrice
        };
    }
    
    calculateStopLoss(symbol) {
        const entryTarget = this.calculateEntryTarget(symbol);
        const atr = this.estimateATRDistance(symbol);
        
        return {
            tight: entryTarget.aggressive - (atr * 1.5),
            standard: entryTarget.aggressive - (atr * 2.0),
            wide: entryTarget.aggressive - (atr * 2.5)
        };
    }
    
    calculateTakeProfit(symbol) {
        const entryTarget = this.calculateEntryTarget(symbol);
        const atr = this.estimateATRDistance(symbol);
        
        return {
            target1: entryTarget.aggressive + (atr * 2.0),
            target2: entryTarget.aggressive + (atr * 3.0),
            target3: entryTarget.aggressive + (atr * 4.0)
        };
    }
    
    getCurrentPrice(symbol) {
        const mockPrices = {
            'ES': 4750, 'NQ': 16800, 'YM': 37500,
            'GC': 2040, 'CL': 82.5, 'ZN': 110.5, 'EUR': 1.0850
        };
        return mockPrices[symbol] || 100;
    }
    
    generateRationale(symbol) {
        const orderFlow = this.analyzeOrderFlow(symbol);
        const technicalRationale = {
            'ES': '대형주 중심 안정성, 유동성 우수',
            'NQ': '기술주 성장성, 높은 변동성',
            'YM': '블루칩 안정성, 저변동성',
            'GC': '인플레이션 헤지, 안전자산',
            'CL': '에너지 섹터, 지정학적 프리미엄',
            'ZN': '금리 헤지, 포트폴리오 안정성',
            'EUR': '달러 약세 헤지, 통화 다변화'
        };
        
        const flowRationale = `오더플로우: ${orderFlow.sentiment.sentiment}`;
        return `${technicalRationale[symbol] || '다변화 효과'} | ${flowRationale}`;
    }
    
    analyzeOrderFlow(symbol, timeframe = '1h') {
        const mockOrderFlowData = this.generateMockOrderFlow(symbol);
        
        const analysis = {
            symbol: symbol,
            timestamp: new Date(),
            bidAskSpread: this.calculateBidAskSpread(mockOrderFlowData),
            volumeProfile: this.analyzeVolumeProfile(mockOrderFlowData),
            orderImbalance: this.calculateOrderImbalance(mockOrderFlowData),
            marketDepth: this.analyzeMarketDepth(mockOrderFlowData),
            buyPressure: this.calculateBuyPressure(mockOrderFlowData),
            sellPressure: this.calculateSellPressure(mockOrderFlowData),
            netFlow: this.calculateNetFlow(mockOrderFlowData),
            sentiment: this.determineSentiment(mockOrderFlowData)
        };
        
        return analysis;
    }
    
    generateMockOrderFlow(symbol) {
        const basePrice = this.getCurrentPrice(symbol);
        const spread = basePrice * 0.0001;
        
        return {
            bid: basePrice - spread/2,
            ask: basePrice + spread/2,
            bidSize: Math.floor(Math.random() * 500) + 100,
            askSize: Math.floor(Math.random() * 500) + 100,
            trades: this.generateMockTrades(symbol, 100),
            orderBook: this.generateMockOrderBook(symbol),
            volumeAtPrice: this.generateVolumeAtPrice(symbol)
        };
    }
    
    generateMockTrades(symbol, count) {
        const trades = [];
        const basePrice = this.getCurrentPrice(symbol);
        let currentPrice = basePrice;
        
        for (let i = 0; i < count; i++) {
            const priceChange = (Math.random() - 0.5) * basePrice * 0.001;
            currentPrice += priceChange;
            
            const trade = {
                price: currentPrice,
                size: Math.floor(Math.random() * 50) + 1,
                side: Math.random() > 0.5 ? 'buy' : 'sell',
                timestamp: new Date(Date.now() - (count - i) * 1000),
                aggressive: Math.random() > 0.3
            };
            
            trades.push(trade);
        }
        
        return trades;
    }
    
    generateMockOrderBook(symbol) {
        const basePrice = this.getCurrentPrice(symbol);
        const orderBook = { bids: [], asks: [] };
        
        for (let i = 0; i < 10; i++) {
            const price = basePrice - (i + 1) * basePrice * 0.0001;
            const size = Math.floor(Math.random() * 100) + 10;
            orderBook.bids.push({ price, size });
        }
        
        for (let i = 0; i < 10; i++) {
            const price = basePrice + (i + 1) * basePrice * 0.0001;
            const size = Math.floor(Math.random() * 100) + 10;
            orderBook.asks.push({ price, size });
        }
        
        return orderBook;
    }
    
    generateVolumeAtPrice(symbol) {
        const basePrice = this.getCurrentPrice(symbol);
        const volumeProfile = [];
        
        for (let i = -50; i <= 50; i++) {
            const price = basePrice + i * basePrice * 0.0001;
            const volume = Math.max(0, 1000 - Math.abs(i) * 15 + Math.random() * 200);
            volumeProfile.push({ price, volume });
        }
        
        return volumeProfile;
    }
    
    calculateBidAskSpread(data) {
        const spread = data.ask - data.bid;
        const spreadBps = (spread / data.bid) * 10000;
        
        return {
            absolute: spread.toFixed(4),
            basisPoints: spreadBps.toFixed(1),
            relative: ((spread / data.bid) * 100).toFixed(3) + '%',
            tightness: spreadBps < 1 ? 'tight' : spreadBps < 3 ? 'normal' : 'wide'
        };
    }
    
    analyzeVolumeProfile(data) {
        const volumeData = data.volumeAtPrice;
        const totalVolume = volumeData.reduce((sum, item) => sum + item.volume, 0);
        
        const vwap = volumeData.reduce((sum, item) => 
            sum + (item.price * item.volume), 0) / totalVolume;
        
        const poc = volumeData.reduce((max, item) => 
            item.volume > max.volume ? item : max);
        
        const sortedByVolume = [...volumeData].sort((a, b) => b.volume - a.volume);
        let valueAreaVolume = 0;
        const valueAreaThreshold = totalVolume * 0.7;
        const valueAreaPrices = [];
        
        for (const item of sortedByVolume) {
            if (valueAreaVolume < valueAreaThreshold) {
                valueAreaVolume += item.volume;
                valueAreaPrices.push(item.price);
            }
        }
        
        const valueAreaHigh = Math.max(...valueAreaPrices);
        const valueAreaLow = Math.min(...valueAreaPrices);
        
        return {
            vwap: vwap.toFixed(2),
            poc: poc.price.toFixed(2),
            valueAreaHigh: valueAreaHigh.toFixed(2),
            valueAreaLow: valueAreaLow.toFixed(2),
            totalVolume: totalVolume.toFixed(0),
            concentration: ((poc.volume / totalVolume) * 100).toFixed(1) + '%'
        };
    }
    
    calculateOrderImbalance(data) {
        const { bidSize, askSize } = data;
        const totalSize = bidSize + askSize;
        const imbalance = (bidSize - askSize) / totalSize;
        
        return {
            ratio: (bidSize / askSize).toFixed(2),
            percentage: (imbalance * 100).toFixed(1) + '%',
            direction: imbalance > 0.1 ? 'buy_heavy' : 
                      imbalance < -0.1 ? 'sell_heavy' : 'balanced',
            strength: Math.abs(imbalance) > 0.2 ? 'strong' : 
                     Math.abs(imbalance) > 0.1 ? 'moderate' : 'weak'
        };
    }
    
    analyzeMarketDepth(data) {
        const { orderBook } = data;
        
        const bidDepth = orderBook.bids.slice(0, 5)
            .reduce((sum, order) => sum + order.size, 0);
        const askDepth = orderBook.asks.slice(0, 5)
            .reduce((sum, order) => sum + order.size, 0);
        
        const totalDepth = bidDepth + askDepth;
        const depthImbalance = (bidDepth - askDepth) / totalDepth;
        
        return {
            bidDepth: bidDepth,
            askDepth: askDepth,
            totalDepth: totalDepth,
            imbalance: (depthImbalance * 100).toFixed(1) + '%',
            quality: totalDepth > 1000 ? 'deep' : 
                    totalDepth > 500 ? 'normal' : 'thin'
        };
    }
    
    calculateBuyPressure(data) {
        const trades = data.trades;
        const buyTrades = trades.filter(t => t.side === 'buy');
        const aggressiveBuys = buyTrades.filter(t => t.aggressive);
        
        const buyVolume = buyTrades.reduce((sum, t) => sum + t.size, 0);
        const totalVolume = trades.reduce((sum, t) => sum + t.size, 0);
        
        const buyRatio = buyVolume / totalVolume;
        const aggressiveRatio = aggressiveBuys.length / buyTrades.length;
        
        return {
            volume: buyVolume,
            ratio: (buyRatio * 100).toFixed(1) + '%',
            aggressiveness: (aggressiveRatio * 100).toFixed(1) + '%',
            strength: buyRatio > 0.6 ? 'strong' : 
                     buyRatio > 0.55 ? 'moderate' : 'weak'
        };
    }
    
    calculateSellPressure(data) {
        const trades = data.trades;
        const sellTrades = trades.filter(t => t.side === 'sell');
        const aggressiveSells = sellTrades.filter(t => t.aggressive);
        
        const sellVolume = sellTrades.reduce((sum, t) => sum + t.size, 0);
        const totalVolume = trades.reduce((sum, t) => sum + t.size, 0);
        
        const sellRatio = sellVolume / totalVolume;
        const aggressiveRatio = aggressiveSells.length / sellTrades.length;
        
        return {
            volume: sellVolume,
            ratio: (sellRatio * 100).toFixed(1) + '%',
            aggressiveness: (aggressiveRatio * 100).toFixed(1) + '%',
            strength: sellRatio > 0.6 ? 'strong' : 
                     sellRatio > 0.55 ? 'moderate' : 'weak'
        };
    }
    
    calculateNetFlow(data) {
        const trades = data.trades;
        let netFlow = 0;
        
        trades.forEach(trade => {
            const value = trade.price * trade.size;
            if (trade.side === 'buy') {
                netFlow += value;
            } else {
                netFlow -= value;
            }
        });
        
        const totalValue = trades.reduce((sum, t) => sum + (t.price * t.size), 0);
        const flowRatio = netFlow / totalValue;
        
        return {
            absolute: netFlow.toFixed(0),
            ratio: (flowRatio * 100).toFixed(1) + '%',
            direction: flowRatio > 0.05 ? 'inflow' : 
                      flowRatio < -0.05 ? 'outflow' : 'neutral',
            magnitude: Math.abs(flowRatio) > 0.1 ? 'high' : 
                      Math.abs(flowRatio) > 0.05 ? 'medium' : 'low'
        };
    }
    
    determineSentiment(data) {
        const orderImbalance = this.calculateOrderImbalance(data);
        const buyPressure = this.calculateBuyPressure(data);
        const sellPressure = this.calculateSellPressure(data);
        const netFlow = this.calculateNetFlow(data);
        
        let score = 0;
        
        if (orderImbalance.direction === 'buy_heavy') score += 20;
        else if (orderImbalance.direction === 'sell_heavy') score -= 20;
        
        const buyRatio = parseFloat(buyPressure.ratio);
        score += (buyRatio - 50) * 0.6;
        
        const flowRatio = parseFloat(netFlow.ratio);
        score += flowRatio * 3;
        
        const buyAggressive = parseFloat(buyPressure.aggressiveness);
        const sellAggressive = parseFloat(sellPressure.aggressiveness);
        score += (buyAggressive - sellAggressive) * 0.2;
        
        let sentiment, confidence;
        
        if (score > 15) {
            sentiment = 'very_bullish';
            confidence = 'high';
        } else if (score > 5) {
            sentiment = 'bullish';
            confidence = score > 10 ? 'medium' : 'low';
        } else if (score > -5) {
            sentiment = 'neutral';
            confidence = 'medium';
        } else if (score > -15) {
            sentiment = 'bearish';
            confidence = score < -10 ? 'medium' : 'low';
        } else {
            sentiment = 'very_bearish';
            confidence = 'high';
        }
        
        return {
            score: score.toFixed(1),
            sentiment: sentiment,
            confidence: confidence,
            recommendation: this.generateTradingRecommendation(sentiment, confidence)
        };
    }
    
    generateTradingRecommendation(sentiment, confidence) {
        const recommendations = {
            'very_bullish': {
                'high': '강력 매수 - 풀 포지션 진입 고려',
                'medium': '매수 - 부분 포지션 진입',
                'low': '매수 관망 - 추가 확인 후 진입'
            },
            'bullish': {
                'high': '매수 - 적극적 진입',
                'medium': '매수 - 조심스러운 진입',
                'low': '중립 - 추세 확인 대기'
            },
            'neutral': {
                'high': '중립 - 방향성 대기',
                'medium': '중립 - 레인지 거래 고려',
                'low': '관망 - 명확한 신호 대기'
            },
            'bearish': {
                'high': '매도 - 적극적 진입',
                'medium': '매도 - 조심스러운 진입',
                'low': '중립 - 추세 확인 대기'
            },
            'very_bearish': {
                'high': '강력 매도 - 풀 포지션 진입 고려',
                'medium': '매도 - 부분 포지션 진입',
                'low': '매도 관망 - 추가 확인 후 진입'
            }
        };
        
        return recommendations[sentiment][confidence];
    }
    
    calculateRiskMetrics() {
        return {
            maxDrawdownLimit: `${(this.riskParameters.maxDrawdown * 100).toFixed(1)}%`,
            dailyVaR: this.calculateDailyVaR(),
            portfolioBeta: this.estimatePortfolioBeta(),
            sharpeTarget: this.calculateTargetSharpe(),
            correlationMatrix: this.generateCorrelationMatrix()
        };
    }
    
    calculateDailyVaR() {
        const portfolioVolatility = 0.18;
        const dailyVolatility = portfolioVolatility / Math.sqrt(252);
        const var95 = this.currentCapital * dailyVolatility * 1.65;
        
        return `${var95.toFixed(0)}`;
    }
    
    estimatePortfolioBeta() {
        return 0.85;
    }
    
    calculateTargetSharpe() {
        const riskFreeRate = 0.05;
        const targetReturn = this.riskParameters.targetReturn;
        const portfolioVolatility = 0.18;
        
        return ((targetReturn - riskFreeRate) / portfolioVolatility).toFixed(2);
    }
    
    generateCorrelationMatrix() {
        return {
            'ES-NQ': 0.85,
            'ES-GC': -0.15,
            'GC-CL': 0.25,
            'EUR-ES': 0.35
        };
    }
    
    createDiversificationPlan() {
        return {
            geographic: '미국 중심, 유럽 통화 노출',
            sectoral: '주식지수, 원자재, 에너지, 통화',
            temporal: '단기/중기 포지션 혼합',
            strategy: '추세추종 + 평균회귀 조합'
        };
    }
    
    calculateAvailableMargin() {
        let usedMargin = 0;
        for (const [symbol, position] of this.positions) {
            usedMargin += this.futuresSpecs[symbol].marginReq * Math.abs(position.contracts);
        }
        
        return {
            total: this.currentCapital,
            used: usedMargin,
            available: this.currentCapital - usedMargin,
            utilizationRate: `${(usedMargin / this.currentCapital * 100).toFixed(1)}%`
        };
    }
    
    addPosition(symbol, contracts, entryPrice, stopLoss, takeProfit) {
        const position = {
            symbol: symbol,
            contracts: contracts,
            entryPrice: entryPrice,
            stopLoss: stopLoss,
            takeProfit: takeProfit,
            entryTime: new Date(),
            unrealizedPnL: 0
        };
        
        this.positions.set(symbol, position);
        console.log(`포지션 추가: ${symbol} ${contracts}계약 @${entryPrice}`);
        
        return position;
    }
    
    updatePositions(marketData) {
        for (const [symbol, position] of this.positions) {
            const currentPrice = marketData[symbol] || this.getCurrentPrice(symbol);
            const spec = this.futuresSpecs[symbol];
            
            const priceDiff = currentPrice - position.entryPrice;
            position.unrealizedPnL = priceDiff * spec.tickValue * position.contracts;
            
            if (position.contracts > 0) {
                if (currentPrice <= position.stopLoss) {
                    this.closePosition(symbol, 'STOP_LOSS');
                } else if (currentPrice >= position.takeProfit) {
                    this.closePosition(symbol, 'TAKE_PROFIT');
                }
            }
        }
    }
    
    closePosition(symbol, reason) {
        const position = this.positions.get(symbol);
        if (!position) return;
        
        console.log(`포지션 청산: ${symbol} - ${reason}`);
        this.positions.delete(symbol);
        this.currentCapital += position.unrealizedPnL;
    }
    
    generatePerformanceReport() {
        const totalPnL = Array.from(this.positions.values())
            .reduce((sum, pos) => sum + pos.unrealizedPnL, 0);
        
        const realizedPnL = this.currentCapital - this.initialCapital;
        
        return {
            initialCapital: this.initialCapital,
            currentCapital: this.currentCapital,
            totalPnL: totalPnL,
            realizedPnL: realizedPnL,
            unrealizedPnL: totalPnL - realizedPnL,
            returnPercentage: ((this.currentCapital / this.initialCapital - 1) * 100).toFixed(2),
            activePositions: this.positions.size,
            marginUtilization: this.calculateAvailableMargin().utilizationRate
        };
    }
}

module.exports = { FuturesPortfolioManager };