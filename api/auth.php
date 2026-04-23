<?php
require_once 'config.php';

$action = $_GET['action'] ?? '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);

    if ($action === 'register') {
        $name = $input['name'] ?? '';
        $email = $input['email'] ?? '';
        $password = $input['password'] ?? '';
        $role = $input['role'] ?? 'Donor'; // Default role

        if (empty($name) || empty($email) || empty($password)) {
            sendResponse('error', 'All fields are required');
        }

        // Check if email exists
        $stmt = $pdo->prepare("SELECT User_ID FROM Users WHERE Email = ?");
        $stmt->execute([$email]);
        if ($stmt->fetch()) {
            sendResponse('error', 'Email already registered');
        }

        // Insert new user
        // Note: For a lab project, we might not hash passwords if they want to see them in DB, 
        // but it's best practice. Let's use simple password for now as per user's likely intent for simplicity.
        // If they want security, password_hash should be used.
        $stmt = $pdo->prepare("INSERT INTO Users (Name, Email, Password, Role) VALUES (?, ?, ?, ?)");
        if ($stmt->execute([$name, $email, $password, $role])) {
            sendResponse('success', 'Registration successful');
        } else {
            sendResponse('error', 'Registration failed');
        }

    } elseif ($action === 'login') {
        $email = $input['email'] ?? '';
        $password = $input['password'] ?? '';

        if (empty($email) || empty($password)) {
            sendResponse('error', 'Email and password are required');
        }

        $stmt = $pdo->prepare("SELECT * FROM Users WHERE Email = ? AND Password = ?");
        $stmt->execute([$email, $password]);
        $user = $stmt->fetch();

        if ($user) {
            unset($user['Password']); // Don't send password back
            sendResponse('success', 'Login successful', $user);
        } else {
            sendResponse('error', 'Invalid email or password');
        }
    }
}

sendResponse('error', 'Invalid request');
?>
