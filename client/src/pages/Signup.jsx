import { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserRound, Camera } from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import PasswordInput from '../components/auth/PasswordInput';

function Signup() {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
    })

    const [error, setError] = useState('');
    const [avatar, setAvatar] = useState(null);

    function handleChange(event) {
        const {name, value} =event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }))

        setError('');
    }

    function handleAvatarChange(event) {
        const file = event.target.files?.[0];

        if(!file) return;

        if(!file.type.startswith('image/')) {
            setError('Please select a valid image.');
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            setError('Profile image must be smaler than 2MB.')
            return;
        }

        setAvatar(URL.createObjectURL(file));
        setError('');
    }

    function handleSubmit(event) {
        event.preventDefault();

        if (!formData.name.trim()) {
            setError('Please enter your full name.');
            return;
        }

        if (formData.password.length < 8) {
            setError('Password must contain at least 8 characters.')
            return;
        }

        setError('Registration will be connected in the next milestone.')
    }

    return (
        <AuthLayout>
            <div className="auth-heding">
                <h1>Create an Account</h1>
                <p>Join us today by entering your details below.</p>
            </div>

            <form className="auth-form signup-form" onSubmit={handleSubmit}>
                <div className="avatar-upload">
                    <label htmlFor="avatar" className="avatar-preview">
                        {avatar ? (
                            <img src={avatar} alt="Profile preview" />
                        ) : (
                            <UserRound size={38} strokeWidth={1.5} />
                        )}

                        <span className="avatar-camera">
                            <Camera size={16} />
                        </span>
                    </label>

                    <input
                        id="avatar"
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        hidden
                    />
                </div>

                <div className="signup-fields">
                    <div className="formgroup">
                        <label htmlFor="name">Full Name</label>

                        <input
                            id="name"
                            name="name"
                            type="text"
                            placeholder="John"
                            value={formData.name}
                            onChange={handleChange}
                            autoComplete="name"
                            required
                        />
                    </div>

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
                </div>

                <PasswordInput
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                />

                {error && (
                    <p className="form-message" role="alert">
                        {error}
                    </p>
                )}

                <button type="submit" className="auth-submit">
                    SIGN UP
                </button>

                <p className="auth-switch">
                    Already have an account?{''}
                    <Link to="/login">Login</Link>
                </p>
            </form>
        </AuthLayout>
    )
}

export default Signup;