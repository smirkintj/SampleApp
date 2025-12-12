import { useState } from 'react'

function App() {
  const [activeTab, setActiveTab] = useState('expenses')

  const tabs = [
    { id: 'expenses', label: 'Expenses', icon: '💰' },
    { id: 'settlement', label: 'Settlement', icon: '⚖️' },
    { id: 'payments', label: 'Payments', icon: '💳' },
    { id: 'receipts', label: 'Receipts', icon: '🧾' }
  ]

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white shadow-sm sticky top-0 z-10 safe-area">
        <div className="px-4 py-4">
          <h1 className="text-2xl font-bold text-primary-700">Expense Manager</h1>
          <p className="text-sm text-gray-600 mt-1">Track and manage your expenses</p>
        </div>
      </header>

      <main className="flex-1 px-4 py-6 pb-24">
        {activeTab === 'expenses' && (
          <section>
            <h2 className="section-title">Expenses</h2>
            <div className="space-y-4">
              <div className="card">
                <p className="text-gray-600">Your expenses will appear here.</p>
                <button className="btn btn-primary mt-4">Add Expense</button>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'settlement' && (
          <section>
            <h2 className="section-title">Settlement</h2>
            <div className="space-y-4">
              <div className="card">
                <p className="text-gray-600">Settlement details will appear here.</p>
                <button className="btn btn-secondary mt-4">View Settlements</button>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'payments' && (
          <section>
            <h2 className="section-title">Payments</h2>
            <div className="space-y-4">
              <div className="card">
                <p className="text-gray-600">Payment history will appear here.</p>
                <button className="btn btn-primary mt-4">Record Payment</button>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'receipts' && (
          <section>
            <h2 className="section-title">Receipts</h2>
            <div className="space-y-4">
              <div className="card">
                <p className="text-gray-600">Your receipts will appear here.</p>
                <button className="btn btn-primary mt-4">Upload Receipt</button>
              </div>
            </div>
          </section>
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 safe-area">
        <div className="grid grid-cols-4 gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center py-3 px-2 transition-colors ${
                activeTab === tab.id
                  ? 'text-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <span className="text-2xl mb-1">{tab.icon}</span>
              <span className="text-xs font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}

export default App
