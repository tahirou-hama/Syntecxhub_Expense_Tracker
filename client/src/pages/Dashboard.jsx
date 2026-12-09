import { useEffect, useState } from 'react';
import { Navigate, NavLink } from 'react-router-dom';
import {
    Wallet,
    LayoutDashboard,
    ArrowLeftRight,
    PiggyBank,
    BarChart3,
    Settings,
    LogOut,
    Menu,
    CalendarDays,
    TrendingUp,
    TrendingDown,
    Target,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import transactionService from '../services/transactionService';
import TransactionForm from '../components/transactions/TransactionForm';
import '../styles/dashboard.css';

function Dashboard() {
    const { user, loading, isAuthenticated, logout } = useAuth();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [transactions, setTransactions] = useState([]);
    const [transactionsLoading, setTransactionsLoading] = useState(true);
    const [transactionsError, setTransactionsError] = useState('');
    const [showTransactionForm, setShowTransactionForm] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
    if (loading || !isAuthenticated) {
        return;
    }

    let isMounted = true;

    const fetchTransactions = async () => {
        try {
            setTransactionsLoading(true);
            setTransactionsError('');

            const response = await transactionService.getTransactions({
                page: 1,
                limit: 20,
            });

            if (isMounted) {
                setTransactions(response.transactions || []);
            }
        } catch (error) {
            if (isMounted) {
                setTransactionsError(
                    error.response?.data?.message ||
                    'Unable to load your transactions. Please try again.'
                );
            }
        } finally {
            if (isMounted) {
                setTransactionsLoading(false);
            }
        }
    };

    fetchTransactions();

    return () => {
        isMounted = false;
    };
}, [loading, isAuthenticated, refreshKey]);

    const today = new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
    }).format(new Date());

    const userName = user?.name || 'User';

    const initials = userName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0))
        .join('');

        // Only include USD transactions in the USD dashboard totals.
const usdTransactions = transactions.filter(
    (transaction) => transaction.currency === 'USD'
);

// Convert amounts into cents to avoid floating-point
// precision problems when calculating financial totals.
const getTotalInCents = (type) => {
    return usdTransactions
        .filter((transaction) => transaction.type === type)
        .reduce(
            (total, transaction) =>
                total + Math.round(Number(transaction.amount) * 100),
            0
        );
};

const totalIncome = getTotalInCents('income');
const totalExpenses = getTotalInCents('expense');
const totalBalance = totalIncome - totalExpenses;

const formatCurrency = (amountInCents) => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(amountInCents / 100);
};

const formatTransactionAmount = (transaction) => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: transaction.currency || 'USD',
    }).format(Number(transaction.amount));
};

const formatTransactionDate = (date) => {
    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    }).format(new Date(date));
};

    if (loading) {
        return <p>Loading your account...</p>;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    function handleTransactionSuccess() {
    setShowTransactionForm(false);
    setRefreshKey((previousKey) => previousKey + 1);
    }
    
    function handleTransactionClose() {
    setShowTransactionForm(false);
    }

    async function handleLogout() {
        try {
            await logout();
        } catch (error) {
            console.error('Logout failed:', error);
        }
    }

    function closeSidebar() {
        setSidebarOpen(false);
    }

    return (
        <div className="dashboard-layout">
            {sidebarOpen && (
                <button
                    type="button"
                    className="dashboard-overlay"
                    aria-label="Close navigation menu"
                    onClick={closeSidebar}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`dashboard-sidebar ${
                    sidebarOpen ? 'sidebar-open' : ''
                }`}
            >
                <div className="dashboard-brand">
                    <span className="dashboard-brand-icon">
                        <Wallet size={21} />
                    </span>

                    <span>FinTrack</span>
                </div>

                <p className="sidebar-section-label">Menu</p>

                <nav
                    className="sidebar-navigation"
                    aria-label="Main navigation"
                >
                    <NavLink
                        to="/dashboard"
                        end
                        className={({ isActive }) =>
                            `sidebar-link ${isActive ? 'active' : ''}`
                        }
                        onClick={closeSidebar}
                    >
                        <LayoutDashboard size={19} />
                        <span>Dashboard</span>
                    </NavLink>

                    <NavLink
                        to="/transactions"
                        className={({ isActive }) =>
                        `sidebar-link ${isActive ? 'active' : ''}`
                        }
                            onClick={closeSidebar}
                    >
                        <ArrowLeftRight size={19} />
                        <span>Transactions</span>
                    </NavLink>

                    <NavLink
                        to="/budgets"
                        className={({ isActive }) =>
                            `sidebar-link ${isActive ? 'active' : ''}`
                        }
                        onClick={closeSidebar}
                    >
                        <Target size={19} />
                        <span>Budgets</span>
                    </NavLink>

                    <NavLink
                        to="/savings"
                        className={({ isActive }) =>
                        `sidebar-link ${isActive ? 'active' : ''}`
                        }
                        onClick={closeSidebar}
                    >
                        <PiggyBank size={19} />
                        <span>Savings</span>
                    </NavLink>

                    <div
                        className="sidebar-link"
                        aria-disabled="true"
                        title="Reports will be available in a later milestone"
                    >
                        <BarChart3 size={19} />
                        <span>Reports</span>
                    </div>
                </nav>

                <div className="sidebar-bottom">
                    <div
                        className="sidebar-link"
                        aria-disabled="true"
                        title="Settings are not available yet"
                    >
                        <Settings size={19} />
                        <span>Settings</span>
                    </div>

                    <div className="sidebar-user">
                        <div className="user-avatar">
                            {initials || 'U'}
                        </div>

                        <div className="sidebar-user-info">
                            <strong>{userName}</strong>
                            <span>Personal account</span>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="sidebar-logout"
                        onClick={handleLogout}
                    >
                        <LogOut size={18} />
                        <span>Log out</span>
                    </button>
                </div>
            </aside>

            {/* Main dashboard */}
            <main className="dashboard-main">
                <header className="dashboard-topbar">
                    <div className="dashboard-topbar-left">
                        <button
                            type="button"
                            className="dashboard-menu-button"
                            aria-label="Open navigation menu"
                            aria-expanded={sidebarOpen}
                            onClick={() => setSidebarOpen(true)}
                        >
                            <Menu size={20} />
                        </button>

                        <h1 className="dashboard-page-title">
                            Dashboard
                        </h1>
                    </div>

                    <div className="dashboard-date">
                        <CalendarDays size={16} />
                        <span>{today}</span>
                    </div>
                </header>

                <div className="dashboard-content">
                    <section className="dashboard-welcome">
                        <h1>Welcome back, {userName}!</h1>
                        <p>
                            Here's an overview of your personal finances.
                        </p>
                    </section>

                    {transactionsError && (
            <div role="alert" className="dashboard-error">
                {transactionsError}
            </div>
            )}

                    {/* Financial summary */}
                    <section
                        className="dashboard-summary-grid"
                        aria-label="Financial summary"
                    >
                        <article className="summary-card">
                            <div className="summary-card-top">
                                <span className="summary-card-label">
                                    Total Balance
                                </span>

                                <span className="summary-card-icon balance">
                                    <Wallet size={20} />
                                </span>
                            </div>
                            <p className="summary-card-value">
                                {transactionsLoading ? 'Loading...' : formatCurrency(totalBalance)}
</p>
                            <p className="summary-card-description">
                                Your available balance
                            </p>
                        </article>

                        <article className="summary-card">
                            <div className="summary-card-top">
                                <span className="summary-card-label">
                                    Total Income
                                </span>

                                <span className="summary-card-icon income">
                                    <TrendingUp size={20} />
                                </span>
                            </div>

                            <p className="summary-card-value">
                                {transactionsLoading ? 'Loading...' : formatCurrency(totalIncome)}
</p>
                            <p className="summary-card-description">
                                Your recorded income
                            </p>
                        </article>

                        <article className="summary-card">
                            <div className="summary-card-top">
                                <span className="summary-card-label">
                                    Total Expenses
                                </span>

                                <span className="summary-card-icon expense">
                                    <TrendingDown size={20} />
                                </span>
                            </div>

                            <p className="summary-card-value">
                                    {transactionsLoading ? 'Loading...' : formatCurrency(totalExpenses)}
</p>
                            <p className="summary-card-description">
                                Your recorded expenses
                            </p>
                        </article>
                    </section>

                    {/* Chart and financial overview */}
                    <section className="dashboard-panels">
                        <article className="dashboard-panel">
                            <div className="dashboard-panel-header">
                                <div>
                                    <h2>Financial Overview</h2>
                                    <p>Track your income and expenses</p>
                                </div>
                            </div>

                            <div className="dashboard-empty-state">
                                <span className="dashboard-empty-icon">
                                    <BarChart3 size={22} />
                                </span>

                                <h3>No financial data yet</h3>

                                <p>
                                    Your financial activity chart will appear
                                    here once you start recording transactions.
                                </p>
                            </div>
                        </article>

                        <article className="dashboard-panel">
                            <div className="dashboard-panel-header">
                                <div>
                                    <h2>Financial Activity</h2>
                                    <p>Your income and spending summary</p>
                                </div>
                            </div>

                            <div className="dashboard-empty-state">
                                <span className="dashboard-empty-icon">
                                    <Wallet size={22} />
                                </span>

                                <h3>Nothing to display yet</h3>

                                <p>
                                    Add transactions to see your financial
                                    activity and spending patterns.
                                </p>
                            </div>
                        </article>
                    </section>

                   
{/* Recent transactions */}
<section className="dashboard-transactions">
    <div className="dashboard-transactions-header">
    <div>
        <h2>Recent Transactions</h2>
        <p>Your latest financial activities</p>
    </div>
    
    <button
        type="button"
        className="add-transaction-button"
        onClick={() => setShowTransactionForm(true)}
    >
        + Add Transaction
    </button>
   </div>

    {transactionsLoading ? (
        <div className="dashboard-loading-state">
            Loading your recent transactions...
        </div>
    ) : transactions.length === 0 ? (
        <div className="dashboard-empty-state">
            <span className="dashboard-empty-icon">
                <ArrowLeftRight size={22} />
            </span>

            <h3>No transactions yet</h3>

            <p>
                Your recent income and expenses will appear
                here after you add your first transaction.
            </p>
        </div>
    ) : (
        <div className="transaction-list">
            {transactions.slice(0, 5).map((transaction) => (
                <article
                    className="transaction-item"
                    key={transaction._id}
                >
                    <div className="transaction-item-info">
                        <div
                            className={`transaction-item-icon ${transaction.type}`}
                        >
                            {transaction.type === 'income' ? '+' : '−'}
                        </div>

                        <div className="transaction-item-details">
                            <h3>{transaction.title}</h3>

                            <p>
                                {transaction.category}
                                {' · '}
                                {formatTransactionDate(transaction.date)}
                            </p>
                        </div>
                    </div>

                    <div className="transaction-item-amount">
                        <strong className={transaction.type}>
                            {transaction.type === 'income' ? '+' : '−'}
                            {formatTransactionAmount(transaction)}
                        </strong>

                        <span>
                            {transaction.type === 'income'
                                ? 'Income'
                                : 'Expense'}
                        </span>
                    </div>
                </article>
            ))}
        </div>
    )}
</section>

                </div>
            </main>

            {showTransactionForm && (
                <TransactionForm
                    onClose={handleTransactionClose}
                    onSuccess={handleTransactionSuccess}
            />
            )}
        </div>
    );
}

export default Dashboard;