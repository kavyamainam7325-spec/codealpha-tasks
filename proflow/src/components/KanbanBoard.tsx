import React, { useState, useEffect } from 'react';
import { Project, Task, Comment } from '../types';
import { useAuth } from '../AuthContext';
import { Button, Card, Input } from './UI';
import { 
  Plus, 
  MoreHorizontal, 
  Calendar, 
  MessageSquare, 
  ArrowLeft,
  Search,
  Sparkles,
  X,
  Send,
  Users,
  Layout
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { io, Socket } from 'socket.io-client';
import { generateTaskDescription } from '../services/geminiService';

interface KanbanBoardProps {
  project: Project;
  onBack: () => void;
}

const COLUMNS = [
  { id: 'todo', title: 'To Do', color: 'bg-zinc-100' },
  { id: 'in-progress', title: 'In Progress', color: 'bg-blue-50' },
  { id: 'done', title: 'Done', color: 'bg-emerald-50' },
] as const;

export const KanbanBoard: React.FC<KanbanBoardProps> = ({ project, onBack }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [showNewTask, setShowNewTask] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const { token, user } = useAuth();

  useEffect(() => {
    const newSocket = io();
    setSocket(newSocket);
    newSocket.emit('join:project', project._id);

    newSocket.on('task:created', (task: Task) => {
      setTasks(prev => [...prev, task]);
    });

    newSocket.on('task:updated', (updatedTask: Task) => {
      setTasks(prev => prev.map(t => t._id === updatedTask._id ? updatedTask : t));
    });

    newSocket.on('task:deleted', (taskId: string) => {
      setTasks(prev => prev.filter(t => t._id !== taskId));
    });

    newSocket.on('comment:added', ({ taskId, comment }: { taskId: string, comment: Comment }) => {
      if (selectedTask?._id === taskId) {
        setComments(prev => [...prev, comment]);
      }
    });

    fetchTasks();

    return () => {
      newSocket.emit('leave:project', project._id);
      newSocket.disconnect();
    };
  }, [project._id]);

  const fetchTasks = async () => {
    const res = await fetch(`/api/projects/${project._id}/tasks`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setTasks(data);
  };

  const handleCreateTask = async (status: string) => {
    if (!newTaskTitle) return;
    const res = await fetch(`/api/projects/${project._id}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title: newTaskTitle, status }),
    });
    if (res.ok) {
      setNewTaskTitle('');
      setShowNewTask(null);
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, newStatus: string) => {
    await fetch(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: newStatus }),
    });
  };

  const handleTaskClick = async (task: Task) => {
    setSelectedTask(task);
    const res = await fetch(`/api/tasks/${task._id}/comments`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setComments(data);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment || !selectedTask) return;
    const res = await fetch(`/api/tasks/${selectedTask._id}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ content: newComment }),
    });
    if (res.ok) {
      setNewComment('');
    }
  };

  const handleGenerateDescription = async () => {
    if (!selectedTask) return;
    setIsGenerating(true);
    const description = await generateTaskDescription(selectedTask.title);
    const res = await fetch(`/api/tasks/${selectedTask._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ description }),
    });
    if (res.ok) {
      const updated = await res.json();
      setSelectedTask(updated);
    }
    setIsGenerating(false);
  };

  return (
    <div className="h-screen flex flex-col bg-zinc-50">
      <header className="bg-white border-bottom border-zinc-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-zinc-100 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-zinc-600" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-zinc-900">{project.title}</h1>
            <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Project Board</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input 
              placeholder="Search tasks..." 
              className="pl-9 pr-4 py-2 bg-zinc-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-zinc-500 w-64"
            />
          </div>
          <Button variant="secondary" size="sm">
            <Users className="w-4 h-4 mr-2" />
            Share
          </Button>
        </div>
      </header>

      <main className="flex-grow overflow-x-auto p-6 flex gap-6">
        {COLUMNS.map(col => (
          <div key={col.id} className="w-80 flex-shrink-0 flex flex-col">
            <div className="flex items-center justify-between mb-4 px-2">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-zinc-900">{col.title}</h2>
                <span className="bg-zinc-200 text-zinc-600 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {tasks.filter(t => t.status === col.id).length}
                </span>
              </div>
              <button className="p-1 hover:bg-zinc-200 rounded text-zinc-400">
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-grow space-y-3">
              {tasks.filter(t => t.status === col.id).map(task => (
                <motion.div
                  key={task._id}
                  layoutId={task._id}
                  onClick={() => handleTaskClick(task)}
                >
                  <Card className="p-4 cursor-pointer hover:border-zinc-400 transition-colors group">
                    <div className="flex items-start justify-between mb-2">
                      <span className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider",
                        task.priority === 'high' ? 'bg-red-100 text-red-600' : 
                        task.priority === 'medium' ? 'bg-amber-100 text-amber-600' : 
                        'bg-blue-100 text-blue-600'
                      )}>
                        {task.priority}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-900 mb-3">{task.title}</h3>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-zinc-400">
                        {task.dueDate && (
                          <div className="flex items-center gap-1 text-[10px]">
                            <Calendar className="w-3 h-3" />
                            {new Date(task.dueDate).toLocaleDateString()}
                          </div>
                        )}
                        <div className="flex items-center gap-1 text-[10px]">
                          <MessageSquare className="w-3 h-3" />
                          Comments
                        </div>
                      </div>
                      {task.assignee && (
                        <div className="w-6 h-6 rounded-full bg-zinc-900 text-white text-[10px] flex items-center justify-center font-bold">
                          {task.assignee.name.charAt(0)}
                        </div>
                      )}
                    </div>
                  </Card>
                </motion.div>
              ))}

              {showNewTask === col.id ? (
                <Card className="p-3">
                  <textarea
                    autoFocus
                    placeholder="Task title..."
                    className="w-full text-sm border-none focus:ring-0 resize-none p-0 mb-2"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateTask(col.id);
                      if (e.key === 'Escape') setShowNewTask(null);
                    }}
                  />
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setShowNewTask(null)}>Cancel</Button>
                    <Button size="sm" onClick={() => handleCreateTask(col.id)}>Add</Button>
                  </div>
                </Card>
              ) : (
                <button
                  onClick={() => setShowNewTask(col.id)}
                  className="w-full py-2 border-2 border-dashed border-zinc-200 rounded-xl text-zinc-400 text-sm font-medium hover:border-zinc-300 hover:text-zinc-500 transition-all flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Task
                </button>
              )}
            </div>
          </div>
        ))}
      </main>

      <AnimatePresence>
        {selectedTask && (
          <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex justify-end">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-zinc-100 rounded-lg">
                    <Layout className="w-5 h-5 text-zinc-600" />
                  </div>
                  <h2 className="text-lg font-bold">Task Details</h2>
                </div>
                <button onClick={() => setSelectedTask(null)} className="p-2 hover:bg-zinc-100 rounded-lg">
                  <X className="w-5 h-5 text-zinc-400" />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-8 space-y-8">
                <section>
                  <h1 className="text-2xl font-bold text-zinc-900 mb-4">{selectedTask.title}</h1>
                  <div className="flex items-center gap-6 text-sm">
                    <div>
                      <p className="text-xs font-bold text-zinc-400 uppercase mb-1">Assignee</p>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-zinc-900 text-white text-[10px] flex items-center justify-center font-bold">
                          {selectedTask.assignee?.name.charAt(0) || '?'}
                        </div>
                        <span className="font-medium text-zinc-700">{selectedTask.assignee?.name || 'Unassigned'}</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-zinc-400 uppercase mb-1">Due Date</p>
                      <div className="flex items-center gap-2 text-zinc-700">
                        <Calendar className="w-4 h-4" />
                        <span className="font-medium">{selectedTask.dueDate ? new Date(selectedTask.dueDate).toLocaleDateString() : 'No date'}</span>
                      </div>
                    </div>
                  </div>
                </section>

                <section>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-bold text-zinc-400 uppercase">Description</h3>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-indigo-600 hover:text-indigo-700"
                      onClick={handleGenerateDescription}
                      isLoading={isGenerating}
                    >
                      <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                      AI Generate
                    </Button>
                  </div>
                  <div className="bg-zinc-50 rounded-xl p-4 border border-zinc-100 min-h-[100px]">
                    <p className="text-zinc-600 text-sm leading-relaxed">
                      {selectedTask.description || 'No description provided. Use AI to generate one!'}
                    </p>
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-bold text-zinc-400 uppercase mb-4">Activity & Comments</h3>
                  <div className="space-y-6 mb-8">
                    {comments.map(comment => (
                      <div key={comment._id} className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-zinc-200 flex-shrink-0 flex items-center justify-center text-xs font-bold">
                          {comment.author.name.charAt(0)}
                        </div>
                        <div className="flex-grow">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-bold text-zinc-900">{comment.author.name}</span>
                            <span className="text-[10px] text-zinc-400">{new Date(comment.createdAt).toLocaleTimeString()}</span>
                          </div>
                          <p className="text-sm text-zinc-600">{comment.content}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleAddComment} className="relative">
                    <textarea
                      placeholder="Write a comment..."
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl p-4 pr-12 text-sm focus:ring-2 focus:ring-zinc-500 min-h-[100px] resize-none"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                    />
                    <button 
                      type="submit"
                      className="absolute bottom-4 right-4 p-2 bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </section>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
