
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

import AuthLayout from '../components/auth/AuthLayout';
import PasswordInput from '../components/auth/PasswordInput';

function Login() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setError('');
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (!formData.email.trim() || !formData.password) {
            setError('Please complete all fields.');
            return;
        }

        try {
            setLoading(true);
            setError('');

            await login({
                email: formData.email.trim(),
                password: formData.password,
            });

            navigate('/dashboard', { replace: true });
        } catch (error) {
            setError(
                error.response?.data?.message ||
                'Unable to log in. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthLayout>
            <div className="auth-heading">
                <h1>Welcome Back</h1>
                <p>Please enter your details to login</p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="email">Email Address</label>

                    <input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="john@example.com"
                        value={formData.email}
                        onChange={handleChange}
                        autoComplete="email"
                        required
                    />
                </div>

                <PasswordInput
                    value={formData.password}
                    onChange={handleChange}
                />

                {error && (
                    <p className="form-message" role="alert">
                        {error}
                    </p>
                )}

                <button
                    type="submit"
                    className="auth-submit"
                    disabled={loading}
                >
                    {loading ? 'LOGGING IN...' : 'LOGIN'}
                </button>

                <p className="auth-switch">
                    Don't have an account?{' '}
                    <Link to="/signup">Sign Up</Link>
                </p>
            </form>
        </AuthLayout>
    );
}

export default Login;
