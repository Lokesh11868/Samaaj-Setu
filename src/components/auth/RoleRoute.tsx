import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useUser } from '../../store/useStore';

interface RoleRouteProps {
  roles: Array<'citizen' | 'municipal_staff' | 'department_head' | 'super_admin'>;
  children: React.ReactElement;
}

const RoleRoute: React.FC<RoleRouteProps> = ({ roles, children }) => {
  const user = useUser();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default RoleRoute;
