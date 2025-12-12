// Settlement Calculator - Core calculation utilities
class SettlementCalculator {
    constructor() {
        this.participants = new Set();
        this.expenses = [];
    }

    // Add a participant
    addParticipant(name) {
        if (name.trim() && !this.participants.has(name.trim())) {
            this.participants.add(name.trim());
            return true;
        }
        return false;
    }

    // Remove a participant
    removeParticipant(name) {
        this.participants.delete(name);
        // Remove participant from existing expenses
        this.expenses.forEach(expense => {
            expense.participants = expense.participants.filter(p => p !== name);
            if (expense.payer === name) {
                expense.payer = '';
            }
        });
        this.expenses = this.expenses.filter(expense => expense.participants.length > 0);
    }

    // Add an expense
    addExpense(description, amount, payer, participants) {
        const expense = {
            id: Date.now(),
            description,
            amount: parseFloat(amount),
            payer,
            participants: [...participants]
        };
        this.expenses.push(expense);
        return expense;
    }

    // Calculate net balance for each participant
    calculateBalances() {
        const balances = {};
        
        // Initialize all participants with 0 balance
        this.participants.forEach(participant => {
            balances[participant] = 0;
        });

        // Calculate what each person paid and owes
        this.expenses.forEach(expense => {
            const perPersonAmount = expense.amount / expense.participants.length;
            
            // Add to what the payer paid
            if (expense.payer && this.participants.has(expense.payer)) {
                balances[expense.payer] += expense.amount;
            }

            // Subtract what each participant owes
            expense.participants.forEach(participant => {
                if (this.participants.has(participant)) {
                    balances[participant] -= perPersonAmount;
                }
            });
        });

        return balances;
    }

    // Generate settlement transactions
    generateSettlements() {
        const balances = this.calculateBalances();
        
        // Separate creditors (positive balance) and debtors (negative balance)
        const creditors = [];
        const debtors = [];
        
        Object.entries(balances).forEach(([name, balance]) => {
            const roundedBalance = Math.round(balance * 100) / 100;
            
            if (roundedBalance > 0.005) { // Positive balance (owed money)
                creditors.push({ name, amount: roundedBalance });
            } else if (roundedBalance < -0.005) { // Negative balance (owes money)
                debtors.push({ name, amount: -roundedBalance }); // Make positive for owed amount
            }
        });

        // Sort by amount (largest first)
        creditors.sort((a, b) => b.amount - a.amount);
        debtors.sort((a, b) => b.amount - a.amount);

        const transactions = [];
        let i = 0, j = 0;

        // Match debtors to creditors
        while (i < debtors.length && j < creditors.length) {
            const debtor = debtors[i];
            const creditor = creditors[j];
            
            const settlementAmount = Math.min(debtor.amount, creditor.amount);
            
            transactions.push({
                from: debtor.name,
                to: creditor.name,
                amount: Math.round(settlementAmount * 100) / 100
            });

            // Update remaining amounts
            debtor.amount -= settlementAmount;
            creditor.amount -= settlementAmount;

            // Move to next person if fully settled
            if (debtor.amount < 0.005) i++;
            if (creditor.amount < 0.005) j++;
        }

        return transactions;
    }

    // Generate detailed calculation explanation
    generateExplanation() {
        const balances = this.calculateBalances();
        const transactions = this.generateSettlements();
        
        const explanation = {
            expenses: this.expenses.map(expense => ({
                description: expense.description,
                amount: expense.amount,
                payer: expense.payer,
                perPersonAmount: Math.round((expense.amount / expense.participants.length) * 100) / 100,
                participants: expense.participants
            })),
            balances: Object.entries(balances).map(([name, balance]) => ({
                name,
                balance: Math.round(balance * 100) / 100,
                status: balance > 0.005 ? 'is owed' : balance < -0.005 ? 'owes' : 'is settled'
            })),
            transactions
        };

        return explanation;
    }
}

// UI Controller
class SettlementUI {
    constructor() {
        this.calculator = new SettlementCalculator();
        this.initializeEventListeners();
        this.loadSampleData();
        this.updateDisplay();
    }

    initializeEventListeners() {
        // Participant form
        document.getElementById('participantForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('participantName').value;
            if (this.calculator.addParticipant(name)) {
                document.getElementById('participantName').value = '';
                this.updateDisplay();
            }
        });

        // Expense form
        document.getElementById('expenseForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addExpense();
        });

        // Toggle explanation
        document.getElementById('toggleExplanation').addEventListener('click', () => {
            const explanation = document.getElementById('explanation');
            const icon = document.getElementById('explanationIcon');
            
            if (explanation.classList.contains('hidden')) {
                explanation.classList.remove('hidden');
                icon.textContent = '▲';
            } else {
                explanation.classList.add('hidden');
                icon.textContent = '▼';
            }
        });
    }

    loadSampleData() {
        // Add sample participants
        ['Alice', 'Bob', 'Charlie'].forEach(name => {
            this.calculator.addParticipant(name);
        });

        // Add sample expenses
        this.calculator.addExpense('Dinner at restaurant', 60.00, 'Alice', ['Alice', 'Bob', 'Charlie']);
        this.calculator.addExpense('Movie tickets', 30.00, 'Bob', ['Alice', 'Bob']);
        this.calculator.addExpense('Gas', 45.00, 'Charlie', ['Alice', 'Bob', 'Charlie']);
        this.calculator.addExpense('Coffee', 12.00, 'Alice', ['Alice']);
    }

    addExpense() {
        const description = document.getElementById('expenseDescription').value;
        const amount = document.getElementById('expenseAmount').value;
        const payer = document.getElementById('expensePayer').value;
        const participants = Array.from(document.getElementById('expenseParticipants').selectedOptions)
            .map(option => option.value);

        if (description && amount && payer && participants.length > 0) {
            this.calculator.addExpense(description, amount, payer, participants);
            
            // Clear form
            document.getElementById('expenseForm').reset();
            this.updateDisplay();
        }
    }

    removeParticipant(name) {
        if (confirm(`Remove ${name} from all expenses?`)) {
            this.calculator.removeParticipant(name);
            this.updateDisplay();
        }
    }

    removeExpense(id) {
        this.calculator.expenses = this.calculator.expenses.filter(expense => expense.id !== id);
        this.updateDisplay();
    }

    updateDisplay() {
        this.updateParticipants();
        this.updateExpenses();
        this.updateBalances();
        this.updateSettlements();
        this.updateExplanation();
    }

    updateParticipants() {
        const participantsList = document.getElementById('participantsList');
        const expensePayer = document.getElementById('expensePayer');
        const expenseParticipants = document.getElementById('expenseParticipants');

        // Clear existing content
        participantsList.innerHTML = '';
        expensePayer.innerHTML = '<option value="">Who paid?</option>';
        expenseParticipants.innerHTML = '';

        // Add participants
        this.calculator.participants.forEach(participant => {
            // Participant badges
            const badge = document.createElement('div');
            badge.className = 'bg-green-200 text-green-800 px-3 py-1 rounded-full text-sm flex items-center gap-2';
            badge.innerHTML = `
                ${participant}
                <button onclick="ui.removeParticipant('${participant}')" 
                        class="text-green-600 hover:text-green-800 font-bold">×</button>
            `;
            participantsList.appendChild(badge);

            // Dropdown options
            const option1 = document.createElement('option');
            option1.value = participant;
            option1.textContent = participant;
            expensePayer.appendChild(option1);

            const option2 = document.createElement('option');
            option2.value = participant;
            option2.textContent = participant;
            expenseParticipants.appendChild(option2);
        });
    }

    updateExpenses() {
        const expensesList = document.getElementById('expensesList');
        
        if (this.calculator.expenses.length === 0) {
            expensesList.innerHTML = '<p class="text-gray-500 text-center py-4">No expenses added yet.</p>';
            return;
        }

        expensesList.innerHTML = this.calculator.expenses.map(expense => `
            <div class="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                    <div class="font-medium">${expense.description}</div>
                    <div class="text-sm text-gray-600">
                        ${expense.payer} paid $${expense.amount.toFixed(2)} 
                        for ${expense.participants.join(', ')}
                        ($${(expense.amount / expense.participants.length).toFixed(2)} each)
                    </div>
                </div>
                <button onclick="ui.removeExpense(${expense.id})" 
                        class="text-red-600 hover:text-red-800 font-bold">×</button>
            </div>
        `).join('');
    }

    updateBalances() {
        const balancesGrid = document.getElementById('balancesGrid');
        const balances = this.calculator.calculateBalances();

        balancesGrid.innerHTML = Object.entries(balances).map(([name, balance]) => {
            const roundedBalance = Math.round(balance * 100) / 100;
            let balanceClass, balanceText, statusIcon;

            if (roundedBalance > 0.005) {
                balanceClass = 'balance-positive';
                balanceText = `+$${roundedBalance.toFixed(2)}`;
                statusIcon = '↗️';
            } else if (roundedBalance < -0.005) {
                balanceClass = 'balance-negative';
                balanceText = `-$${Math.abs(roundedBalance).toFixed(2)}`;
                statusIcon = '↘️';
            } else {
                balanceClass = 'balance-settled';
                balanceText = '$0.00';
                statusIcon = '✓';
            }

            return `
                <div class="settlement-row ${balanceClass}">
                    <div class="flex items-center gap-2">
                        <span>${statusIcon}</span>
                        <span class="font-medium">${name}</span>
                    </div>
                    <span class="font-bold">${balanceText}</span>
                </div>
            `;
        }).join('');
    }

    updateSettlements() {
        const settlementTransactions = document.getElementById('settlementTransactions');
        const transactions = this.calculator.generateSettlements();

        if (transactions.length === 0) {
            settlementTransactions.innerHTML = `
                <div class="text-center py-4 text-gray-500">
                    All settled up! 🎉
                </div>
            `;
            return;
        }

        settlementTransactions.innerHTML = transactions.map(transaction => `
            <div class="settlement-row bg-blue-50 border-blue-200">
                <span class="text-gray-700">
                    <strong>${transaction.from}</strong> owes <strong>${transaction.to}</strong>
                </span>
                <span class="owed-amount">$${transaction.amount.toFixed(2)}</span>
            </div>
        `).join('');
    }

    updateExplanation() {
        const explanation = this.calculator.generateExplanation();
        const calculationSteps = document.getElementById('calculationSteps');
        const sampleCalculation = document.getElementById('sampleCalculation');

        // Step-by-step breakdown
        calculationSteps.innerHTML = `
            <div><strong>1.</strong> Each expense is split equally among its participants</div>
            <div><strong>2.</strong> We calculate what each person paid vs what they owe</div>
            <div><strong>3.</strong> People with positive balances are owed money</div>
            <div><strong>4.</strong> People with negative balances need to pay</div>
            <div><strong>5.</strong> We match debtors to creditors to minimize transactions</div>
        `;

        // Sample calculation with actual data
        if (explanation.expenses.length > 0) {
            const expenseDetails = explanation.expenses.map(expense => 
                `• ${expense.description}: $${expense.amount.toFixed(2)} paid by ${expense.payer}, ` +
                `split ${expense.participants.length} ways = $${expense.perPersonAmount.toFixed(2)} each`
            ).join('<br>');

            const balanceDetails = explanation.balances.map(balance => 
                `${balance.name}: ${balance.status} $${Math.abs(balance.balance).toFixed(2)}`
            ).join('<br>');

            sampleCalculation.innerHTML = `
                <div class="mb-3"><strong>Sample expenses:</strong><br>${expenseDetails}</div>
                <div><strong>Final balances:</strong><br>${balanceDetails}</div>
            `;
        }
    }
}

// Initialize the application
const ui = new SettlementUI();