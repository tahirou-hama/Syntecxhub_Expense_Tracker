import { useEffect, useState } from "react";
import { Navigate, NavLink } from "react-router-dom";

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
  Plus,
  Search,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Target,
  Download,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import transactionService from "../services/transactionService";
import TransactionForm from "../components/transactions/TransactionForm";

import "../styles/dashboard.css";
import "../styles/transactions.css";

const ITEMS_PER_PAGE = 20;

const INITIAL_FILTERS = {
  search: "",
  type: "",
  category: "",
  startDate: "",
  endDate: "",
};

function Transactions() {
  const { user, loading, isAuthenticated, logout } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [transactionsError, setTransactionsError] = useState("");
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [transactionToDelete, setTransactionToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [deleteError, setDeleteError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  // Values currently being edited in the filter form.
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  // Values actually applied to the API request.
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const { search, type, category, startDate, endDate } = appliedFilters;

  useEffect(() => {
    if (loading || !isAuthenticated) {
      return;
    }

    let isMounted = true;

    const fetchTransactions = async () => {
      try {
        setTransactionsLoading(true);
        setTransactionsError("");

        const params = {
          page,
          limit: ITEMS_PER_PAGE,
        };

        // Only send filters that have a value.
        if (search) params.search = search;
        if (type) params.type = type;
        if (category) params.category = category;
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        const response = await transactionService.getTransactions(params);

        if (isMounted) {
          setTransactions(response.transactions || []);
          setTotal(response.total || 0);
          setTotalPages(response.totalPages || 0);
        }
      } catch (error) {
        if (isMounted) {
          setTransactionsError(
            error.response?.data?.message ||
              "Unable to load your transactions. Please try again.",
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
  }, [
    loading,
    isAuthenticated,
    refreshKey,
    page,
    search,
    type,
    category,
    startDate,
    endDate,
  ]);

  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const userName = user?.name || "User";

  const initials = userName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("");

  const formatTransactionAmount = (transaction) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: transaction.currency || "USD",
    }).format(Number(transaction.amount));
  };

  const formatTransactionDate = (date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(date));
  };

  function handleFilterChange(event) {
    const { name, value } = event.target;

    setFilters((previousFilters) => ({
      ...previousFilters,
      [name]: value,
    }));
  }

  function handleFilterSubmit(event) {
    event.preventDefault();

    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      setTransactionsError("The start date cannot be later than the end date.");
      return;
    }

    setTransactionsError("");
    setPage(1);

    setAppliedFilters({
      search: filters.search.trim(),
      type: filters.type,
      category: filters.category.trim(),
      startDate: filters.startDate,
      endDate: filters.endDate,
    });
  }

  function handleClearFilters() {
    setFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setPage(1);
    setTransactionsError("");
  }

  async function handleExportTransactions() {
    try {
      setExporting(true);
      setExportError("");

      const params = {};

      if (appliedFilters.search) {
        params.search = appliedFilters.search;
      }

      if (appliedFilters.type) {
        params.type = appliedFilters.type;
      }

      if (appliedFilters.category) {
        params.category = appliedFilters.category;
      }

      if (appliedFilters.startDate) {
        params.startDate = appliedFilters.startDate;
      }

      if (appliedFilters.endDate) {
        params.endDate = appliedFilters.endDate;
      }

      const response = await transactionService.exportTransactions(params);

      const blob = new Blob([response.data], {
        type: "text/csv;charset=utf-8;",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `transactions-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      let message = "Unable to export transactions. Please try again.";
      const responseData = error.response?.data;

      if (responseData instanceof Blob) {
        try {
          const errorData = JSON.parse(await responseData.text());
          message = errorData.message || message;
        } catch {
          // Keep the generic error message if the response is not valid JSON.
        }
      } else if (responseData?.message) {
        message = responseData.message;
      }

      setExportError(message);
    } finally {
      setExporting(false);
    }
  }

  function handleTransactionSuccess() {
    setShowTransactionForm(false);
    setSelectedTransaction(null);
    setRefreshKey((previousKey) => previousKey + 1);
  }

  function handleTransactionClose() {
    setShowTransactionForm(false);
    setSelectedTransaction(null);
  }

  function handleEditTransaction(transaction) {
    setSelectedTransaction(transaction);
    setShowTransactionForm(true);
  }

  function handleDeleteTransaction(transaction) {
    setDeleteError("");
    setTransactionToDelete(transaction);
  }

  function handleCancelDelete() {
    if (!deleting) {
      setTransactionToDelete(null);
      setDeleteError("");
    }
  }

  async function confirmDeleteTransaction() {
    if (!transactionToDelete || deleting) {
      return;
    }

    try {
      setDeleting(true);
      setDeleteError("");
      setTransactionsError("");

      await transactionService.deleteTransaction(transactionToDelete._id);

      setTransactionToDelete(null);

      // If the deleted transaction was the only item
      // on a later page, return to the previous page.
      if (transactions.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      } else {
        setRefreshKey((previousKey) => previousKey + 1);
      }
    } catch (error) {
      setDeleteError(
        error.response?.data?.message ||
          "Unable to delete this transaction. Please try again.",
      );
    } finally {
      setDeleting(false);
    }
  }
  function closeSidebar() {
    setSidebarOpen(false);
  }

  async function handleLogout() {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  }

  const hasActiveFilters = Object.values(appliedFilters).some(
    (value) => value !== "",
  );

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
        className={`dashboard-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}
      >
        <div className="dashboard-brand">
          <span className="dashboard-brand-icon">
            <Wallet size={21} />
          </span>
          <span>FinTrack</span>
        </div>

        <p className="sidebar-section-label">Menu</p>

        <nav className="sidebar-navigation" aria-label="Main navigation">
          <NavLink
            to="/dashboard"
            end
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
            onClick={closeSidebar}
          >
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/transactions"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
            onClick={closeSidebar}
          >
            <ArrowLeftRight size={19} />
            <span>Transactions</span>
          </NavLink>

          <NavLink
            to="/budgets"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
            onClick={closeSidebar}
          >
            <Target size={19} />
            <span>Budgets</span>
          </NavLink>

          <NavLink
            to="/savings"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
            onClick={closeSidebar}
          >
            <PiggyBank size={19} />
            <span>Savings</span>
          </NavLink>

          <NavLink
            to="/reports"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
            onClick={closeSidebar}
          >
            <BarChart3 size={19} />
            <span>Reports</span>
          </NavLink>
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
            <div className="user-avatar">{initials || "U"}</div>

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

            <h1 className="dashboard-page-title">Transactions</h1>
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
              <p>Keep track of your income and expenses in one place.</p>
            </div>

            <div className="transactions-intro-actions">
              <button
                type="button"
                className="export-transactions-button"
                onClick={handleExportTransactions}
                disabled={exporting}
              >
                <Download size={17} />
                <span>{exporting ? "Exporting..." : "Export CSV"}</span>
              </button>

              <button
                type="button"
                className="add-transaction-button"
                onClick={() => setShowTransactionForm(true)}
              >
                <Plus size={17} />
                <span>Add Transaction</span>
              </button>
            </div>
          </section>

          {/* Search and filters */}
          <section className="transactions-filter-panel">
            <div className="transactions-filter-heading">
              <div>
                <Filter size={18} />
                <h2>Search and filter</h2>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  className="clear-filters-button"
                  onClick={handleClearFilters}
                >
                  <X size={15} />
                  Clear filters
                </button>
              )}
            </div>

            <form
              className="transactions-filter-form"
              onSubmit={handleFilterSubmit}
            >
              <div className="transaction-search-field">
                <label htmlFor="transaction-search">Search transactions</label>

                <div className="transaction-search-input">
                  <Search size={17} />

                  <input
                    id="transaction-search"
                    type="search"
                    name="search"
                    placeholder="Search by transaction title..."
                    value={filters.search}
                    onChange={handleFilterChange}
                    maxLength={100}
                  />
                </div>
              </div>

              <div className="transactions-filter-grid">
                <div className="transaction-filter-field">
                  <label htmlFor="transaction-type">Transaction type</label>

                  <select
                    id="transaction-type"
                    name="type"
                    value={filters.type}
                    onChange={handleFilterChange}
                  >
                    <option value="">All types</option>
                    <option value="income">Income</option>
                    <option value="expense">Expenses</option>
                  </select>
                </div>

                <div className="transaction-filter-field">
                  <label htmlFor="transaction-category">Category</label>

                  <input
                    id="transaction-category"
                    type="text"
                    name="category"
                    placeholder="Enter a category"
                    value={filters.category}
                    onChange={handleFilterChange}
                    maxLength={50}
                  />
                </div>

                <div className="transaction-filter-field">
                  <label htmlFor="transaction-start-date">From date</label>

                  <input
                    id="transaction-start-date"
                    type="date"
                    name="startDate"
                    value={filters.startDate}
                    onChange={handleFilterChange}
                    max={filters.endDate || undefined}
                  />
                </div>

                <div className="transaction-filter-field">
                  <label htmlFor="transaction-end-date">To date</label>

                  <input
                    id="transaction-end-date"
                    type="date"
                    name="endDate"
                    value={filters.endDate}
                    onChange={handleFilterChange}
                    min={filters.startDate || undefined}
                  />
                </div>
              </div>

              <div className="transactions-filter-actions">
                <button
                  type="submit"
                  className="apply-filters-button"
                  disabled={transactionsLoading}
                >
                  <Search size={16} />
                  Apply filters
                </button>
              </div>
            </form>
          </section>

          {/* Error state */}
          {transactionsError && (
            <div role="alert" className="dashboard-error">
              <p>{transactionsError}</p>

              <button
                type="button"
                className="transactions-retry-button"
                onClick={() => {
                  setTransactionsError("");
                  setRefreshKey((previousKey) => previousKey + 1);
                }}
              >
                Try again
              </button>
            </div>
          )}

          {exportError && (
            <div className="error-message" role="alert">
              {exportError}
            </div>
          )}

          {/* Transaction list */}
          <section className="dashboard-transactions">
            <div className="dashboard-transactions-header">
              <div>
                <h2>All Transactions</h2>
                <p>
                  {transactionsLoading
                    ? "Loading your financial activity..."
                    : `Showing ${transactions.length} of ${total} transaction${total === 1 ? "" : "s"}`}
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
                  We couldn't retrieve your financial activity. Please try
                  again.
                </p>
              </div>
            ) : transactions.length === 0 ? (
              <div className="dashboard-empty-state">
                <span className="dashboard-empty-icon">
                  <ArrowLeftRight size={22} />
                </span>

                <h3>
                  {hasActiveFilters
                    ? "No matching transactions"
                    : "No transactions yet"}
                </h3>

                <p>
                  {hasActiveFilters
                    ? "Try changing your search or filters to find what you are looking for."
                    : "You haven't recorded any income or expenses. Add your first transaction to get started."}
                </p>

                {hasActiveFilters ? (
                  <button
                    type="button"
                    className="clear-filters-button"
                    onClick={handleClearFilters}
                  >
                    <X size={15} />
                    Clear filters
                  </button>
                ) : (
                  <button
                    type="button"
                    className="add-transaction-button"
                    onClick={() => setShowTransactionForm(true)}
                  >
                    <Plus size={17} />
                    <span>Add your first transaction</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="transaction-list">
                  {transactions.map((transaction) => (
                    <article className="transaction-item" key={transaction._id}>
                      <div className="transaction-item-info">
                        <div
                          className={`transaction-item-icon ${transaction.type}`}
                        >
                          {transaction.type === "income" ? "+" : "−"}
                        </div>

                        <div className="transaction-item-details">
                          <h3>{transaction.title}</h3>

                          <p>
                            {transaction.category}
                            {" · "}
                            {formatTransactionDate(transaction.date)}
                          </p>
                        </div>
                      </div>

                      <div className="transaction-item-right">
                        <div className="transaction-item-amount">
                          <strong className={transaction.type}>
                            {transaction.type === "income" ? "+" : "−"}
                            {formatTransactionAmount(transaction)}
                          </strong>

                          <span>
                            {transaction.type === "income"
                              ? "Income"
                              : "Expense"}
                          </span>
                        </div>

                        <div className="transaction-item-actions">
                          <button
                            type="button"
                            className="transaction-edit-button"
                            onClick={() => handleEditTransaction(transaction)}
                            aria-label={`Edit ${transaction.title}`}
                            title="Edit transaction"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            className="transaction-delete-button"
                            onClick={() => handleDeleteTransaction(transaction)}
                            aria-label={`Delete ${transaction.title}`}
                            title="Delete transaction"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="transactions-pagination">
                    <p>
                      Page {page} of {totalPages}
                    </p>

                    <div className="transactions-pagination-controls">
                      <button
                        type="button"
                        aria-label="Previous page"
                        disabled={page <= 1 || transactionsLoading}
                        onClick={() =>
                          setPage((currentPage) => currentPage - 1)
                        }
                      >
                        <ChevronLeft size={17} />
                        Previous
                      </button>

                      <button
                        type="button"
                        aria-label="Next page"
                        disabled={page >= totalPages || transactionsLoading}
                        onClick={() =>
                          setPage((currentPage) => currentPage + 1)
                        }
                      >
                        Next
                        <ChevronRight size={17} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>

      {/* Transaction form modal */}
      {showTransactionForm && (
        <TransactionForm
          key={selectedTransaction?._id || "new-transaction"}
          transaction={selectedTransaction}
          onClose={handleTransactionClose}
          onSuccess={handleTransactionSuccess}
        />
      )}

      {transactionToDelete && (
        <div
          className="transaction-delete-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              handleCancelDelete();
            }
          }}
        >
          <section
            className="transaction-delete-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            aria-describedby="delete-dialog-description"
          >
            <div className="transaction-delete-icon">
              <Trash2 size={22} />
            </div>

            <h2 id="delete-dialog-title">Delete transaction?</h2>

            <p id="delete-dialog-description">
              Are you sure you want to delete{" "}
              <strong>{transactionToDelete.title}</strong>? This action cannot
              be undone.
            </p>

            {deleteError && (
              <p className="transaction-delete-error" role="alert">
                {deleteError}
              </p>
            )}

            <div className="transaction-delete-actions">
              <button
                type="button"
                className="transaction-cancel-button"
                onClick={handleCancelDelete}
                disabled={deleting}
              >
                Cancel
              </button>

              <button
                type="button"
                className="transaction-confirm-delete-button"
                onClick={confirmDeleteTransaction}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete transaction"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default Transactions;
