import { Pencil, Trash2, Wallet } from 'lucide-react';

function BudgetCard({ budget, onEdit, onDelete, deleting }) {
    const amount = Number(budget.amount) || 0;
    const totalSpent = Number(budget.totalSpent) || 0;
    const remainingAmount = Number(budget.remainingAmount) || 0;

    const spendingPercentage = Math.max(
        0,
        Number(budget.spendingPercentage) || 0
    );

    // Keep the progress bar within 0–100%.
    const progress = Math.min(spendingPercentage, 100);

    const isOverBudget = spendingPercentage > 100;
    const isNearLimit =
        spendingPercentage >= 80 && spendingPercentage <= 100;

    const formatCurrency = (value) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
        }).format(value);
    };

    const progressStatus = isOverBudget
        ? 'over-budget'
        : isNearLimit
            ? 'near-limit'
            : 'within-budget';

    return (
        <article className="budget-card">
            <div className="budget-card-header">
                <div className="budget-card-category">
                    <span className="budget-card-icon">
                        <Wallet size={20} />
                    </span>

                    <div>
                        <h3>{budget.category}</h3>
                        <span>Monthly budget</span>
                    </div>
                </div>

                <div className="budget-card-actions">
                    <button
                        type="button"
                        onClick={() => onEdit(budget)}
                        aria-label={`Edit ${budget.category} budget`}
                        title="Edit budget"
                    >
                        <Pencil size={16} />
                    </button>

                    <button
                        type="button"
                        className="budget-delete-button"
                        onClick={() => onDelete(budget)}
                        disabled={deleting}
                        aria-label={`Delete ${budget.category} budget`}
                        title="Delete budget"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            </div>

            <div className="budget-card-amounts">
                <div>
                    <span>Spent</span>
                    <strong>{formatCurrency(totalSpent)}</strong>
                </div>

                <div className="budget-card-limit">
                    <span>Budget limit</span>
                    <strong>{formatCurrency(amount)}</strong>
                </div>
            </div>

            <div
                className={`budget-progress-track ${progressStatus}`}
                role="progressbar"
                aria-label={`${budget.category} spending progress`}
                aria-valuenow={Math.min(
                    Math.round(spendingPercentage),
                    100
                )}
                aria-valuemin={0}
                aria-valuemax={100}
            >
                <div
                    className="budget-progress-fill"
                    style={{
                        width: `${progress}%`,
                    }}
                />
            </div>

            <div className="budget-progress-details">
                <strong className={progressStatus}>
                    {spendingPercentage.toFixed(2)}% used
                </strong>

                <span>
                    {isOverBudget
                        ? `${formatCurrency(Math.abs(remainingAmount))} over budget`
                        : `${formatCurrency(remainingAmount)} remaining`}
                </span>
            </div>

            <div className="budget-card-footer">
                <span>
                    {budget.transactionCount} {' '}
                    {budget.transactionCount === 1
                        ? 'expense'
                        : 'expenses'}
                </span>

                {isOverBudget ? (
                    <span className="budget-status over-budget">
                        Over budget
                    </span>
                ) : isNearLimit ? (
                    <span className="budget-status near-limit">
                        Near limit
                    </span>
                ) : (
                    <span className="budget-status within-budget">
                        On track
                    </span>
                )}
            </div>
        </article>
    );
}

export default BudgetCard;
