
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { RouteSkeleton } from '@/components/skeletons/PageSkeletons';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <RouteSkeleton />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
