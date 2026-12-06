import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { RouteSkeleton } from '@/components/skeletons/PageSkeletons';

interface PublicRouteProps {
    children: React.ReactNode;
}

const PublicRoute = ({ children } : PublicRouteProps) => {

    const { user, loading } = useAuth();

    if (loading) {
        return <RouteSkeleton />;
    }

    if (user) {
        return <Navigate to ="/feed" replace />;
    }

    return <>
    {children}
    </>
};

export default PublicRoute;