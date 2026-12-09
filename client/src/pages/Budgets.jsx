import { useEffect, useState } from 'react';
import { Navigate, NavLink } from 'react-router-dom';
import {
    Wallet,
    LayoutDashboard,
    ArrowLeftRight,
    PiggyBank,
    CalendarDays,
    LogOut,
    Menu,
    Settings,
    BarChart3,
    ChevronLeft,
    ChevronRight,
    Plus,
    Target,
    TrendingDown,
    DollarSign,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import budgetService from '../services/budgetService';
import BudgetForm from '../components/budgets/BudgetForm';
import BudgetCard from '../components/budgets/BudgetCard';

import '../styles/dashboard.css';
import '../styles/budgets.css';

function Budgets() {
    const { user, loading, isAuthenticated, logout } = useAuth();

    const now = new Date();

    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [selectedMonth, setSelectedMonth] = useState(
        now.getMonth() + 1
    );

    const [selectedYear, setSelectedYear] = useState(
        now.getFullYear()
    );

    const [budgets, setBudgets] = useState([]);
    const [summary, setSummary] = useState({
        totalBudget: '0.00',
        totalSpent: '0.00',
        remainingAmount: '0.00',
    });

    const [budgetsLoading, setBudgetsLoading] = useState(true);
    const [budgetsError, setBudgetsError] = useState('');
    const [actionError, setActionError] = useState('');

    const [refreshKey, setRefreshKey] = useState(0);

    const [showBudgetForm, setShowBudgetForm] = useState(false);
    const [editingBudget, setEditingBudget] = useState(null);
    const [deletingBudgetId, setDeletingBudgetId] = useState(null);

    // Fetch budgets whenever the selected month or year changes.
    useEffect(() => {
        if (loading || !isAuthenticated) {
            return;
        }

        let isMounted = true;

        async function fetchBudgets() {
            try {
                setBudgetsLoading(true);
                setBudgetsError('');

                const response = await budgetService.getBudgets(
                    selectedMonth,
                    selectedYear
                );

                if (isMounted) {
                    const data = response.data || {};

                    setBudgets(data.budgets || []);

                    setSummary({
                        totalBudget: data.totalBudget || '0.00',
                        totalSpent: data.totalSpent || '0.00',
                        remainingAmount: data.remainingAmount || '0.00',
                    });
                }
            } catch (error) {
                if (isMounted) {
                    setBudgetsError(
                        error.response?.data?.message ||
                        'Unable to load your budgets. Please try again.'
                    );
                }
            } finally {
                if (isMounted) {
                    setBudgetsLoading(false);
                }
            }
        }

        fetchBudgets();

        return () => {
            isMounted = false;
        };
    }, [
        loading,
        isAuthenticated,
        selectedMonth,
        selectedYear,
        refreshKey,
    ]);

    const today = new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
    }).format(now);

    const selectedPeriod = new Intl.DateTimeFormat('en-US', {
        month: 'long',
        year: 'numeric',
    }).format(new Date(selectedYear, selectedMonth - 1, 1));

    const userName = user?.name || 'User';

    const initials = userName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0))
        .join('');

    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
        }).format(Number(amount) || 0);
    }

    function closeSidebar() {
        setSidebarOpen(false);
    }

    async function handleLogout() {
        try {
            await logout();
        } catch (error) {
            console.error('Logout failed:', error);
        }
    }

    function handleRetry() {
        setRefreshKey((previousKey) => previousKey + 1);
    }

    function handlePreviousMonth() {
        const previousDate = new Date(
            selectedYear,
            selectedMonth - 2,
            1
        );

        setSelectedMonth(previousDate.getMonth() + 1);
        setSelectedYear(previousDate.getFullYear());
    }

    function handleNextMonth() {
        const nextDate = new Date(
            selectedYear,
            selectedMonth,
            1
        );

        setSelectedMonth(nextDate.getMonth() + 1);
        setSelectedYear(nextDate.getFullYear());
    }

    function handleCreateBudget() {
        setEditingBudget(null);
        setActionError('');
        setShowBudgetForm(true);
    }

    function handleEditBudget(budget) {
        setEditingBudget(budget);
        setActionError('');
        setShowBudgetForm(true);
    }

    function handleBudgetFormSuccess() {
        setShowBudgetForm(false);
        setEditingBudget(null);
        setRefreshKey((previousKey) => previousKey + 1);
    }

    async function handleDeleteBudget(budget) {
        const confirmed = window.confirm(
            `Are you sure you want to delete the ${budget.category} budget for ${selectedPeriod}?`
        );

        if (!confirmed) {
            return;
        }

        try {
            setDeletingBudgetId(budget._id);
            setActionError('');

            await budgetService.deleteBudget(budget._id);

            setRefreshKey((previousKey) => previousKey + 1);
        } catch (error) {
            setActionError(
                error.response?.data?.message ||
                'Unable to delete this budget. Please try again.'
            );
        } finally {
            setDeletingBudgetId(null);
        }
    }

    if (loading) {
        return <p>Loading your account...</p>;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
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
                            Budgets
                        </h1>
                    </div>

                    <div className="dashboard-date">
                        <CalendarDays size={16} />
                        <span>{today}</span>
                    </div>
                </header>

                <div className="dashboard-content">
                    {/* Page introduction */}
                    <section className="budget-page-header">
                        <div>
                            <h1>Monthly budgets</h1>

                            <p>
                                Set spending limits and keep your expenses
                                under control.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="budget-add-button"
                            onClick={handleCreateBudget}
                        >
                            <Plus size={17} />
                            <span>Create budget</span>
                        </button>
                    </section>

                    {/* Month navigation */}
                    <section
                        className="budget-period-controls"
                        aria-label="Select budget period"
                    >
                        <span className="budget-period-label">
                            {selectedPeriod}
                        </span>

                        <div className="budget-period-actions">
                            <button
                                type="button"
                                onClick={handlePreviousMonth}
                                aria-label="Previous month"
                                title="Previous month"
                            >
                                <ChevronLeft size={19} />
                            </button>

                            <button
                                type="button"
                                onClick={handleNextMonth}
                                aria-label="Next month"
                                title="Next month"
                            >
                                <ChevronRight size={19} />
                            </button>
                        </div>
                    </section>

                    {/* Loading and error states */}
                    {budgetsError && (
                        <div className="budget-error" role="alert">
                            <p>{budgetsError}</p>

                            <button
                                type="button"
                                className="budget-retry-button"
                                onClick={handleRetry}
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    {actionError && (
                        <div className="budget-error" role="alert">
                            <p>{actionError}</p>
                        </div>
                    )}

                    {/* Budget summary */}
                    <section
                        className="budget-summary-grid"
                        aria-label="Monthly budget summary"
                    >
                        <article className="budget-summary-card">
                            <div className="budget-summary-card-top">
                                <span className="budget-summary-card-label">
                                    Total Budget
                                </span>

                                <span className="budget-summary-icon limit">
                                    <Wallet size={19} />
                                </span>
                            </div>

                            <p className="budget-summary-value">
                                {budgetsLoading
                                    ? 'Loading...'
                                    : formatCurrency(summary.totalBudget)}
                            </p>

                            <p className="budget-summary-description">
                                Combined monthly spending limits
                            </p>
                        </article>

                        <article className="budget-summary-card">
                            <div className="budget-summary-card-top">
                                <span className="budget-summary-card-label">
                                    Total Spent
                                </span>

                                <span className="budget-summary-icon spent">
                                    <TrendingDown size={19} />
                                </span>
                            </div>

                            <p className="budget-summary-value">
                                {budgetsLoading
                                    ? 'Loading...'
                                    : formatCurrency(summary.totalSpent)}
                            </p>

                            <p className="budget-summary-description">
                                Expenses recorded against your budgets
                            </p>
                        </article>

                        <article className="budget-summary-card">
                            <div className="budget-summary-card-top">
                                <span className="budget-summary-card-label">
                                    Remaining
                                </span>

                                <span className="budget-summary-icon remaining">
                                    <DollarSign size={19} />
                                </span>
                            </div>

                            <p className="budget-summary-value">
                                {budgetsLoading
                                    ? 'Loading...'
                                    : formatCurrency(summary.remainingAmount)}
                            </p>

                            <p className="budget-summary-description">
                                Budget remaining after recorded expenses
                            </p>
                        </article>
                    </section>

                    {/* Individual budgets */}
                    <section className="budget-section">
                        <div className="budget-section-header">
                            <div>
                                <h2>Your budgets</h2>

                                <p>
                                    Track spending by category for this month.
                                </p>
                            </div>
                        </div>

                        {budgetsLoading ? (
                            <div className="budget-loading-state">
                                Loading your budgets...
                            </div>
                        ) : budgetsError ? (
                            <div className="budget-empty-state">
                                <p>
                                    Your budgets could not be displayed.
                                </p>
                            </div>
                        ) : budgets.length === 0 ? (
                            <div className="budget-empty-state">
                                <span className="budget-empty-icon">
                                    <Target size={25} />
                                </span>

                                <h3>No budgets for this month</h3>

                                <p>
                                    Create a monthly budget for categories
                                    such as Food, Transport, or Shopping
                                    to start monitoring your expenses.
                                </p>
                            </div>
                        ) : (
                            <div className="budget-grid">
                                {budgets.map((budget) => (
                                    <BudgetCard
                                        key={budget._id}
                                        budget={budget}
                                        onEdit={handleEditBudget}
                                        onDelete={handleDeleteBudget}
                                        deleting={
                                            deletingBudgetId === budget._id
                                        }
                                    />
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </main>

            {/* Create and edit budget modal */}
            {showBudgetForm && (
                <BudgetForm
                    budget={editingBudget}
                    month={selectedMonth}
                    year={selectedYear}
                    onClose={() => {
                        setShowBudgetForm(false);
                        setEditingBudget(null);
                    }}
                    onSuccess={handleBudgetFormSuccess}
                />
            )}
        </div>
    );
}

export default Budgets;
