import { Link } from 'react-router-dom';
import AuthIllustration from './AuthIllustration';

function AuthLayout({children}) {
    return (
        <main className="auth-layout">
            <section className="auth-main">
                <header className="auth-header">
                    <Link to="/login" className="brand">
                        Expense Tracker
                    </Link>
                </header>

                <div className="auth-content">
                    {children}
                </div>
            </section>

            <AuthIllustration />
        </main>
    )
}

export default AuthLayout;