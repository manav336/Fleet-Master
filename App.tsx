import React from 'react';
import { FleetProvider, useFleet } from './context/FleetContext';
import { Login } from './components/Login';
import { AdminLayout } from './components/admin/AdminLayout';
import { DriverLayout } from './components/driver/DriverLayout';
import { UserRole } from './types';

const Main: React.FC = () => {
  const { currentUser } = useFleet();

  if (!currentUser) {
    return <Login />;
  }

  return currentUser.role === UserRole.ADMIN ? <AdminLayout /> : <DriverLayout />;
};

const App: React.FC = () => {
  return (
    <FleetProvider>
      <Main />
    </FleetProvider>
  );
};

export default App;
