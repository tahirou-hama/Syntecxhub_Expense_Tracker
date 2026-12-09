import { useState } from 'react';
import { X } from 'lucide-react';
import savingsService from '../../services/savingsService';

import '../../styles/transaction-form.css';

function getTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function formatDateForInput(dateValue) {
    if (!dateValue) {
        return '';
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    return [
        date.getUTCFullYear(),
        String(date.getUTCMonth() + 1).padStart(2, '0'),
        String(date.getUTCDate()).padStart(2, '0'),
    ].join('-');
}

function getInitialFormData(goal) {
    if (!goal) {
        return {
            name: '',
            description: '',
            targetAmount: '',
            targetDate: '',
        };
    }

    return {
        name: goal.name || '',
        description: goal.description || '',
        targetAmount: String(goal.targetAmount ?? ''),
        targetDate: formatDateForInput(goal.targetDate),
    };
}

function SavingsGoalForm({ onClose, onSuccess, goal = null }) {
    const isEditing = Boolean(goal);

    const [formData, setFormData] = useState(
        () => getInitialFormData(goal)
    );

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value,
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError('');

        const name = formData.name.trim();
        const description = formData.description.trim();
        const normalizedAmount = formData.targetAmount.trim();

        if (!name) {
            setError('Please enter a savings goal name.');
            return;
        }

        if (
            !/^\d+(?:\.\d{1,2})?$/.test(normalizedAmount) ||
            Number(normalizedAmount) <= 0
        ) {
            setError(
                'Enter a valid target amount greater than zero with up to two decimal places.'
            );
            return;
        }

        try {
            setSubmitting(true);

            const goalData = {
                name,
                description,
                targetAmount: normalizedAmount,
                targetDate: formData.targetDate || null,
            };

            if (isEditing) {
                await savingsService.updateSavingsGoal(
                    goal._id,
                    goalData
                );
            } else {
                await savingsService.createSavingsGoal(goalData);
            }

            await onSuccess();
        } catch (requestError) {
            setError(
                requestError.response?.data?.message ||
                `Unable to ${isEditing ? 'update' : 'create'} your savings goal. Please try again.`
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
                aria-labelledby="savings-goal-form-title"
            >
                <div className="transaction-modal-header">
                    <div>
                        <h2 id="savings-goal-form-title">
                            {isEditing
                                ? 'Edit Savings Goal'
                                : 'Create Savings Goal'}
                        </h2>

                        <p>
                            {isEditing
                                ? 'Update your savings goal details.'
                                : 'Set a target and start saving towards it.'}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="transaction-modal-close"
                        onClick={onClose}
                        disabled={submitting}
                        aria-label="Close savings goal form"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="transaction-form-body">
                        {error && (
                            <div
                                className="transaction-form-error"
                                role="alert"
                            >
                                {error}
                            </div>
                        )}

                        <div className="transaction-form-field">
                            <label htmlFor="savings-goal-name">
                                Goal Name
                            </label>

                            <input
                                id="savings-goal-name"
                                name="name"
                                type="text"
                                placeholder="e.g. New Laptop"
                                maxLength={80}
                                value={formData.name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="transaction-form-field">
                            <label htmlFor="savings-goal-target">
                                Target Amount (USD)
                            </label>

                            <input
                                id="savings-goal-target"
                                name="targetAmount"
                                type="number"
                                placeholder="0.00"
                                min="0.01"
                                step="0.01"
                                value={formData.targetAmount}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="transaction-form-field">
                            <label htmlFor="savings-goal-date">
                                Target Date (Optional)
                            </label>

                            <input
                                id="savings-goal-date"
                                name="targetDate"
                                type="date"
                                min={getTodayDate()}
                                value={formData.targetDate}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="transaction-form-field">
                            <label htmlFor="savings-goal-description">
                                Description (Optional)
                            </label>

                            <textarea
                                id="savings-goal-description"
                                name="description"
                                placeholder="What are you saving for?"
                                maxLength={500}
                                rows={3}
                                value={formData.description}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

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
                                ? (isEditing ? 'Updating...' : 'Creating...')
                                : (isEditing
                                    ? 'Update goal'
                                    : 'Create goal')}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}

export default SavingsGoalForm;