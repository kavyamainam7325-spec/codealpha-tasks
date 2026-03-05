export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface Project {
  _id: string;
  title: string;
  description: string;
  owner: User | string;
  members: (User | string)[];
  createdAt: string;
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  status: 'todo' | 'in-progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  project: string;
  assignee?: User;
  order: number;
}

export interface Comment {
  _id: string;
  content: string;
  task: string;
  author: User;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}
