// Expense Manager with Receipt Attachments
// Configuration and constants
const CONFIG = {
    MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
    ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/bmp', 'application/pdf'],
    ALLOWED_EXTENSIONS: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'pdf']
};

// Application State
let appState = {
    expenses: [],
    currentFile: null,
    nextId: 1
};

// DOM Elements
const elements = {
    expenseName: document.getElementById('expenseName'),
    expenseAmount: document.getElementById('expenseAmount'),
    expenseDescription: document.getElementById('expenseDescription'),
    receiptFile: document.getElementById('receiptFile'),
    fileName: document.getElementById('fileName'),
    receiptNotes: document.getElementById('receiptNotes'),
    addExpenseBtn: document.getElementById('addExpenseBtn'),
    clearFormBtn: document.getElementById('clearFormBtn'),
    expensesList: document.getElementById('expensesList'),
    alertContainer: document.getElementById('alertContainer'),
    viewModal: document.getElementById('viewModal'),
    viewModalTitle: document.getElementById('viewModalTitle'),
    viewModalBody: document.getElementById('viewModalBody'),
    closeViewModal: document.getElementById('closeViewModal'),
    fileInputLabel: document.querySelector('.file-input-label')
};

// Initialize event listeners
function init() {
    elements.addExpenseBtn.addEventListener('click', handleAddExpense);
    elements.clearFormBtn.addEventListener('click', handleClearForm);
    elements.receiptFile.addEventListener('change', handleFileSelect);
    elements.fileInputLabel.addEventListener('dragover', handleDragOver);
    elements.fileInputLabel.addEventListener('dragleave', handleDragLeave);
    elements.fileInputLabel.addEventListener('drop', handleDrop);
    elements.closeViewModal.addEventListener('click', closeViewModal);

    // Load initial state
    loadFromLocalStorage();
    renderExpenses();
}

// File handling
function handleFileSelect(event) {
    const files = event.target.files;
    if (files.length > 0) {
        processFile(files[0]);
    }
}

function handleDragOver(event) {
    event.preventDefault();
    event.stopPropagation();
    elements.fileInputLabel.style.borderColor = '#764ba2';
    elements.fileInputLabel.style.background = '#e6ebff';
}

function handleDragLeave(event) {
    event.preventDefault();
    event.stopPropagation();
    elements.fileInputLabel.style.borderColor = '#667eea';
    elements.fileInputLabel.style.background = '#f0f4ff';
}

function handleDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    elements.fileInputLabel.style.borderColor = '#667eea';
    elements.fileInputLabel.style.background = '#f0f4ff';

    const files = event.dataTransfer.files;
    if (files.length > 0) {
        elements.receiptFile.files = files;
        processFile(files[0]);
    }
}

function processFile(file) {
    const error = validateFile(file);
    if (error) {
        showAlert(error, 'error');
        appState.currentFile = null;
        elements.fileName.textContent = '';
        elements.receiptFile.value = '';
        return;
    }

    appState.currentFile = {
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: file.lastModified,
        data: null // Will be populated on form submission
    };

    // Convert file to base64 for storage
    const reader = new FileReader();
    reader.onload = (event) => {
        appState.currentFile.data = event.target.result;
    };
    reader.readAsDataURL(file);

    updateFileDisplay();
}

function validateFile(file) {
    // Check file size
    if (file.size > CONFIG.MAX_FILE_SIZE) {
        return `File size (${formatFileSize(file.size)}) exceeds maximum of ${formatFileSize(CONFIG.MAX_FILE_SIZE)}`;
    }

    // Check file type
    if (!CONFIG.ALLOWED_TYPES.includes(file.type)) {
        const extension = file.name.split('.').pop().toLowerCase();
        if (!CONFIG.ALLOWED_EXTENSIONS.includes(extension)) {
            return `File type "${file.type || 'unknown'}" is not supported. Please use JPG, PNG, GIF, BMP, or PDF.`;
        }
    }

    return null;
}

function updateFileDisplay() {
    if (appState.currentFile) {
        elements.fileName.textContent = `✓ ${appState.currentFile.name} (${formatFileSize(appState.currentFile.size)})`;
        elements.fileName.style.color = '#4caf50';
    }
}

// Expense handling
function handleAddExpense() {
    // Validate required fields
    if (!elements.expenseName.value.trim()) {
        showAlert('Please enter an expense name', 'error');
        return;
    }

    if (!elements.expenseAmount.value || parseFloat(elements.expenseAmount.value) < 0) {
        showAlert('Please enter a valid amount', 'error');
        return;
    }

    const expense = {
        id: appState.nextId++,
        name: elements.expenseName.value.trim(),
        amount: parseFloat(elements.expenseAmount.value),
        description: elements.expenseDescription.value.trim(),
        createdAt: new Date().toISOString(),
        attachment: appState.currentFile ? {
            filename: appState.currentFile.name,
            size: appState.currentFile.size,
            type: appState.currentFile.type,
            data: appState.currentFile.data,
            notes: elements.receiptNotes.value.trim(),
            verified: false,
            addedAt: new Date().toISOString()
        } : null
    };

    appState.expenses.unshift(expense);
    saveToLocalStorage();
    renderExpenses();
    handleClearForm();
    showAlert('Expense added successfully!', 'success');
}

function handleClearForm() {
    elements.expenseName.value = '';
    elements.expenseAmount.value = '';
    elements.expenseDescription.value = '';
    elements.receiptFile.value = '';
    elements.receiptNotes.value = '';
    elements.fileName.textContent = '';
    appState.currentFile = null;
}

function handleRemoveExpense(expenseId) {
    if (confirm('Are you sure you want to delete this expense?')) {
        appState.expenses = appState.expenses.filter(e => e.id !== expenseId);
        saveToLocalStorage();
        renderExpenses();
        showAlert('Expense deleted', 'success');
    }
}

function handleVerifyAttachment(expenseId) {
    const expense = appState.expenses.find(e => e.id === expenseId);
    if (expense && expense.attachment) {
        expense.attachment.verified = true;
        saveToLocalStorage();
        renderExpenses();
        showAlert('Receipt marked as verified', 'success');
    }
}

function handleRemoveAttachment(expenseId) {
    if (confirm('Are you sure you want to remove the receipt attachment?')) {
        const expense = appState.expenses.find(e => e.id === expenseId);
        if (expense) {
            expense.attachment = null;
            saveToLocalStorage();
            renderExpenses();
            showAlert('Receipt attachment removed', 'success');
        }
    }
}

function handleViewAttachment(expenseId) {
    const expense = appState.expenses.find(e => e.id === expenseId);
    if (!expense || !expense.attachment) return;

    const attachment = expense.attachment;
    const body = document.getElementById('viewModalBody');
    body.innerHTML = '';

    if (attachment.type.startsWith('image/')) {
        const img = document.createElement('img');
        img.src = attachment.data;
        img.className = 'preview-image';
        body.appendChild(img);
    } else if (attachment.type === 'application/pdf') {
        const embed = document.createElement('embed');
        embed.src = attachment.data;
        embed.type = 'application/pdf';
        embed.style.width = '100%';
        embed.style.height = '600px';
        embed.style.borderRadius = '4px';
        body.appendChild(embed);
    } else {
        const p = document.createElement('p');
        p.className = 'preview-text';
        p.textContent = 'Preview not available for this file type';
        body.appendChild(p);
    }

    if (attachment.notes) {
        const notesDiv = document.createElement('div');
        notesDiv.className = 'attachment-notes';
        notesDiv.innerHTML = '<strong>Notes:</strong><br>' + escapeHtml(attachment.notes);
        body.appendChild(notesDiv);
    }

    elements.viewModalTitle.textContent = `Receipt: ${attachment.filename}`;
    elements.viewModal.classList.add('active');
}

function handleDownloadAttachment(expenseId) {
    const expense = appState.expenses.find(e => e.id === expenseId);
    if (!expense || !expense.attachment) return;

    const attachment = expense.attachment;
    const link = document.createElement('a');
    link.href = attachment.data;
    link.download = attachment.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function closeViewModal() {
    elements.viewModal.classList.remove('active');
}

// Rendering
function renderExpenses() {
    if (appState.expenses.length === 0) {
        elements.expensesList.innerHTML = '<div class="no-expenses">No expenses yet. Add one to get started! 📝</div>';
        return;
    }

    elements.expensesList.innerHTML = appState.expenses.map(expense => `
        <div class="expense-item">
            <div class="expense-header">
                <div>
                    <div class="expense-title">${escapeHtml(expense.name)}</div>
                    <div class="expense-meta">
                        <span>📅 ${formatDate(expense.createdAt)}</span>
                        <span>📍 ID: ${expense.id}</span>
                    </div>
                </div>
                <div class="expense-amount">$${expense.amount.toFixed(2)}</div>
            </div>

            ${expense.description ? `<div class="expense-description">${escapeHtml(expense.description)}</div>` : ''}

            ${renderAttachmentSection(expense)}

            <div style="margin-top: 12px; display: flex; gap: 8px;">
                <button class="btn-danger btn-small" onclick="handleRemoveExpense(${expense.id})">Remove Expense</button>
            </div>
        </div>
    `).join('');
}

function renderAttachmentSection(expense) {
    if (!expense.attachment) {
        return `
            <div class="attachment-section">
                <div class="empty-state">📎 No receipt attached</div>
            </div>
        `;
    }

    const attachment = expense.attachment;
    const fileIcon = getFileIcon(attachment.type);
    const statusBadge = attachment.verified
        ? '<span class="status-badge status-verified"><span class="status-icon">✓</span> Verified</span>'
        : '<span class="status-badge status-pending"><span class="status-icon">⏱</span> Pending Verification</span>';

    return `
        <div class="attachment-section">
            <div class="attachment-header">
                <span>📎 Receipt Attached</span>
                ${statusBadge}
            </div>
            <div class="attachment-item">
                <div class="attachment-info">
                    <div class="attachment-icon">${fileIcon}</div>
                    <div class="attachment-details">
                        <div class="attachment-name">${escapeHtml(attachment.filename)}</div>
                        <div class="attachment-size">${formatFileSize(attachment.size)}</div>
                    </div>
                </div>
                <div class="attachment-actions">
                    <button class="btn-view" onclick="handleViewAttachment(${expense.id})">View</button>
                    <button class="btn-download" onclick="handleDownloadAttachment(${expense.id})">Download</button>
                    <button class="btn-remove" onclick="handleRemoveAttachment(${expense.id})">Remove</button>
                </div>
            </div>
            ${attachment.notes ? `<div class="attachment-notes"><strong>📝 Notes:</strong><br>${escapeHtml(attachment.notes)}</div>` : ''}
            ${!attachment.verified ? `
                <div style="margin-top: 8px;">
                    <button class="verify-btn" onclick="handleVerifyAttachment(${expense.id})">✓ Verify Receipt</button>
                </div>
            ` : ''}
        </div>
    `;
}

// Utility functions
function getFileIcon(mimeType) {
    if (mimeType === 'application/pdf') {
        return '📄';
    } else if (mimeType.startsWith('image/')) {
        return '🖼️';
    } else {
        return '📎';
    }
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return (bytes / Math.pow(k, i)).toFixed(2) + ' ' + sizes[i];
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(date);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showAlert(message, type) {
    const alertId = 'alert-' + Date.now();
    const alertHtml = `
        <div class="alert alert-${type}" id="${alertId}">
            ${type === 'error' ? '❌' : '✅'} ${message}
        </div>
    `;
    elements.alertContainer.insertAdjacentHTML('beforeend', alertHtml);

    // Auto-remove alert after 4 seconds
    setTimeout(() => {
        const alertElement = document.getElementById(alertId);
        if (alertElement) {
            alertElement.style.opacity = '0';
            alertElement.style.transition = 'opacity 0.3s';
            setTimeout(() => alertElement.remove(), 300);
        }
    }, 4000);
}

// Local Storage
function saveToLocalStorage() {
    const data = {
        expenses: appState.expenses,
        nextId: appState.nextId
    };
    try {
        localStorage.setItem('expenseManager', JSON.stringify(data));
    } catch (error) {
        console.error('Failed to save to localStorage:', error);
        showAlert('Failed to save expenses. Storage quota may be exceeded.', 'error');
    }
}

function loadFromLocalStorage() {
    try {
        const data = localStorage.getItem('expenseManager');
        if (data) {
            const parsed = JSON.parse(data);
            appState.expenses = parsed.expenses || [];
            appState.nextId = parsed.nextId || 1;
        }
    } catch (error) {
        console.error('Failed to load from localStorage:', error);
        appState.expenses = [];
        appState.nextId = 1;
    }
}

// Modal event listeners
elements.viewModal.addEventListener('click', (event) => {
    if (event.target === elements.viewModal) {
        closeViewModal();
    }
});

// Close modal on Escape key
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && elements.viewModal.classList.contains('active')) {
        closeViewModal();
    }
});

// Initialize the application
document.addEventListener('DOMContentLoaded', init);
