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
  Target,
  TrendingUp,
  CircleDollarSign,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import savingsService from "../services/savingsService";
import SavingsGoalForm from "../components/savings/SavingsGoalForm";
import SavingsGoalDetails from "../components/savings/SavingsGoalDetails";

import "../styles/dashboard.css";
import "../styles/savings.css";

function Savings() {
  const { user, loading, isAuthenticated, logout } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [goals, setGoals] = useState([]);
  const [totalSavings, setTotalSavings] = useState("0.00");
  const [goalsLoading, setGoalsLoading] = useState(true);
  const [goalsError, setGoalsError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [deletingGoalId, setDeletingGoalId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [selectedGoal, setSelectedGoal] = useState(null);
  useEffect(() => {
    if (loading || !isAuthenticated) {
      return;
    }

    let isMounted = true;

    const fetchSavingsGoals = async () => {
      try {
        setGoalsLoading(true);
        setGoalsError("");

        const response = await savingsService.getSavingsGoals();

        if (isMounted) {
          setGoals(response.goals || []);
          setTotalSavings(response.totalSavings || "0.00");
        }
      } catch (error) {
        if (isMounted) {
          setGoalsError(
            error.response?.data?.message ||
              "Unable to load your savings goals. Please try again.",
          );
        }
      } finally {
        if (isMounted) {
          setGoalsLoading(false);
        }
      }
    };

    fetchSavingsGoals();

    return () => {
      isMounted = false;
    };
  }, [loading, isAuthenticated, refreshKey]);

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

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(Number(amount) || 0);
  };

  const formatDate = (date) => {
    if (!date) {
      return null;
    }

    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(date));
  };

  const totalTarget =
    goals.reduce(
      (total, goal) => total + Math.round(Number(goal.targetAmount) * 100),
      0,
    ) / 100;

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

  function handleRetry() {
    setRefreshKey((previousKey) => previousKey + 1);
  }

  function handleCreateGoal() {
    setEditingGoal(null);
    setActionError("");
    setShowGoalForm(true);
  }

  function handleEditGoal(goal) {
    setEditingGoal(goal);
    setActionError("");
    setShowGoalForm(true);
  }

  function handleViewGoal(goal) {
    setSelectedGoal(goal);
    setActionError("");
  }

  async function handleGoalFormSuccess() {
    setShowGoalForm(false);
    setEditingGoal(null);
    setRefreshKey((previousKey) => previousKey + 1);
  }
  async function handleDeleteGoal(goal) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${goal.name}"? Its contributions will also be deleted.`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingGoalId(goal._id);
      setActionError("");

      await savingsService.deleteSavingsGoal(goal._id);

      setRefreshKey((previousKey) => previousKey + 1);
    } catch (error) {
      setActionError(
        error.response?.data?.message ||
          "Unable to delete this savings goal. Please try again.",
      );
    } finally {
      setDeletingGoalId(null);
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

            <h1 className="dashboard-page-title">Savings</h1>
          </div>

          <div className="dashboard-date">
            <CalendarDays size={16} />
            <span>{today}</span>
          </div>
        </header>

        <div className="dashboard-content">
          {/* Page introduction */}
          <section className="savings-page-intro">
            <div>
              <h2>Your savings goals</h2>
              <p>
                Track your progress and stay focused on what you are saving for.
              </p>
            </div>
          </section>

          {goalsError && (
            <div className="dashboard-error" role="alert">
              <p>{goalsError}</p>

              <button type="button" onClick={handleRetry}>
                Try again
              </button>
            </div>
          )}

          {actionError && (
            <div className="dashboard-error" role="alert">
              <p>{actionError}</p>
            </div>
          )}

          {/* Savings summary */}
          <section
            className="savings-summary-grid"
            aria-label="Savings summary"
          >
            <article className="savings-summary-card">
              <div className="savings-summary-card-top">
                <span className="savings-summary-label">Total Savings</span>

                <span className="savings-summary-icon saved">
                  <Wallet size={20} />
                </span>
              </div>

              <p className="savings-summary-value">
                {goalsLoading ? "Loading..." : formatCurrency(totalSavings)}
              </p>

              <p className="savings-summary-description">
                Your total saved contributions
              </p>
            </article>

            <article className="savings-summary-card">
              <div className="savings-summary-card-top">
                <span className="savings-summary-label">Savings Goals</span>

                <span className="savings-summary-icon goals">
                  <Target size={20} />
                </span>
              </div>

              <p className="savings-summary-value">
                {goalsLoading ? "Loading..." : goals.length}
              </p>

              <p className="savings-summary-description">
                Goals you are working towards
              </p>
            </article>

            <article className="savings-summary-card">
              <div className="savings-summary-card-top">
                <span className="savings-summary-label">Total Target</span>

                <span className="savings-summary-icon target">
                  <TrendingUp size={20} />
                </span>
              </div>

              <p className="savings-summary-value">
                {goalsLoading ? "Loading..." : formatCurrency(totalTarget)}
              </p>

              <p className="savings-summary-description">
                Combined target of all your goals
              </p>
            </article>
          </section>

          {/* Savings goals */}
          {!selectedGoal && (
            <section className="savings-goals-section">
              <div className="savings-section-header">
                <div>
                  <h2>Your goals</h2>
                  <p>Monitor how close you are to reaching each target.</p>
                </div>

                <button
                  type="button"
                  className="savings-create-button"
                  onClick={handleCreateGoal}
                >
                  <Plus size={17} />
                  <span>Create goal</span>
                </button>
              </div>

              {goalsLoading ? (
                <div className="savings-loading-state">
                  Loading your savings goals...
                </div>
              ) : goalsError ? (
                <div className="savings-empty-state">
                  <p>Your savings goals could not be displayed.</p>
                </div>
              ) : goals.length === 0 ? (
                <div className="savings-empty-state">
                  <span className="savings-empty-icon">
                    <PiggyBank size={25} />
                  </span>

                  <h3>No savings goals yet</h3>

                  <p>
                    Create your first savings goal to start tracking your
                    progress towards something important.
                  </p>
                </div>
              ) : (
                <div className="savings-goals-grid">
                  {goals.map((goal) => {
                    const progress = Math.min(
                      100,
                      Math.max(0, Number(goal.progressPercentage) || 0),
                    );

                    const isCompleted = progress >= 100;

                    return (
                      <article className="savings-goal-card" key={goal._id}>
                        <div className="savings-goal-card-header">
                          <span className="savings-goal-icon">
                            <CircleDollarSign size={21} />
                          </span>

                          <span
                            className={`savings-goal-status ${
                              isCompleted ? "completed" : ""
                            }`}
                          >
                            {isCompleted ? "Completed" : "In progress"}
                          </span>
                        </div>

                        <h3>{goal.name}</h3>

                        {goal.description && (
                          <p className="savings-goal-description">
                            {goal.description}
                          </p>
                        )}

                        <div className="savings-goal-amounts">
                          <div>
                            <span>Saved</span>
                            <strong>{formatCurrency(goal.totalSaved)}</strong>
                          </div>

                          <div className="savings-goal-target">
                            <span>Target</span>
                            <strong>{formatCurrency(goal.targetAmount)}</strong>
                          </div>
                        </div>

                        <div
                          className="savings-progress-track"
                          role="progressbar"
                          aria-label={`${goal.name} progress`}
                          aria-valuenow={progress}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="savings-progress-fill"
                            style={{
                              width: `${progress}%`,
                            }}
                          />
                        </div>

                        <div className="savings-progress-details">
                          <strong>{progress.toFixed(2)}%</strong>

                          <span>
                            {formatCurrency(goal.remainingAmount)} remaining
                          </span>
                        </div>

                        <div className="savings-goal-footer">
                          <div className="savings-goal-footer-info">
                            <span>
                              {goal.contributionCount || 0}{" "}
                              {goal.contributionCount === 1
                                ? "contribution"
                                : "contributions"}
                            </span>

                            {goal.targetDate && (
                              <span>Target: {formatDate(goal.targetDate)}</span>
                            )}
                          </div>

                          <button
                            type="button"
                            className="savings-view-contributions-button"
                            onClick={() => handleViewGoal(goal)}
                          >
                            View contributions
                          </button>

                          <div className="savings-goal-actions">
                            <button
                              type="button"
                              onClick={() => handleEditGoal(goal)}
                              aria-label={`Edit ${goal.name}`}
                              title="Edit goal"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              type="button"
                              className="savings-delete-button"
                              onClick={() => handleDeleteGoal(goal)}
                              disabled={deletingGoalId === goal._id}
                              aria-label={`Delete ${goal.name}`}
                              title="Delete goal"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {selectedGoal && (
            <SavingsGoalDetails
              goal={selectedGoal}
              onBack={() => setSelectedGoal(null)}
              onRefresh={() => setRefreshKey((previousKey) => previousKey + 1)}
            />
          )}
        </div>
      </main>

      {showGoalForm && (
        <SavingsGoalForm
          goal={editingGoal}
          onClose={() => {
            setShowGoalForm(false);
            setEditingGoal(null);
          }}
          onSuccess={handleGoalFormSuccess}
        />
      )}
    </div>
  );
}

export default Savings;
