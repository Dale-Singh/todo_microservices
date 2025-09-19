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
    <div className="App">
      <h1>To-do Microservices</h1>

      {/* Error message display */}
      {/* Short-circuit logic: if errorMessage has content, show the error div, if empty, show nothing */}
      {errorMessage && (
        <div style={{
          backgroundColor: '#fee2e2',
          color: '#dc2626',
          padding: '12px 16px',
          borderRadius: '6px',
          marginBottom: '20px',
          border: '1px solid #fecaca',
          fontSize: '14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          animation: isFadingOut ? 'fadeOut 0.3s ease-in forwards' : 'fadeIn 0.3s ease-out',
        }}>
          <span>{errorMessage}</span>
          <button
            onClick={() => setErrorMessage('')}
            style={{
              background: 'none',
              border: 'none',
              color: '#dc2626',
              cursor: 'pointer',
              fontSize: '18px',
              padding: '0',
              marginLeft: '10px',
              transition: 'color 0.2s ease'
            }}
            onMouseEnter={(e) => e.target.style.color = '#991b1b'}
            onMouseLeave={(e) => e.target.style.color = '#dc2626'}
          >
            ×
          </button>
        </div>
      )}
      
      {/* Input for new todos */}
      <div>
        <input
          type="text"
          value={newTodo} // Controlled input (linked to state)
          onChange={(e) => setNewTodo(e.target.value)} // Update state on typing
          placeholder="Add a new to-do..."
          onKeyPress={(e) => e.key === 'Enter' && addTodo()} // Add on Enter
        />
        <button
          onClick={addTodo}
          disabled={isLoading}
          style={{
            opacity: isLoading ? 0.6 : 1,
            cursor: isLoading ? 'not-allowed' : 'pointer'
          }}
        >
          {isLoading ? 'Adding...' : 'Add Todo'}
        </button>
      </div>

      {/* Filter toggle */}
    <div style={{ margin: '10px 0' }}>
      <button 
        onClick={() => setShowCompleted(!showCompleted)}
        style={{
          padding: '5px 10px',
          backgroundColor: showCompleted ? '#4488ff' : '#888',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer'
        }}
      >
        {showCompleted ? 'Hide Completed' : 'Show Completed'}
      </button>
    </div>

      {/* Render todo list */}
      <div>
        {todos
          .filter(todo => showCompleted || !todo.completed)
          .map((todo) => (
          <div key={todo.id} style={{ display: 'flex', alignItems: 'center', margin: '10px 0' }}>
            {editingId === todo.id ? (
              // EDIT MODE: Show input box
              <input 
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveEdit();
                  if (e.key === 'Escape') cancelEdit();
                }}
                autoFocus
                style={{ 
                  flex: 1, 
                  padding: '8px', 
                  border: '2px solid #4488ff',
                  borderRadius: '4px',
                  fontSize: '14px'
                }}
              />
            ) : (
              // NORMAL MODE: Show text with Edit and Delete buttons
              <div 
                style={{ 
                  flex: 1, 
                  display: 'flex', 
                  alignItems: 'center',
                  padding: '8px',
                  borderRadius: '4px',
                  transition: 'background-color 0.2s',
                  position: 'relative'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f8f8f8';
                  const deleteIcon = e.currentTarget.querySelector('.delete-icon');
                  if (deleteIcon) deleteIcon.style.opacity = '1';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  const deleteIcon = e.currentTarget.querySelector('.delete-icon');
                  if (deleteIcon) deleteIcon.style.opacity = '0';
                }}
              >
                <input
                  type="checkbox"
                  checked={todo.completed}
                  onChange={() => toggleTodo(todo.id)}
                  disabled={togglingId === todo.id}
                  style={{
                    marginRight: '10px',
                    cursor: togglingId === todo.id ? 'not-allowed' : 'pointer',
                    opacity: togglingId === todo.id ? 0.5 : 1 
                  }}
                />
                <span 
                  onClick={() => startEdit(todo)}
                  style={{ 
                    flex: 1,
                    cursor: 'pointer',
                    textDecoration: todo.completed ? 'line-through' : 'none',
                    opacity: todo.completed ? 0.6 : 1
                  }}
                >
                  {todo.title}
                </span>
                <button 
                  className="delete-icon"
                  onClick={() => deleteTodo(todo.id)}
                  disabled={deletingId === todo.id}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: deletingId === todo.id ? 'not-allowed' : 'pointer',
                    opacity: deletingId === todo.id ? '0.5' : '0',
                    transition: 'opacity 0.2s',
                    fontSize: '16px',
                    padding: '4px',
                    borderRadius: '3px'
                  }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#fee'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                >
                  {deletingId === todo.id ? '⏳' : '🗑️'}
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
