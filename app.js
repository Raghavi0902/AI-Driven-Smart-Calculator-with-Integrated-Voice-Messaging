// AI Smart Calculator with Real Voice Recognition
class AIVoiceCalculator {
    constructor() {
        this.recognition = null;
        this.isListening = false;
        this.calculationHistory = [];
        this.sessionStartTime = Date.now();
        this.totalCalculations = 0;
        this.currentLanguage = 'en-US';
        this.settings = {
            continuousMode: true,
            autoProcess: true,
            numberFormat: 'standard',
            decimalPlaces: 4
        };

        // Voice command examples
        this.voiceExamples = [
            "🔢 MULTIPLICATION: 'seven times eight', 'multiply 12 by 9', 'product of 4 and 6'",
            "➕ ADDITION: 'twenty five plus thirty seven', 'add 15 and 23', 'sum of 8 and 12'",
            "➖ SUBTRACTION: 'fifty minus twenty', 'subtract 7 from 25', 'difference of 30 and 12'",
            "➗ DIVISION: 'hundred divided by four', 'divide 84 by 12', '48 over 6'",
            "🔺 POWERS: 'five to the power of three', '8 squared', '2 cubed', '4 raised to 5'",
            "📐 FUNCTIONS: 'square root of 144', 'sine of 45 degrees', 'factorial of 6'",
            "📊 PERCENTAGES: '30 percent of 200', 'what is 15% of 80', '25% of 120'"
        ];

        // Mathematical constants
        this.constants = {
            pi: Math.PI,
            e: Math.E,
            phi: (1 + Math.sqrt(5)) / 2
        };

        this.init();
    }

    init() {
        this.checkBrowserSupport();
        this.setupEventListeners();
        this.populateVoiceExamples();
        this.updateLiveTime();
        this.loadSettings();
        this.renderAnalytics();
        this.renderHistory();
        
        // Update time every second
        setInterval(() => this.updateLiveTime(), 1000);
        setInterval(() => this.updateSessionTime(), 1000);

        this.showNotification('AI Voice Calculator Ready!', 'success');
    }

    checkBrowserSupport() {
        const browserSupportEl = document.getElementById('browser-support');
        const micAccessEl = document.getElementById('mic-access');

        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            browserSupportEl.textContent = 'Supported ✓';
            browserSupportEl.style.color = 'var(--color-success)';
            this.initializeSpeechRecognition();
        } else {
            browserSupportEl.textContent = 'Not Supported ✗';
            browserSupportEl.style.color = 'var(--color-error)';
            this.showNotification('Voice recognition not supported in this browser', 'error');
        }
    }

    initializeSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (SpeechRecognition) {
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = this.settings.continuousMode;
            this.recognition.interimResults = true;
            this.recognition.lang = this.currentLanguage;
            
            this.recognition.onstart = () => this.onRecognitionStart();
            this.recognition.onresult = (event) => this.onRecognitionResult(event);
            this.recognition.onerror = (event) => this.onRecognitionError(event);
            this.recognition.onend = () => this.onRecognitionEnd();
            
            document.getElementById('recognition-engine').textContent = 'Web Speech API ✓';
        }
    }

    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // Voice control
        document.getElementById('voice-btn').addEventListener('click', () => this.toggleVoiceRecognition());

        // Result actions
        document.getElementById('clear-result').addEventListener('click', () => this.clearResult());
        document.getElementById('copy-result').addEventListener('click', () => this.copyResult());

        // History controls
        document.getElementById('date-filter').addEventListener('change', () => this.filterHistory());
        document.getElementById('operation-filter').addEventListener('change', () => this.filterHistory());
        document.getElementById('search-filter').addEventListener('input', () => this.filterHistory());
        document.getElementById('refresh-history').addEventListener('click', () => this.renderHistory());
        document.getElementById('export-history').addEventListener('click', () => this.exportHistory());
        document.getElementById('clear-history').addEventListener('click', () => this.clearHistory());

        // Settings
        document.getElementById('lang-select').addEventListener('change', (e) => this.changeLanguage(e.target.value));
        document.getElementById('continuous-mode').addEventListener('change', (e) => this.toggleContinuousMode(e.target.checked));
        document.getElementById('auto-process').addEventListener('change', (e) => this.toggleAutoProcess(e.target.checked));
        document.getElementById('number-format').addEventListener('change', (e) => this.changeNumberFormat(e.target.value));
        document.getElementById('decimal-places').addEventListener('change', (e) => this.changeDecimalPlaces(e.target.value));

        // Example click handlers
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('example-item')) {
                this.processExampleCommand(e.target.textContent);
            }
        });
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `${tabName}-tab`);
        });

        // Refresh data when switching to certain tabs
        if (tabName === 'analytics') {
            this.renderAnalytics();
        } else if (tabName === 'history') {
            this.renderHistory();
        }
    }

    toggleVoiceRecognition() {
        if (!this.recognition) {
            this.showNotification('Voice recognition not available', 'error');
            return;
        }

        if (this.isListening) {
            this.stopListening();
        } else {
            this.startListening();
        }
    }

    async startListening() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop()); // Just checking permission
            
            document.getElementById('mic-access').textContent = 'Granted ✓';
            document.getElementById('mic-access').style.color = 'var(--color-success)';

            this.recognition.start();
        } catch (error) {
            this.showNotification('Microphone access denied', 'error');
            document.getElementById('mic-access').textContent = 'Denied ✗';
            document.getElementById('mic-access').style.color = 'var(--color-error)';
        }
    }

    stopListening() {
        if (this.recognition && this.isListening) {
            this.recognition.stop();
        }
    }

    onRecognitionStart() {
        this.isListening = true;
        const voiceBtn = document.getElementById('voice-btn');
        const voiceText = voiceBtn.querySelector('.voice-text');
        const recordingIndicator = document.getElementById('recording-indicator');
        const transcript = document.getElementById('transcript');

        voiceBtn.classList.add('listening');
        voiceText.textContent = 'STOP LISTENING';
        recordingIndicator.classList.remove('hidden');
        transcript.textContent = 'Listening for voice input...';
        transcript.classList.add('active');

        document.getElementById('voice-status').textContent = 'Listening';
        document.getElementById('voice-status').className = 'status status--warning';
        document.getElementById('mic-status').textContent = 'Active';
        document.getElementById('mic-status').className = 'status status--success';
        document.getElementById('recognition-status').textContent = 'Processing';
        document.getElementById('recognition-status').className = 'status status--warning';
    }

    onRecognitionResult(event) {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalTranscript += transcript;
            } else {
                interimTranscript += transcript;
            }
        }

        const transcriptDisplay = document.getElementById('transcript');
        transcriptDisplay.innerHTML = finalTranscript + '<span style="color: var(--color-text-secondary);">' + interimTranscript + '</span>';

        if (finalTranscript.trim()) {
            if (this.settings.autoProcess) {
                this.processVoiceCommand(finalTranscript.trim());
            }
        }
    }

    onRecognitionError(event) {
        console.error('Speech recognition error:', event.error);
        let errorMessage = 'Recognition error: ';
        
        switch (event.error) {
            case 'no-speech':
                errorMessage += 'No speech detected';
                break;
            case 'audio-capture':
                errorMessage += 'Audio capture failed';
                break;
            case 'not-allowed':
                errorMessage += 'Microphone access denied';
                break;
            case 'network':
                errorMessage += 'Network error';
                break;
            default:
                errorMessage += event.error;
        }

        this.showNotification(errorMessage, 'error');
        this.resetVoiceUI();
    }

    onRecognitionEnd() {
        this.resetVoiceUI();
        
        if (this.settings.continuousMode && this.isListening) {
            // Restart recognition for continuous mode
            setTimeout(() => {
                if (this.isListening) {
                    this.recognition.start();
                }
            }, 100);
        }
    }

    resetVoiceUI() {
        this.isListening = false;
        const voiceBtn = document.getElementById('voice-btn');
        const voiceText = voiceBtn.querySelector('.voice-text');
        const recordingIndicator = document.getElementById('recording-indicator');
        const transcript = document.getElementById('transcript');

        voiceBtn.classList.remove('listening');
        voiceText.textContent = 'START LISTENING';
        recordingIndicator.classList.add('hidden');
        transcript.classList.remove('active');

        document.getElementById('voice-status').textContent = 'Ready';
        document.getElementById('voice-status').className = 'status status--info';
        document.getElementById('mic-status').textContent = 'Ready';
        document.getElementById('mic-status').className = 'status status--info';
        document.getElementById('recognition-status').textContent = 'Standby';
        document.getElementById('recognition-status').className = 'status status--info';
    }

    processVoiceCommand(command) {
        try {
            const result = this.calculateFromVoiceInput(command);
            const operation = this.determineOperation(command);
            
            this.displayResult(result, true);
            this.addToHistory(command, result, operation);
            this.updateRecentCalculations();
            this.renderAnalytics();
            this.totalCalculations++;
            
            document.getElementById('calc-count').textContent = this.totalCalculations;
            this.showNotification('Calculation successful!', 'success');
            
        } catch (error) {
            console.error('Calculation error:', error);
            this.displayResult('Error: ' + error.message, false);
            this.showNotification('Calculation failed: ' + error.message, 'error');
        }
    }

    calculateFromVoiceInput(input) {
        const normalizedInput = this.normalizeVoiceInput(input);
        return this.evaluateExpression(normalizedInput);
    }

    normalizeVoiceInput(input) {
        let normalized = input.toLowerCase().trim();

        // Number word mappings
        const numberWords = {
            'zero': '0', 'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5',
            'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'ten': '10',
            'eleven': '11', 'twelve': '12', 'thirteen': '13', 'fourteen': '14', 'fifteen': '15',
            'sixteen': '16', 'seventeen': '17', 'eighteen': '18', 'nineteen': '19',
            'twenty': '20', 'thirty': '30', 'forty': '40', 'fifty': '50', 'sixty': '60',
            'seventy': '70', 'eighty': '80', 'ninety': '90', 'hundred': '100',
            'thousand': '1000', 'million': '1000000'
        };

        // Replace number words with digits
        for (const [word, digit] of Object.entries(numberWords)) {
            const regex = new RegExp(`\\b${word}\\b`, 'gi');
            normalized = normalized.replace(regex, digit);
        }

        // Handle compound numbers like "twenty five" = "25"
        normalized = normalized.replace(/(\d+)\s+(\d+)/g, (match, tens, ones) => {
            if (parseInt(tens) <= 90 && parseInt(ones) <= 9) {
                return (parseInt(tens) + parseInt(ones)).toString();
            }
            return match;
        });

        return normalized;
    }

    evaluateExpression(input) {
        const numbers = this.extractNumbers(input);
        if (numbers.length === 0) {
            throw new Error('No numbers found in expression');
        }

        // Basic arithmetic operations
        if (this.matchesPattern(input, ['plus', 'add', 'sum', 'and', '+'])) {
            return numbers.reduce((a, b) => a + b, 0);
        }

        if (this.matchesPattern(input, ['minus', 'subtract', 'difference', 'take away', '-'])) {
            if (numbers.length === 1) return -numbers[0];
            return numbers[0] - numbers.slice(1).reduce((a, b) => a + b, 0);
        }

        if (this.matchesPattern(input, ['times', 'multiply', 'multiplied', 'product', '×', '*'])) {
            return numbers.reduce((a, b) => a * b, 1);
        }

        if (this.matchesPattern(input, ['divided', 'divide', 'over', 'quotient', '/', '÷'])) {
            if (numbers.length < 2) throw new Error('Division requires two numbers');
            if (numbers[1] === 0) throw new Error('Cannot divide by zero');
            return numbers[0] / numbers[1];
        }

        // Advanced operations
        if (this.matchesPattern(input, ['squared'])) {
            return Math.pow(numbers[0], 2);
        }

        if (this.matchesPattern(input, ['cubed'])) {
            return Math.pow(numbers[0], 3);
        }

        if (this.matchesPattern(input, ['power', 'raised', 'to the'])) {
            if (numbers.length < 2) throw new Error('Power operation requires two numbers');
            return Math.pow(numbers[0], numbers[1]);
        }

        if (this.matchesPattern(input, ['square root', 'sqrt'])) {
            if (numbers[0] < 0) throw new Error('Cannot take square root of negative number');
            return Math.sqrt(numbers[0]);
        }

        if (this.matchesPattern(input, ['cube root'])) {
            return Math.cbrt(numbers[0]);
        }

        if (this.matchesPattern(input, ['factorial'])) {
            const n = Math.floor(numbers[0]);
            if (n < 0) throw new Error('Factorial of negative number is undefined');
            if (n > 170) throw new Error('Factorial too large');
            let result = 1;
            for (let i = 2; i <= n; i++) result *= i;
            return result;
        }

        if (this.matchesPattern(input, ['sine', 'sin'])) {
            const radians = this.matchesPattern(input, ['degrees']) ? 
                numbers[0] * Math.PI / 180 : numbers[0];
            return Math.sin(radians);
        }

        if (this.matchesPattern(input, ['cosine', 'cos'])) {
            const radians = this.matchesPattern(input, ['degrees']) ? 
                numbers[0] * Math.PI / 180 : numbers[0];
            return Math.cos(radians);
        }

        if (this.matchesPattern(input, ['tangent', 'tan'])) {
            const radians = this.matchesPattern(input, ['degrees']) ? 
                numbers[0] * Math.PI / 180 : numbers[0];
            return Math.tan(radians);
        }

        if (this.matchesPattern(input, ['logarithm', 'log'])) {
            if (numbers[0] <= 0) throw new Error('Logarithm of non-positive number is undefined');
            return Math.log10(numbers[0]);
        }

        if (this.matchesPattern(input, ['natural log', 'ln'])) {
            if (numbers[0] <= 0) throw new Error('Natural log of non-positive number is undefined');
            return Math.log(numbers[0]);
        }

        if (this.matchesPattern(input, ['absolute', 'abs'])) {
            return Math.abs(numbers[0]);
        }

        if (this.matchesPattern(input, ['percent'])) {
            if (numbers.length === 1) {
                return numbers[0] / 100;
            } else if (numbers.length >= 2) {
                return (numbers[0] / 100) * numbers[1];
            }
        }

        // Constants
        if (this.matchesPattern(input, ['pi'])) {
            if (numbers.length > 0) {
                if (this.matchesPattern(input, ['times', 'multiply'])) {
                    return Math.PI * numbers[0];
                }
                if (this.matchesPattern(input, ['squared'])) {
                    return Math.PI * Math.pow(numbers[0], 2);
                }
            }
            return Math.PI;
        }

        if (this.matchesPattern(input, ['euler', 'e'])) {
            return Math.E;
        }

        // Default: return first number if no operation detected
        return numbers[0];
    }

    matchesPattern(input, patterns) {
        return patterns.some(pattern => {
            const regex = new RegExp(`\\b${pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
            return regex.test(input);
        });
    }

    extractNumbers(input) {
        const matches = input.match(/\d+(\.\d+)?/g);
        return matches ? matches.map(n => parseFloat(n)) : [];
    }

    determineOperation(input) {
        const patterns = {
            'Addition': ['plus', 'add', 'sum'],
            'Subtraction': ['minus', 'subtract', 'difference'],
            'Multiplication': ['times', 'multiply', 'product'],
            'Division': ['divided', 'divide', 'over'],
            'Powers': ['power', 'squared', 'cubed', 'raised'],
            'Functions': ['root', 'sine', 'cos', 'tan', 'log', 'factorial', 'abs'],
            'Percentages': ['percent'],
            'Constants': ['pi', 'euler', 'e']
        };

        for (const [operation, keywords] of Object.entries(patterns)) {
            if (this.matchesPattern(input, keywords)) {
                return operation;
            }
        }

        return 'Basic';
    }

    displayResult(result, success) {
        const resultDisplay = document.getElementById('result-display');
        
        if (success) {
            const formattedResult = this.formatNumber(result);
            resultDisplay.textContent = formattedResult;
            resultDisplay.className = 'result-display success';
        } else {
            resultDisplay.textContent = result;
            resultDisplay.className = 'result-display error';
        }
    }

    formatNumber(number) {
        if (isNaN(number) || !isFinite(number)) return 'Error';
        
        const format = this.settings.numberFormat;
        const places = this.settings.decimalPlaces;
        
        switch (format) {
            case 'scientific':
                return number.toExponential(places === 'auto' ? undefined : parseInt(places));
            case 'engineering':
                const exp = Math.floor(Math.log10(Math.abs(number)) / 3) * 3;
                const mantissa = number / Math.pow(10, exp);
                return `${mantissa.toFixed(places === 'auto' ? 2 : parseInt(places))}e${exp}`;
            default:
                if (places === 'auto') {
                    return number.toString();
                }
                return parseFloat(number.toFixed(parseInt(places))).toString();
        }
    }

    addToHistory(expression, result, operation) {
        const historyItem = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            expression: expression,
            result: this.formatNumber(result),
            operation: operation,
            time: new Date().toLocaleTimeString()
        };

        this.calculationHistory.unshift(historyItem);
        
        // Keep only last 100 calculations
        if (this.calculationHistory.length > 100) {
            this.calculationHistory = this.calculationHistory.slice(0, 100);
        }
    }

    updateRecentCalculations() {
        const recentList = document.getElementById('recent-calculations');
        
        if (this.calculationHistory.length === 0) {
            recentList.innerHTML = 'No recent calculations';
            return;
        }

        const recentItems = this.calculationHistory.slice(0, 5).map(calc => 
            `<div class="recent-item">
                <span class="expression">${calc.expression}</span>
                <span class="result">${calc.result}</span>
            </div>`
        ).join('');
        
        recentList.innerHTML = recentItems;
    }

    populateVoiceExamples() {
        const examplesList = document.getElementById('voice-examples');
        const examples = this.voiceExamples.map(cmd => 
            `<div class="example-item">${cmd}</div>`
        ).join('');
        examplesList.innerHTML = examples;
    }

    processExampleCommand(exampleText) {
        // Extract command from example text (after the colon)
        const commandMatch = exampleText.match(/'([^']+)'/);
        if (commandMatch && commandMatch[1]) {
            const command = commandMatch[1];
            document.getElementById('transcript').textContent = `Processing example: ${command}`;
            setTimeout(() => this.processVoiceCommand(command), 500);
        }
    }

    renderHistory() {
        const tbody = document.getElementById('history-tbody');
        const countSpan = document.getElementById('history-count');
        
        countSpan.textContent = `Total: ${this.calculationHistory.length} records`;

        if (this.calculationHistory.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: var(--color-text-secondary);">No calculations yet</td></tr>';
            return;
        }

        const filteredHistory = this.getFilteredHistory();
        
        const rows = filteredHistory.map(calc => `
            <tr>
                <td>${calc.time}</td>
                <td>${calc.expression}</td>
                <td><strong>${calc.result}</strong></td>
                <td><span class="operation-badge">${calc.operation}</span></td>
            </tr>
        `).join('');

        tbody.innerHTML = rows;
    }

    getFilteredHistory() {
        let filtered = [...this.calculationHistory];
        
        const dateFilter = document.getElementById('date-filter').value;
        const operationFilter = document.getElementById('operation-filter').value;
        const searchFilter = document.getElementById('search-filter').value.toLowerCase();

        // Date filtering
        if (dateFilter !== 'all') {
            const now = new Date();
            const today = now.toDateString();
            
            switch (dateFilter) {
                case 'today':
                    filtered = filtered.filter(calc => 
                        new Date(calc.timestamp).toDateString() === today);
                    break;
                case 'week':
                    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    filtered = filtered.filter(calc => 
                        new Date(calc.timestamp) >= weekAgo);
                    break;
                case 'month':
                    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                    filtered = filtered.filter(calc => 
                        new Date(calc.timestamp) >= monthAgo);
                    break;
            }
        }

        // Operation filtering
        if (operationFilter !== 'all') {
            filtered = filtered.filter(calc => calc.operation === operationFilter);
        }

        // Search filtering
        if (searchFilter) {
            filtered = filtered.filter(calc =>
                calc.expression.toLowerCase().includes(searchFilter) ||
                calc.result.toLowerCase().includes(searchFilter)
            );
        }

        return filtered;
    }

    renderAnalytics() {
        const history = this.calculationHistory;
        
        // Total calculations
        document.getElementById('total-calculations').textContent = history.length;
        
        // Today's calculations
        const today = new Date().toDateString();
        const todayCount = history.filter(calc => 
            new Date(calc.timestamp).toDateString() === today).length;
        document.getElementById('today-calculations').textContent = todayCount;
        
        // Most popular operation
        const operationCounts = {};
        history.forEach(calc => {
            operationCounts[calc.operation] = (operationCounts[calc.operation] || 0) + 1;
        });
        
        const mostPopular = Object.keys(operationCounts).length > 0 ?
            Object.keys(operationCounts).reduce((a, b) => 
                operationCounts[a] > operationCounts[b] ? a : b) : 'None';
        document.getElementById('popular-operation').textContent = mostPopular;

        // Render operation chart
        this.renderOperationChart(operationCounts);
    }

    renderOperationChart(operationCounts) {
        const chartContainer = document.getElementById('operation-chart');
        chartContainer.innerHTML = '';
        
        const operations = Object.keys(operationCounts);
        const counts = Object.values(operationCounts);
        
        if (operations.length === 0) {
            chartContainer.innerHTML = '<p style="text-align: center; color: var(--color-text-secondary);">No data available</p>';
            return;
        }

        const maxCount = Math.max(...counts);
        const chartHTML = operations.map((op, index) => {
            const percentage = maxCount > 0 ? (counts[index] / maxCount) * 100 : 0;
            return `
                <div class="chart-bar">
                    <div class="chart-label">${op}:</div>
                    <div class="chart-bar-fill" style="width: ${percentage}%;"></div>
                    <span class="chart-value">${counts[index]}</span>
                </div>
            `;
        }).join('');
        
        chartContainer.innerHTML = chartHTML;
    }

    // Utility functions
    clearResult() {
        document.getElementById('result-display').textContent = 'No calculation yet';
        document.getElementById('result-display').className = 'result-display';
        document.getElementById('transcript').textContent = 'Ready for voice input...';
    }

    copyResult() {
        const result = document.getElementById('result-display').textContent;
        if (result && result !== 'No calculation yet') {
            navigator.clipboard.writeText(result).then(() => {
                this.showNotification('Result copied to clipboard!', 'success');
            }).catch(() => {
                this.showNotification('Failed to copy result', 'error');
            });
        }
    }

    exportHistory() {
        if (this.calculationHistory.length === 0) {
            this.showNotification('No calculations to export', 'info');
            return;
        }

        const csvContent = this.convertToCSV(this.calculationHistory);
        this.downloadFile(csvContent, 'voice_calculator_history.csv', 'text/csv');
        this.showNotification(`Exported ${this.calculationHistory.length} calculations`, 'success');
    }

    convertToCSV(data) {
        const headers = ['Time', 'Expression', 'Result', 'Operation'];
        const csvRows = [headers.join(',')];
        
        data.forEach(calc => {
            const row = [
                calc.time,
                `"${calc.expression}"`,
                calc.result,
                calc.operation
            ];
            csvRows.push(row.join(','));
        });
        
        return csvRows.join('\n');
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        window.URL.revokeObjectURL(url);
    }

    clearHistory() {
        if (confirm('Are you sure you want to clear all calculation history?')) {
            this.calculationHistory = [];
            this.renderHistory();
            this.renderAnalytics();
            this.updateRecentCalculations();
            this.showNotification('History cleared', 'info');
        }
    }

    // Settings functions
    loadSettings() {
        const savedSettings = localStorage.getItem('voiceCalculatorSettings');
        if (savedSettings) {
            this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
        }
        this.applySettings();
    }

    saveSettings() {
        localStorage.setItem('voiceCalculatorSettings', JSON.stringify(this.settings));
    }

    applySettings() {
        document.getElementById('lang-select').value = this.currentLanguage;
        document.getElementById('continuous-mode').checked = this.settings.continuousMode;
        document.getElementById('auto-process').checked = this.settings.autoProcess;
        document.getElementById('number-format').value = this.settings.numberFormat;
        document.getElementById('decimal-places').value = this.settings.decimalPlaces;
    }

    changeLanguage(language) {
        this.currentLanguage = language;
        if (this.recognition) {
            this.recognition.lang = language;
        }
        this.saveSettings();
        this.showNotification(`Language changed to ${language}`, 'info');
    }

    toggleContinuousMode(enabled) {
        this.settings.continuousMode = enabled;
        if (this.recognition) {
            this.recognition.continuous = enabled;
        }
        this.saveSettings();
        this.showNotification(`Continuous mode ${enabled ? 'enabled' : 'disabled'}`, 'info');
    }

    toggleAutoProcess(enabled) {
        this.settings.autoProcess = enabled;
        this.saveSettings();
        this.showNotification(`Auto process ${enabled ? 'enabled' : 'disabled'}`, 'info');
    }

    changeNumberFormat(format) {
        this.settings.numberFormat = format;
        this.saveSettings();
        this.showNotification(`Number format changed to ${format}`, 'info');
    }

    changeDecimalPlaces(places) {
        this.settings.decimalPlaces = places;
        this.saveSettings();
        this.showNotification(`Decimal places changed to ${places}`, 'info');
    }

    // Notification system
    showNotification(message, type = 'info') {
        const container = document.getElementById('notification-container');
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        container.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 4000);
    }

    // Time functions
    updateLiveTime() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('en-US', { 
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        document.getElementById('live-time').textContent = timeString;
    }

    updateSessionTime() {
        const elapsed = Math.floor((Date.now() - this.sessionStartTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        document.getElementById('session-time').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const calculator = new AIVoiceCalculator();
    
    // Make calculator globally accessible for debugging
    window.voiceCalculator = calculator;
});