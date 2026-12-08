
import { useEffect, useState } from 'react';
import { Navigate, NavLink } from 'react-router-dom';

import {
    Wallet,
    LayoutDashboard,
    ArrowLeftRight,
    BarChart3,
    Settings,
    LogOut,
    Menu,
    CalendarDays,
    Plus,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import transactionService from '../services/transactionService';
import TransactionForm from '../components/transactions/TransactionForm';

import '../styles/dashboard.css';
import '../styles/transactions.css';

function Transactions() {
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

    function closeSidebar() {
        setSidebarOpen(false);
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

            {/* Main content */}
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
                            Transactions
                        </h1>
                    </div>

                    <div className="dashboard-date">
                        <CalendarDays size={16} />
                        <span>{today}</span>
                    </div>
                </header>

                <div className="dashboard-content">
                    {/* Page introduction */}
                    <section className="transactions-page-intro">
                        <div>
                            <h2>Manage your transactions</h2>
                            <p>
                                Keep track of your income and expenses
                                in one place.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="add-transaction-button"
                            onClick={() => setShowTransactionForm(true)}
                        >
                            <Plus size={17} />
                            <span>Add Transaction</span>
                        </button>
                    </section>

                    {/* Error state */}
                    {transactionsError && (
                        <div role="alert" className="dashboard-error">
                            <p>{transactionsError}</p>

                            <button
                                type="button"
                                className="transactions-retry-button"
                                onClick={() =>
                                    setRefreshKey((previousKey) => previousKey + 1)
                                }
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    {/* Transaction list */}
                    <section className="dashboard-transactions">
                        <div className="dashboard-transactions-header">
                            <div>
                                <h2>All Transactions</h2>
                                <p>
                                    {transactionsLoading
                                        ? 'Loading your financial activity...'
                                        : `Showing ${transactions.length} recent transaction${
                                            transactions.length === 1 ? '' : 's'
                                        }`}
                                </p>
                            </div>
                        </div>

                        {transactionsLoading ? (
                            <div className="dashboard-loading-state">
                                Loading your transactions...
                            </div>
                        ) : transactionsError ? (
                            <div className="dashboard-empty-state">
                                <h3>Transactions unavailable</h3>
                                <p>
                                    We couldn't retrieve your financial
                                    activity. Please try again.
                                </p>
                            </div>
                        ) : transactions.length === 0 ? (
                            <div className="dashboard-empty-state">
                                <span className="dashboard-empty-icon">
                                    <ArrowLeftRight size={22} />
                                </span>

                                <h3>No transactions yet</h3>

                                <p>
                                    You haven't recorded any income or
                                    expenses. Add your first transaction
                                    to get started.
                                </p>

                                <button
                                    type="button"
                                    className="add-transaction-button"
                                    onClick={() => setShowTransactionForm(true)}
                                >
                                    <Plus size={17} />
                                    <span>Add your first transaction</span>
                                </button>
                            </div>
                        ) : (
                            <div className="transaction-list">
                                {transactions.map((transaction) => (
                                    <article
                                        className="transaction-item"
                                        key={transaction._id}
                                    >
                                        <div className="transaction-item-info">
                                            <div
                                                className={`transaction-item-icon ${transaction.type}`}
                                            >
                                                {transaction.type === 'income'
                                                    ? '+'
                                                    : '−'}
                                            </div>

                                            <div className="transaction-item-details">
                                                <h3>{transaction.title}</h3>

                                                <p>
                                                    {transaction.category}
                                                    {' · '}
                                                    {formatTransactionDate(
                                                        transaction.date
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="transaction-item-amount">
                                            <strong className={transaction.type}>
                                                {transaction.type === 'income'
                                                    ? '+'
                                                    : '−'}
                                                {formatTransactionAmount(
                                                    transaction
                                                )}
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

            {/* Transaction form modal */}
            {showTransactionForm && (
                <TransactionForm
                    onClose={handleTransactionClose}
                    onSuccess={handleTransactionSuccess}
                />
            )}
        </div>
    );
}

export default Transactions;
