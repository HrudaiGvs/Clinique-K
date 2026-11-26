<?php
/**
 * process_form.php — DEBUG BUILD
 * Writes everything to ./form_debug.log (same folder as this file).
 */

header('Content-Type: application/json; charset=utf-8');
ini_set('display_errors', 0);
error_reporting(E_ALL);

$logFile = __DIR__ . '/form_debug.log';

function dlog($label, $data = null) {
    global $logFile;
    $ts   = date('Y-m-d H:i:s');
    $line = "[$ts] $label";
    if ($data !== null) {
        if (is_array($data) || is_object($data)) {
            $line .= ' :: ' . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        } else {
            $line .= ' :: ' . (string)$data;
        }
    }
    @file_put_contents($logFile, $line . PHP_EOL, FILE_APPEND | LOCK_EX);
}

register_shutdown_function(function () use ($logFile) {
    $err = error_get_last();
    if ($err && in_array($err['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR])) {
        @file_put_contents(
            $logFile,
            '[' . date('Y-m-d H:i:s') . "] FATAL :: " . json_encode($err) . PHP_EOL,
            FILE_APPEND | LOCK_EX
        );
        if (!headers_sent()) header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'success' => false,
            'message' => 'Fatal server error: ' . $err['message'],
            'errors'  => [],
        ]);
    }
});

dlog('================ NEW REQUEST ================');
dlog('REQUEST_METHOD', $_SERVER['REQUEST_METHOD'] ?? 'N/A');
dlog('REMOTE_ADDR',    $_SERVER['REMOTE_ADDR'] ?? 'N/A');
dlog('CONTENT_TYPE',   $_SERVER['CONTENT_TYPE'] ?? 'N/A');
dlog('USER_AGENT',     $_SERVER['HTTP_USER_AGENT'] ?? 'N/A');

$response = ['success' => false, 'message' => '', 'errors' => []];

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    dlog('REJECT: not a POST request');
    $response['message'] = 'Invalid request method';
    echo json_encode($response);
    exit;
}

dlog('$_POST RAW',  $_POST);
dlog('$_FILES keys', array_keys($_FILES ?? []));

$rawInput = @file_get_contents('php://input');
dlog('php://input length', strlen($rawInput ?: ''));
if ($rawInput && strlen($rawInput) < 5000) dlog('php://input raw', $rawInput);

$jsonBody = [];
if (!empty($rawInput)) {
    $decoded = json_decode($rawInput, true);
    if (is_array($decoded)) $jsonBody = $decoded;
    dlog('JSON body decoded', $jsonBody);
}

function field($key, $jsonBody) {
    if (isset($_POST[$key]) && $_POST[$key] !== '') return trim((string)$_POST[$key]);
    if (isset($jsonBody[$key]) && $jsonBody[$key] !== '') return trim((string)$jsonBody[$key]);
    return '';
}

$full_name    = field('full_name',    $jsonBody);
$phone_number = field('phone_number', $jsonBody);
$email        = field('email',        $jsonBody);
$service      = field('service',      $jsonBody);
$message      = field('message',      $jsonBody);

dlog('Parsed values', [
    'full_name'    => $full_name,
    'phone_number' => $phone_number,
    'email'        => $email,
    'service'      => $service,
    'message'      => $message,
]);

$errors = [];

if ($full_name === '') $errors['full_name'] = 'Full name is required';
elseif (mb_strlen($full_name) < 2) $errors['full_name'] = 'Name must be at least 2 characters';

if ($phone_number === '') $errors['phone_number'] = 'Phone number is required';
elseif (!preg_match('/^[0-9+\-\s()]{10,20}$/', $phone_number)) $errors['phone_number'] = 'Please enter a valid phone number';

if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Please enter a valid email address';

if ($service === '') $errors['service'] = 'Please select a service';

if (!empty($errors)) {
    dlog('VALIDATION FAILED', $errors);

    $friendly = [
        'full_name'    => 'Full Name',
        'phone_number' => 'Phone Number',
        'email'        => 'Email',
        'service'      => 'Service',
        'message'      => 'Message',
    ];
    $lines = [];
    foreach ($errors as $field => $msg) {
        $lines[] = '• ' . ($friendly[$field] ?? $field) . ': ' . $msg;
    }
    $response['errors']  = $errors;
    $response['message'] = "Please fix the following:\n" . implode("\n", $lines);
    echo json_encode($response);
    exit;
}

dlog('VALIDATION PASSED');

$dbFile = __DIR__ . '/db_connection.php';
dlog('Looking for DB file', $dbFile);
dlog('DB file exists?', file_exists($dbFile) ? 'YES' : 'NO');

if (!file_exists($dbFile)) {
    dlog('ABORT: db_connection.php missing');
    $response['message'] = 'Server misconfiguration: db_connection.php not found.';
    echo json_encode($response);
    exit;
}

try {
    require_once $dbFile;
    dlog('db_connection.php included OK');
} catch (Throwable $t) {
    dlog('THROW during require db_connection.php', $t->getMessage());
    $response['message'] = 'DB include error: ' . $t->getMessage();
    echo json_encode($response);
    exit;
}

if (!isset($pdo) || !($pdo instanceof PDO)) {
    dlog('ABORT: $pdo is not a PDO instance', gettype($pdo ?? null));
    $response['message'] = 'Server misconfiguration: $pdo not available.';
    echo json_encode($response);
    exit;
}
dlog('PDO connection OK');

try {
    $cols = $pdo->query("SHOW COLUMNS FROM form_submissions")->fetchAll(PDO::FETCH_ASSOC);
    dlog('form_submissions schema', $cols);
} catch (Throwable $t) {
    dlog('Could not read schema', $t->getMessage());
}

try {
    $sql = "INSERT INTO form_submissions
              (full_name, phone_number, email, service, message)
            VALUES
              (:full_name, :phone_number, :email, :service, :message)";
    dlog('SQL', $sql);

    $stmt = $pdo->prepare($sql);
    $stmt->bindValue(':full_name',    $full_name,    PDO::PARAM_STR);
    $stmt->bindValue(':phone_number', $phone_number, PDO::PARAM_STR);
    $stmt->bindValue(':email',        $email,        PDO::PARAM_STR);
    $stmt->bindValue(':service',      $service,      PDO::PARAM_STR);
    $stmt->bindValue(':message',      $message,      PDO::PARAM_STR);

    $ok = $stmt->execute();
    dlog('Execute returned', $ok ? 'TRUE' : 'FALSE');
    dlog('Row count', $stmt->rowCount());
    dlog('Last insert id', $pdo->lastInsertId());

    if ($ok && $stmt->rowCount() > 0) {
        $response['success'] = true;
        $response['message'] = 'Thank you! Your appointment request has been submitted successfully. We will contact you shortly.';
        dlog('INSERT SUCCESS', ['id' => $pdo->lastInsertId()]);

        try {
            $check = $pdo->query("SELECT * FROM form_submissions ORDER BY id DESC LIMIT 1")
                         ->fetch(PDO::FETCH_ASSOC);
            dlog('Latest row in DB', $check);
        } catch (Throwable $t) {
            dlog('Re-read failed', $t->getMessage());
        }

        sendEmailNotification($full_name, $phone_number, $email, $service, $message);
    } else {
        $response['message'] = 'Failed to save submission. Please try again.';
        dlog('INSERT returned 0 rows');
    }
} catch (PDOException $e) {
    dlog('PDOException', [
        'message' => $e->getMessage(),
        'code'    => $e->getCode(),
        'info'    => $e->errorInfo ?? null,
    ]);
    $response['message'] = 'Database error: ' . $e->getMessage();
} catch (Throwable $t) {
    dlog('Throwable', $t->getMessage());
    $response['message'] = 'Error: ' . $t->getMessage();
}

dlog('RESPONSE', $response);
echo json_encode($response);
exit;

function sendEmailNotification($name, $phone, $email, $service, $message)
{
    dlog('sendEmailNotification called');
    $to      = 'cliniquekwellness@gmail.com';
    $subject = 'New Appointment Request - Clinique K';

    $body  = "New appointment request received:\n\n";
    $body .= "Full Name: $name\n";
    $body .= "Phone Number: $phone\n";
    $body .= "Email: $email\n";
    $body .= "Service: $service\n";
    $body .= "Message: $message\n";
    $body .= "\nSubmitted on: " . date('Y-m-d H:i:s');

    $headers  = "From: no-reply@cliniquek.com\r\n";
    $headers .= "Reply-To: $email\r\n";
    $headers .= "X-Mailer: PHP/" . phpversion();

    $sent = @mail($to, $subject, $body, $headers);
    dlog('mail() returned', $sent ? 'TRUE' : 'FALSE');
}