// backend/index.js
const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors()); // Позволяет запросы с других доменов
app.use(express.json()); // Позволяет парсить JSON из тела запроса

// ROUTES

// Создание задачи (POST /tasks)
app.post('/tasks', async (req, res) => {
    try {
        const { title, description } = req.body;
        if (!title || title.trim() === '') {
            return res.status(400).json({ message: "Title is required" });
        }
        const newTask = await pool.query(
            "INSERT INTO tasks (title, description) VALUES($1, $2) RETURNING *",
            [title, description]
        );
        res.status(201).json(newTask.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).send("Server Error");
    }
});

// Получение списка задач (GET /tasks)
app.get('/tasks', async (req, res) => {
    try {
        const allTasks = await pool.query("SELECT * FROM tasks ORDER BY created_at DESC");
        res.json(allTasks.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).send("Server Error");
    }
});

// Изменение статуса задачи (PUT /tasks/:id)
app.put('/tasks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        if (!status || !['new', 'in_progress', 'done'].includes(status)) {
            return res.status(400).json({ message: "Invalid status provided. Must be one of: new, in_progress, done" });
        }
        const updatedTask = await pool.query(
            "UPDATE tasks SET status = $1 WHERE id = $2 RETURNING *",
            [status, id]
        );

        if (updatedTask.rows.length === 0) {
            return res.status(404).json({ message: "Task not found" });
        }
        res.json(updatedTask.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).send("Server Error");
    }
});

// Удаление задачи (DELETE /tasks/:id)
app.delete('/tasks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query("DELETE FROM tasks WHERE id = $1 RETURNING *", [id]);

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Task not found" });
        }
        res.status(200).json({ message: "Task was deleted!" });
    } catch (err) {
        console.error(err.message);
        res.status(500).send("Server Error");
    }
});


app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
