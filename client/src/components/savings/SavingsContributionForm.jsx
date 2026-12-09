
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
        return getTodayDate();
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return getTodayDate();
    }

    return [
        date.getUTCFullYear(),
        String(date.getUTCMonth() + 1).padStart(2, '0'),
        String(date.getUTCDate()).padStart(2, '0'),
    ].join('-');
}

function getInitialFormData(contribution) {
    if (!contribution) {
        return {
            amount: '',
            date: getTodayDate(),
            note: '',
        };
    }

    return {
        amount: String(contribution.amount ?? ''),
        date: formatDateForInput(contribution.date),
        note: contribution.note || '',
    };
}

function SavingsContributionForm({
    goal,
    contribution = null,
    onClose,
    onSuccess,
}) {
    const isEditing = Boolean(contribution);

    const [formData, setFormData] = useState(
        () => getInitialFormData(contribution)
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

        const normalizedAmount = formData.amount.trim();
        const note = formData.note.trim();

        if (
            !/^\d+(?:\.\d{1,2})?$/.test(normalizedAmount) ||
            Number(normalizedAmount) <= 0
        ) {
            setError(
                'Enter a valid contribution amount greater than zero with up to two decimal places.'
            );
            return;
        }

        if (!formData.date) {
            setError('Please select a contribution date.');
            return;
        }

        try {
            setSubmitting(true);

            const contributionData = {
                amount: normalizedAmount,
                date: formData.date,
                note,
            };

            if (isEditing) {
                await savingsService.updateSavingsContribution(
                    contribution._id,
                    contributionData
                );
            } else {
                await savingsService.createSavingsContribution(
                    goal._id,
                    contributionData
                );
            }

            await onSuccess();
        } catch (requestError) {
            setError(
                requestError.response?.data?.message ||
                `Unable to ${isEditing ? 'update' : 'add'} your savings contribution. Please try again.`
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
                aria-labelledby="savings-contribution-form-title"
            >
                <div className="transaction-modal-header">
                    <div>
                        <h2 id="savings-contribution-form-title">
                            {isEditing
                                ? 'Edit Contribution'
                                : 'Add Contribution'}
                        </h2>

                        <p>
                            {isEditing
                                ? 'Update this savings contribution.'
                                : `Add money towards your ${goal.name} goal.`}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="transaction-modal-close"
                        onClick={onClose}
                        disabled={submitting}
                        aria-label="Close contribution form"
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
                            <label htmlFor="savings-contribution-amount">
                                Contribution Amount (USD)
                            </label>

                            <input
                                id="savings-contribution-amount"
                                name="amount"
                                type="number"
                                placeholder="0.00"
                                min="0.01"
                                step="0.01"
                                value={formData.amount}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="transaction-form-field">
                            <label htmlFor="savings-contribution-date">
                                Contribution Date
                            </label>

                            <input
                                id="savings-contribution-date"
                                name="date"
                                type="date"
                                value={formData.date}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="transaction-form-field">
                            <label htmlFor="savings-contribution-note">
                                Note (Optional)
                            </label>

                            <textarea
                                id="savings-contribution-note"
                                name="note"
                                placeholder="Add a note about this contribution..."
                                maxLength={300}
                                rows={3}
                                value={formData.note}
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
                                ? (isEditing ? 'Updating...' : 'Adding...')
                                : (isEditing
                                    ? 'Update contribution'
                                    : 'Add contribution')}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}

export default SavingsContributionForm;