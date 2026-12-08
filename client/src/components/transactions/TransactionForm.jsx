import { useState } from 'react';
import { X } from 'lucide-react';
import transactionService from '../../services/transactionService';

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

function getInitialFormData(transaction) {
    if (!transaction) {
        return {
            type: 'expense',
            title: '',
            amount: '',
            category: '',
            currency: 'USD',
            date: getTodayDate(),
            paymentMethod: 'cash',
            notes: '',
        };
    }

    return {
        type: transaction.type || 'expense',
        title: transaction.title || '',
        amount: String(transaction.amount ?? ''),
        category: transaction.category || '',
        currency: transaction.currency || 'USD',
        date: formatDateForInput(transaction.date),
        paymentMethod: transaction.paymentMethod || 'cash',
        notes: transaction.notes || '',
    };
}

function TransactionForm({ onClose, onSuccess, transaction = null }) {
    const isEditing = Boolean(transaction);

    const [formData, setFormData] = useState(
        () => getInitialFormData(transaction)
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

        const title = formData.title.trim();
        const category = formData.category.trim();
        const normalizedAmount = formData.amount.trim();

        if (!title || !category) {
            setError('Please enter a title and category.');
            return;
        }

        if (
            !/^\d+(?:\.\d{1,2})?$/.test(normalizedAmount) ||
            Number(normalizedAmount) <= 0
        ) {
            setError(
                'Enter a valid amount greater than zero with up to two decimal places.'
            );
            return;
        }

        try {
            setSubmitting(true);

            const transactionData = {
                ...formData,
                title,
                amount: normalizedAmount,
                category,
                notes: formData.notes.trim(),
            };

            if (isEditing) {
                await transactionService.updateTransaction(
                    transaction._id,
                    transactionData
                );
            } else {
                await transactionService.createTransaction(
                    transactionData
                );
            }

            await onSuccess();
        } catch (requestError) {
            setError(
                requestError.response?.data?.message ||
                `Unable to ${isEditing ? 'update' : 'save'} your transaction. Please try again.`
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
                aria-labelledby="transaction-form-title"
            >
                <div className="transaction-modal-header">
                    <div>
                        <h2 id="transaction-form-title">
                            {isEditing ? 'Edit Transaction' : 'Add Transaction'}
                        </h2>
                        <p>
                            {isEditing
                                ? 'Update your transaction details.'
                                : 'Record your income or expenses.'}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="transaction-modal-close"
                        onClick={onClose}
                        disabled={submitting}
                        aria-label="Close transaction form"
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
                            <label htmlFor="transaction-type">
                                Transaction Type
                            </label>
                            <select
                                id="transaction-type"
                                name="type"
                                value={formData.type}
                                onChange={handleChange}
                            >
                                <option value="expense">Expense</option>
                                <option value="income">Income</option>
                            </select>
                        </div>

                        <div className="transaction-form-field">
                            <label htmlFor="transaction-title">
                                Title
                            </label>
                            <input
                                id="transaction-title"
                                name="title"
                                type="text"
                                placeholder="e.g. Monthly salary"
                                maxLength={100}
                                value={formData.title}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="transaction-form-row">
                            <div className="transaction-form-field">
                                <label htmlFor="transaction-amount">
                                    Amount (USD)
                                </label>
                                <input
                                    id="transaction-amount"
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
                                <label htmlFor="transaction-date">
                                    Date
                                </label>
                                <input
                                    id="transaction-date"
                                    name="date"
                                    type="date"
                                    value={formData.date}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="transaction-form-field">
                            <label htmlFor="transaction-category">
                                Category
                            </label>
                            <input
                                id="transaction-category"
                                name="category"
                                type="text"
                                placeholder="e.g. Salary, Food, Transport"
                                maxLength={50}
                                value={formData.category}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="transaction-form-field">
                            <label htmlFor="transaction-payment">
                                Payment Method
                            </label>
                            <select
                                id="transaction-payment"
                                name="paymentMethod"
                                value={formData.paymentMethod}
                                onChange={handleChange}
                            >
                                <option value="cash">Cash</option>
                                <option value="card">Card</option>
                                <option value="bank_transfer">
                                    Bank Transfer
                                </option>
                                <option value="mobile_money">
                                    Mobile Money
                                </option>
                                <option value="other">Other</option>
                            </select>
                        </div>

                        <div className="transaction-form-field">
                            <label htmlFor="transaction-notes">
                                Notes (Optional)
                            </label>
                            <textarea
                                id="transaction-notes"
                                name="notes"
                                placeholder="Add additional details..."
                                maxLength={500}
                                rows={3}
                                value={formData.notes}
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
                                ? (isEditing ? 'Updating...' : 'Saving...')
                                : (isEditing ? 'Update transaction' : 'Save transaction')}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}

export default TransactionForm;
