import React, { useState, useEffect } from 'react';
import './App.css';

const API_URL = 'http://localhost:5000';

function App() {
    const [tasks, setTasks] = useState([]);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [isLoading, setIsLoading] = useState(true); // Для начальной загрузки
    const [isSubmitting, setIsSubmitting] = useState(false); // Для отправки формы
    const [processingIds, setProcessingIds] = useState([]); // ID задач в процессе удаления/обновления
    const [error, setError] = useState(null); // Для отображения ошибок

    const fetchTasks = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await fetch(`${API_URL}/tasks`);
            const data = await response.json();
            setTasks(data);
        } catch (error) {
            console.error("Error fetching tasks:", error);
            setError('Не удалось загрузить задачи. Попробуйте обновить страницу.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchTasks();
    }, []);

    const handleCreateTask = async (e) => {
        e.preventDefault();
        if (!title.trim()) {
            return;
        }
        setIsSubmitting(true);
        setError(null);
        try {
            const response = await fetch(`${API_URL}/tasks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, description }),
            });

            if (!response.ok) {
                throw new Error('Failed to create task.');
            }

            const newTask = await response.json();
            // Добавляем новую задачу в начало списка, вместо полной перезагрузки
            setTasks(prevTasks => [newTask, ...prevTasks].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));

            setTitle('');
            setDescription('');
        } catch (error) {
            console.error("Error creating task:", error);
            setError('Не удалось создать задачу. Пожалуйста, попробуйте снова.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteTask = async (id) => {
        setProcessingIds(prev => [...prev, id]);
        setError(null);
        // Оптимистично удаляем задачу из UI для лучшего отклика
        const originalTasks = [...tasks];
        setTasks(tasks.filter(task => task.id !== id));

        try {
            const response = await fetch(`${API_URL}/tasks/${id}`, { method: 'DELETE' });
            if (!response.ok) {
                throw new Error('Failed to delete task on server.');
            }
        } catch (error) {
            console.error("Error deleting task:", error);
            // Если удаление не удалось, возвращаем задачу в список
            setTasks(originalTasks);
            setError('Не удалось удалить задачу. Пожалуйста, попробуйте снова.');
        } finally {
            setProcessingIds(prev => prev.filter(pId => pId !== id));
        }
    };

    const handleStatusChange = async (id, newStatus) => {
        setProcessingIds(prev => [...prev, id]);
        setError(null);
        const originalTasks = [...tasks];

        try {
            const response = await fetch(`${API_URL}/tasks/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus }),
            });
            if (!response.ok) {
                throw new Error('Failed to update status.');
            }
            const updatedTask = await response.json();
            // Обновляем только измененную задачу в списке
            setTasks(tasks.map(task => (task.id === id ? updatedTask : task)));
        } catch (error) {
            console.error("Error updating status:", error);
            setTasks(originalTasks); // Возвращаем старое состояние в случае ошибки
            setError('Не удалось обновить статус. Пожалуйста, попробуйте снова.');
        } finally {
            setProcessingIds(prev => prev.filter(pId => pId !== id));
        }
    };

    return (
        <div className="App">
            <header className="App-header">
                <h1>Task Manager</h1>
            </header>
            <main>
                {error && <div className="error-message">{error}</div>}
                <form onSubmit={handleCreateTask} className="task-form">
                    <h2>Создать новую задачу</h2>
                    <input
                        type="text"
                        placeholder="Название задачи"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                    />
                    <textarea
                        placeholder="Описание задачи"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    ></textarea>
                    <button type="submit" disabled={isSubmitting || !title.trim()}>
                        {isSubmitting ? 'Добавление...' : 'Добавить задачу'}
                    </button>
                </form>

                <div className="task-list">
                    <h2>Задачи</h2>
                    {isLoading ? (
                        <p>Загрузка задач...</p>
                    ) : tasks.length === 0 && !error ? (
                        <p>Задач пока нет. Создайте первую!</p>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Название</th>
                                    <th>Описание</th>
                                    <th>Статус</th>
                                    <th>Действия</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tasks.map((task) => {
                                    const isProcessing = processingIds.includes(task.id);
                                    return (
                                        <tr key={task.id} className={isProcessing ? 'processing' : ''}>
                                            <td>{task.title}</td>
                                            <td>{task.description}</td>
                                            <td>
                                                <select
                                                    value={task.status}
                                                    onChange={(e) => handleStatusChange(task.id, e.target.value)}
                                                    disabled={isProcessing}
                                                >
                                                    <option value="new">Новая</option>
                                                    <option value="in_progress">В процессе</option>
                                                    <option value="done">Готово</option>
                                                </select>
                                            </td>
                                            <td>
                                                <button onClick={() => handleDeleteTask(task.id)} className="delete-btn" disabled={isProcessing}>
                                                    {isProcessing ? '...' : 'Удалить'}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            </main>
        </div>
    );
}

export default App;
