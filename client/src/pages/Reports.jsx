import { useEffect, useState } from "react";
import { Navigate, NavLink } from "react-router-dom";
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
  TrendingUp,
  TrendingDown,
  DollarSign,
  RefreshCw,
} from "lucide-react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";

import { useAuth } from "../hooks/useAuth";
import reportService from "../services/reportService";

import "../styles/dashboard.css";
import "../styles/reports.css";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
);

function formatPercentageChange(value) {
  if (value === null || value === undefined) {
    return "No previous-period baseline";
  }

  const percentage = Number(value);

  if (!Number.isFinite(percentage)) {
    return "Change unavailable";
  }

  const sign = percentage > 0 ? "+" : "";

  return `${sign}${percentage.toFixed(2)}%`;
}

function getChangeClass(value, inverse = false) {
  if (value === null || value === undefined) {
    return "neutral";
  }

  const percentage = Number(value);

  if (percentage === 0) return "neutral";

  const isPositive = inverse ? percentage < 0 : percentage > 0;

  return isPositive ? "positive" : "negative";
}

function ComparisonCard({ title, current, previous, changes }) {
  const metrics = [
    {
      label: "Income",
      currentValue: current?.totalIncome,
      change: changes?.incomePercentage,
      inverse: false,
    },
    {
      label: "Expenses",
      currentValue: current?.totalExpenses,
      change: changes?.expensesPercentage,
      inverse: true,
    },
    {
      label: "Net balance",
      currentValue: current?.netBalance,
      change: changes?.netBalancePercentage,
      inverse: false,
    },
    {
      label: "Transactions",
      currentValue: current?.totalTransactions,
      change: changes?.transactionsPercentage,
      inverse: false,
      count: true,
    },
  ];

  return (
    <article className="reports-comparison-card">
      <div className="reports-comparison-header">
        <div>
          <h3>{title}</h3>
          <p>
            {current?.label || "Current period"} vs.{" "}
            {previous?.label || "Previous period"}
          </p>
        </div>
      </div>

      <div className="reports-comparison-metrics">
        {metrics.map((metric) => (
          <div className="reports-comparison-metric" key={metric.label}>
            <span className="reports-comparison-label">{metric.label}</span>

            <strong>
              {metric.count
                ? (metric.currentValue ?? 0)
                : new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                  }).format(Number(metric.currentValue) || 0)}
            </strong>

            <span
              className={`reports-comparison-change ${getChangeClass(
                metric.change,
                metric.inverse,
              )}`}
            >
              {formatPercentageChange(metric.change)}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}

function Reports() {
  const { user, loading, isAuthenticated, logout } = useAuth();

  const now = new Date();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [appliedFilters, setAppliedFilters] = useState({});

  const [summary, setSummary] = useState(null);
  const [monthlyTrends, setMonthlyTrends] = useState([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState([]);
  const [monthlyComparison, setMonthlyComparison] = useState(null);
  const [yearlyComparison, setYearlyComparison] = useState(null);
  const [spendingInsights, setSpendingInsights] = useState(null);

  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState("");
  const [filterError, setFilterError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  // Fetch all reports whenever the applied date filters change.
  useEffect(() => {
    if (loading || !isAuthenticated) {
      return;
    }

    let isMounted = true;

    async function fetchReports() {
      try {
        setReportsLoading(true);
        setReportsError("");

        const [
          summaryResponse,
          trendsResponse,
          categoriesResponse,
          monthlyComparisonResponse,
          yearlyComparisonResponse,
          insightsResponse,
        ] = await Promise.all([
          reportService.getReportSummary(appliedFilters),
          reportService.getMonthlyTrends(appliedFilters),
          reportService.getExpensesByCategory(appliedFilters),
          reportService.getPeriodComparisons("monthly"),
          reportService.getPeriodComparisons("yearly"),
          reportService.getSpendingInsights(),
        ]);

        if (isMounted) {
          setSummary(summaryResponse.data || null);

          setMonthlyTrends(trendsResponse.data?.trends || []);

          setCategoryBreakdown(categoriesResponse.data?.categories || []);

          setMonthlyComparison(monthlyComparisonResponse.data || null);
          setYearlyComparison(yearlyComparisonResponse.data || null);
          setSpendingInsights(insightsResponse.data || null);
        }
      } catch (error) {
        if (isMounted) {
          setReportsError(
            error.response?.data?.message ||
              "Unable to load your financial reports. Please try again.",
          );
        }
      } finally {
        if (isMounted) {
          setReportsLoading(false);
        }
      }
    }

    fetchReports();

    return () => {
      isMounted = false;
    };
  }, [loading, isAuthenticated, appliedFilters, refreshKey]);

  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(now);

  const userName = user?.name || "User";

  const initials = userName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("");

  function formatCurrency(amount) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(Number(amount) || 0);
  }

  function formatMonth(month) {
    const [year, monthNumber] = month.split("-");

    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(Number(year), Number(monthNumber) - 1, 1)));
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

  function handleApplyFilters(event) {
    event.preventDefault();

    setFilterError("");

    if (startDate && endDate && startDate > endDate) {
      setFilterError("Start date cannot be later than end date.");
      return;
    }

    const filters = {};

    if (startDate) {
      filters.startDate = startDate;
    }

    if (endDate) {
      filters.endDate = endDate;
    }

    setAppliedFilters(filters);
  }

  function handleClearFilters() {
    setStartDate("");
    setEndDate("");
    setFilterError("");
    setAppliedFilters({});
  }

  function handleRetry() {
    setRefreshKey((previousKey) => previousKey + 1);
  }

  const monthlyChartData = {
    labels: monthlyTrends.map((item) => formatMonth(item.month)),
    datasets: [
      {
        label: "Income",
        data: monthlyTrends.map((item) => Number(item.totalIncome) || 0),
        backgroundColor: "#16a36a",
        borderRadius: 6,
      },
      {
        label: "Expenses",
        data: monthlyTrends.map((item) => Number(item.totalExpenses) || 0),
        backgroundColor: "#e45b68",
        borderRadius: 6,
      },
    ],
  };

  const monthlyChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        align: "end",
        labels: {
          usePointStyle: true,
          boxWidth: 8,
          padding: 18,
        },
      },
      tooltip: {
        callbacks: {
          label(context) {
            return `${context.dataset.label}: ${formatCurrency(context.raw)}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
      },
      y: {
        beginAtZero: true,
        ticks: {
          callback(value) {
            return `$${Number(value).toLocaleString("en-US")}`;
          },
        },
      },
    },
  };

  const categoryChartData = {
    labels: categoryBreakdown.map((item) => item.category),
    datasets: [
      {
        data: categoryBreakdown.map((item) => Number(item.totalAmount) || 0),
        backgroundColor: [
          "#7850e8",
          "#16a36a",
          "#e45b68",
          "#e5a33d",
          "#3986d7",
          "#b45bd0",
          "#36a6a1",
          "#8993a4",
        ],
        borderWidth: 0,
        hoverOffset: 6,
      },
    ],
  };

  const categoryChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "68%",
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          usePointStyle: true,
          boxWidth: 8,
          padding: 15,
        },
      },
      tooltip: {
        callbacks: {
          label(context) {
            const category = categoryBreakdown[context.dataIndex];

            return `${context.label}: ${formatCurrency(context.raw)} (${category?.percentage || "0.00"}%)`;
          },
        },
      },
    },
  };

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
            <BarChart3 size={19} />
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

            <h1 className="dashboard-page-title">Financial Reports</h1>
          </div>

          <div className="dashboard-date">
            <CalendarDays size={16} />
            <span>{today}</span>
          </div>
        </header>

        <div className="dashboard-content">
          {/* Page introduction */}
          <section className="reports-page-header">
            <div>
              <h1>Financial overview</h1>

              <p>Understand your income, expenses, and spending patterns.</p>
            </div>
          </section>

          {/* Date filters */}
          <section className="reports-filter-panel">
            <form className="reports-filter-form" onSubmit={handleApplyFilters}>
              <div className="reports-date-field">
                <label htmlFor="report-start-date">Start date</label>

                <input
                  id="report-start-date"
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                />
              </div>

              <div className="reports-date-field">
                <label htmlFor="report-end-date">End date</label>

                <input
                  id="report-end-date"
                  type="date"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </div>

              <button type="submit" className="reports-apply-button">
                Apply filters
              </button>

              <button
                type="button"
                className="reports-clear-button"
                onClick={handleClearFilters}
              >
                Clear
              </button>
            </form>

            {filterError && (
              <p className="reports-filter-error" role="alert">
                {filterError}
              </p>
            )}

            <p className="reports-filter-description">
              Leave both dates empty to view all your transactions.
            </p>
          </section>

          {/* Loading and error states */}
          {reportsError && (
            <div className="reports-error" role="alert">
              <p>{reportsError}</p>

              <button type="button" onClick={handleRetry}>
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          )}

          {/* Financial summary */}
          <section
            className="dashboard-summary-grid reports-summary-grid"
            aria-label="Financial summary"
          >
            <article className="summary-card">
              <div className="summary-card-top">
                <span className="summary-card-label">Total Income</span>

                <span className="summary-card-icon income">
                  <TrendingUp size={19} />
                </span>
              </div>

              <p className="summary-card-value">
                {reportsLoading
                  ? "Loading..."
                  : formatCurrency(summary?.totalIncome)}
              </p>

              <p className="summary-card-description">
                {summary?.incomeCount ?? 0} income transactions
              </p>
            </article>

            <article className="summary-card">
              <div className="summary-card-top">
                <span className="summary-card-label">Total Expenses</span>

                <span className="summary-card-icon expense">
                  <TrendingDown size={19} />
                </span>
              </div>

              <p className="summary-card-value">
                {reportsLoading
                  ? "Loading..."
                  : formatCurrency(summary?.totalExpenses)}
              </p>

              <p className="summary-card-description">
                {summary?.expenseCount ?? 0} expense transactions
              </p>
            </article>

            <article className="summary-card">
              <div className="summary-card-top">
                <span className="summary-card-label">Net Balance</span>

                <span className="summary-card-icon balance">
                  <DollarSign size={19} />
                </span>
              </div>

              <p className="summary-card-value">
                {reportsLoading
                  ? "Loading..."
                  : formatCurrency(summary?.netBalance)}
              </p>

              <p className="summary-card-description">
                {summary?.totalTransactions ?? 0} total transactions
              </p>
            </article>
          </section>

          {/* Monthly and yearly comparisons */}
          <section className="reports-comparison-section">
            <div className="reports-comparison-section-header">
              <div>
                <h2>Period comparisons</h2>
                <p>
                  See how your financial activity compares with previous
                  periods.
                </p>
              </div>
            </div>

            {reportsLoading ? (
              <div className="reports-chart-state">
                Loading period comparisons...
              </div>
            ) : reportsError ? (
              <div className="reports-chart-state">
                Unable to load period comparisons.
              </div>
            ) : (
              <div className="reports-comparison-grid">
                <ComparisonCard
                  title="Monthly comparison"
                  current={monthlyComparison?.current}
                  previous={monthlyComparison?.previous}
                  changes={monthlyComparison?.changes}
                />

                <ComparisonCard
                  title="Yearly comparison"
                  current={yearlyComparison?.current}
                  previous={yearlyComparison?.previous}
                  changes={yearlyComparison?.changes}
                />
              </div>
            )}
          </section>


          {/* Spending insights */}
          <section className="reports-insights-section">
            <div className="reports-insights-header">
              <div>
                <h2>Spending insights</h2>
                <p>
                  Understand your spending patterns and discover opportunities
                  to save.
                </p>
              </div>
            </div>

            {reportsLoading ? (
              <div className="reports-chart-state">
                Loading spending insights...
              </div>
            ) : reportsError ? (
              <div className="reports-chart-state">
                Unable to load spending insights.
              </div>
            ) : !spendingInsights?.hasExpenseData ? (
              <div className="reports-chart-state">
                <TrendingDown size={30} />
                <h3>No spending insights available yet</h3>
                <p>
                  Record some expenses to receive personalized spending
                  observations and recommendations.
                </p>
              </div>
            ) : (
              <>
                <div className="reports-insights-summary">
                  <article className="reports-insight-card">
                    <span className="reports-insight-label">
                      Current month expenses
                    </span>
                    <strong>
                      {formatCurrency(
                        spendingInsights.currentPeriod.totalExpenses,
                      )}
                    </strong>
                    <span className="reports-insight-period">
                      {spendingInsights.currentPeriod.label}
                    </span>
                  </article>

                  <article className="reports-insight-card">
                    <span className="reports-insight-label">
                      Previous month expenses
                    </span>
                    <strong>
                      {formatCurrency(
                        spendingInsights.previousPeriod.totalExpenses,
                      )}
                    </strong>
                    <span className="reports-insight-period">
                      {spendingInsights.previousPeriod.label}
                    </span>
                  </article>

                  <article className="reports-insight-card">
                    <span className="reports-insight-label">
                      Spending change
                    </span>
                    <strong
                      className={`reports-comparison-change ${getChangeClass(
                        spendingInsights.spendingChangePercentage,
                        true,
                      )}`}
                    >
                      {formatPercentageChange(
                        spendingInsights.spendingChangePercentage,
                      )}
                    </strong>
                    <span className="reports-insight-period">
                      Compared with the previous month
                    </span>
                  </article>
                </div>

                {spendingInsights.topCategory && (
                  <article className="reports-top-category">
                    <div>
                      <span className="reports-insight-label">
                        Highest spending category
                      </span>
                      <h3>{spendingInsights.topCategory.category}</h3>
                      <p>
                        {formatCurrency(
                          spendingInsights.topCategory.currentAmount,
                        )}{" "}
                        spent this month
                      </p>
                    </div>

                    <div className="reports-top-category-icon">
                      <TrendingUp size={23} />
                    </div>
                  </article>
                )}

                {spendingInsights.categories.length > 0 && (
                  <div className="reports-insights-categories">
                    <h3>Category spending comparison</h3>

                    {spendingInsights.categories.map((item) => (
                      <div
                        className="reports-insights-category-row"
                        key={item.category}
                      >
                        <div className="reports-insights-category-info">
                          <strong>{item.category}</strong>
                          <span>
                            {item.transactionCount} current-month{" "}
                            {item.transactionCount === 1
                              ? "transaction"
                              : "transactions"}
                          </span>
                        </div>

                        <div className="reports-insights-category-values">
                          <strong>
                            {formatCurrency(item.currentAmount)}
                          </strong>

                          <span
                            className={`reports-comparison-change ${getChangeClass(
                              item.changePercentage,
                              true,
                            )}`}
                          >
                            {formatPercentageChange(item.changePercentage)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="reports-recommendations">
                  <h3>Recommendations</h3>

                  <ul>
                    {spendingInsights.recommendations.map(
                      (recommendation, index) => (
                        <li key={`${index}-${recommendation}`}>
                          {recommendation}
                        </li>
                      ),
                    )}
                  </ul>
                </div>
              </>
            )}
          </section>


          {/* Charts */}
          <section className="reports-chart-grid">
            <article className="reports-chart-panel">
              <div className="reports-chart-header">
                <div>
                  <h2>Income vs. expenses</h2>

                  <p>Monthly comparison of your financial activity.</p>
                </div>
              </div>

              {reportsLoading ? (
                <div className="reports-chart-state">
                  Loading monthly trends...
                </div>
              ) : reportsError ? (
                <div className="reports-chart-state">
                  Unable to display monthly trends.
                </div>
              ) : monthlyTrends.length === 0 ? (
                <div className="reports-chart-state">
                  <BarChart3 size={30} />

                  <h3>No monthly data available</h3>

                  <p>
                    Add transactions to see your income and expenses over time.
                  </p>
                </div>
              ) : (
                <div className="reports-bar-chart">
                  <Bar data={monthlyChartData} options={monthlyChartOptions} />
                </div>
              )}
            </article>

            <article className="reports-chart-panel">
              <div className="reports-chart-header">
                <div>
                  <h2>Expenses by category</h2>

                  <p>How your expenses are distributed.</p>
                </div>
              </div>

              {reportsLoading ? (
                <div className="reports-chart-state">
                  Loading expense categories...
                </div>
              ) : reportsError ? (
                <div className="reports-chart-state">
                  Unable to display expense categories.
                </div>
              ) : categoryBreakdown.length === 0 ? (
                <div className="reports-chart-state">
                  <TrendingDown size={30} />

                  <h3>No expenses available</h3>

                  <p>Record expenses to see your category breakdown.</p>
                </div>
              ) : (
                <div className="reports-doughnut-chart">
                  <Doughnut
                    data={categoryChartData}
                    options={categoryChartOptions}
                  />
                </div>
              )}
            </article>
          </section>

          {/* Expense category details */}
          <section className="reports-category-panel">
            <div className="reports-chart-header">
              <div>
                <h2>Category breakdown</h2>

                <p>
                  Detailed amounts and percentages for each expense category.
                </p>
              </div>
            </div>

            {reportsLoading ? (
              <div className="reports-chart-state">
                Loading category details...
              </div>
            ) : reportsError ? (
              <div className="reports-chart-state">
                Unable to display category details.
              </div>
            ) : categoryBreakdown.length === 0 ? (
              <div className="reports-chart-state">
                No expense categories to display.
              </div>
            ) : (
              <div className="reports-category-list">
                {categoryBreakdown.map((item) => (
                  <div className="reports-category-row" key={item.category}>
                    <div className="reports-category-info">
                      <strong>{item.category}</strong>

                      <span>{item.percentage}% of expenses</span>
                    </div>

                    <strong className="reports-category-amount">
                      {formatCurrency(item.totalAmount)}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default Reports;
