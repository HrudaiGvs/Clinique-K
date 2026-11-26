<?php
// admin.php — soft delete, DB-level only

session_start();

if (!isset($_SESSION['admin_logged_in']) || $_SESSION['admin_logged_in'] !== true) {
    header('Location: admin_login.php');
    exit;
}

require_once 'db_connection.php';

/* ---------- Helpers ---------- */
function wa_link(string $phone): string {
    $d = preg_replace('/\D/', '', $phone);
    if (strlen($d) === 10) $d = '91' . $d;
    return 'https://wa.me/' . $d;
}
function time_ago(string $datetime): string {
    $ts = strtotime($datetime);
    if (!$ts) return '';
    $diff = time() - $ts;
    if ($diff < 60)     return 'Just now';
    if ($diff < 3600)   return floor($diff / 60) . 'm ago';
    if ($diff < 86400)  return floor($diff / 3600) . 'h ago';
    if ($diff < 604800) return floor($diff / 86400) . 'd ago';
    return date('M j, Y', $ts);
}

/* ---------- Update status ---------- */
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['update_status'])) {
    $id     = (int) ($_POST['id'] ?? 0);
    $status = $_POST['status'] ?? '';
    $allowed = ['new', 'contacted', 'booked', 'cancelled'];
    if ($id > 0 && in_array($status, $allowed, true)) {
        $stmt = $pdo->prepare("UPDATE form_submissions SET status = ? WHERE id = ? AND deleted_at IS NULL");
        $stmt->execute([$status, $id]);
        $_SESSION['flash'] = ['type' => 'success', 'text' => 'Status updated.'];
    }
    $qs = array_filter([
        'status' => $_GET['status'] ?? null,
        'q'      => $_GET['q'] ?? null,
        'sort'   => $_GET['sort'] ?? null,
        'open'   => $_POST['id'] ?? null,
    ]);
    header('Location: ' . $_SERVER['PHP_SELF'] . ($qs ? '?' . http_build_query($qs) : ''));
    exit;
}

/* ---------- SOFT DELETE ---------- */
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['soft_delete'])) {
    $id = (int) ($_POST['id'] ?? 0);
    if ($id > 0) {
        $stmt = $pdo->prepare("UPDATE form_submissions SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL");
        $stmt->execute([$id]);
        if ($stmt->rowCount() > 0) {
            $_SESSION['flash'] = ['type' => 'success', 'text' => 'Appointment removed.'];
        }
    }
    $qs = array_filter([
        'status' => $_GET['status'] ?? null,
        'q'      => $_GET['q'] ?? null,
        'sort'   => $_GET['sort'] ?? null,
    ]);
    header('Location: ' . $_SERVER['PHP_SELF'] . ($qs ? '?' . http_build_query($qs) : ''));
    exit;
}

/* ---------- Add appointment ---------- */
$modal_open = false;
$old_input  = [];
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['add_appointment'])) {
    $full_name        = trim($_POST['full_name'] ?? '');
    $phone_number     = trim($_POST['phone_number'] ?? '');
    $email            = trim($_POST['email'] ?? '');
    $service          = trim($_POST['service'] ?? '');
    $appointment_date = trim($_POST['appointment_date'] ?? '');
    $appointment_time = trim($_POST['appointment_time'] ?? '');
    $message          = trim($_POST['message'] ?? '');

    $submission_date = (!empty($appointment_date) && !empty($appointment_time))
        ? $appointment_date . ' ' . $appointment_time . ':00'
        : date('Y-m-d H:i:s');

    $errors = [];
    if ($full_name === '')    $errors[] = 'Full name is required.';
    if ($phone_number === '') $errors[] = 'Phone number is required.';
    if ($service === '')      $errors[] = 'Service is required.';

    if (empty($errors)) {
        try {
            $stmt = $pdo->prepare("
                INSERT INTO form_submissions
                    (full_name, phone_number, email, service, message, status, submission_date)
                VALUES
                    (:full_name, :phone_number, :email, :service, :message, 'new', :submission_date)
            ");
            $stmt->execute([
                ':full_name'       => $full_name,
                ':phone_number'    => $phone_number,
                ':email'           => $email,
                ':service'         => $service,
                ':message'         => $message,
                ':submission_date' => $submission_date,
            ]);
            $_SESSION['flash'] = ['type' => 'success', 'text' => 'Appointment added.'];
            header('Location: ' . $_SERVER['PHP_SELF']);
            exit;
        } catch (PDOException $e) {
            $errors[] = 'Database error: ' . $e->getMessage();
        }
    }

    if (!empty($errors)) {
        $modal_open = true;
        $old_input  = compact('full_name','phone_number','email','service','appointment_date','appointment_time','message');
        $_SESSION['flash'] = ['type' => 'error', 'text' => implode(' ', $errors)];
    }
}

/* ---------- Logout ---------- */
if (isset($_GET['logout'])) {
    session_destroy();
    header('Location: admin_login.php');
    exit;
}

/* ---------- Query ---------- */
$status_filter = $_GET['status'] ?? 'all';
$search        = trim($_GET['q'] ?? '');
$sort          = $_GET['sort'] ?? 'newest';
$open_id       = (int) ($_GET['open'] ?? 0);

$allowed_status = ['all', 'new', 'contacted', 'booked', 'cancelled'];
if (!in_array($status_filter, $allowed_status, true)) $status_filter = 'all';

$where  = ["deleted_at IS NULL"];
$params = [];

if ($status_filter !== 'all') {
    $where[]  = "status = ?";
    $params[] = $status_filter;
}
if ($search !== '') {
    $where[] = "(full_name LIKE ? OR phone_number LIKE ? OR email LIKE ? OR service LIKE ?)";
    $like = "%{$search}%";
    for ($i = 0; $i < 4; $i++) $params[] = $like;
}

$where_sql = 'WHERE ' . implode(' AND ', $where);
$order_sql = $sort === 'oldest' ? 'submission_date ASC' : ($sort === 'name' ? 'full_name ASC' : 'submission_date DESC');

$stmt = $pdo->prepare("SELECT * FROM form_submissions {$where_sql} ORDER BY {$order_sql}");
$stmt->execute($params);
$submissions = $stmt->fetchAll(PDO::FETCH_ASSOC);

/* ---------- Counts (live only) ---------- */
$counts = ['all' => 0, 'new' => 0, 'contacted' => 0, 'booked' => 0, 'cancelled' => 0];
foreach ($pdo->query("SELECT status, COUNT(*) AS c FROM form_submissions WHERE deleted_at IS NULL GROUP BY status") as $row) {
    if (isset($counts[$row['status']])) {
        $counts[$row['status']] = (int) $row['c'];
        $counts['all'] += (int) $row['c'];
    }
}

/* ---------- Options ---------- */
$services = [
    "Anti-Aging Treatments",
    "Pigmentation & Skin Tone Correction",
    "Face Rejuvenation",
    "Acne Scar Treatment",
    "Non-Surgical Facial Contouring",
    "Lip Enhancement",
    "Hair Transplant",
    "Hair Regrowth Therapies",
    "Smile Designing",
    "Dental Implants",
    "Cosmetic Dentistry",
    "Orthodontics",
    "Maxillofacial & Facial Surgical Care",
    "Facial & Neck Surgical Procedures",
    "Facial Trauma Care",
];
$time_slots = [
    '09:00','09:30','10:00','10:30','11:00','11:30',
    '12:00','12:30','13:00','13:30','14:00','14:30',
    '15:00','15:30','16:00','16:30','17:00','17:30',
    '18:00','18:30','19:00',
];

/* ---------- Status meta ---------- */
$status_meta = [
    'new'       => ['label' => 'New',       'dot' => 'bg-sage-600',  'text' => 'text-sage-800'],
    'contacted' => ['label' => 'Contacted', 'dot' => 'bg-amber-500', 'text' => 'text-amber-700'],
    'booked'    => ['label' => 'Booked',    'dot' => 'bg-sage-600',  'text' => 'text-sage-800'],
    'cancelled' => ['label' => 'Cancelled', 'dot' => 'bg-rose-500',  'text' => 'text-rose-700'],
];

$flash = $_SESSION['flash'] ?? null;
unset($_SESSION['flash']);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard — Clinique K</title>

    <script src="container-queries.js"></script>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="phosphor-icons/regular.css">
    <link rel="stylesheet" href="phosphor-icons/bold.css">
    <script src="https://unpkg.com/@phosphor-icons/web@2.1.1"></script>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/flatpickr/dist/flatpickr.min.css">
    <script src="https://cdn.jsdelivr.net/npm/flatpickr"></script>

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Figtree:wght@400;500;600;700&display=swap" rel="stylesheet">

    <script>
        tailwind.config = {
            theme: {
                extend: {
                    fontFamily: {
                        sans: ['Figtree', 'system-ui', 'sans-serif'],
                        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
                    },
                    colors: {
                        sage: {
                            50:  '#f6f7f4',
                            100: '#ebeee5',
                            200: '#d8ddcd',
                            300: '#b8c1a8',
                            400: '#95a281',
                            500: '#788563',
                            600: '#5d6950',
                            700: '#475240',
                            800: '#3b4436',
                            900: '#323a2e',
                        },
                    },
                },
            },
        };
    </script>

    <style>
        body { font-family: 'Figtree', system-ui, sans-serif; -webkit-font-smoothing: antialiased; }

        .bd   { border: 1px solid #e6e7e2; }
        .bd-t { border-top: 1px solid #e6e7e2; }
        .bd-b { border-bottom: 1px solid #e6e7e2; }
        .bd-l { border-left: 1px solid #e6e7e2; }
        .bd-r { border-right: 1px solid #e6e7e2; }

        .field {
            width: 100%;
            padding: 10px 14px;
            font-size: 14px;
            line-height: 1.4;
            color: #1e293b;
            background: #ffffff;
            border: 1px solid #e6e7e2;
            border-radius: 10px;
            outline: none;
            transition: border-color .15s ease;
        }
        .field::placeholder { color: #a3a8a1; }
        .field:hover { border-color: #c9cfc0; }
        .field:focus { border-color: #5d6950; }

        .modal-in { animation: modalIn .18s ease-out; }
        @keyframes modalIn {
            from { opacity: 0; transform: translateY(4px); }
            to   { opacity: 1; transform: translateY(0); }
        }
        .backdrop-in { animation: fadeIn .15s ease-out; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

        .toast-in { animation: toastIn .2s ease-out; }
        @keyframes toastIn {
            from { opacity: 0; transform: translateY(-6px); }
            to   { opacity: 1; transform: translateY(0); }
        }

        .flatpickr-calendar {
            font-family: 'Figtree', system-ui, sans-serif;
            border-radius: 12px;
            border: 1px solid #e6e7e2;
            box-shadow: none;
        }
        .flatpickr-day.selected,
        .flatpickr-day.selected:hover { background: #5d6950; border-color: #5d6950; }
        .flatpickr-day:hover { background: #ebeee5; }

        .scrollbar-thin::-webkit-scrollbar { width: 6px; height: 6px; }
        .scrollbar-thin::-webkit-scrollbar-thumb { background: #d8ddcd; border-radius: 3px; }
        .scrollbar-thin::-webkit-scrollbar-thumb:hover { background: #b8c1a8; }
    </style>
</head>
<body class="bg-white text-slate-800 antialiased min-h-screen">

    <!-- ============ TOP BAR ============ -->
    <header class="sticky top-0 z-30 bg-white bd-b">
        <div class="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center gap-3">

            <a href="<?= $_SERVER['PHP_SELF'] ?>" class="flex items-center gap-2.5 flex-shrink-0">
                <div class="w-8 h-8 rounded-lg bg-sage-700 flex items-center justify-center">
                    <i class="ph-bold ph-sparkle text-white text-base"></i>
                </div>
                <span class="hidden sm:block font-semibold text-slate-900 tracking-tight">Clinique K</span>
            </a>

            <form method="GET" class="flex-1 max-w-md ml-auto relative">
                <?php if ($status_filter !== 'all'): ?>
                    <input type="hidden" name="status" value="<?= htmlspecialchars($status_filter) ?>">
                <?php endif; ?>
                <i class="ph ph-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                <input type="text" name="q" id="searchInput"
                    value="<?= htmlspecialchars($search) ?>"
                    placeholder="Search…"
                    class="field !pl-10 !rounded-full !py-2">
            </form>

            <button onclick="openAddModal()"
                class="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sage-700 hover:bg-sage-800 text-white text-sm font-medium rounded-full transition-colors flex-shrink-0">
                <i class="ph-bold ph-plus text-sm"></i>
                <span class="hidden sm:inline">Add</span>
            </button>

            <a href="?logout=true" title="Logout"
                class="p-2 text-slate-400 hover:text-slate-800 rounded-full transition-colors flex-shrink-0">
                <i class="ph-bold ph-sign-out text-base"></i>
            </a>
        </div>
    </header>

    <!-- ============ MAIN ============ -->
    <main class="max-w-6xl mx-auto px-5 sm:px-8 py-10">

        <div class="mb-8">
            <h1 class="font-display text-3xl sm:text-4xl font-semibold text-slate-900">Appointments</h1>
            <p class="text-sm text-slate-500 mt-1">Manage incoming consultation requests</p>
        </div>

        <!-- Stats -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            <?php
            $stat_tiles = [
                'new'       => ['label' => 'New',       'icon' => 'ph-sparkle'],
                'contacted' => ['label' => 'Contacted', 'icon' => 'ph-phone'],
                'booked'    => ['label' => 'Booked',    'icon' => 'ph-calendar-check'],
                'cancelled' => ['label' => 'Cancelled', 'icon' => 'ph-x-circle'],
            ];
            foreach ($stat_tiles as $key => $tile):
                $active = $status_filter === $key;
                $href = '?' . http_build_query(array_filter([
                    'status' => $key,
                    'q'      => $search !== '' ? $search : null,
                    'sort'   => $sort !== 'newest' ? $sort : null,
                ]));
            ?>
            <a href="<?= $href ?>"
               class="block bg-white bd rounded-2xl px-4 py-4 transition-colors <?= $active ? '!border-sage-500' : 'hover:!border-sage-300' ?>">
                <div class="flex items-center gap-2 text-slate-500 mb-2">
                    <i class="ph-bold <?= $tile['icon'] ?> text-sm"></i>
                    <span class="text-xs font-medium"><?= $tile['label'] ?></span>
                </div>
                <div class="text-2xl font-semibold text-slate-900 tabular-nums"><?= $counts[$key] ?></div>
            </a>
            <?php endforeach; ?>
        </div>

        <!-- Filter + sort row -->
        <div class="flex items-center justify-between gap-4 mb-5 flex-wrap">
            <div class="flex items-center gap-1 overflow-x-auto scrollbar-thin">
                <?php
                $tabs = ['all' => 'All', 'new' => 'New', 'contacted' => 'Contacted', 'booked' => 'Booked', 'cancelled' => 'Cancelled'];
                foreach ($tabs as $key => $label):
                    $active = $status_filter === $key;
                    $href = '?' . http_build_query(array_filter([
                        'status' => $key === 'all' ? null : $key,
                        'q'      => $search !== '' ? $search : null,
                        'sort'   => $sort !== 'newest' ? $sort : null,
                    ]));
                ?>
                <a href="<?= $href ?>"
                   class="px-3 py-1.5 text-sm font-medium rounded-full transition-colors whitespace-nowrap <?= $active ? 'text-sage-800 bg-sage-100' : 'text-slate-500 hover:text-slate-900 hover:bg-sage-50' ?>">
                    <?= $label ?>
                    <span class="ml-1 text-xs tabular-nums <?= $active ? 'text-sage-700' : 'text-slate-400' ?>"><?= $counts[$key] ?></span>
                </a>
                <?php endforeach; ?>
            </div>

            <form method="GET" class="flex-shrink-0">
                <?php if ($status_filter !== 'all'): ?>
                    <input type="hidden" name="status" value="<?= htmlspecialchars($status_filter) ?>">
                <?php endif; ?>
                <?php if ($search !== ''): ?>
                    <input type="hidden" name="q" value="<?= htmlspecialchars($search) ?>">
                <?php endif; ?>
                <select name="sort" onchange="this.form.submit()"
                    class="text-sm text-slate-600 bg-white bd rounded-full pl-3 pr-8 py-1.5 focus:outline-none focus:!border-sage-500 cursor-pointer hover:!border-sage-300 transition-colors">
                    <option value="newest" <?= $sort === 'newest' ? 'selected' : '' ?>>Newest</option>
                    <option value="oldest" <?= $sort === 'oldest' ? 'selected' : '' ?>>Oldest</option>
                    <option value="name"   <?= $sort === 'name'   ? 'selected' : '' ?>>Name A–Z</option>
                </select>
            </form>
        </div>

        <!-- Search chip -->
        <?php if ($search !== ''): ?>
        <div class="mb-4 flex items-center gap-2 text-sm text-slate-600">
            <span>Results for <span class="font-medium text-slate-900">"<?= htmlspecialchars($search) ?>"</span></span>
            <a href="?<?= http_build_query(array_filter(['status' => $status_filter !== 'all' ? $status_filter : null])) ?>"
               class="text-slate-400 hover:text-slate-800">
                <i class="ph-bold ph-x text-xs"></i>
            </a>
        </div>
        <?php endif; ?>

        <!-- ============ TABLE ============ -->
        <div class="bg-white bd rounded-2xl overflow-hidden">

            <?php if (empty($submissions)): ?>
                <div class="py-24 px-6 text-center">
                    <div class="w-14 h-14 mx-auto rounded-full bd flex items-center justify-center mb-4">
                        <i class="ph-bold ph-inbox text-sage-500 text-2xl"></i>
                    </div>
                    <h3 class="text-sm font-medium text-slate-800">No appointments found</h3>
                    <p class="text-sm text-slate-500 mt-1">
                        <?= ($search !== '' || $status_filter !== 'all')
                            ? 'Try a different filter or search.'
                            : 'New requests will appear here.' ?>
                    </p>
                </div>
            <?php else: ?>

                <!-- Desktop -->
                <table class="hidden md:table w-full">
                    <thead>
                        <tr class="bd-b">
                            <th class="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-6 py-3.5">Client</th>
                            <th class="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-6 py-3.5">Service</th>
                            <th class="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-6 py-3.5">Received</th>
                            <th class="text-right text-xs font-medium text-slate-400 uppercase tracking-wider px-6 py-3.5">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($submissions as $idx => $s):
                            $meta = $status_meta[$s['status']] ?? $status_meta['new'];
                        ?>
                        <tr class="cursor-pointer bd-b last:border-b-0 hover:bg-sage-50/60 transition-colors"
                            onclick="openDetail(<?= $idx ?>)">
                            <td class="px-6 py-4">
                                <div class="flex items-center gap-3">
                                    <div class="w-9 h-9 rounded-full bd flex items-center justify-center text-sm font-semibold text-sage-800 flex-shrink-0">
                                        <?= strtoupper(mb_substr($s['full_name'] ?: '?', 0, 1)) ?>
                                    </div>
                                    <div class="min-w-0">
                                        <div class="text-sm font-medium text-slate-900 truncate"><?= htmlspecialchars($s['full_name']) ?></div>
                                        <div class="text-xs text-slate-500 truncate"><?= htmlspecialchars($s['phone_number']) ?></div>
                                    </div>
                                </div>
                            </td>
                            <td class="px-6 py-4">
                                <span class="text-sm text-slate-700"><?= htmlspecialchars($s['service']) ?></span>
                            </td>
                            <td class="px-6 py-4">
                                <div class="text-sm text-slate-700"><?= date('M j, Y', strtotime($s['submission_date'])) ?></div>
                                <div class="text-xs text-slate-400"><?= time_ago($s['submission_date']) ?></div>
                            </td>
                            <td class="px-6 py-4 text-right" onclick="event.stopPropagation()">
                                <div class="inline-flex items-center gap-2">
                                    <span class="inline-flex items-center gap-1.5 text-xs font-medium <?= $meta['text'] ?>">
                                        <span class="w-1.5 h-1.5 rounded-full <?= $meta['dot'] ?>"></span>
                                        <?= $meta['label'] ?>
                                    </span>
                                    <form method="POST" class="inline"
                                          onsubmit="return confirm('Remove this appointment?')">
                                        <input type="hidden" name="id" value="<?= (int) $s['id'] ?>">
                                        <button type="submit" name="soft_delete" title="Remove"
                                            class="p-1.5 text-slate-300 hover:text-rose-600 rounded-lg transition-colors">
                                            <i class="ph-bold ph-trash text-sm"></i>
                                        </button>
                                    </form>
                                </div>
                            </td>
                        </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>

                <!-- Mobile -->
                <div class="md:hidden">
                    <?php foreach ($submissions as $idx => $s):
                        $meta = $status_meta[$s['status']] ?? $status_meta['new'];
                    ?>
                    <div class="cursor-pointer px-5 py-4 bd-b last:border-b-0 hover:bg-sage-50/60 transition-colors" onclick="openDetail(<?= $idx ?>)">
                        <div class="flex items-start gap-3">
                            <div class="w-10 h-10 rounded-full bd flex items-center justify-center text-sm font-semibold text-sage-800 flex-shrink-0">
                                <?= strtoupper(mb_substr($s['full_name'] ?: '?', 0, 1)) ?>
                            </div>
                            <div class="flex-1 min-w-0">
                                <div class="flex items-start justify-between gap-3">
                                    <div class="min-w-0">
                                        <div class="text-sm font-medium text-slate-900 truncate"><?= htmlspecialchars($s['full_name']) ?></div>
                                        <div class="text-xs text-slate-500 mt-0.5"><?= htmlspecialchars($s['phone_number']) ?></div>
                                    </div>
                                    <span class="inline-flex items-center gap-1.5 text-[11px] font-medium <?= $meta['text'] ?> flex-shrink-0">
                                        <span class="w-1.5 h-1.5 rounded-full <?= $meta['dot'] ?>"></span>
                                        <?= $meta['label'] ?>
                                    </span>
                                </div>
                                <div class="text-xs text-slate-600 mt-2"><?= htmlspecialchars($s['service']) ?></div>
                                <div class="text-[11px] text-slate-400 mt-1"><?= time_ago($s['submission_date']) ?></div>

                                <div class="mt-3 flex items-center justify-end" onclick="event.stopPropagation()">
                                    <form method="POST" class="inline"
                                          onsubmit="return confirm('Remove this appointment?')">
                                        <input type="hidden" name="id" value="<?= (int) $s['id'] ?>">
                                        <button type="submit" name="soft_delete"
                                            class="p-1.5 text-slate-300 hover:text-rose-600 rounded-lg transition-colors" title="Remove">
                                            <i class="ph-bold ph-trash text-base"></i>
                                        </button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                    <?php endforeach; ?>
                </div>

                <!-- Footer -->
                <div class="bd-t px-6 py-3 flex items-center justify-between text-xs text-slate-500">
                    <span>Showing <span class="font-medium text-slate-700"><?= count($submissions) ?></span> of <span class="font-medium text-slate-700"><?= $counts['all'] ?></span></span>
                    <a href="export_submissions.php" class="inline-flex items-center gap-1 text-sage-700 hover:text-sage-900 font-medium transition-colors">
                        <i class="ph-bold ph-download-simple text-sm"></i> Export
                    </a>
                </div>
            <?php endif; ?>
        </div>

    </main>

    <!-- ============ DETAIL MODAL ============ -->
    <div id="detailModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/40 backdrop-in" onclick="closeDetail()"></div>

        <div class="relative bg-white w-full max-w-md rounded-2xl bd modal-in max-h-[90vh] flex flex-col">

            <div class="px-6 pt-6 pb-5 bd-b flex items-start gap-4">
                <div id="d-avatar" class="w-12 h-12 rounded-full bd flex items-center justify-center font-semibold text-lg text-sage-800 flex-shrink-0"></div>
                <div class="flex-1 min-w-0">
                    <h2 id="d-name" class="text-base font-semibold text-slate-900 truncate"></h2>
                    <p id="d-time" class="text-xs text-slate-500 mt-0.5"></p>
                </div>
                <button onclick="closeDetail()" class="p-1.5 -m-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors">
                    <i class="ph-bold ph-x text-base"></i>
                </button>
            </div>

            <div class="flex-1 overflow-y-auto scrollbar-thin px-6 py-5 space-y-5">

                <div>
                    <label class="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2">Status</label>
                    <form method="POST" id="d-status-form" class="inline-block">
                        <input type="hidden" name="id" id="d-status-id" value="">
                        <input type="hidden" name="update_status" value="1">
                        <div class="relative inline-flex">
                            <select name="status" id="d-status" onchange="document.getElementById('d-status-form').submit()"
                                class="appearance-none text-sm font-medium pl-3.5 pr-9 py-2 rounded-lg bd bg-white hover:!border-sage-300 focus:outline-none focus:!border-sage-500 cursor-pointer transition-colors text-slate-800">
                                <option value="new">New</option>
                                <option value="contacted">Contacted</option>
                                <option value="booked">Booked</option>
                                <option value="cancelled">Cancelled</option>
                            </select>
                            <i class="ph-bold ph-caret-down pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        </div>
                    </form>
                </div>

                <div>
                    <label class="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2">Contact</label>
                    <div class="space-y-1">
                        <button type="button" onclick="copyText(document.getElementById('d-phone').textContent)"
                            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-sage-50 transition-colors text-left group">
                            <i class="ph-bold ph-phone text-sage-700 text-base flex-shrink-0"></i>
                            <span id="d-phone" class="text-sm text-slate-800 flex-1 truncate"></span>
                            <i class="ph-bold ph-copy text-slate-300 group-hover:text-slate-500 text-sm"></i>
                        </button>
                        <a id="d-email-row" href="#"
                            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-sage-50 transition-colors text-left">
                            <i class="ph-bold ph-envelope-simple text-sage-700 text-base flex-shrink-0"></i>
                            <span id="d-email" class="text-sm text-slate-800 flex-1 truncate"></span>
                        </a>
                    </div>
                </div>

                <div>
                    <label class="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2">Service</label>
                    <div id="d-service" class="text-sm text-slate-800 bg-sage-50 rounded-lg px-3 py-2.5"></div>
                </div>

                <div id="d-message-block">
                    <label class="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2">Message</label>
                    <div id="d-message" class="text-sm text-slate-700 bg-sage-50 rounded-lg px-3 py-2.5 whitespace-pre-wrap leading-relaxed"></div>
                </div>

                <div class="pt-3 bd-t flex items-center justify-between text-xs">
                    <span class="text-slate-400">ID #<span id="d-id" class="font-mono text-slate-600"></span></span>
                    <span id="d-received" class="text-slate-500"></span>
                </div>
            </div>

            <div class="bd-t p-4">
                <div class="grid grid-cols-3 gap-2">
                    <a id="d-call" href="#"
                        class="inline-flex items-center justify-center gap-1.5 py-2.5 bd hover:!border-sage-400 text-sage-800 text-sm font-medium rounded-lg transition-colors">
                        <i class="ph-bold ph-phone text-sm"></i> Call
                    </a>
                    <a id="d-wa" href="#" target="_blank" rel="noopener"
                        class="inline-flex items-center justify-center gap-1.5 py-2.5 bd hover:!border-sage-400 text-sage-800 text-sm font-medium rounded-lg transition-colors">
                        <i class="ph-bold ph-whatsapp-logo text-sm"></i> Chat
                    </a>
                    <a id="d-mail" href="#"
                        class="inline-flex items-center justify-center gap-1.5 py-2.5 bg-sage-700 hover:bg-sage-800 text-white text-sm font-medium rounded-lg transition-colors">
                        <i class="ph-bold ph-paper-plane-tilt text-sm"></i> Email
                    </a>
                </div>

                <form method="POST" class="mt-2" id="d-soft-form"
                      onsubmit="return confirm('Remove this appointment?')">
                    <input type="hidden" name="id" id="d-soft-id" value="">
                    <button type="submit" name="soft_delete"
                        class="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-rose-600 hover:text-rose-800 transition-colors">
                        <i class="ph-bold ph-trash text-xs"></i> Remove
                    </button>
                </form>
            </div>
        </div>
    </div>

    <!-- ============ ADD MODAL ============ -->
    <div id="addModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 <?= $modal_open ? '!flex' : '' ?>">
        <div class="absolute inset-0 bg-slate-900/40 backdrop-in" onclick="closeAddModal()"></div>

        <div class="relative bg-white w-full max-w-lg rounded-2xl bd modal-in max-h-[90vh] flex flex-col">

            <div class="px-6 py-5 bd-b flex items-center justify-between">
                <div>
                    <h2 class="text-base font-semibold text-slate-900">Add appointment</h2>
                    <p class="text-xs text-slate-500 mt-0.5">Manually create a booking</p>
                </div>
                <button onclick="closeAddModal()" class="p-1.5 -m-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors">
                    <i class="ph-bold ph-x text-base"></i>
                </button>
            </div>

            <form method="POST" class="flex-1 overflow-y-auto scrollbar-thin">
                <div class="px-6 py-6 space-y-5">

                    <div>
                        <label for="f-full-name" class="block text-[13px] font-medium text-slate-700 mb-1.5">
                            Full name <span class="text-rose-500">*</span>
                        </label>
                        <input id="f-full-name" type="text" name="full_name" required
                            value="<?= htmlspecialchars($old_input['full_name'] ?? '') ?>"
                            placeholder="e.g. Priya Sharma"
                            class="field">
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label for="f-phone" class="block text-[13px] font-medium text-slate-700 mb-1.5">
                                Phone <span class="text-rose-500">*</span>
                            </label>
                            <input id="f-phone" type="tel" name="phone_number" required
                                value="<?= htmlspecialchars($old_input['phone_number'] ?? '') ?>"
                                placeholder="+91 98765 43210"
                                class="field">
                        </div>
                        <div>
                            <label for="f-email" class="block text-[13px] font-medium text-slate-700 mb-1.5">Email</label>
                            <input id="f-email" type="email" name="email"
                                value="<?= htmlspecialchars($old_input['email'] ?? '') ?>"
                                placeholder="name@example.com"
                                class="field">
                        </div>
                    </div>

                    <div>
                        <label for="f-service" class="block text-[13px] font-medium text-slate-700 mb-1.5">
                            Service <span class="text-rose-500">*</span>
                        </label>
                        <div class="relative">
                            <select id="f-service" name="service" required class="field appearance-none pr-10">
                                <option value="">Choose a service</option>
                                <?php foreach ($services as $svc): ?>
                                <option value="<?= htmlspecialchars($svc) ?>" <?= (($old_input['service'] ?? '') === $svc) ? 'selected' : '' ?>>
                                    <?= htmlspecialchars($svc) ?>
                                </option>
                                <?php endforeach; ?>
                            </select>
                            <i class="ph-bold ph-caret-down pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label for="add-date" class="block text-[13px] font-medium text-slate-700 mb-1.5">
                                Date <span class="text-slate-400 font-normal">(optional)</span>
                            </label>
                            <input type="text" name="appointment_date" id="add-date"
                                value="<?= htmlspecialchars($old_input['appointment_date'] ?? '') ?>"
                                placeholder="Select date"
                                class="field">
                        </div>
                        <div>
                            <label for="f-time" class="block text-[13px] font-medium text-slate-700 mb-1.5">
                                Time <span class="text-slate-400 font-normal">(optional)</span>
                            </label>
                            <div class="relative">
                                <select id="f-time" name="appointment_time" class="field appearance-none pr-10">
                                    <option value="">Select time</option>
                                    <?php foreach ($time_slots as $t): ?>
                                    <option value="<?= $t ?>" <?= (($old_input['appointment_time'] ?? '') === $t) ? 'selected' : '' ?>><?= $t ?></option>
                                    <?php endforeach; ?>
                                </select>
                                <i class="ph-bold ph-caret-down pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                            </div>
                        </div>
                    </div>

                    <div>
                        <label for="f-message" class="block text-[13px] font-medium text-slate-700 mb-1.5">Message</label>
                        <textarea id="f-message" name="message" rows="3" placeholder="Additional notes…"
                            class="field resize-none"><?= htmlspecialchars($old_input['message'] ?? '') ?></textarea>
                    </div>

                </div>

                <div class="bd-t px-6 py-4 flex items-center justify-end gap-2">
                    <button type="button" onclick="closeAddModal()"
                        class="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg transition-colors">
                        Cancel
                    </button>
                    <button type="submit" name="add_appointment"
                        class="inline-flex items-center gap-1.5 px-4 py-2.5 bg-sage-700 hover:bg-sage-800 text-white text-sm font-medium rounded-lg transition-colors">
                        <i class="ph-bold ph-check text-sm"></i> Add appointment
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- ============ TOASTS ============ -->
    <div id="toasts" class="fixed top-4 right-4 z-[60] space-y-2 pointer-events-none"></div>

    <!-- ============ DATA ============ -->
    <script id="submissionsData" type="application/json">
    <?= json_encode(array_map(function ($s) {
        return [
            'id'              => (int) $s['id'],
            'full_name'       => $s['full_name'],
            'phone_number'    => $s['phone_number'],
            'email'           => $s['email'],
            'service'         => $s['service'],
            'message'         => $s['message'],
            'status'          => $s['status'],
            'submission_date' => $s['submission_date'],
        ];
    }, $submissions), JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP) ?>
    </script>

    <script>
        const submissions = JSON.parse(document.getElementById('submissionsData').textContent || '[]');

        function waLink(phone) {
            let d = (phone || '').replace(/\D/g, '');
            if (d.length === 10) d = '91' + d;
            return 'https://wa.me/' + d;
        }
        function timeAgo(dt) {
            const ts = new Date((dt || '').replace(' ', 'T')).getTime();
            if (isNaN(ts)) return dt || '';
            const diff = Math.floor((Date.now() - ts) / 1000);
            if (diff < 60)     return 'Just now';
            if (diff < 3600)   return Math.floor(diff / 60) + 'm ago';
            if (diff < 86400)  return Math.floor(diff / 3600) + 'h ago';
            if (diff < 604800) return Math.floor(diff / 86400) + 'd ago';
            return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        }
        function fullDate(dt) {
            const ts = new Date((dt || '').replace(' ', 'T')).getTime();
            if (isNaN(ts)) return dt || '';
            return new Date(ts).toLocaleString(undefined, {
                month: 'short', day: 'numeric', year: 'numeric',
                hour: 'numeric', minute: '2-digit'
            });
        }
        function copyText(text) {
            if (!text) return;
            navigator.clipboard.writeText(text)
                .then(() => toast('Copied', 'success'))
                .catch(() => toast('Copy failed', 'error'));
        }
        function toast(message, type = 'info') {
            const wrap = document.getElementById('toasts');
            const el = document.createElement('div');
            const styles = {
                success: { bg: 'bg-sage-700',  icon: 'ph-check-circle' },
                error:   { bg: 'bg-rose-600',  icon: 'ph-x-circle' },
                info:    { bg: 'bg-slate-900', icon: 'ph-info' },
            }[type] || { bg: 'bg-slate-900', icon: 'ph-info' };

            el.className = `toast-in pointer-events-auto flex items-center gap-2 ${styles.bg} text-white text-sm font-medium px-4 py-2.5 rounded-full`;
            el.innerHTML = `<i class="ph-bold ${styles.icon} text-base"></i><span></span>`;
            el.querySelector('span').textContent = message;
            wrap.appendChild(el);

            setTimeout(() => {
                el.style.transition = 'opacity .25s, transform .25s';
                el.style.opacity = '0';
                el.style.transform = 'translateY(-6px)';
                setTimeout(() => el.remove(), 250);
            }, 2600);
        }

        const detailModal = document.getElementById('detailModal');

        function openDetail(index) {
            closeAddModal();
            const s = submissions[index];
            if (!s) return;

            document.getElementById('d-avatar').textContent = (s.full_name || '?').trim().charAt(0).toUpperCase();
            document.getElementById('d-name').textContent   = s.full_name || '—';
            document.getElementById('d-time').textContent   = timeAgo(s.submission_date);

            document.getElementById('d-status').value    = s.status;
            document.getElementById('d-status-id').value = s.id;
            document.getElementById('d-soft-id').value   = s.id;
            document.getElementById('d-phone').textContent = s.phone_number || '—';

            const emailRow = document.getElementById('d-email-row');
            const emailEl  = document.getElementById('d-email');
            const mailBtn  = document.getElementById('d-mail');
            if (s.email && s.email.trim() !== '') {
                emailRow.style.display = '';
                emailRow.href = 'mailto:' + s.email;
                emailEl.textContent = s.email;
                mailBtn.href = 'mailto:' + s.email;
                mailBtn.style.display = '';
            } else {
                emailRow.style.display = 'none';
                mailBtn.style.display = 'none';
            }

            document.getElementById('d-service').textContent = s.service || '—';

            const msgBlock = document.getElementById('d-message-block');
            const msgEl    = document.getElementById('d-message');
            if (s.message && s.message.trim() !== '') {
                msgBlock.style.display = '';
                msgEl.textContent = s.message;
            } else {
                msgBlock.style.display = 'none';
            }

            document.getElementById('d-id').textContent       = s.id;
            document.getElementById('d-received').textContent = fullDate(s.submission_date);

            document.getElementById('d-call').href = 'tel:' + s.phone_number;
            document.getElementById('d-wa').href   = waLink(s.phone_number);

            detailModal.classList.remove('hidden');
            detailModal.classList.add('flex');
            document.body.style.overflow = 'hidden';
        }
        function closeDetail() {
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            document.body.style.overflow = '';
        }

        const addModal = document.getElementById('addModal');
        function openAddModal() {
            closeDetail();
            addModal.classList.remove('hidden');
            addModal.classList.add('flex');
            document.body.style.overflow = 'hidden';
            setTimeout(() => {
                const first = addModal.querySelector('input[name="full_name"]');
                if (first) first.focus();
            }, 50);
        }
        function closeAddModal() {
            addModal.classList.add('hidden');
            addModal.classList.remove('flex');
            document.body.style.overflow = '';
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (!detailModal.classList.contains('hidden')) return closeDetail();
                if (!addModal.classList.contains('hidden'))    return closeAddModal();
            }
            if (e.key === '/' && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) {
                const si = document.getElementById('searchInput');
                if (si) { e.preventDefault(); si.focus(); }
            }
        });

        document.addEventListener('DOMContentLoaded', () => {
            flatpickr('#add-date', {
                minDate: 'today',
                dateFormat: 'Y-m-d',
                altFormat: 'F j, Y',
                altInput: true,
                allowInput: true,
                disableMobile: true,
            });

            <?php if ($flash): ?>
            toast(<?= json_encode($flash['text']) ?>, <?= json_encode($flash['type'] === 'success' ? 'success' : 'error') ?>);
            <?php endif; ?>

            <?php if ($modal_open): ?>
            openAddModal();
            <?php endif; ?>

            <?php if ($open_id > 0): ?>
            const idx = submissions.findIndex(s => s.id === <?= (int) $open_id ?>);
            if (idx >= 0) openDetail(idx);
            <?php endif; ?>
        });
    </script>
</body>
</html>