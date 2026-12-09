import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

import budgetService from '../../services/budgetService';
import '../../styles/transaction-form.css';

function BudgetForm({ budget, month, year, onClose, onSuccess }) {
    const isEditing = Boolean(budget);

    const [category, setCategory] = useState(budget?.category || '');
    const [amount, setAmount] = useState(budget?.amount || '');
    const [selectedMonth, setSelectedMonth] = useState(
        budget?.month || month
    );
    const [selectedYear, setSelectedYear] = useState(
        budget?.year || year
    );

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        function handleEscape(event) {
            if (event.key === 'Escape' && !submitting) {
                onClose();
            }
        }

        window.addEventListener('keydown', handleEscape);

        return () => {
            window.removeEventListener('keydown', handleEscape);
        };
    }, [onClose, submitting]);

    async function handleSubmit(event) {
        event.preventDefault();

        setError('');

        const trimmedCategory = category.trim();
        const trimmedAmount = amount.trim();

        if (!trimmedCategory) {
            setError('Please enter a budget category.');
            return;
        }

        if (trimmedCategory.length > 50) {
            setError('Category cannot exceed 50 characters.');
            return;
        }

        if (!/^\d+(?:\.\d{1,2})?$/.test(trimmedAmount)) {
            setError('Enter a valid amount with up to two decimal places.');
            return;
        }

        if (!Number.isFinite(Number(trimmedAmount)) ||
            Number(trimmedAmount) <= 0
        ) {
            setError('Budget amount must be greater than zero.');
            return;
        }

        const budgetData = {
            category: trimmedCategory,
            amount: trimmedAmount,
            month: Number(selectedMonth),
            year: Number(selectedYear),
        };

        try {
            setSubmitting(true);

            if (isEditing) {
                await budgetService.updateBudget(
                    budget._id,
                    budgetData
                );
            } else {
                await budgetService.createBudget(budgetData);
            }

            onSuccess();
        } catch (requestError) {
            setError(
                requestError.response?.data?.message ||
                'Unable to save your budget. Please try again.'
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div
            className="transaction-modal-overlay"
            onMouseDown={(event) => {
                if (
                    event.target === event.currentTarget &&
                    !submitting
                ) {
                    onClose();
                }
            }}
        >
            <section
                className="transaction-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="budget-form-title"
            >
                <div className="transaction-modal-header">
                    <div>
                        <h2 id="budget-form-title">
                            {isEditing ? 'Edit Budget' : 'Create Budget'}
                        </h2>

                        <p>
                            Set a monthly spending limit for a category.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="transaction-modal-close"
                        onClick={onClose}
                        disabled={submitting}
                        aria-label="Close budget form"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    {error && (
                        <div className="transaction-form-error" role="alert">
                            {error}
                        </div>
                    )}

                    <div className="transaction-form-group">
                        <label htmlFor="budget-category">
                            Category
                        </label>

                        <input
                            id="budget-category"
                            type="text"
                            value={category}
                            onChange={(event) =>
                                setCategory(event.target.value)
                            }
                            placeholder="e.g. Food, Transport, Shopping"
                            maxLength={50}
                            required
                        />
                    </div>

                    <div className="transaction-form-group">
                        <label htmlFor="budget-amount">
                            Monthly budget amount (USD)
                        </label>

                        <input
                            id="budget-amount"
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={amount}
                            onChange={(event) =>
                                setAmount(event.target.value)
                            }
                            placeholder="e.g. 300.00"
                            required
                        />
                    </div>

                    <div className="transaction-form-row">
                        <div className="transaction-form-group">
                            <label htmlFor="budget-month">
                                Month
                            </label>

                            <select
                                id="budget-month"
                                value={selectedMonth}
                                onChange={(event) =>
                                    setSelectedMonth(event.target.value)
                                }
                                disabled={isEditing}
                            >
                                {Array.from(
                                    { length: 12 },
                                    (_, index) => index + 1
                                ).map((value) => (
                                    <option key={value} value={value}>
                                        {new Intl.DateTimeFormat('en-US', {
                                            month: 'long',
                                        }).format(new Date(2000, value - 1, 1))}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="transaction-form-group">
                            <label htmlFor="budget-year">
                                Year
                            </label>

                            <input
                                id="budget-year"
                                type="number"
                                min="2000"
                                max="9999"
                                value={selectedYear}
                                onChange={(event) =>
                                    setSelectedYear(event.target.value)
                                }
                                disabled={isEditing}
                                required
                            />
                        </div>
                    </div>

                    {isEditing && (
                        <p className="budget-form-hint">
                            To change the month or year, create a separate
                            budget for the desired period.
                        </p>
                    )}

                    <div className="transaction-form-actions">
                        <button
                            type="button"
                            className="transaction-cancel-button"
                            onClick={onClose}
                            disabled={submitting}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="transaction-submit-button"
                            disabled={submitting}
                        >
                            {submitting
                                ? 'Saving...'
                                : isEditing
                                    ? 'Save Changes'
                                    : 'Create Budget'}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}

export default BudgetForm;
