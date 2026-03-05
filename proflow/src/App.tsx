import React, { useState } from 'react';
import { AuthProvider, useAuth } from './AuthContext';
import { AuthForms } from './components/AuthForms';
import { Dashboard } from './components/Dashboard';
import { KanbanBoard } from './components/KanbanBoard';
import { Project } from './types';

const Main: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  if (!isAuthenticated) {
    return <AuthForms />;
  }

  if (selectedProject) {
    return (
      <KanbanBoard 
        project={selectedProject} 
        onBack={() => setSelectedProject(null)} 
      />
    );
  }

  return <Dashboard onSelectProject={setSelectedProject} />;
};

export default function App() {
  return (
    <AuthProvider>
      <Main />
    </AuthProvider>
  );
}
