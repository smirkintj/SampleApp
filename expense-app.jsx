const { useEffect, useMemo, useRef, useState, createContext, useContext } = React;

const ExpenseStateContext = createContext(null);

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatCurrency(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '';
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(value);
}

function formatISODate(d) {
  if (!d) return '';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function computeShares(expense) {
  const { amount, splitParticipantIds } = expense;
  const splitCount = splitParticipantIds.length;
  const value = Number(amount);

  if (!Number.isFinite(value) || value <= 0 || splitCount === 0) return {};

  const rawShare = value / splitCount;

  return splitParticipantIds.reduce((acc, participantId) => {
    acc[participantId] = rawShare;
    return acc;
  }, {});
}

function ExpenseProvider({ children }) {
  const [participants, setParticipants] = useState([
    { id: 'you', name: 'You' },
    { id: 'alex', name: 'Alex' },
    { id: 'sam', name: 'Sam' },
  ]);
  const [expenses, setExpenses] = useState([]);
  const [editingExpenseId, setEditingExpenseId] = useState(null);

  const addParticipant = (name) => {
    const trimmed = name.trim();
    if (!trimmed) return { ok: false, error: 'Participant name is required.' };

    const exists = participants.some((p) => p.name.toLowerCase() === trimmed.toLowerCase());
    if (exists) return { ok: false, error: 'That participant already exists.' };

    const newParticipant = { id: uid(), name: trimmed };
    setParticipants((prev) => [...prev, newParticipant]);
    return { ok: true };
  };

  const removeParticipant = (participantId) => {
    const used = expenses.some(
      (e) => e.payerId === participantId || e.splitParticipantIds.includes(participantId),
    );
    if (used) return { ok: false, error: 'Cannot remove a participant used in an expense.' };

    setParticipants((prev) => prev.filter((p) => p.id !== participantId));
    return { ok: true };
  };

  const addExpense = (expenseDraft) => {
    const newExpense = {
      id: uid(),
      description: expenseDraft.description,
      amount: expenseDraft.amount,
      date: expenseDraft.date,
      payerId: expenseDraft.payerId,
      splitParticipantIds: expenseDraft.splitParticipantIds,
    };
    setExpenses((prev) => [newExpense, ...prev]);
  };

  const updateExpense = (expenseId, expenseDraft) => {
    setExpenses((prev) =>
      prev.map((e) =>
        e.id === expenseId
          ? {
              ...e,
              description: expenseDraft.description,
              amount: expenseDraft.amount,
              date: expenseDraft.date,
              payerId: expenseDraft.payerId,
              splitParticipantIds: expenseDraft.splitParticipantIds,
            }
          : e,
      ),
    );
  };

  const deleteExpense = (expenseId) => {
    setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
    setEditingExpenseId((prev) => (prev === expenseId ? null : prev));
  };

  const startEditExpense = (expenseId) => setEditingExpenseId(expenseId);
  const stopEditExpense = () => setEditingExpenseId(null);

  const value = {
    participants,
    expenses,
    editingExpenseId,
    addParticipant,
    removeParticipant,
    addExpense,
    updateExpense,
    deleteExpense,
    startEditExpense,
    stopEditExpense,
  };

  return <ExpenseStateContext.Provider value={value}>{children}</ExpenseStateContext.Provider>;
}

function useExpenseState() {
  const ctx = useContext(ExpenseStateContext);
  if (!ctx) throw new Error('useExpenseState must be used within ExpenseProvider');
  return ctx;
}

function Card({ title, children, actions }) {
  return (
    <section className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {actions}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function FieldLabel({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700">
      {children}
    </label>
  );
}

function FieldError({ children }) {
  if (!children) return null;
  return <p className="mt-1 text-sm text-rose-700">{children}</p>;
}

function TextInput({ id, value, onChange, placeholder, type = 'text', inputMode, step }) {
  return (
    <input
      id={id}
      type={type}
      value={value}
      placeholder={placeholder}
      inputMode={inputMode}
      step={step}
      onChange={(e) => onChange(e.target.value)}
      className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 shadow-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
    />
  );
}

function PrimaryButton({ children, onClick, type = 'button', disabled }) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-sky-600 px-4 py-3 text-base font-semibold text-white shadow-sm ring-1 ring-inset ring-sky-700 hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
    >
      {children}
    </button>
  );
}

function SecondaryButton({ children, onClick, type = 'button' }) {
  return (
    <button
      type={type}
      onClick={onClick}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-white px-4 py-3 text-base font-semibold text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
    >
      {children}
    </button>
  );
}

function DangerLinkButton({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 rounded-xl px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
    >
      {children}
    </button>
  );
}

function ParticipantsCard() {
  const { participants, addParticipant, removeParticipant } = useExpenseState();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const onAdd = () => {
    const result = addParticipant(name);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setName('');
    setError('');
  };

  return (
    <Card
      title="Participants"
      actions={<span className="text-sm text-slate-600">{participants.length} total</span>}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <FieldLabel htmlFor="participantName">Add participant</FieldLabel>
            <TextInput
              id="participantName"
              value={name}
              onChange={(v) => {
                setName(v);
                setError('');
              }}
              placeholder="e.g. Taylor"
            />
            <FieldError>{error}</FieldError>
          </div>
          <div className="sm:w-48">
            <PrimaryButton onClick={onAdd}>Add</PrimaryButton>
          </div>
        </div>

        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {participants.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-base text-slate-900">{p.name}</span>
              {p.id === 'you' ? (
                <span className="text-sm text-slate-500">Default</span>
              ) : (
                <DangerLinkButton
                  onClick={() => {
                    const result = removeParticipant(p.id);
                    if (!result.ok) setError(result.error);
                  }}
                >
                  Remove
                </DangerLinkButton>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function ExpenseFormCard() {
  const {
    participants,
    expenses,
    editingExpenseId,
    addExpense,
    updateExpense,
    stopEditExpense,
  } = useExpenseState();

  const editingExpense = useMemo(
    () => expenses.find((e) => e.id === editingExpenseId) || null,
    [expenses, editingExpenseId],
  );

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => formatISODate(new Date()));
  const [payerId, setPayerId] = useState('');
  const [splitParticipantIds, setSplitParticipantIds] = useState([]);
  const [errors, setErrors] = useState({});

  const firstFieldRef = useRef(null);

  useEffect(() => {
    if (!editingExpense) {
      setDescription('');
      setAmount('');
      setDate(formatISODate(new Date()));
      setPayerId(participants[0]?.id ?? '');
      setSplitParticipantIds(participants.map((p) => p.id));
      setErrors({});
      return;
    }

    setDescription(editingExpense.description);
    setAmount(String(editingExpense.amount));
    setDate(formatISODate(editingExpense.date));
    setPayerId(editingExpense.payerId);
    setSplitParticipantIds(editingExpense.splitParticipantIds);
    setErrors({});
  }, [editingExpenseId, editingExpense, participants]);

  useEffect(() => {
    if (firstFieldRef.current) firstFieldRef.current.focus();
  }, [editingExpenseId]);

  useEffect(() => {
    if (!payerId && participants.length > 0) setPayerId(participants[0].id);
    if (splitParticipantIds.length === 0 && participants.length > 0) {
      setSplitParticipantIds(participants.map((p) => p.id));
    }
  }, [participants, payerId, splitParticipantIds.length]);

  const validate = () => {
    const nextErrors = {};
    if (!description.trim()) nextErrors.description = 'Description is required.';

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      nextErrors.amount = 'Amount must be greater than 0.';
    }

    if (!date) nextErrors.date = 'Date is required.';

    if (!payerId) nextErrors.payerId = 'Select who paid.';

    if (!splitParticipantIds.length) {
      nextErrors.splitParticipantIds = 'Select at least one participant to split with.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const onToggleSplit = (participantId) => {
    setSplitParticipantIds((prev) => {
      const has = prev.includes(participantId);
      const next = has ? prev.filter((id) => id !== participantId) : [...prev, participantId];
      return next;
    });
    setErrors((prev) => ({ ...prev, splitParticipantIds: '' }));
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      description: description.trim(),
      amount: Number(amount),
      date,
      payerId,
      splitParticipantIds,
    };

    if (editingExpense) {
      updateExpense(editingExpense.id, payload);
      stopEditExpense();
    } else {
      addExpense(payload);
    }
  };

  const title = editingExpense ? 'Edit expense' : 'Add expense';

  return (
    <Card
      title={title}
      actions={
        editingExpense ? (
          <button
            type="button"
            onClick={stopEditExpense}
            className="min-h-11 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
        ) : null
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <FieldLabel htmlFor="description">Description</FieldLabel>
          <input
            ref={firstFieldRef}
            id="description"
            value={description}
            placeholder="e.g. Dinner"
            onChange={(e) => {
              setDescription(e.target.value);
              setErrors((prev) => ({ ...prev, description: '' }));
            }}
            className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 shadow-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
          />
          <FieldError>{errors.description}</FieldError>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="amount">Amount</FieldLabel>
            <TextInput
              id="amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              value={amount}
              onChange={(v) => {
                setAmount(v);
                setErrors((prev) => ({ ...prev, amount: '' }));
              }}
              placeholder="0.00"
            />
            <FieldError>{errors.amount}</FieldError>
          </div>

          <div>
            <FieldLabel htmlFor="date">Date</FieldLabel>
            <TextInput
              id="date"
              type="date"
              value={date}
              onChange={(v) => {
                setDate(v);
                setErrors((prev) => ({ ...prev, date: '' }));
              }}
            />
            <FieldError>{errors.date}</FieldError>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="payer">Paid by</FieldLabel>
            <select
              id="payer"
              value={payerId}
              onChange={(e) => {
                setPayerId(e.target.value);
                setErrors((prev) => ({ ...prev, payerId: '' }));
              }}
              className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 shadow-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
            >
              <option value="" disabled>
                Select payer
              </option>
              {participants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <FieldError>{errors.payerId}</FieldError>
          </div>

          <div>
            <FieldLabel>Split with</FieldLabel>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {participants.map((p) => {
                const selected = splitParticipantIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onToggleSplit(p.id)}
                    className={`min-h-11 rounded-xl px-3 py-3 text-left text-base font-medium shadow-sm ring-1 ring-inset transition ${
                      selected
                        ? 'bg-sky-50 text-sky-800 ring-sky-300'
                        : 'bg-white text-slate-800 ring-slate-300 hover:bg-slate-50'
                    }`}
                    aria-pressed={selected}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
            <FieldError>{errors.splitParticipantIds}</FieldError>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <PrimaryButton type="submit">{editingExpense ? 'Save changes' : 'Add expense'}</PrimaryButton>
          {editingExpense ? (
            <SecondaryButton type="button" onClick={stopEditExpense}>
              Cancel
            </SecondaryButton>
          ) : (
            <SecondaryButton
              type="button"
              onClick={() => {
                setDescription('');
                setAmount('');
                setDate(formatISODate(new Date()));
                setPayerId(participants[0]?.id ?? '');
                setSplitParticipantIds(participants.map((p) => p.id));
                setErrors({});
              }}
            >
              Reset
            </SecondaryButton>
          )}
        </div>
      </form>
    </Card>
  );
}

function ExpensesListCard() {
  const { participants, expenses, startEditExpense, deleteExpense } = useExpenseState();

  const participantById = useMemo(() => {
    return participants.reduce((acc, p) => {
      acc[p.id] = p;
      return acc;
    }, {});
  }, [participants]);

  return (
    <Card
      title="Expenses"
      actions={<span className="text-sm text-slate-600">{expenses.length} total</span>}
    >
      {expenses.length === 0 ? (
        <p className="text-base text-slate-600">
          Add your first expense above. It will show up here with who paid and how the cost is split.
        </p>
      ) : (
        <ul className="space-y-3">
          {expenses.map((e) => {
            const payer = participantById[e.payerId];
            const shares = computeShares(e);

            return (
              <li
                key={e.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <h3 className="truncate text-base font-semibold text-slate-900">
                        {e.description}
                      </h3>
                      <span className="text-base font-semibold text-slate-900">
                        {formatCurrency(e.amount)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {formatISODate(e.date)} · Paid by{' '}
                      <span className="font-semibold text-slate-800">{payer?.name ?? '—'}</span>
                    </p>
                  </div>

                  <div className="flex gap-2 sm:flex-col sm:items-end">
                    <button
                      type="button"
                      onClick={() => startEditExpense(e.id)}
                      className="min-h-11 rounded-xl bg-slate-900 px-4 py-2 text-base font-semibold text-white hover:bg-slate-800"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteExpense(e.id)}
                      className="min-h-11 rounded-xl bg-white px-4 py-2 text-base font-semibold text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-sm font-semibold text-slate-800">Split</p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {e.splitParticipantIds.map((participantId) => (
                      <div
                        key={participantId}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2"
                      >
                        <span className="text-base text-slate-800">
                          {participantById[participantId]?.name ?? 'Unknown'}
                        </span>
                        <span className="text-base font-semibold text-slate-900">
                          {formatCurrency(shares[participantId])}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function App() {
  return (
    <ExpenseProvider>
      <div className="min-h-screen bg-slate-50">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-2xl px-4 py-4">
            <h1 className="text-xl font-bold text-slate-900">Expense Entry</h1>
            <p className="mt-1 text-sm text-slate-600">
              Add expenses, choose who paid, and select who shares the cost.
            </p>
          </div>
        </header>

        <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
          <ParticipantsCard />
          <ExpenseFormCard />
          <ExpensesListCard />
        </main>
      </div>
    </ExpenseProvider>
  );
}

const container = document.getElementById('root');
if (ReactDOM.createRoot) {
  const root = ReactDOM.createRoot(container);
  root.render(<App />);
} else {
  ReactDOM.render(<App />, container);
}
