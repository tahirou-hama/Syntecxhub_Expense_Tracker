
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

function Dashboard() {
    const { user, loading, isAuthenticated, logout } = useAuth();

    if (loading) {
        return <p>Loading your account...</p>;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    async function handleLogout() {
        try {
            await logout();
        } catch (error) {
            console.error('Logout failed:', error);
        }
    }

    return (
        <main>
            <h1>Welcome to your Dashboard</h1>

            <p>
                Hello, {user?.name || 'User'}!
            </p>

            <p>Your account is successfully authenticated.</p>

            <button type="button" onClick={handleLogout}>
                Log Out
            </button>
        </main>
    );
}

export default Dashboard;

