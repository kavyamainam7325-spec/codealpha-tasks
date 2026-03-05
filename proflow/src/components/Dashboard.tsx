import React, { useState, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { Project } from '../types';
import { Button, Card, Input } from './UI';
import { Plus, Layout, Users, Clock, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardProps {
  onSelectProject: (project: Project) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onSelectProject }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProject, setNewProject] = useState({ title: '', description: '' });
  const [loading, setLoading] = useState(true);
  const { token, logout, user } = useAuth();

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/projects', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setProjects(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newProject),
      });
      const data = await res.json();
      setProjects([...projects, data]);
      setShowNewProject(false);
      setNewProject({ title: '', description: '' });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900">Welcome back, {user?.name}</h1>
          <p className="text-zinc-500">Here's what's happening with your projects.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={logout}>Logout</Button>
          <Button onClick={() => setShowNewProject(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </Button>
        </div>
      </header>

      {showNewProject && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8"
        >
          <Card className="p-6">
            <form onSubmit={handleCreateProject} className="space-y-4">
              <h2 className="text-lg font-bold">Create New Project</h2>
              <Input
                label="Project Title"
                placeholder="e.g. Website Redesign"
                required
                value={newProject.title}
                onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
              />
              <Input
                label="Description"
                placeholder="What is this project about?"
                value={newProject.description}
                onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
              />
              <div className="flex justify-end gap-3">
                <Button variant="ghost" onClick={() => setShowNewProject(false)}>Cancel</Button>
                <Button type="submit">Create Project</Button>
              </div>
            </form>
          </Card>
        </motion.div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-48 bg-zinc-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {projects.map((project) => (
            <motion.div
              key={project._id}
              whileHover={{ y: -4 }}
              onClick={() => onSelectProject(project)}
              className="cursor-pointer"
            >
              <Card className="p-6 h-full flex flex-col hover:border-zinc-400 transition-colors">
                <div className="flex items-start justify-between mb-4">
                  <div className="p-2 bg-zinc-100 rounded-lg">
                    <Layout className="w-5 h-5 text-zinc-600" />
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-400" />
                </div>
                <h3 className="text-lg font-bold text-zinc-900 mb-2">{project.title}</h3>
                <p className="text-zinc-500 text-sm line-clamp-2 mb-6 flex-grow">
                  {project.description || 'No description provided.'}
                </p>
                <div className="flex items-center gap-4 text-xs text-zinc-400 font-medium uppercase tracking-wider">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    {project.members.length} Members
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(project.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
