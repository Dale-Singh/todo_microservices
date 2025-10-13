import React, { useState } from 'react';
import './index.css';

function App() {
  // States
  const [todos, setTodos] = useState([]); // Current todo list
  const [newTodo, setNewTodo] = useState(''); // Entered todo item in input box
  const [editingId, setEditingId] = useState(null); // Which todo is being edited
  const [editText, setEditText] = useState(''); // Text being edited
  const [errorMessage, setErrorMessage] = useState(''); // Error message display
  const [isFadingOut, setIsFadingOut] = useState(false); // Controls fade-out animation for error messages
  const [showCompleted, setShowCompleted] = useState(true); // Show/hide completed todos filter
  const [isLoading, setIsLoading] = useState(false); // Loading state for add todo button
  const [deletingId, setDeletingId] = useState(null); // Loading state for delete operations (stores todo ID being deleted)
  const [togglingId, setTogglingId] = useState(null); // Loading state for checkbox toggles (stores todo ID being toggled)
  const [isUpdating, setIsUpdating] = useState(false); // Loading state for edit operations

  // Add a new todo
  const addTodo = async () => {
    if (newTodo.trim() === '') {
      showError('Please enter a to-do item');
      return;
    }

    if (newTodo.trim().length > 255) {
      showError('To-do item is too long (maximum 255 characters)');
      return;
    }

    setIsLoading(true); // Start loading
    
    try {
      const response = await fetch('/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTodo }), // Send new todo
      });

      if (response.ok) {
        const result = await response.json();
        
        // Adds to state memory (screen) instead of fetching all
        const newTodoItem = {
          id: result.id,
          title: newTodo,
          completed: false
        };

      setTodos([...todos, newTodoItem]); // Array spread operator adds to existing state array
      setNewTodo('');
      setErrorMessage(''); // Clear any existing errors immediately on success
      } else {
        const errorData = await response.json().catch(() => ({}));
        showError(`Failed to add to-do: ${errorData.error || 'Server error'}`);
      }

    } catch (error) {
      console.error('Error adding todo:', error);
      showError('Unable to add to-do. Please check your connection and try again.');
    } finally {
      setIsLoading(false); // Stop loading
    }
  };

  // Delete a todo
  const deleteTodo = async (todoId) => {
    setDeletingId(todoId); // Start loading for this specific todo
    try {
      const response = await fetch(`/api/todos/${todoId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        // Remove deleted todo from state memory (screen)
        setTodos(todos.filter(todo => todo.id !== todoId));
      } else {
        console.error('Failed to delete todo');
      }
    } catch (error) {
      console.error('Error deleting todo:', error);
    } finally {
      setDeletingId(null); // Stop loading
    }
  };

  // Update a todo
  const updateTodo = async (todoId, newTitle) => {
    if (isUpdating) return; // Prevent double-execution

    setIsUpdating(true); // Start loading

    try {
      const response = await fetch(`/api/todos/${todoId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle }),
      });

      if (response.ok) {
        setEditingId(null);
        // Update the todo title in state memory (screen)
        setTodos(todos.map(todo => 
          todo.id === todoId ? { ...todo, title: newTitle } : todo // Object spread creates new todo with updated title, keeps other properties unchanged
        ));
      } else {
        console.error('Failed to update todo');
      }
    } catch (error) {
      console.error('Error updating todo:', error);
    } finally {
      setIsUpdating(false); // Stop loading
    }
  };

  // Toggle completion status
  const toggleTodo = async (todoId) => {
    setTogglingId(todoId); // Start loading for this checkbox
    try {
      const response = await fetch(`/api/todos/${todoId}/toggle`, {
        method: 'PATCH',
      });

      if (response.ok) {
        // Update the todo completion in state memory (screen)
        setTodos(todos.map(todo => 
          todo.id === todoId ? { ...todo, completed: !todo.completed } : todo // Object spread creates new todo with updated completion, keeps other properties unchanged
  ));
      } else {
        console.error('Failed to toggle todo');
      }
    } catch (error) {
      console.error('Error toggling todo:', error);
    } finally {
      setTogglingId(null); // Stop loading
    }
  };

  // Start editing a todo
  const startEdit = (todo) => {
    setEditingId(todo.id);
    setEditText(todo.title);
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  // Save the edit
  const saveEdit = () => {
    if (editText.trim() === '') {
      showError('To-do cannot be empty');
      return;
    }
    
    if (editText.trim().length > 255) {
      showError('To-do is too long (maximum 255 characters)');
      return;
    }
    
    updateTodo(editingId, editText.trim());
  };

  // Show error message with auto-hide timer
  const showError = (message) => {
  setErrorMessage(message);
  setIsFadingOut(false);
  
  setTimeout(() => {
    setIsFadingOut(true);
    setTimeout(() => setErrorMessage(''), 300); // Clear after fade-out completes
  }, 3700); // Start fade-out 300ms before clearing
};

  return (
    <div className='App app-container'>
      {todos.length === 0 ? (
        <h1 className='welcome-title'>Welcome! What shall we start on?</h1>
      ) : (
        <h1 className='normal-title'>Let's get to it!</h1>
      )}

      {/* Error message display */}
      {/* Short-circuit logic: if errorMessage has content, show the error div, if empty, show nothing */}
      {errorMessage && (
        <div className={`error-message ${isFadingOut ? 'fade-out' : 'fade-in'}`}>
          <span>{errorMessage}</span>
          <button
            className="error-close-btn"
            onClick={() => setErrorMessage('')}
          >
            ×
          </button>
        </div>
      )}
      
      {/* Input for new todos */}
      <div className={todos.length === 0 ? 'centered-form' : 'fixed-form'}>
        <div className='section-spacing form-container'>
          <div className='form-card'>
            <div className='form-card-body'>
              <input
                type="text"
                value={newTodo} // Controlled input (linked to state)
                onChange={(e) => setNewTodo(e.target.value)} // Update state on typing
                placeholder="Add a new to-do..."
                onKeyPress={(e) => e.key === 'Enter' && addTodo()} // Add on Enter
              />
            </div>
            <div className='form-card-footer'>
              <button className='btn-primary'
                onClick={addTodo}
                disabled={isLoading}
              >
                {isLoading ? 'Adding...' : 'Add Todo'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Filter toggle - only show when todos exist */}
        {todos.length > 0 && (
          <div className='filter-container'>
            <button
              className={showCompleted ? 'btn-filter active' : 'btn-filter'}
              onClick={() => setShowCompleted(!showCompleted)}
            >
              {showCompleted ? 'Hide Completed' : 'Show Completed'}
            </button>
          </div>
        )}

      {/* Render todo list */}
      <div className='section-spacing'>
        {todos
          .filter(todo => showCompleted || !todo.completed)
          .map((todo) => (
          <div key={todo.id} className='element-spacing todo-item todo-card todo-item-container'>
            {editingId === todo.id ? (
              // EDIT MODE: Show input box
              <input 
                className="edit-input"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveEdit();
                  if (e.key === 'Escape') cancelEdit();
                }}
                autoFocus
              />
            ) : (
              // NORMAL MODE: Show text with Edit and Delete buttons
              <div className="todo-content">
                <input
                  type="checkbox"
                  className="todo-checkbox"
                  checked={todo.completed}
                  onChange={() => toggleTodo(todo.id)}
                  disabled={togglingId === todo.id}
                />
                <span 
                  className={`todo-text ${todo.completed ? 'completed' : ''}`}
                  onClick={() => startEdit(todo)}
                >
                  {todo.title}
                </span>
                <button 
                  className="delete-icon"
                  onClick={() => deleteTodo(todo.id)}
                  disabled={deletingId === todo.id}
                >
                  {deletingId === todo.id ? '...' : '×'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
