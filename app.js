'use strict';

const STORAGE_KEY = 'payment_integration_ui_v1';

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatMoney(amountCents) {
  const amount = (amountCents / 100).toFixed(2);
  return `$${amount}`;
}

function parseAmountToCents(amountStr) {
  const n = Number(amountStr);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
}

function mask(value, visibleEnd = 4) {
  const s = String(value || '').trim();
  if (!s) return '';
  if (s.length <= visibleEnd) return `${'*'.repeat(Math.max(0, s.length))}`;
  return `${'*'.repeat(s.length - visibleEnd)}${s.slice(-visibleEnd)}`;
}

function validateBankDetails(bank) {
  const errors = {};

  const accountName = String(bank.accountName || '').trim();
  const accountNumber = String(bank.accountNumber || '').trim();
  const routingIfsc = String(bank.routingIfsc || '').trim();
  const notes = String(bank.notes || '').trim();

  if (!accountName) errors.accountName = 'Account name is required.';

  if (!accountNumber) {
    errors.accountNumber = 'Account number is required.';
  } else if (!/^\d{6,20}$/.test(accountNumber)) {
    errors.accountNumber = 'Use 6–20 digits.';
  }

  if (!routingIfsc) {
    errors.routingIfsc = 'Routing / IFSC is required.';
  } else if (!/^(\d{9}|[A-Za-z]{4}0[A-Za-z0-9]{6})$/.test(routingIfsc)) {
    errors.routingIfsc = 'Use a 9-digit routing number or a valid IFSC (e.g. HDFC0123456).';
  }

  if (notes.length > 200) errors.notes = 'Notes must be 200 characters or less.';

  return errors;
}

function createParticipant(name) {
  return {
    id: createId(),
    name,
    bank: {
      accountName: '',
      accountNumber: '',
      routingIfsc: '',
      notes: '',
    },
    bankSavedAt: null,
  };
}

function createSettlement(fromId, toId, amountCents) {
  return {
    id: createId(),
    fromId,
    toId,
    amountCents,
    createdAt: Date.now(),
  };
}

function getDefaultState() {
  const alice = createParticipant('Alice');
  const bob = createParticipant('Bob');
  const charlie = createParticipant('Charlie');

  return {
    participants: [alice, bob, charlie],
    settlements: [
      createSettlement(alice.id, bob.id, 1250),
      createSettlement(charlie.id, bob.id, 900),
    ],
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);

    if (!parsed || typeof parsed !== 'object') return getDefaultState();
    if (!Array.isArray(parsed.participants) || !Array.isArray(parsed.settlements)) return getDefaultState();

    return parsed;
  } catch {
    return getDefaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function showToast(message) {
  if (!message) return;
  dom.toast.textContent = message;
  dom.toast.classList.add('toast--show');

  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    dom.toast.classList.remove('toast--show');
  }, 1800);
}

async function copyTextToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied to clipboard.');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Copied to clipboard.');
    } finally {
      document.body.removeChild(ta);
    }
  }
}

function findParticipant(id) {
  return state.participants.find((p) => p.id === id) || null;
}

function renderParticipantOptions() {
  const options = state.participants
    .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`)
    .join('');

  dom.settlementFrom.innerHTML = options;
  dom.settlementTo.innerHTML = options;

  if (state.participants.length >= 2 && dom.settlementFrom.value === dom.settlementTo.value) {
    const other = state.participants.find((p) => p.id !== dom.settlementFrom.value);
    if (other) dom.settlementTo.value = other.id;
  }

  const disabled = state.participants.length < 2;
  dom.addSettlementForm.querySelectorAll('select,input,button').forEach((el) => {
    el.disabled = disabled;
  });

  const errorEl = dom.addSettlementForm.querySelector('[data-error-for="addSettlement"]');
  if (errorEl) {
    errorEl.textContent = disabled ? 'Add at least two participants to create a settlement.' : '';
  }
}

function renderParticipants() {
  dom.participants.innerHTML = state.participants
    .map((p) => {
      const bankErrors = ui.bankFormErrors[p.id] || {};

      const saved = p.bankSavedAt ? new Date(p.bankSavedAt).toLocaleString() : null;

      return `
        <div class="participant" data-participant-id="${escapeHtml(p.id)}">
          <div class="participant__header">
            <div>
              <div class="participant__name">${escapeHtml(p.name)}</div>
              <div class="participant__meta">${saved ? 'Bank details saved: ' + escapeHtml(saved) + ' (browser only)' : 'No bank details saved yet.'}</div>
            </div>
            <div class="row">
              <button class="btn btn--danger" type="button" data-action="remove-participant" data-participant-id="${escapeHtml(p.id)}">Remove</button>
            </div>
          </div>

          <form class="bankForm" data-participant-id="${escapeHtml(p.id)}" autocomplete="off">
            <div class="participant__grid">
              <div class="field">
                <label for="accountName_${escapeHtml(p.id)}">Account name</label>
                <input id="accountName_${escapeHtml(p.id)}" name="accountName" type="text" class="${bankErrors.accountName ? 'input--error' : ''}" value="${escapeHtml(p.bank.accountName)}" placeholder="e.g. Alice Smith" />
                <div class="field__error">${escapeHtml(bankErrors.accountName || '')}</div>
              </div>
              <div class="field">
                <label for="accountNumber_${escapeHtml(p.id)}">Account number</label>
                <input id="accountNumber_${escapeHtml(p.id)}" name="accountNumber" inputmode="numeric" type="text" class="${bankErrors.accountNumber ? 'input--error' : ''}" value="${escapeHtml(p.bank.accountNumber)}" placeholder="Digits only" />
                <div class="field__error">${escapeHtml(bankErrors.accountNumber || '')}</div>
              </div>
              <div class="field">
                <label for="routingIfsc_${escapeHtml(p.id)}">Routing / IFSC</label>
                <input id="routingIfsc_${escapeHtml(p.id)}" name="routingIfsc" type="text" class="${bankErrors.routingIfsc ? 'input--error' : ''}" value="${escapeHtml(p.bank.routingIfsc)}" placeholder="9-digit routing or IFSC" />
                <div class="field__error">${escapeHtml(bankErrors.routingIfsc || '')}</div>
              </div>
              <div class="field">
                <label for="notes_${escapeHtml(p.id)}">Notes (optional)</label>
                <input id="notes_${escapeHtml(p.id)}" name="notes" type="text" class="${bankErrors.notes ? 'input--error' : ''}" value="${escapeHtml(p.bank.notes)}" placeholder="Optional memo" />
                <div class="field__error">${escapeHtml(bankErrors.notes || '')}</div>
              </div>
            </div>
            <div class="row" style="margin-top: 12px; justify-content: flex-end">
              <button class="btn" type="submit">Save bank details</button>
            </div>
          </form>
        </div>
      `;
    })
    .join('');
}

function formatBankInfoForCopy(participant) {
  const bank = participant.bank || {};

  return [
    `Participant: ${participant.name}`,
    `Account name: ${bank.accountName || ''}`,
    `Account number: ${bank.accountNumber || ''}`,
    `Routing/IFSC: ${bank.routingIfsc || ''}`,
    bank.notes ? `Notes: ${bank.notes}` : null,
    '',
    '---',
    'Mock/Demo: stored and generated client-side only. Do not use real bank details.',
  ]
    .filter(Boolean)
    .join('\n');
}

function buildMockPaymentPayload(settlement) {
  const from = findParticipant(settlement.fromId);
  const to = findParticipant(settlement.toId);

  return JSON.stringify({
    demo: true,
    type: 'MOCK_BANK_TRANSFER',
    settlementId: settlement.id,
    amountCents: settlement.amountCents,
    payer: from ? { id: from.id, name: from.name } : null,
    payee: to
      ? {
          id: to.id,
          name: to.name,
          bank: {
            accountName: to.bank.accountName,
            accountNumber: to.bank.accountNumber,
            routingIfsc: to.bank.routingIfsc,
            notes: to.bank.notes,
          },
        }
      : null,
    generatedAt: Date.now(),
  });
}

function renderSettlements() {
  if (!state.settlements.length) {
    dom.settlements.innerHTML = '<p class="muted">No settlements yet.</p>';
    return;
  }

  dom.settlements.innerHTML = `
    <div class="settlements">
      ${state.settlements
        .map((s) => {
          const from = findParticipant(s.fromId);
          const to = findParticipant(s.toId);

          const toBankErrors = to ? validateBankDetails(to.bank) : { missing: true };
          const hasPayeeBank = to && Object.keys(toBankErrors).length === 0 && Boolean(to.bankSavedAt);

          const payeeLine = to
            ? `${escapeHtml(to.bank.accountName || to.name)} · Acct ${escapeHtml(mask(to.bank.accountNumber))}`
            : 'Unknown payee';

          return `
            <div class="settlement" data-settlement-id="${escapeHtml(s.id)}">
              <div>
                <div class="settlement__title">${escapeHtml(from ? from.name : 'Unknown')} → ${escapeHtml(to ? to.name : 'Unknown')}</div>
                <div class="settlement__subtitle">Payee: ${payeeLine}</div>
              </div>
              <div>
                <div class="settlement__title">Amount</div>
                <div class="settlement__subtitle">${escapeHtml(formatMoney(s.amountCents))}</div>
              </div>
              <div>
                <div class="settlement__title">Options</div>
                <div class="settlement__subtitle">Bank transfer · QR</div>
              </div>
              <div class="actions">
                <button class="btn" type="button" data-action="copy-bank" data-settlement-id="${escapeHtml(s.id)}" ${hasPayeeBank ? '' : 'disabled'}>
                  Copy bank info
                </button>
                <button class="btn" type="button" data-action="show-qr" data-settlement-id="${escapeHtml(s.id)}" ${hasPayeeBank ? '' : 'disabled'}>
                  Show QR
                </button>
                <button class="btn btn--ghost" type="button" data-action="remove-settlement" data-settlement-id="${escapeHtml(s.id)}">
                  Remove
                </button>
                ${hasPayeeBank ? '' : '<div class="settlement__subtitle" style="text-align: right">Payee bank details missing/invalid</div>'}
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

function openModal() {
  dom.qrModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  dom.qrModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  dom.qrPreview.innerHTML = '';
  dom.qrPayload.value = '';
  ui.currentQrPayload = '';
}

async function showQrForSettlement(settlementId) {
  const settlement = state.settlements.find((s) => s.id === settlementId);
  if (!settlement) return;

  const to = findParticipant(settlement.toId);
  if (!to) {
    showToast('Payee not found.');
    return;
  }

  const errors = validateBankDetails(to.bank);
  if (Object.keys(errors).length) {
    showToast('Payee bank details are missing or invalid.');
    return;
  }

  const payload = buildMockPaymentPayload(settlement);
  ui.currentQrPayload = payload;

  dom.qrTitle.textContent = `Pay ${to.name} ${formatMoney(settlement.amountCents)}`;
  dom.qrPayload.value = payload;

  openModal();

  dom.qrPreview.textContent = 'Generating QR…';

  if (!window.QRCode || typeof window.QRCode.toDataURL !== 'function') {
    dom.qrPreview.textContent = 'QR library failed to load.';
    return;
  }

  try {
    const dataUrl = await window.QRCode.toDataURL(payload, { width: 260, margin: 1 });
    dom.qrPreview.innerHTML = `<img alt="Payment QR" src="${dataUrl}" />`;
  } catch {
    dom.qrPreview.textContent = 'Failed to generate QR.';
  }
}

function renderAll() {
  renderParticipantOptions();
  renderParticipants();
  renderSettlements();
}

const dom = {
  addParticipantForm: document.getElementById('addParticipantForm'),
  participants: document.getElementById('participants'),
  resetDemoBtn: document.getElementById('resetDemoBtn'),
  addSettlementForm: document.getElementById('addSettlementForm'),
  settlementFrom: document.getElementById('settlementFrom'),
  settlementTo: document.getElementById('settlementTo'),
  settlementAmount: document.getElementById('settlementAmount'),
  settlements: document.getElementById('settlements'),
  toast: document.getElementById('toast'),
  qrModal: document.getElementById('qrModal'),
  qrTitle: document.getElementById('qrTitle'),
  qrPreview: document.getElementById('qrPreview'),
  qrPayload: document.getElementById('qrPayload'),
  copyQrPayloadBtn: document.getElementById('copyQrPayloadBtn'),
};

let toastTimer = null;

const ui = {
  bankFormErrors: {},
  currentQrPayload: '',
};

let state = loadState();
renderAll();

// Participant: add

dom.addParticipantForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const nameInput = dom.addParticipantForm.querySelector('input[name="name"]');
  const name = String(nameInput.value || '').trim();
  const errorEl = dom.addParticipantForm.querySelector('[data-error-for="participantName"]');

  if (!name) {
    if (errorEl) errorEl.textContent = 'Name is required.';
    nameInput.classList.add('input--error');
    return;
  }

  if (state.participants.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
    if (errorEl) errorEl.textContent = 'That participant already exists.';
    nameInput.classList.add('input--error');
    return;
  }

  if (errorEl) errorEl.textContent = '';
  nameInput.classList.remove('input--error');

  state.participants.push(createParticipant(name));
  saveState();

  nameInput.value = '';
  renderAll();
  showToast('Participant added.');
});

// Participant: remove (delegated)

dom.participants.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;

  const action = btn.getAttribute('data-action');
  const participantId = btn.getAttribute('data-participant-id');

  if (action === 'remove-participant' && participantId) {
    state.participants = state.participants.filter((p) => p.id !== participantId);
    state.settlements = state.settlements.filter((s) => s.fromId !== participantId && s.toId !== participantId);

    delete ui.bankFormErrors[participantId];

    saveState();
    renderAll();
    showToast('Participant removed.');
  }
});

// Participant: save bank details (delegated)

dom.participants.addEventListener('submit', (e) => {
  const form = e.target.closest('form.bankForm');
  if (!form) return;

  e.preventDefault();

  const participantId = form.getAttribute('data-participant-id');
  const participant = findParticipant(participantId);
  if (!participant) return;

  const bank = {
    accountName: form.elements.accountName?.value || '',
    accountNumber: form.elements.accountNumber?.value || '',
    routingIfsc: form.elements.routingIfsc?.value || '',
    notes: form.elements.notes?.value || '',
  };

  const errors = validateBankDetails(bank);
  ui.bankFormErrors[participantId] = errors;

  if (Object.keys(errors).length) {
    renderParticipants();
    showToast('Fix validation errors before saving.');
    return;
  }

  participant.bank = {
    accountName: String(bank.accountName).trim(),
    accountNumber: String(bank.accountNumber).trim(),
    routingIfsc: String(bank.routingIfsc).trim(),
    notes: String(bank.notes).trim(),
  };
  participant.bankSavedAt = Date.now();

  ui.bankFormErrors[participantId] = {};

  saveState();
  renderAll();
  showToast('Bank details saved (browser only).');
});

// Settlement: add

dom.addSettlementForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const fromId = dom.settlementFrom.value;
  const toId = dom.settlementTo.value;
  const amountCents = parseAmountToCents(dom.settlementAmount.value);

  const errorEl = dom.addSettlementForm.querySelector('[data-error-for="addSettlement"]');

  if (!fromId || !toId || !amountCents) {
    if (errorEl) errorEl.textContent = 'Select payer/payee and enter an amount.';
    return;
  }

  if (fromId === toId) {
    if (errorEl) errorEl.textContent = 'Payer and payee must be different.';
    return;
  }

  if (amountCents <= 0) {
    if (errorEl) errorEl.textContent = 'Amount must be greater than 0.';
    return;
  }

  if (errorEl) errorEl.textContent = '';

  state.settlements.unshift(createSettlement(fromId, toId, amountCents));
  saveState();

  dom.settlementAmount.value = '';

  renderSettlements();
  showToast('Settlement added.');
});

// Settlement actions (delegated)

dom.settlements.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;

  const action = btn.getAttribute('data-action');
  const settlementId = btn.getAttribute('data-settlement-id');

  if (!settlementId) return;

  if (action === 'remove-settlement') {
    state.settlements = state.settlements.filter((s) => s.id !== settlementId);
    saveState();
    renderSettlements();
    showToast('Settlement removed.');
    return;
  }

  if (action === 'copy-bank') {
    const settlement = state.settlements.find((s) => s.id === settlementId);
    if (!settlement) return;

    const payee = findParticipant(settlement.toId);
    if (!payee) return;

    const errors = validateBankDetails(payee.bank);
    if (Object.keys(errors).length) {
      showToast('Payee bank details are missing or invalid.');
      return;
    }

    copyTextToClipboard(formatBankInfoForCopy(payee));
    return;
  }

  if (action === 'show-qr') {
    showQrForSettlement(settlementId);
    return;
  }
});

// Modal

dom.qrModal.addEventListener('click', (e) => {
  const actionEl = e.target.closest('[data-action="close"]');
  if (actionEl) closeModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && dom.qrModal.getAttribute('aria-hidden') === 'false') closeModal();
});

dom.copyQrPayloadBtn.addEventListener('click', () => {
  if (!ui.currentQrPayload) return;
  copyTextToClipboard(ui.currentQrPayload);
});

// Reset demo

dom.resetDemoBtn.addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  state = getDefaultState();
  ui.bankFormErrors = {};
  saveState();
  renderAll();
  showToast('Demo data reset.');
});
