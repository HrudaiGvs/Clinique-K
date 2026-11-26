<?php
// db_connection.php

$host = '127.0.0.1:3306';
$dbname = 'u828506493_cliniquek';
$username = 'u828506493_cliniquekuser';
$password = 'pDA1MJr#zM4'; // Replace with your actual password

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch(PDOException $e) {
    die("Database connection failed: " . $e->getMessage());
}
?>