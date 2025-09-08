// modules/ShrimpTaskManager.js
const { EventEmitter } = require('events');

class ShrimpTaskManager extends EventEmitter {
    constructor() {
        super();
        this.tasks = new Map();
        this.workflows = new Map();
        this.executors = new Map();
        this.maxConcurrentTasks = 5; // 로컬 환경에 맞게 조정
        this.currentTasks = 0;
        
        this.initializeTaskTypes();
        this.initializeExecutors();
        
        console.log('🦐 Shrimp Task Manager 초기화 완료');
    }
    
    initializeTaskTypes() {
        this.taskTypes = {
            'financial_data_collection': {
                priority: 'high',
                timeout: 15000, // 15초
                retries: 2,
                dependencies: []
            },
            'technical_analysis': {
                priority: 'medium',
                timeout: 10000,
                retries: 2,
                dependencies: ['financial_data_collection']
            },
            'risk_analysis': {
                priority: 'high',
                timeout: 8000,
                retries: 2,
                dependencies: ['technical_analysis']
            },
            'portfolio_optimization': {
                priority: 'low',
                timeout: 20000,
                retries: 1,
                dependencies: ['risk_analysis']
            },
            'report_generation': {
                priority: 'medium',
                timeout: 10000,
                retries: 2,
                dependencies: ['portfolio_optimization']
            },
            'notification_dispatch': {
                priority: 'urgent',
                timeout: 5000,
                retries: 3,
                dependencies: []
            }
        };
    }
    
    initializeExecutors() {
        this.registerExecutor('financial_data_collection', this.executeDataCollection.bind(this));
        this.registerExecutor('technical_analysis', this.executeTechnicalAnalysis.bind(this));
        this.registerExecutor('risk_analysis', this.executeRiskAnalysis.bind(this));
        this.registerExecutor('portfolio_optimization', this.executePortfolioOptimization.bind(this));
        this.registerExecutor('report_generation', this.executeReportGeneration.bind(this));
        this.registerExecutor('notification_dispatch', this.executeNotificationDispatch.bind(this));
    }
    
    registerExecutor(taskType, executor) {
        this.executors.set(taskType, executor);
    }
    
    async createTask(taskType, data, options = {}) {
        const taskId = this.generateTaskId();
        const task = {
            id: taskId,
            type: taskType,
            data: data,
            status: 'pending',
            createdAt: Date.now(),
            priority: options.priority || this.taskTypes[taskType]?.priority || 'medium',
            timeout: options.timeout || this.taskTypes[taskType]?.timeout || 30000,
            retries: options.retries || this.taskTypes[taskType]?.retries || 1,
            dependencies: options.dependencies || this.taskTypes[taskType]?.dependencies || [],
            result: null,
            error: null,
            attempts: 0
        };
        
        this.tasks.set(taskId, task);
        this.emit('taskCreated', task);
        
        if (this.canExecuteTask(task)) {
            setImmediate(() => this.scheduleTask(taskId));
        }
        
        return taskId;
    }
    
    async createWorkflow(name, taskDefinitions) {
        const workflowId = this.generateWorkflowId();
        const workflow = {
            id: workflowId,
            name: name,
            tasks: [],
            status: 'pending',
            createdAt: Date.now(),
            completedTasks: 0,
            totalTasks: taskDefinitions.length
        };
        
        for (const taskDef of taskDefinitions) {
            const taskId = await this.createTask(
                taskDef.type, 
                taskDef.data, 
                { ...taskDef.options, workflowId }
            );
            workflow.tasks.push(taskId);
        }
        
        this.workflows.set(workflowId, workflow);
        this.emit('workflowCreated', workflow);
        
        return workflowId;
    }
    
    canExecuteTask(task) {
        for (const depId of task.dependencies) {
            const depTask = this.tasks.get(depId);
            if (!depTask || depTask.status !== 'completed') {
                return false;
            }
        }
        return this.currentTasks < this.maxConcurrentTasks;
    }
    
    async scheduleTask(taskId) {
        const task = this.tasks.get(taskId);
        if (!task || !this.canExecuteTask(task)) {
            return;
        }
        
        this.currentTasks++;
        task.status = 'running';
        task.startedAt = Date.now();
        
        this.emit('taskStarted', task);
        console.log(`🔄 작업 시작: ${task.type} (${task.id})`);
        
        try {
            const executor = this.executors.get(task.type);
            if (!executor) {
                throw new Error(`No executor found for task type: ${task.type}`);
            }
            
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error('Task timeout')), task.timeout);
            });
            
            const resultPromise = executor(task.data, task);
            const result = await Promise.race([resultPromise, timeoutPromise]);
            
            task.result = result;
            task.status = 'completed';
            task.completedAt = Date.now();
            
            console.log(`✅ 작업 완료: ${task.type} (${(task.completedAt - task.startedAt)}ms)`);
            this.emit('taskCompleted', task);
            
            await this.updateWorkflowProgress(task);
            await this.scheduleReadyTasks();
            
        } catch (error) {
            task.error = error.message;
            task.attempts++;
            
            if (task.attempts < task.retries) {
                task.status = 'pending';
                console.log(`🔄 작업 재시도: ${task.type} (${task.attempts}/${task.retries})`);
                setTimeout(() => this.scheduleTask(taskId), 2000);
            } else {
                task.status = 'failed';
                task.failedAt = Date.now();
                console.log(`❌ 작업 실패: ${task.type} - ${error.message}`);
                this.emit('taskFailed', task);
            }
        } finally {
            this.currentTasks--;
        }
    }
    
    async scheduleReadyTasks() {
        const pendingTasks = Array.from(this.tasks.values())
            .filter(task => task.status === 'pending')
            .filter(task => this.canExecuteTask(task))
            .sort((a, b) => this.getPriorityValue(b.priority) - this.getPriorityValue(a.priority));
        
        for (const task of pendingTasks) {
            if (this.currentTasks >= this.maxConcurrentTasks) break;
            setImmediate(() => this.scheduleTask(task.id));
        }
    }
    
    getPriorityValue(priority) {
        const values = { urgent: 4, high: 3, medium: 2, low: 1 };
        return values[priority] || 2;
    }
    
    async updateWorkflowProgress(task) {
        if (!task.workflowId) return;
        
        const workflow = this.workflows.get(task.workflowId);
        if (!workflow) return;
        
        workflow.completedTasks++;
        
        if (workflow.completedTasks >= workflow.totalTasks) {
            workflow.status = 'completed';
            workflow.completedAt = Date.now();
            console.log(`🎉 워크플로우 완료: ${workflow.name}`);
            this.emit('workflowCompleted', workflow);
        }
    }
    
    // 작업 실행기들
    async executeDataCollection(data, task) {
        console.log(`📊 데이터 수집: ${data.symbol}`);
        
        // 시뮬레이션 딜레이
        await this.delay(1000 + Math.random() * 2000);
        
        return {
            symbol: data.symbol,
            timeframe: data.timeframe || '1h',
            priceData: this.generateMockPriceData(data.symbol, 50),
            volume: Math.floor(Math.random() * 1000000),
            timestamp: Date.now()
        };
    }
    
    async executeTechnicalAnalysis(data, task) {
        console.log(`📈 기술적 분석: ${data.symbol}`);
        
        await this.delay(800 + Math.random() * 1200);
        
        return {
            symbol: data.symbol,
            rsi: Math.random() * 100,
            macd: {
                line: (Math.random() - 0.5) * 10,
                signal: (Math.random() - 0.5) * 8,
                histogram: (Math.random() - 0.5) * 5
            },
            trend: Math.random() > 0.5 ? 'bullish' : 'bearish',
            signals: ['momentum_building', 'volume_confirmation'],
            confidence: Math.random() * 100
        };
    }
    
    async executeRiskAnalysis(data, task) {
        console.log(`⚠️ 리스크 분석: ${data.symbol}`);
        
        await this.delay(600 + Math.random() * 1000);
        
        return {
            symbol: data.symbol,
            overallRisk: Math.random() > 0.5 ? 'medium' : 'low',
            technicalRisk: Math.floor(Math.random() * 50) + 25,
            marketRisk: {
                beta: 0.8 + Math.random() * 0.4,
                correlation: Math.random()
            },
            liquidityRisk: Math.random() > 0.7 ? 'high' : 'medium',
            recommendation: Math.random() > 0.5 ? 'hold' : 'reduce'
        };
    }
    
    async executePortfolioOptimization(data, task) {
        console.log(`💼 포트폴리오 최적화`);
        
        await this.delay(2000 + Math.random() * 3000);
        
        return {
            optimalWeights: {
                [data.symbol]: 0.2 + Math.random() * 0.3
            },
            expectedReturn: 0.08 + Math.random() * 0.15,
            expectedRisk: 0.12 + Math.random() * 0.08,
            sharpeRatio: 1.0 + Math.random() * 1.5
        };
    }
    
    async executeReportGeneration(data, task) {
        console.log(`📄 리포트 생성`);
        
        await this.delay(1500 + Math.random() * 2000);
        
        return {
            reportId: this.generateReportId(),
            title: `${data.symbol} 분석 리포트`,
            generatedAt: new Date().toISOString(),
            summary: `${data.symbol}에 대한 종합 분석 결과`,
            format: 'html'
        };
    }
    
    async executeNotificationDispatch(data, task) {
        console.log(`📱 알림 발송: ${data.type}`);
        
        await this.delay(500 + Math.random() * 1000);
        
        return {
            sent: true,
            timestamp: Date.now(),
            channels: data.channels || ['telegram'],
            message: data.message
        };
    }
    
    // 헬퍼 메서드들
    generateMockPriceData(symbol, count) {
        const basePrice = this.getBasePrice(symbol);
        const data = [];
        let price = basePrice;
        
        for (let i = 0; i < count; i++) {
            const change = (Math.random() - 0.5) * price * 0.01;
            price += change;
            
            data.push({
                timestamp: Date.now() - (count - i) * 60000,
                open: price - change/2,
                high: price * (1 + Math.random() * 0.005),
                low: price * (1 - Math.random() * 0.005),
                close: price,
                volume: Math.floor(Math.random() * 100000)
            });
        }
        
        return data;
    }
    
    getBasePrice(symbol) {
        const prices = {
            'ES': 4750, 'NQ': 16800, 'YM': 37500,
            'GC': 2040, 'CL': 82.5, 'ZN': 110.5, 'EUR': 1.0850
        };
        return prices[symbol] || 100;
    }
    
    generateTaskId() {
        return `task_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    }
    
    generateWorkflowId() {
        return `workflow_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    }
    
    generateReportId() {
        return `report_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    }
    
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    // 상태 조회 메서드들
    getTaskStatus(taskId) {
        return this.tasks.get(taskId);
    }
    
    getWorkflowStatus(workflowId) {
        return this.workflows.get(workflowId);
    }
    
    getSystemStatus() {
        const tasks = Array.from(this.tasks.values());
        return {
            totalTasks: tasks.length,
            runningTasks: tasks.filter(t => t.status === 'running').length,
            pendingTasks: tasks.filter(t => t.status === 'pending').length,
            completedTasks: tasks.filter(t => t.status === 'completed').length,
            failedTasks: tasks.filter(t => t.status === 'failed').length,
            activeWorkflows: Array.from(this.workflows.values()).filter(w => w.status !== 'completed').length
        };
    }
}

module.exports = { ShrimpTaskManager };