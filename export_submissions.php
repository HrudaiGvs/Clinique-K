<?php
// export_submissions.php
session_start();
require_once 'db_connection.php';

// Check authentication
if (!isset($_SESSION['admin_logged_in']) || $_SESSION['admin_logged_in'] !== true) {
    header('Location: admin_login.php');
    exit;
}

// Get all active submissions
$stmt = $pdo->query("SELECT * FROM form_submissions WHERE deleted_at IS NULL ORDER BY submission_date DESC");
$submissions = $stmt->fetchAll();

// Set headers for CSV download
header('Content-Type: text/csv');
header('Content-Disposition: attachment; filename="appointments_' . date('Y-m-d') . '.csv"');

// Create output stream
$output = fopen('php://output', 'w');

// Add CSV headers
fputcsv($output, ['ID', 'Full Name', 'Phone Number', 'Email', 'Service', 'Message', 'Submission Date', 'Status', 'Source']);

// Add data rows
foreach ($submissions as $row) {
    fputcsv($output, [
        $row['id'],
        $row['full_name'],
        $row['phone_number'],
        $row['email'],
        $row['service'],
        $row['message'],
        $row['submission_date'],
        $row['status'],
        $row['source']
    ]);
}

fclose($output);
exit;