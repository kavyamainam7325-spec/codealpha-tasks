import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import Database from "better-sqlite3";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import path from "path";
import dotenv from "dotenv";
import { v4 as uuidv4 } from "uuid";

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "supersecret";

// --- SQLite Database Setup ---
const db = new Database("proflow.db");

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    avatar TEXT
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    owner_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS project_members (
    project_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    PRIMARY KEY (project_id, user_id),
    FOREIGN KEY (project_id) REFERENCES projects(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'todo',
    priority TEXT DEFAULT 'medium',
    due_date DATETIME,
    project_id TEXT NOT NULL,
    assignee_id TEXT,
    task_order INTEGER DEFAULT 0,
    FOREIGN KEY (project_id) REFERENCES projects(id),
    FOREIGN KEY (assignee_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    content TEXT NOT NULL,
    task_id TEXT NOT NULL,
    author_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (task_id) REFERENCES tasks(id),
    FOREIGN KEY (author_id) REFERENCES users(id)
  );
`);

// --- Middleware ---
app.use(cors());
app.use(express.json());

const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// --- Auth Routes ---
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const id = uuidv4();
    
    const stmt = db.prepare("INSERT INTO users (id, name, email, password) VALUES (?, ?, ?, ?)");
    stmt.run(id, name, email, hashedPassword);
    
    const token = jwt.sign({ id, email }, JWT_SECRET);
    res.status(201).json({ token, user: { id, name, email } });
  } catch (error: any) {
    if (error.message.includes("UNIQUE constraint failed")) {
      return res.status(400).json({ error: "Email already exists" });
    }
    console.error("Register error:", error);
    res.status(500).json({ error: "Registration failed" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Missing email or password" });
    }
    
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (error: any) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// --- Project Routes ---
app.get("/api/projects", authenticateToken, (req: any, res) => {
  try {
    const projects = db.prepare(`
      SELECT p.* FROM projects p
      LEFT JOIN project_members pm ON p.id = pm.project_id
      WHERE p.owner_id = ? OR pm.user_id = ?
      GROUP BY p.id
    `).all(req.user.id, req.user.id) as any[];

    // Hydrate members for each project
    const projectsWithMembers = projects.map(p => {
      const members = db.prepare(`
        SELECT u.id, u.name, u.email FROM users u
        JOIN project_members pm ON u.id = pm.user_id
        WHERE pm.project_id = ?
      `).all(p.id);
      return { ...p, _id: p.id, members };
    });

    res.json(projectsWithMembers);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch projects" });
  }
});

app.post("/api/projects", authenticateToken, (req: any, res) => {
  try {
    const { title, description } = req.body;
    const id = uuidv4();
    
    const insertProject = db.transaction(() => {
      db.prepare("INSERT INTO projects (id, title, description, owner_id) VALUES (?, ?, ?, ?)")
        .run(id, title, description, req.user.id);
      db.prepare("INSERT INTO project_members (project_id, user_id) VALUES (?, ?)")
        .run(id, req.user.id);
    });
    
    insertProject();
    
    const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(id) as any;
    res.status(201).json({ ...project, _id: project.id, members: [req.user.id] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to create project" });
  }
});

app.get("/api/projects/:id", authenticateToken, (req: any, res) => {
  try {
    const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(req.params.id) as any;
    if (!project) return res.status(404).json({ error: "Project not found" });
    
    const members = db.prepare(`
      SELECT u.id, u.name, u.email FROM users u
      JOIN project_members pm ON u.id = pm.user_id
      WHERE pm.project_id = ?
    `).all(project.id);
    
    res.json({ ...project, _id: project.id, members });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch project" });
  }
});

// --- Task Routes ---
app.get("/api/projects/:projectId/tasks", authenticateToken, (req, res) => {
  try {
    const tasks = db.prepare(`
      SELECT t.*, u.name as assignee_name, u.email as assignee_email 
      FROM tasks t
      LEFT JOIN users u ON t.assignee_id = u.id
      WHERE t.project_id = ?
      ORDER BY t.task_order
    `).all(req.params.projectId) as any[];

    const formattedTasks = tasks.map(t => ({
      ...t,
      _id: t.id,
      assignee: t.assignee_id ? { id: t.assignee_id, name: t.assignee_name, email: t.assignee_email } : null
    }));

    res.json(formattedTasks);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch tasks" });
  }
});

app.post("/api/projects/:projectId/tasks", authenticateToken, (req, res) => {
  try {
    const { title, description, status, priority, dueDate, assigneeId } = req.body;
    const id = uuidv4();
    
    db.prepare(`
      INSERT INTO tasks (id, title, description, status, priority, due_date, project_id, assignee_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, title, description, status || 'todo', priority || 'medium', dueDate, req.params.projectId, assigneeId || null);
    
    const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as any;
    const formattedTask = { ...task, _id: task.id };
    
    io.to(req.params.projectId).emit('task:created', formattedTask);
    res.status(201).json(formattedTask);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to create task" });
  }
});

app.patch("/api/tasks/:id", authenticateToken, (req, res) => {
  try {
    const updates = req.body;
    const fields = Object.keys(updates).map(k => `${k === 'order' ? 'task_order' : k} = ?`).join(", ");
    const values = Object.values(updates);
    
    if (fields) {
      db.prepare(`UPDATE tasks SET ${fields} WHERE id = ?`).run(...values, req.params.id);
    }
    
    const task = db.prepare(`
      SELECT t.*, u.name as assignee_name, u.email as assignee_email 
      FROM tasks t
      LEFT JOIN users u ON t.assignee_id = u.id
      WHERE t.id = ?
    `).get(req.params.id) as any;

    const formattedTask = {
      ...task,
      _id: task.id,
      assignee: task.assignee_id ? { id: task.assignee_id, name: task.assignee_name, email: task.assignee_email } : null
    };

    io.to(task.project_id).emit('task:updated', formattedTask);
    res.json(formattedTask);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to update task" });
  }
});

app.delete("/api/tasks/:id", authenticateToken, (req, res) => {
  try {
    const task = db.prepare("SELECT project_id FROM tasks WHERE id = ?").get(req.params.id) as any;
    if (task) {
      db.prepare("DELETE FROM tasks WHERE id = ?").run(req.params.id);
      io.to(task.project_id).emit('task:deleted', req.params.id);
    }
    res.sendStatus(204);
  } catch (error) {
    res.status(500).json({ error: "Failed to delete task" });
  }
});

// --- Comment Routes ---
app.get("/api/tasks/:taskId/comments", authenticateToken, (req, res) => {
  try {
    const comments = db.prepare(`
      SELECT c.*, u.name as author_name, u.email as author_email 
      FROM comments c
      JOIN users u ON c.author_id = u.id
      WHERE c.task_id = ?
      ORDER BY c.created_at
    `).all(req.params.taskId) as any[];

    const formattedComments = comments.map(c => ({
      ...c,
      _id: c.id,
      author: { id: c.author_id, name: c.author_name, email: c.author_email }
    }));

    res.json(formattedComments);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch comments" });
  }
});

app.post("/api/tasks/:taskId/comments", authenticateToken, (req: any, res) => {
  try {
    const { content } = req.body;
    const id = uuidv4();
    
    db.prepare("INSERT INTO comments (id, content, task_id, author_id) VALUES (?, ?, ?, ?)")
      .run(id, content, req.params.taskId, req.user.id);
    
    const comment = db.prepare(`
      SELECT c.*, u.name as author_name, u.email as author_email 
      FROM comments c
      JOIN users u ON c.author_id = u.id
      WHERE c.id = ?
    `).get(id) as any;

    const formattedComment = {
      ...comment,
      _id: comment.id,
      author: { id: comment.author_id, name: comment.author_name, email: comment.author_email }
    };
    
    const task = db.prepare("SELECT project_id FROM tasks WHERE id = ?").get(req.params.taskId) as any;
    if (task) {
      io.to(task.project_id).emit('comment:added', { taskId: req.params.taskId, comment: formattedComment });
    }
    
    res.status(201).json(formattedComment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to add comment" });
  }
});

// --- Socket.io ---
io.on("connection", (socket) => {
  socket.on("join:project", (projectId) => {
    socket.join(projectId);
  });

  socket.on("leave:project", (projectId) => {
    socket.leave(projectId);
  });
});

// --- Vite Integration ---
async function startServer() {
  app.use("/api/*", (req, res) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

