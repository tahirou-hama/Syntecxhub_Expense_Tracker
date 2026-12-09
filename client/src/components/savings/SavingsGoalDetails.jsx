
import { useEffect, useState } from 'react';
import {
    ArrowLeft,
    CalendarDays,
    Plus,
    Pencil,
    Trash2,
    Wallet,
} from 'lucide-react';

import savingsService from '../../services/savingsService';
import SavingsContributionForm from './SavingsContributionForm.jsx';

function SavingsGoalDetails({ goal, onBack, onRefresh }) {
    const [goalDetails, setGoalDetails] = useState(null);
    const [contributions, setContributions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);

    const [showContributionForm, setShowContributionForm] =
        useState(false);
    const [editingContribution, setEditingContribution] =
        useState(null);
    const [deletingContributionId, setDeletingContributionId] =
        useState(null);

    useEffect(() => {
        let isMounted = true;

        async function fetchGoalDetails() {
            try {
                setLoading(true);
                setError('');

                const response = await savingsService.getSavingsGoal(
                    goal._id
                );

                if (isMounted) {
                    setGoalDetails(response.goal);
                    setContributions(response.contributions || []);
                }
            } catch (requestError) {
                if (isMounted) {
                    setError(
                        requestError.response?.data?.message ||
                        'Unable to load this savings goal. Please try again.'
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        fetchGoalDetails();

        return () => {
            isMounted = false;
        };
    }, [goal._id, refreshKey]);

    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
        }).format(Number(amount) || 0);
    }

    function formatDate(dateValue) {
        if (!dateValue) {
            return 'Date unavailable';
        }

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return 'Date unavailable';
        }

        return new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        }).format(date);
    }

    function handleAddContribution() {
        setEditingContribution(null);
        setActionError('');
        setShowContributionForm(true);
    }

    function handleEditContribution(contribution) {
        setEditingContribution(contribution);
        setActionError('');
        setShowContributionForm(true);
    }

    async function handleContributionFormSuccess() {
        setShowContributionForm(false);
        setEditingContribution(null);

        setRefreshKey((previousKey) => previousKey + 1);

        await onRefresh();
    }

    async function handleDeleteContribution(contribution) {
        const confirmed = window.confirm(
            `Are you sure you want to delete this ${formatCurrency(contribution.amount)} contribution?`
        );

        if (!confirmed) {
            return;
        }

        try {
            setDeletingContributionId(contribution._id);
            setActionError('');

            await savingsService.deleteSavingsContribution(
                contribution._id
            );

            setRefreshKey((previousKey) => previousKey + 1);

            await onRefresh();
        } catch (requestError) {
            setActionError(
                requestError.response?.data?.message ||
                'Unable to delete this contribution. Please try again.'
            );
        } finally {
            setDeletingContributionId(null);
        }
    }

    const progress = Math.min(
        100,
        Math.max(0, Number(goalDetails?.progressPercentage) || 0)
    );

    return (
        <section className="savings-goal-details">
            <div className="savings-details-header">
                <button
                    type="button"
                    className="savings-back-button"
                    onClick={onBack}
                >
                    <ArrowLeft size={17} />
                    <span>Back to goals</span>
                </button>

                <button
                    type="button"
                    className="savings-create-button"
                    onClick={handleAddContribution}
                    disabled={loading || Boolean(error)}
                >
                    <Plus size={17} />
                    <span>Add contribution</span>
                </button>
            </div>

            {loading ? (
                <div className="savings-loading-state">
                    Loading goal details...
                </div>
            ) : error ? (
                <div className="dashboard-error" role="alert">
                    <p>{error}</p>

                    <button
                        type="button"
                        onClick={() =>
                            setRefreshKey((previousKey) => previousKey + 1)
                        }
                    >
                        Try again
                    </button>
                </div>
            ) : (
                <>
                    <article className="savings-details-summary">
                        <div className="savings-details-title">
                            <span className="savings-goal-icon">
                                <Wallet size={21} />
                            </span>

                            <div>
                                <h2>{goalDetails.name}</h2>

                                {goalDetails.description && (
                                    <p>{goalDetails.description}</p>
                                )}
                            </div>
                        </div>

                        <div className="savings-details-amounts">
                            <div>
                                <span>Total saved</span>
                                <strong>
                                    {formatCurrency(goalDetails.totalSaved)}
                                </strong>
                            </div>

                            <div>
                                <span>Target amount</span>
                                <strong>
                                    {formatCurrency(goalDetails.targetAmount)}
                                </strong>
                            </div>

                            <div>
                                <span>Remaining</span>
                                <strong>
                                    {formatCurrency(goalDetails.remainingAmount)}
                                </strong>
                            </div>
                        </div>

                        <div
                            className="savings-progress-track"
                            role="progressbar"
                            aria-label={`${goalDetails.name} progress`}
                            aria-valuenow={progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                        >
                            <div
                                className="savings-progress-fill"
                                style={{ width: `${progress}%` }}
                            />
                        </div>

                        <div className="savings-progress-details">
                            <strong>{progress.toFixed(2)}% completed</strong>
                            <span>
                                {goalDetails.contributionCount || 0}{' '}
                                {goalDetails.contributionCount === 1
                                    ? 'contribution'
                                    : 'contributions'}
                            </span>
                        </div>
                    </article>

                    <section className="savings-contributions-section">
                        <div className="savings-contributions-heading">
                            <div>
                                <h3>Contribution history</h3>
                                <p>
                                    Track every amount added to this goal.
                                </p>
                            </div>
                        </div>

                        {actionError && (
                            <div className="dashboard-error" role="alert">
                                <p>{actionError}</p>
                            </div>
                        )}

                        {contributions.length === 0 ? (
                            <div className="savings-empty-state">
                                <span className="savings-empty-icon">
                                    <Wallet size={24} />
                                </span>

                                <h3>No contributions yet</h3>

                                <p>
                                    Add your first contribution to start
                                    building this savings goal.
                                </p>
                            </div>
                        ) : (
                            <div className="savings-contributions-list">
                                {contributions.map((contribution) => (
                                    <article
                                        className="savings-contribution-item"
                                        key={contribution._id}
                                    >
                                        <div className="savings-contribution-icon">
                                            <Wallet size={18} />
                                        </div>

                                        <div className="savings-contribution-info">
                                            <strong>
                                                {formatCurrency(contribution.amount)}
                                            </strong>

                                            {contribution.note && (
                                                <p>{contribution.note}</p>
                                            )}

                                            <span>
                                                <CalendarDays size={13} />
                                                {formatDate(contribution.date)}
                                            </span>
                                        </div>

                                        <div className="savings-goal-actions">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleEditContribution(
                                                        contribution
                                                    )
                                                }
                                                aria-label="Edit contribution"
                                                title="Edit contribution"
                                            >
                                                <Pencil size={15} />
                                            </button>

                                            <button
                                                type="button"
                                                className="savings-delete-button"
                                                onClick={() =>
                                                    handleDeleteContribution(
                                                        contribution
                                                    )
                                                }
                                                disabled={
                                                    deletingContributionId ===
                                                    contribution._id
                                                }
                                                aria-label="Delete contribution"
                                                title="Delete contribution"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                </>
            )}

            {showContributionForm && (
                <SavingsContributionForm
                    goal={goalDetails || goal}
                    contribution={editingContribution}
                    onClose={() => {
                        setShowContributionForm(false);
                        setEditingContribution(null);
                    }}
                    onSuccess={handleContributionFormSuccess}
                />
            )}
        </section>
    );
}

export default SavingsGoalDetails;
