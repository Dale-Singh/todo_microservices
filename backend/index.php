<?php
// Database configuration constants (for development)
const DB_HOST = 'database';        // Docker service name
const DB_NAME = 'todoapp';         // Database name we created
const DB_USER = 'todouser';        // Database user we created  
const DB_PASSWORD = 'todopass123'; // Database password we set

// Tell the browser what type of response to expect (JSON data, not HTML)
header('Content-Type: application/json');

// CORS headers - Allow React (running on different port) to talk to this PHP API
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle browser "preflight" checks
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Try to connect to MySQL database using our constants
try {
    $pdo = new PDO("mysql:host=" . DB_HOST . ";dbname=" . DB_NAME, DB_USER, DB_PASSWORD);
    // Configure PDO to throw exceptions for database errors (instead of failing silently)
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed']);
    exit();
}

// ROUTING: Figure out what the user is asking for
$method = $_SERVER['REQUEST_METHOD']; // GET, POST, PUT, DELETE?
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH); // What URL path? (like /api/todos)

// Handle different types of requests
switch($method) {
    case 'GET':
        // If someone visits /api/todos, show them all todos
        if ($path === '/api/todos') {
            getAllTodos($pdo);  // Call our function to get todos from database
        } else {
            // Any other GET request = page not found
            http_response_code(404);  // 404 = Not Found
            echo json_encode(['error' => 'Not found']);
        }
        break;
        
    case 'POST':
        // If someone sends data to /api/todos, create a new todo
        if ($path === '/api/todos') {
            createTodo($pdo);  // Call our function to create new todo
        }
        break;
    
    case 'DELETE';
        // Handle DELETE requests for a todo
        if (preg_match('/^\/api\/todos\/(\d+)$/', $path, $matches)) {
            $todoId = $matches[1];  // Extract todo ID from URL
            deleteTodo($pdo, $todoId);
        } else {
            http_response_code(404);
            echo json_encode(['error'=> 'Not found']);
        }
        break;
    
        case 'PUT';
            // Handle PUT requests for updating a todo (full updates)
            if (preg_match('/^\/api\/todos\/(\d+)$/', $path, $matches)) {
                $todoId = $matches[1];  // Extract todo ID from URL
                updateTodo($pdo, $todoId);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Not found']);
            }
            break;
        
        case 'PATCH':
            // Handle PATCH requests for toggling completion for a todo (partial updates)
            if (preg_match('/^\/api\/todos\/(\d+)\/toggle$/', $path, $matches)) {
                $todoId = $matches[1];
                toggleTodoCompletion($pdo, $todoId);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Not found']);
            }
            break;

    default:
        // Any other method = not supported yet
        http_response_code(405);  // 405 = Method Not Allowed
        echo json_encode(['error' => 'Method not allowed']);
}

// FUNCTION: Get all todos from database and send as JSON
function getAllTodos($pdo) {
    // Query database for all todos, newest first
    $stmt = $pdo->query("SELECT * FROM todos ORDER BY created_at DESC");
    // Get all results as an array
    $todos = $stmt->fetchAll(PDO::FETCH_ASSOC);
    // Send the todos back to React as JSON
    echo json_encode($todos);
}

// FUNCTION: Create a new todo from data React sends us
function createTodo($pdo) {
    // Get the JSON data React sent us
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Check if title was provided (title is required)
    if (!isset($input['title'])) {
        http_response_code(400);  // 400 = Bad Request
        echo json_encode(['error' => 'Title is required']);
        return;  // Stop here if no title
    }
    
    // Insert new todo into database
    $stmt = $pdo->prepare("INSERT INTO todos (title, description) VALUES (?, ?)");
    // Execute with title and description (description can be empty)
    $stmt->execute([$input['title'], $input['description'] ?? '']);
    
    // Send success response back to React
    echo json_encode([
        'message' => 'Todo created successfully', 
        'id' => $pdo->lastInsertId()  // Tell React the ID of the new todo
    ]);
}

// FUNCTION: Delete a specific todo by ID
function deleteTodo($pdo, $todoId) {
    // First, check if the todo exists
    $stmt = $pdo->prepare("SELECT id FROM todos WHERE id = ?");
    $stmt->execute([$todoId]);

    if (!$stmt->fetch()) {
        // Todo doesn't exist
        http_response_code(404);
        echo json_encode(['error' => 'Todo not found']);
        return;
    }

    // Delete the todo
    $stmt = $pdo->prepare("DELETE FROM todos WHERE id = ?");
    $stmt->execute([$todoId]);

    // Send success response
    echo json_encode([
        'message' => 'Todo deleted successfully',
        'id' => $todoId
    ]);
}

// FUNCTION: Update a specific todo by ID
function updateTodo($pdo, $todoId) {
    // Get the JSON data React sent us
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Check if title was provided
    if (!isset($input['title'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Title is required']);
        return;
    }
    
    // First, check if the todo exists
    $stmt = $pdo->prepare("SELECT id FROM todos WHERE id = ?");
    $stmt->execute([$todoId]);
    
    if (!$stmt->fetch()) {
        http_response_code(404);
        echo json_encode(['error' => 'Todo not found']);
        return;
    }
    
    // Update the todo
    $stmt = $pdo->prepare("UPDATE todos SET title = ?, description = ? WHERE id = ?");
    $stmt->execute([$input['title'], $input['description'] ?? '', $todoId]);
    
    // Send success response
    echo json_encode([
        'message' => 'Todo updated successfully',
        'id' => $todoId
    ]);
}

    // FUNCTION: Toggle completion status of a specific todo
function toggleTodoCompletion($pdo, $todoId) {
    // First, get current completion status
    $stmt = $pdo->prepare("SELECT completed FROM todos WHERE id = ?");
    $stmt->execute([$todoId]);
    $todo = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$todo) {
        http_response_code(404);
        echo json_encode(['error' => 'Todo not found']);
        return;
    }
    
    // Toggle the completion status
    $newStatus = $todo['completed'] ? 0 : 1; // Convert to integer (0 or 1)
    $stmt = $pdo->prepare("UPDATE todos SET completed = ? WHERE id = ?");
    $stmt->execute([$newStatus, $todoId]);
    
    // Send success response
    echo json_encode([
        'message' => 'Todo completion toggled successfully',
        'id' => $todoId,
        'completed' => (bool)$newStatus
    ]);
}

?>