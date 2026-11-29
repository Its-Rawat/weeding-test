<?php
/**
 * Native Hostinger Backend for Chandrika & Xudong Wedding
 * Connected directly to Hostinger MySQL (u423951430_wedding_db) on localhost
 */

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Admin-Key, x-admin-key');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// 1. Database Connection (Hostinger MySQL on localhost)
$dbHost = 'localhost';
$dbName = 'u423951430_wedding_db';
$dbUser = 'u423951430_wedding_user';
$dbPass = 'RawatDollar1234#';

try {
    $pdo = new PDO("mysql:host=$dbHost;dbname=$dbName;charset=utf8mb4", $dbUser, $dbPass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Database connection failed: ' . $e->getMessage()]);
    exit;
}

// 2. Auto-Initialize Tables if they don't exist
$pdo->exec("
    CREATE TABLE IF NOT EXISTS config (
        config_key VARCHAR(100) PRIMARY KEY,
        config_value LONGTEXT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
");

$pdo->exec("
    CREATE TABLE IF NOT EXISTS rsvps (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        guest_name VARCHAR(255) NOT NULL,
        phone VARCHAR(50) DEFAULT NULL,
        attendance VARCHAR(50) DEFAULT 'hadir',
        guest_count INT DEFAULT 1,
        message TEXT DEFAULT NULL,
        created_at VARCHAR(100) DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
");

$pdo->exec("
    CREATE TABLE IF NOT EXISTS wishes (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        created_at VARCHAR(100) DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
");

$pdo->exec("
    CREATE TABLE IF NOT EXISTS guest_invitations (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(50) DEFAULT 'FAMILY',
        token VARCHAR(100) UNIQUE NOT NULL,
        phone VARCHAR(50) DEFAULT NULL,
        status VARCHAR(50) DEFAULT 'ACTIVE',
        rsvp_status VARCHAR(50) DEFAULT 'PENDING',
        events TEXT DEFAULT NULL,
        message TEXT DEFAULT NULL,
        responded_at VARCHAR(100) DEFAULT NULL,
        created_at VARCHAR(100) DEFAULT NULL,
        updated_at VARCHAR(100) DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
");

$pdo->exec("
    CREATE TABLE IF NOT EXISTS guest_family_members (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        guest_invitation_id BIGINT NOT NULL,
        name VARCHAR(255) NOT NULL,
        attending TINYINT(1) DEFAULT 0,
        INDEX idx_guest_id (guest_invitation_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
");

$pdo->exec("
    CREATE TABLE IF NOT EXISTS guest_inquiries (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        guest_name VARCHAR(255) NOT NULL,
        contact VARCHAR(255) DEFAULT NULL,
        query TEXT NOT NULL,
        created_at VARCHAR(100) DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
");

try {
    $cols = $pdo->query("SHOW COLUMNS FROM guest_invitations")->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('type', $cols)) {
        $pdo->exec("ALTER TABLE guest_invitations ADD COLUMN type VARCHAR(50) DEFAULT 'FAMILY' AFTER name");
    }
    if (!in_array('rsvp_status', $cols)) {
        $pdo->exec("ALTER TABLE guest_invitations ADD COLUMN rsvp_status VARCHAR(50) DEFAULT 'PENDING' AFTER status");
    }
    if (!in_array('message', $cols)) {
        $pdo->exec("ALTER TABLE guest_invitations ADD COLUMN message TEXT DEFAULT NULL AFTER events");
    }
    if (!in_array('responded_at', $cols)) {
        $pdo->exec("ALTER TABLE guest_invitations ADD COLUMN responded_at VARCHAR(100) DEFAULT NULL AFTER message");
    }
    if (!in_array('updated_at', $cols)) {
        $pdo->exec("ALTER TABLE guest_invitations ADD COLUMN updated_at VARCHAR(100) DEFAULT NULL AFTER created_at");
    }
    if (!in_array('email', $cols)) {
        $pdo->exec("ALTER TABLE guest_invitations ADD COLUMN email VARCHAR(255) DEFAULT NULL AFTER name");
    }

    $rsvpCols = $pdo->query("SHOW COLUMNS FROM rsvps")->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('email', $rsvpCols)) {
        $pdo->exec("ALTER TABLE rsvps ADD COLUMN email VARCHAR(255) DEFAULT NULL AFTER guest_name");
    }
    if (!in_array('token', $rsvpCols)) {
        $pdo->exec("ALTER TABLE rsvps ADD COLUMN token VARCHAR(100) DEFAULT NULL AFTER message");
    }
    if (!in_array('requested_events', $rsvpCols)) {
        $pdo->exec("ALTER TABLE rsvps ADD COLUMN requested_events TEXT DEFAULT NULL AFTER token");
    }
    if (!in_array('approved_events', $rsvpCols)) {
        $pdo->exec("ALTER TABLE rsvps ADD COLUMN approved_events TEXT DEFAULT NULL AFTER requested_events");
    }
    if (!in_array('approval_status', $rsvpCols)) {
        $pdo->exec("ALTER TABLE rsvps ADD COLUMN approval_status VARCHAR(50) DEFAULT 'PENDING_APPROVAL' AFTER approved_events");
    }
    if (!in_array('reviewed_at', $rsvpCols)) {
        $pdo->exec("ALTER TABLE rsvps ADD COLUMN reviewed_at VARCHAR(100) DEFAULT NULL AFTER approval_status");
    }
} catch (Exception $e) {
    // Migration columns check passed
}

// One-time idempotent migration for updated ceremony schedule & removing personal host name
try {
    $migCheck = $pdo->prepare("SELECT config_value FROM config WHERE config_key = 'MIGRATION_SCHEDULE_V2'");
    $migCheck->execute();
    if (!$migCheck->fetchColumn()) {
        $migDefaults = [
            'TIME_MEHENDI' => '4:00 PM onwards',
            'TIME_HALDI' => '9:00 AM onwards',
            'TIME_WEDDING' => '3:00 PM – 10:00 PM',
            'TIME_BARAAT' => '',
            'AKAD_START' => '15:00',
            'AKAD_END' => '22:00',
            'AKAD_ISO_START' => '2027-02-15T15:00:00+05:30',
            'AKAD_ISO_END' => '2027-02-15T22:00:00+05:30',
            'TEXT_FAMILY' => '',
            'CELEBRATIONS' => json_encode([
                [
                    'id' => 1, 'key' => 'MEHENDI', 'title' => 'Mehendi Ceremony',
                    'subtitle' => 'Henna, folk music & celebration',
                    'dayDate' => 'Sunday, 14 February 2027', 'time' => '4:00 PM onwards',
                    'venueName' => 'The Club International',
                    'venueAddress' => 'The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)',
                    'dressCode' => 'Vibrant Mehndi Greens & Pastel Florals',
                    'desc' => 'Welcoming our beloved guests as Chandrika adorns bridal henna, accompanied by live folk rhythms.',
                    'illustration' => '🌿', 'startIso' => '2027-02-14T16:00:00+05:30', 'endIso' => '2027-02-14T21:00:00+05:30'
                ],
                [
                    'id' => 2, 'key' => 'HALDI', 'title' => 'Haldi Ceremony',
                    'subtitle' => 'A splash of sunshine, laughter & turmeric blessings',
                    'dayDate' => 'Monday, 15 February 2027', 'time' => '9:00 AM onwards',
                    'venueName' => 'The Club International',
                    'venueAddress' => 'The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)',
                    'dressCode' => 'Sunny Yellows, Ochre & Marigold Orange',
                    'desc' => 'An auspicious ceremony of turmeric paste blessings for Chandrika & Xudong.',
                    'illustration' => '🌼', 'startIso' => '2027-02-15T09:00:00+05:30', 'endIso' => '2027-02-15T12:30:00+05:30'
                ],
                [
                    'id' => 3, 'key' => 'WEDDING', 'title' => 'Wedding Ceremony',
                    'subtitle' => 'The auspicious vows of love under the grand mandap',
                    'dayDate' => 'Monday, 15 February 2027', 'time' => '3:00 PM – 10:00 PM',
                    'venueName' => 'The Club International',
                    'venueAddress' => 'The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)',
                    'dressCode' => 'Traditional Banarasi Silks & Regal Sherwanis',
                    'desc' => 'From 3:00 PM onwards till 10:00 PM at The Club International.',
                    'illustration' => '👑', 'startIso' => '2027-02-15T15:00:00+05:30', 'endIso' => '2027-02-15T22:00:00+05:30'
                ]
            ], JSON_UNESCAPED_UNICODE),
            'MIGRATION_SCHEDULE_V2' => 'done'
        ];
        $up = $pdo->prepare("INSERT INTO config (config_key, config_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)");
        foreach ($migDefaults as $k => $v) {
            $up->execute([$k, $v]);
        }
    }
    $migV3 = $pdo->prepare("SELECT config_value FROM config WHERE config_key = 'MIGRATION_GALLERY_V3'");
    $migV3->execute();
    if (!$migV3->fetchColumn()) {
        $gChk = $pdo->prepare("SELECT config_value FROM config WHERE config_key = 'GALLERY_IMAGES'");
        $gChk->execute();
        $gVal = (string)$gChk->fetchColumn();
        if (stripos($gVal, 'unsplash.com') !== false) {
            $pdo->prepare("UPDATE config SET config_value = '[]' WHERE config_key = 'GALLERY_IMAGES'")->execute();
        }
        $pdo->prepare("INSERT INTO config (config_key, config_value) VALUES ('MIGRATION_GALLERY_V3', 'done') ON DUPLICATE KEY UPDATE config_value = 'done'")->execute();
    }
    $migV4 = $pdo->prepare("SELECT config_value FROM config WHERE config_key = 'MIGRATION_NOTIFY_EMAILS_V4'");
    $migV4->execute();
    if (!$migV4->fetchColumn()) {
        $notifyEmails = 'adi2002rawat@gmail.com, rawatchandrika05@gmail.com';
        $pdo->prepare("INSERT INTO config (config_key, config_value) VALUES ('ADMIN_NOTIFY_EMAIL', ?) ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)")->execute([$notifyEmails]);
        $pdo->prepare("INSERT INTO config (config_key, config_value) VALUES ('MIGRATION_NOTIFY_EMAILS_V4', 'done') ON DUPLICATE KEY UPDATE config_value = 'done'")->execute();
    }
    $migV5 = $pdo->prepare("SELECT config_value FROM config WHERE config_key = 'MIGRATION_DRESSCODE_V5'");
    $migV5->execute();
    if (!$migV5->fetchColumn()) {
        $cStmt = $pdo->prepare("SELECT config_value FROM config WHERE config_key = 'CELEBRATIONS'");
        $cStmt->execute();
        $cArr = json_decode((string)$cStmt->fetchColumn(), true);
        if (is_array($cArr)) {
            foreach ($cArr as &$cItem) {
                $upperKey = strtoupper((string)($cItem['key'] ?? ($cItem['title'] ?? '')));
                $cItem['dressCode'] = (strpos($upperKey, 'HALD') !== false) ? 'Yellow Kurtas for Men' : '';
            }
            unset($cItem);
            $pdo->prepare("UPDATE config SET config_value = ? WHERE config_key = 'CELEBRATIONS'")
                ->execute([json_encode($cArr, JSON_UNESCAPED_UNICODE)]);
        }
        $pdo->prepare("INSERT INTO config (config_key, config_value) VALUES ('MIGRATION_DRESSCODE_V5', 'done') ON DUPLICATE KEY UPDATE config_value = 'done'")->execute();
    }
} catch (Exception $e) {
    // Migration check passed
}

// 3. Seed Default Configurations if config table is empty
$chkStmt = $pdo->query("SELECT COUNT(*) FROM config");
if ($chkStmt->fetchColumn() == 0) {
    $seedJson = <<<'SEEDJSON'
{"ADMIN_NOTIFY_EMAIL": "adi2002rawat@gmail.com, rawatchandrika05@gmail.com", "BRIDE_NICKNAME": "Chandrika", "BRIDE_FULLNAME": "Chandrika", "BRIDE_PARENTS": "Beloved daughter of Mr. & Mrs. Sharma", "BRIDE_INSTAGRAM": "chandrika_c", "BRIDE_IMAGE": "/couple/formal_portrait.jpg", "GROOM_NICKNAME": "Xudong", "GROOM_FULLNAME": "Xudong", "GROOM_PARENTS": "Beloved son of Mr. & Mrs. Wang", "GROOM_INSTAGRAM": "xudong_w", "GROOM_IMAGE": "/couple/formal_portrait.jpg", "VENUE_NAME": "The Club International", "VENUE_ADDRESS": "The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)", "VENUE_LAT": "28.5134", "VENUE_LNG": "77.0275", "AKAD_TITLE": "Wedding Ceremony", "AKAD_DAY": "Monday", "AKAD_DATE": "15 February 2027", "AKAD_START": "19:00", "AKAD_END": "22:00", "AKAD_ISO_START": "2027-02-15T19:00:00+05:30", "AKAD_ISO_END": "2027-02-15T22:00:00+05:30", "HERO_IMAGE": "/couple/formal_portrait.jpg", "HERO_CITY": "The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)", "MUSIC_URL": "https://www.bensound.com/bensound-music/bensound-forever.mp3", "RSVP_MAX_GUESTS": "10", "BANK_ACCOUNTS": "[{\"bank\":\"DBS / POSB\",\"number\":\"123-45678-9\",\"name\":\"Chandrika & Xudong\"},{\"bank\":\"Bank Transfer / Zelle\",\"number\":\"chandrika.xudong.wedding@gmail.com\",\"name\":\"Chandrika & Xudong\"}]", "LOVE_STORY": "[{\"date\":\"2021\",\"title\":\"The Serendipitous Meeting\",\"desc\":\"Our paths crossed on a breezy autumn afternoon, sparking an effortless connection filled with laughter, shared values, and endless conversations.\"},{\"date\":\"2023\",\"title\":\"Growing Together\",\"desc\":\"Through journeys near and far, we discovered that true happiness lies in understanding, gentle support, and quiet joy together.\"},{\"date\":\"2025\",\"title\":\"A Lifetime Promise\",\"desc\":\"Under starlight, we promised to walk hand in hand through every season of life, choosing each other with all our hearts.\"} ]", "GALLERY_IMAGES": "[]", "TEXT_SALAM_OPENING": "Together with our families, we warmly invite you", "TEXT_QUOTE_AR_RUM": "\"Two souls with but a single thought, two hearts that beat as one. In love, kindness, and devotion, we begin our new journey together.\"", "TEXT_QUOTE_SOURCE": "A Celebration of Love & Unity", "TEXT_INVITATION": "With immense joy and grateful hearts, we invite you to share in our happiness as we unite in marriage.", "TEXT_CLOSING": "Your blessings, presence, and prayers mean everything to us as we begin this beautiful chapter of our lives.", "TEXT_SALAM_CLOSING": "With warm regards and heartfelt gratitude,", "TEXT_SIGNATURE": "Happily Ever After,", "TEXT_FAMILY": "The Families of Chandrika & Xudong", "TEXT_GIFT_TITLE": "Wedding Blessings", "TEXT_GIFT_DESC": "Your presence and warm wishes are the greatest gift we could ever ask for. For friends and family who have kindly inquired about gifts, contributions toward our new journey together are gratefully appreciated.", "CELEBRATIONS": "[{\"id\":1,\"key\":\"MEHENDI\",\"title\":\"Mehendi Ceremony\",\"subtitle\":\"Adorning hands with henna, music & sweet celebration\",\"dayDate\":\"Sunday, 14 February 2027\",\"time\":\"04:00 PM onwards\",\"venueName\":\"Royal Courtyard, The Club International\",\"venueAddress\":\"The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)\",\"dressCode\":\"\",\"desc\":\"Welcoming our beloved guests as Chandrika adorns bridal henna, accompanied by live folk rhythms, traditional bangles artisan, and gourmet chaat stations.\",\"illustration\":\"🌿\",\"startIso\":\"2027-02-14T16:00:00+05:30\",\"endIso\":\"2027-02-14T20:00:00+05:30\"},{\"id\":2,\"key\":\"HALDI\",\"title\":\"Haldi Ceremony\",\"subtitle\":\"A splash of sunshine, laughter & turmeric blessings\",\"dayDate\":\"Monday, 15 February 2027\",\"time\":\"10:00 AM onwards\",\"venueName\":\"Poolside Pavilion, The Club International\",\"venueAddress\":\"The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)\",\"dressCode\":\"Yellow Kurtas for Men\",\"desc\":\"An auspicious ceremony of turmeric paste blessings for Chandrika & Xudong, accompanied by celebratory dhol beats and a shower of fresh marigold and rose petals.\",\"illustration\":\"🌼\",\"startIso\":\"2027-02-15T10:00:00+05:30\",\"endIso\":\"2027-02-15T13:00:00+05:30\"},{\"id\":3,\"key\":\"WEDDING\",\"title\":\"Wedding Ceremony\",\"subtitle\":\"The auspicious vows of love under the grand mandap\",\"dayDate\":\"Monday, 15 February 2027\",\"time\":\"Baraat: 07:00 PM ÔÇó Ceremony: 08:30 PM\",\"venueName\":\"The Grand Mandap, The Club International\",\"venueAddress\":\"The Club, International City, Sector 109, B3 Ln, Babupur Village 122017 Palam Vihar, Gurgaon (Gurgaon)\",\"dressCode\":\"\",\"desc\":\"Xudong arrives with joyful baraat procession, followed by Chandrika's grand bridal entrance and wedding vows under the grand mandap.\",\"illustration\":\"👑\",\"startIso\":\"2027-02-15T19:00:00+05:30\",\"endIso\":\"2027-02-15T22:00:00+05:30\"}]", "STORY_SLIDES": "[{\"image\":\"/couple/snow_winter.jpg\",\"chapter\":\"Chapter 01\",\"title\":\"The Snowy Trails\",\"subtitle\":\"Where our journey began\",\"caption\":\"Wrapped in winter warmth, shared laughter, and quiet pine trees that witnessed the start of our story.\"},{\"image\":\"/couple/tuktuk_candid.jpg\",\"chapter\":\"Chapter 02\",\"title\":\"Joy & Sweet Laughter\",\"subtitle\":\"Finding magic in simple moments\",\"caption\":\"From fun rickshaw rides to late-night chats, every ordinary day turned into an extraordinary memory.\"},{\"image\":\"/couple/travel_fun.jpg\",\"chapter\":\"Chapter 03\",\"title\":\"Adventures Near & Far\",\"subtitle\":\"Exploring the world together\",\"caption\":\"Hand in hand through sunny skies and new horizons, discovering that home is wherever we are together.\"},{\"image\":\"/couple/proposal_story.jpg\",\"chapter\":\"Chapter 04\",\"title\":\"Under Tropical Stars\",\"subtitle\":\"The proposal on the bridge\",\"caption\":\"A knee on the wooden bridge, a box opened under the palms, and a question straight from the heart.\"},{\"image\":\"/couple/ring_reveal.jpg\",\"chapter\":\"Chapter 05\",\"title\":\"She Said YES!\",\"subtitle\":\"A lifetime promise begins\",\"caption\":\"With tears of pure happiness, glowing lanterns, and full hearts ready to spend forever as one.\"},{\"image\":\"/couple/formal_portrait.jpg\",\"chapter\":\"Chapter 06\",\"title\":\"Stepping Into Forever\",\"subtitle\":\"Under the Holy Mandap\",\"caption\":\"Chandrika & Xudong warmly welcome you to celebrate their wedding nuptials on February 14 & 15, 2027 in Gurugram.\"}]", "PLAYLIST_TRACKS": "[{\"id\":\"track-1\",\"title\":\"Kudmayi ÔÇó Royal Symphony\",\"shortLabel\":\"Kudmayi ÔÇó Royal Symphony\",\"artist\":\"Shahid Mallya ÔÇó Traditional Sitar\",\"poster\":\"/couple/formal_portrait.jpg\",\"src\":\"https://cdn.21st.dev/assets/mirror/54/54d439247f35b461581bf47ed58a9be65ceca499240875c88fbb079ceea96081.mp3\",\"mainColor\":\"#D4AF37\",\"tag\":\"Formal Portrait\"},{\"id\":\"track-2\",\"title\":\"Din Shagna Da ÔÇó Bridal Walk\",\"shortLabel\":\"Din Shagna Da ÔÇó Bridal Walk\",\"artist\":\"Jasleen Royal ÔÇó Shenai Melody\",\"poster\":\"/couple/proposal_story.jpg\",\"src\":\"https://cdn.21st.dev/assets/mirror/54/54d439247f35b461581bf47ed58a9be65ceca499240875c88fbb079ceea96081.mp3\",\"mainColor\":\"#8C1D24\",\"tag\":\"The Proposal\"},{\"id\":\"track-3\",\"title\":\"Kesariya ÔÇó Sacred Promise\",\"shortLabel\":\"Kesariya ÔÇó Sacred Promise\",\"artist\":\"Arijit Singh ÔÇó Flute & Acoustic\",\"poster\":\"/couple/ring_reveal.jpg\",\"src\":\"https://cdn.21st.dev/assets/mirror/54/54d439247f35b461581bf47ed58a9be65ceca499240875c88fbb079ceea96081.mp3\",\"mainColor\":\"#B38E38\",\"tag\":\"Ring Reveal\"},{\"id\":\"track-4\",\"title\":\"Mast Magan ÔÇó Wanderlust\",\"shortLabel\":\"Mast Magan ÔÇó Wanderlust\",\"artist\":\"Arijit Singh ÔÇó Rhythmic Tabla\",\"poster\":\"/couple/travel_fun.jpg\",\"src\":\"https://cdn.21st.dev/assets/mirror/54/54d439247f35b461581bf47ed58a9be65ceca499240875c88fbb079ceea96081.mp3\",\"mainColor\":\"#D9822B\",\"tag\":\"Travel Memories\"},{\"id\":\"track-5\",\"title\":\"Tum Se Hi ÔÇó Snowy Pines\",\"shortLabel\":\"Tum Se Hi ÔÇó Snowy Pines\",\"artist\":\"Mohit Chauhan ÔÇó Serene Chords\",\"poster\":\"/couple/snow_winter.jpg\",\"src\":\"https://cdn.21st.dev/assets/mirror/54/54d439247f35b461581bf47ed58a9be65ceca499240875c88fbb079ceea96081.mp3\",\"mainColor\":\"#3B82F6\",\"tag\":\"Winter Trails\"},{\"id\":\"track-6\",\"title\":\"Gallan Goodiyaan ÔÇó Street Joy\",\"shortLabel\":\"Gallan Goodiyaan ÔÇó Street Joy\",\"artist\":\"Shankar Mahadevan ÔÇó Dhol Folk\",\"poster\":\"/couple/tuktuk_candid.jpg\",\"src\":\"https://cdn.21st.dev/assets/mirror/54/54d439247f35b461581bf47ed58a9be65ceca499240875c88fbb079ceea96081.mp3\",\"mainColor\":\"#E11D48\",\"tag\":\"TukTuk Candid\"}]"}
SEEDJSON;
    $seeds = json_decode($seedJson, true);
    if (is_array($seeds)) {
        $insStmt = $pdo->prepare("INSERT INTO config (config_key, config_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)");
        foreach ($seeds as $k => $v) {
            $insStmt->execute([$k, is_string($v) ? $v : json_encode($v)]);
        }
    }
}

// 4. Helper Authentication Functions
function isAdmin() {
    $hdrKey = $_SERVER['HTTP_X_ADMIN_KEY'] ?? ($_SERVER['REDIRECT_HTTP_X_ADMIN_KEY'] ?? '');
    if (empty($hdrKey) && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        foreach ($headers as $k => $v) {
            if (strtolower($k) === 'x-admin-key') {
                $hdrKey = $v;
                break;
            }
        }
    }
    if (!empty($hdrKey) && strtolower(trim($hdrKey)) === 'wedding2027') {
        return true;
    }
    return isset($_COOKIE['wedding_admin_auth']) && $_COOKIE['wedding_admin_auth'] === 'true';
}

function getJsonInput() {
    $raw = file_get_contents('php://input');
    if (empty($raw)) return [];
    // Strip UTF-8 BOM if present
    $raw = preg_replace('/^\xEF\xBB\xBF/', '', $raw);
    $decoded = json_decode(trim($raw), true);
    return is_array($decoded) ? $decoded : [];
}

function sendSmtpEmailNative($host, $port, $user, $pass, $fromEmail, $fromName, $to, $subject, $htmlBody) {
    $portNum = intval($port) ?: 465;
    $useSsl = ($portNum === 465);
    $scheme = $useSsl ? 'ssl://' : 'tcp://';
    $errno = 0;
    $errstr = '';

    $ctx = stream_context_create([
        'ssl' => [
            'verify_peer' => false,
            'verify_peer_name' => false,
            'allow_self_signed' => true,
        ],
    ]);

    $fp = @stream_socket_client($scheme . $host . ':' . $portNum, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) {
        return [false, "SMTP connect failed ($host:$portNum): $errstr ($errno)"];
    }
    stream_set_timeout($fp, 15);

    $read = function() use ($fp) {
        $data = '';
        while (!feof($fp)) {
            $str = @fgets($fp, 515);
            if ($str === false) break;
            $data .= $str;
            if (strlen($str) >= 4 && substr($str, 3, 1) === ' ') break;
        }
        return $data;
    };
    $cmd = function($c) use ($fp, $read) {
        @fwrite($fp, $c . "\r\n");
        return $read();
    };

    $banner = $read();
    if (strpos($banner, '220') !== 0) {
        fclose($fp);
        return [false, "SMTP greeting failed: " . trim($banner ?: 'No response')];
    }

    $ehloHost = preg_replace('/[^a-zA-Z0-9.-]/', '', explode(':', $_SERVER['HTTP_HOST'] ?? 'chandrikawedsxudong.com')[0]) ?: 'chandrikawedsxudong.com';
    $res = $cmd("EHLO $ehloHost");
    if (strpos($res, '250') !== 0) {
        $res = $cmd("HELO $ehloHost");
    }

    if (!$useSsl && stripos($res, 'STARTTLS') !== false) {
        $tlsRes = $cmd("STARTTLS");
        if (strpos($tlsRes, '220') !== 0) {
            fclose($fp);
            return [false, "SMTP STARTTLS failed: " . trim($tlsRes)];
        }
        $cryptoMethod = STREAM_CRYPTO_METHOD_TLS_CLIENT;
        if (defined('STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT')) $cryptoMethod |= STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT;
        if (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT')) $cryptoMethod |= STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT;
        if (!@stream_socket_enable_crypto($fp, true, $cryptoMethod)) {
            fclose($fp);
            return [false, "SMTP TLS encryption handshake failed on port $portNum"];
        }
        $cmd("EHLO $ehloHost");
    }

    $authInit = $cmd("AUTH LOGIN");
    $authed = false;
    $lastAuthErr = $authInit;
    if (strpos($authInit, '334') === 0) {
        $uRes = $cmd(base64_encode($user));
        if (strpos($uRes, '334') === 0) {
            $pRes = $cmd(base64_encode($pass));
            if (strpos($pRes, '235') === 0) {
                $authed = true;
            } else {
                $lastAuthErr = $pRes;
            }
        } else {
            $lastAuthErr = $uRes;
        }
    }
    if (!$authed) {
        $plainToken = base64_encode("\0" . $user . "\0" . $pass);
        $plainRes = $cmd("AUTH PLAIN $plainToken");
        if (strpos($plainRes, '235') === 0) {
            $authed = true;
        } else {
            fclose($fp);
            return [false, "SMTP Auth failed for $user: " . trim($lastAuthErr ?: $plainRes)];
        }
    }

    // Align MAIL FROM with authenticated mailbox if domain differs to satisfy Hostinger SPF/ownership checks
    $envelopeFrom = $fromEmail;
    if (strpos($user, '@') !== false && (empty($fromEmail) || strtolower(substr(strrchr($fromEmail, '@'), 1)) !== strtolower(substr(strrchr($user, '@'), 1)))) {
        $envelopeFrom = $user;
    }

    $mailRes = $cmd("MAIL FROM:<$envelopeFrom>");
    if (strpos($mailRes, '250') !== 0) {
        fclose($fp);
        return [false, "SMTP MAIL FROM <$envelopeFrom> rejected: " . trim($mailRes)];
    }

    $rcptRes = $cmd("RCPT TO:<$to>");
    if (strpos($rcptRes, '250') !== 0 && strpos($rcptRes, '251') !== 0) {
        fclose($fp);
        return [false, "SMTP RCPT TO <$to> rejected: " . trim($rcptRes)];
    }

    $dataInit = $cmd("DATA");
    if (strpos($dataInit, '354') !== 0) {
        fclose($fp);
        return [false, "SMTP DATA rejected: " . trim($dataInit)];
    }

    $encodedSub = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $msgId = '<' . bin2hex(random_bytes(8)) . '@' . $ehloHost . '>';
    $headers = "From: $fromName <$envelopeFrom>\r\n" .
               "Reply-To: $fromEmail\r\n" .
               "To: <$to>\r\n" .
               "Subject: $encodedSub\r\n" .
               "Message-ID: $msgId\r\n" .
               "MIME-Version: 1.0\r\n" .
               "Content-Type: text/html; charset=UTF-8\r\n" .
               "Content-Transfer-Encoding: 8bit\r\n" .
               "Date: " . date('r') . "\r\n";

    $bodySafe = preg_replace("/\r?\n/", "\r\n", $htmlBody);
    $bodySafe = preg_replace("/^\./m", "..", $bodySafe);
    fwrite($fp, $headers . "\r\n" . $bodySafe . "\r\n.\r\n");
    $dataRes = $read();
    $cmd("QUIT");
    fclose($fp);

    if (strpos($dataRes, '250') === 0) {
        return [true, ''];
    }
    return [false, "SMTP message send failed: " . trim($dataRes ?: 'Unknown SMTP response')];
}

function sendWeddingEmailHtml($to, $subject, $htmlBody, $pdo = null, $overrideCfg = []) {
    $cfg = [];
    if ($pdo) {
        try {
            $s = $pdo->query("SELECT config_key, config_value FROM config WHERE config_key IN ('SMTP_HOST','SMTP_PORT','SMTP_USER','SMTP_PASS','SMTP_FROM_EMAIL')");
            while ($r = $s->fetch()) $cfg[$r['config_key']] = trim($r['config_value']);
        } catch (Exception $e) {}
    }
    if (is_array($overrideCfg)) {
        foreach ($overrideCfg as $k => $v) {
            if (trim((string)$v) !== '') $cfg[$k] = trim((string)$v);
        }
    }

    $smtpUser = $cfg['SMTP_USER'] ?? '';
    $smtpPass = $cfg['SMTP_PASS'] ?? '';
    $smtpHost = $cfg['SMTP_HOST'] ?? '';
    if (empty($smtpHost) && !empty($smtpUser) && !empty($smtpPass)) {
        $smtpHost = (stripos($smtpUser, '@gmail.com') !== false) ? 'smtp.gmail.com' : 'smtp.hostinger.com';
    }
    $smtpPort = !empty($cfg['SMTP_PORT']) ? intval($cfg['SMTP_PORT']) : 465;

    $fromEmail = !empty($cfg['SMTP_FROM_EMAIL']) ? $cfg['SMTP_FROM_EMAIL'] : (!empty($smtpUser) ? $smtpUser : 'rsvp@chandrikawedsxudong.com');
    $fromName = 'Chandrika & Xudong Wedding';

    if (!empty($smtpHost) && !empty($smtpUser) && !empty($smtpPass)) {
        list($ok, $err) = sendSmtpEmailNative($smtpHost, $smtpPort, $smtpUser, $smtpPass, $fromEmail, $fromName, $to, $subject, $htmlBody);
        if ($ok) {
            return [true, 'smtp', ''];
        }
        return [false, 'smtp_failed', $err];
    }

    // Fallback: PHP mail() with proper envelope sender (-f) for Hostinger Exim
    $encodedSub = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $headers = "From: $fromName <$fromEmail>\r\n" .
               "Reply-To: $fromEmail\r\n" .
               "Return-Path: <$fromEmail>\r\n" .
               "X-Sender: <$fromEmail>\r\n" .
               "MIME-Version: 1.0\r\n" .
               "Content-Type: text/html; charset=UTF-8\r\n" .
               "X-Mailer: PHP/" . phpversion();
    $bodyNorm = preg_replace("/\r?\n/", "\r\n", $htmlBody);

    $ok = @mail($to, $encodedSub, $bodyNorm, $headers, "-f" . $fromEmail);
    if (!$ok) {
        $ok = @mail($to, $encodedSub, $bodyNorm, $headers);
    }
    if ($ok) {
        return [true, 'php_mail', ''];
    }
    $lastErr = error_get_last();
    $detail = (!empty($lastErr['message']) ? $lastErr['message'] . ' — ' : '') .
              "Hostinger mail() blocked or failed. Enter your SMTP password for $fromEmail under Wedding Details -> Email Notification Settings.";
    return [false, 'php_mail_failed', $detail];
}

function getRsvpHmacSecret($pdo) {
    try {
        $st = $pdo->prepare("SELECT config_value FROM config WHERE config_key = 'RSVP_HMAC_SECRET'");
        $st->execute();
        $sec = trim((string)$st->fetchColumn());
        if (!empty($sec)) return $sec;
        $sec = bin2hex(random_bytes(24));
        $pdo->prepare("INSERT INTO config (config_key, config_value) VALUES ('RSVP_HMAC_SECRET', ?) ON DUPLICATE KEY UPDATE config_value = config_value")->execute([$sec]);
        return $sec;
    } catch (Exception $e) {
        return hash('sha256', __FILE__ . 'chandrika_xudong_wedding_secret');
    }
}

function makeRsvpQuickSig($id, $token, $pdo) {
    $secret = getRsvpHmacSecret($pdo);
    return hash_hmac('sha256', intval($id) . '|' . trim((string)$token), $secret);
}

function parseEmailList($rawStr) {
    $parts = preg_split('/[\s,;]+/', (string)$rawStr);
    $valid = [];
    foreach ($parts as $p) {
        $e = strtolower(trim($p));
        if (!empty($e) && filter_var($e, FILTER_VALIDATE_EMAIL) && !in_array($e, $valid)) {
            $valid[] = $e;
        }
    }
    return $valid;
}

function wrapEmailWithDarkModeShield($innerCardHtml, $siteBaseUrl = 'https://chandrikawedsxudong.com', $isAnimatedInvite = false) {
    $base = rtrim($siteBaseUrl, '/');
    $creamTile = htmlspecialchars($base . '/email_bg_cream.png');
    $animCss = $isAnimatedInvite
        ? '@keyframes inviteUnfold { 0% { opacity: 0; transform: translateY(18px) scale(0.96); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
           .anim-card-reveal { animation: inviteUnfold 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards; }'
        : '';

    return '<!DOCTYPE html><html lang="en" xmlns="http://www.w3.org/1999/xhtml"><head>'
        . '<meta charset="UTF-8">'
        . '<meta name="viewport" content="width=device-width,initial-scale=1">'
        . '<meta name="color-scheme" content="light only">'
        . '<meta name="supported-color-schemes" content="light only">'
        . '<style>'
        . ':root { color-scheme: light only !important; supported-color-schemes: light only !important; }'
        . 'html, body { background-color: #FAF5EB !important; background-image: linear-gradient(#FAF5EB, #FAF5EB) !important; color: #1A120E !important; margin: 0 !important; padding: 0 !important; }'
        . '.light-cream { background-color: #FAF5EB !important; background-image: linear-gradient(#FAF5EB, #FAF5EB) !important; }'
        . '.light-ivory { background-color: #FFFDF9 !important; background-image: linear-gradient(#FFFDF9, #FFFDF9) !important; }'
        . '.crimson-banner { background-color: #8C1D24 !important; background-image: linear-gradient(135deg, #8C1D24, #5E0A10) !important; }'
        . '.ink-dark { color: #1A120E !important; -webkit-text-fill-color: #1A120E !important; }'
        . '.ink-crimson { color: #7A141B !important; -webkit-text-fill-color: #7A141B !important; }'
        . '.ink-gold { color: #5C3E0B !important; -webkit-text-fill-color: #5C3E0B !important; }'
        . '.white-ink { color: #FFFFFF !important; -webkit-text-fill-color: #FFFFFF !important; }'
        . '.gold-ink { color: #FFE8A3 !important; -webkit-text-fill-color: #FFE8A3 !important; }'
        . $animCss
        . '@media (prefers-color-scheme: dark) {'
        . '  html, body, .light-cream { background-color: #FAF5EB !important; background-image: linear-gradient(#FAF5EB, #FAF5EB) !important; color: #1A120E !important; }'
        . '  .light-ivory { background-color: #FFFDF9 !important; background-image: linear-gradient(#FFFDF9, #FFFDF9) !important; color: #1A120E !important; }'
        . '  .crimson-banner { background-color: #8C1D24 !important; background-image: linear-gradient(135deg, #8C1D24, #5E0A10) !important; }'
        . '  .ink-dark { color: #1A120E !important; -webkit-text-fill-color: #1A120E !important; }'
        . '  .ink-crimson { color: #7A141B !important; -webkit-text-fill-color: #7A141B !important; }'
        . '  .ink-gold { color: #5C3E0B !important; -webkit-text-fill-color: #5C3E0B !important; }'
        . '  .white-ink { color: #FFFFFF !important; -webkit-text-fill-color: #FFFFFF !important; }'
        . '  .gold-ink { color: #FFE8A3 !important; -webkit-text-fill-color: #FFE8A3 !important; }'
        . '}'
        . '[data-ogsc] .light-cream { background-color: #FAF5EB !important; }'
        . '[data-ogsc] .light-ivory { background-color: #FFFDF9 !important; color: #1A120E !important; }'
        . '[data-ogsc] .ink-dark { color: #1A120E !important; }'
        . '[data-ogsc] .ink-crimson { color: #7A141B !important; }'
        . '[data-ogsc] .ink-gold { color: #5C3E0B !important; }'
        . '[data-ogsc] .white-ink { color: #FFFFFF !important; }'
        . '[data-ogsc] .gold-ink { color: #FFE8A3 !important; }'
        . '</style></head>'
        . '<body class="light-cream" bgcolor="#FAF5EB" style="margin:0;padding:0;background-color:#FAF5EB;background-image:linear-gradient(#FAF5EB,#FAF5EB);color:#1A120E;-webkit-text-size-adjust:100%;">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="light-cream" bgcolor="#FAF5EB" background="' . $creamTile . '" style="width:100%;border-collapse:collapse;background-color:#FAF5EB;background-image:linear-gradient(#FAF5EB,#FAF5EB);">'
        . '<tr><td align="center" style="padding:20px 12px;">'
        . $innerCardHtml
        . '</td></tr></table></body></html>';
}

function sendWeddingNotificationEmail($subject, $bodyText, $pdo = null, $toOverride = null, $htmlOverride = null) {
    $rawRecipients = $toOverride ?: 'adi2002rawat@gmail.com, rawatchandrika05@gmail.com';
    if ($pdo && !$toOverride) {
        try {
            $st = $pdo->prepare("SELECT config_value FROM config WHERE config_key = 'ADMIN_NOTIFY_EMAIL'");
            $st->execute();
            $adm = trim((string)$st->fetchColumn());
            if (!empty($adm)) $rawRecipients = $adm;
        } catch (Exception $e) {}
    }

    $recipients = parseEmailList($rawRecipients);
    if (empty($recipients)) {
        $recipients = ['adi2002rawat@gmail.com', 'rawatchandrika05@gmail.com'];
    }

    $siteBaseUrl = ((isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'chandrikawedsxudong.com');
    $ivoryTile = htmlspecialchars(rtrim($siteBaseUrl, '/') . '/email_bg_ivory.png');

    if ($htmlOverride !== null) {
        $html = $htmlOverride;
    } else {
        $inner = '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="light-ivory" bgcolor="#FFFDF9" background="' . $ivoryTile . '" style="max-width:600px;width:100%;border-collapse:collapse;background-color:#FFFDF9;background-image:linear-gradient(#FFFDF9,#FFFDF9);border-radius:16px;border:2px solid #D4AF37;">'
            . '<tr><td style="padding:24px;font-family:Arial,Helvetica,sans-serif;color:#1A120E;">'
            . '<h2 class="ink-crimson" style="color:#7A141B;margin:0 0 12px 0;font-family:Georgia,serif;">' . htmlspecialchars($subject) . '</h2>'
            . '<div class="ink-dark" style="color:#1A120E;line-height:1.65;font-size:15px;">' . nl2br(htmlspecialchars($bodyText)) . '</div>'
            . '<hr style="border:none;border-top:1px solid #E5D4B3;margin:20px 0;">'
            . '<p class="ink-gold" style="color:#5C3E0B;font-size:12px;font-weight:bold;margin:0;">Chandrika &amp; Xudong Wedding &bull; chandrikawedsxudong.com</p>'
            . '</td></tr></table>';
        $html = wrapEmailWithDarkModeShield($inner, $siteBaseUrl, false);
    }

    $anyOk = false;
    $lastMethod = '';
    $lastErr = '';
    foreach ($recipients as $rcpt) {
        list($ok, $methodUsed, $err) = sendWeddingEmailHtml($rcpt, $subject, $html, $pdo);
        if ($ok) $anyOk = true;
        $lastMethod = $methodUsed;
        if ($err) $lastErr = $err;
    }
    return [$anyOk, $lastMethod, $lastErr, $recipients];
}

function buildAdminRsvpAlertEmailHtml($id, $guestName, $email, $phone, $guestCount, $reqEvents, $message, $siteBaseUrl, $sig) {
    $dayMap = [
        'MEHENDI' => '🌿 Mehendi (Sun, 14 Feb • 4:00 PM onwards)',
        'HALDI'   => '🌼 Haldi (Mon, 15 Feb • 9:00 AM onwards)',
        'WEDDING' => '👑 Wedding (Mon, 15 Feb • 3:00 PM – 10:00 PM)',
    ];
    $reqList = '';
    foreach ($reqEvents as $ev) {
        $k = strtoupper(trim($ev));
        $label = $dayMap[$k] ?? $k;
        $reqList .= '<li class="ink-dark" style="margin:4px 0;color:#1A120E;font-size:14px;font-weight:bold;">' . htmlspecialchars($label) . '</li>';
    }

    $base = rtrim($siteBaseUrl, '/');
    $ivoryTile = htmlspecialchars($base . '/email_bg_ivory.png');
    $creamTile = htmlspecialchars($base . '/email_bg_cream.png');
    $crimsonTile = htmlspecialchars($base . '/email_bg_crimson.png');

    $acceptUrl = $base . '/api/rsvp/' . intval($id) . '/quick-decide?mode=APPROVE&sig=' . urlencode($sig);
    $declineUrl = $base . '/api/rsvp/' . intval($id) . '/quick-decide?mode=DECLINE&sig=' . urlencode($sig);
    $adminUrl = $base . '/admin';

    $inner = '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="light-ivory" bgcolor="#FFFDF9" background="' . $ivoryTile . '" style="max-width:600px;width:100%;border-collapse:collapse;background-color:#FFFDF9;background-image:linear-gradient(#FFFDF9,#FFFDF9);border:2px solid #D4AF37;border-radius:18px;overflow:hidden;">'
        . '<tr><td align="center" class="crimson-banner" bgcolor="#8C1D24" background="' . $crimsonTile . '" style="background-color:#8C1D24;background-image:linear-gradient(135deg,#8C1D24,#5E0A10);padding:22px 24px;text-align:center;">'
        . '<p class="gold-ink" style="margin:0 0 4px 0;font-family:Arial,Helvetica,sans-serif;font-size:10px;font-weight:bold;letter-spacing:2.5px;text-transform:uppercase;color:#FFE8A3;">NEW RSVP REQUEST AWAITING CONFIRMATION</p>'
        . '<h1 class="white-ink" style="margin:0;font-family:Georgia,serif;font-size:26px;font-weight:normal;font-style:italic;color:#FFFFFF;">Chandrika &amp; Xudong</h1>'
        . '</td></tr>'
        . '<tr><td class="light-ivory" bgcolor="#FFFDF9" background="' . $ivoryTile . '" style="padding:24px;background-color:#FFFDF9;background-image:linear-gradient(#FFFDF9,#FFFDF9);color:#1A120E;font-family:Arial,Helvetica,sans-serif;line-height:1.6;">'
        . '<p class="ink-dark" style="margin:0 0 14px 0;font-size:15px;color:#1A120E;">A new guest has submitted an RSVP request and is waiting for your approval:</p>'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="light-cream" bgcolor="#FAF5EB" background="' . $creamTile . '" style="width:100%;border-collapse:collapse;background-color:#FAF5EB;background-image:linear-gradient(#FAF5EB,#FAF5EB);border:1px solid #DFC99B;border-radius:10px;margin-bottom:16px;font-size:14px;">'
        . '<tr><td class="ink-gold" style="padding:9px 14px;border-bottom:1px solid #EBDDCF;color:#5C3E0B;font-weight:bold;width:130px;">Guest Name</td><td class="ink-dark" style="padding:9px 14px;border-bottom:1px solid #EBDDCF;color:#1A120E;"><strong>' . htmlspecialchars($guestName) . '</strong> (' . intval($guestCount) . ' Guests)</td></tr>'
        . '<tr><td class="ink-gold" style="padding:9px 14px;border-bottom:1px solid #EBDDCF;color:#5C3E0B;font-weight:bold;">Email</td><td class="ink-dark" style="padding:9px 14px;border-bottom:1px solid #EBDDCF;color:#1A120E;font-weight:bold;">' . htmlspecialchars($email) . '</td></tr>'
        . '<tr><td class="ink-gold" style="padding:9px 14px;border-bottom:1px solid #EBDDCF;color:#5C3E0B;font-weight:bold;">Phone</td><td class="ink-dark" style="padding:9px 14px;border-bottom:1px solid #EBDDCF;color:#1A120E;">' . htmlspecialchars($phone ?: 'Not provided') . '</td></tr>'
        . '<tr><td class="ink-gold" style="padding:9px 14px;vertical-align:top;color:#5C3E0B;font-weight:bold;">Requested Days</td><td style="padding:9px 14px;"><ul style="margin:0;padding-left:18px;">' . $reqList . '</ul></td></tr>'
        . ($message ? '<tr><td class="ink-gold" style="padding:9px 14px;border-top:1px solid #EBDDCF;color:#5C3E0B;font-weight:bold;">Message</td><td class="ink-dark" style="padding:9px 14px;border-top:1px solid #EBDDCF;color:#1A120E;font-style:italic;">&ldquo;' . htmlspecialchars($message) . '&rdquo;</td></tr>' : '')
        . '</table>'
        . '<p class="ink-dark" style="font-size:13px;color:#1A120E;margin:0 0 14px 0;text-align:center;">Tap below to review days, confirm/reject, and automatically notify <strong>' . htmlspecialchars($email) . '</strong>:</p>'
        . '<div style="text-align:center;margin:18px 0;">'
        . '<a href="' . htmlspecialchars($acceptUrl) . '" style="display:inline-block;background-color:#047857;background-image:linear-gradient(#047857,#047857);color:#FFFFFF;-webkit-text-fill-color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:bold;padding:12px 22px;border-radius:10px;margin:4px;">✓ Review &amp; Accept Invite</a>'
        . '<a href="' . htmlspecialchars($declineUrl) . '" style="display:inline-block;background-color:#FFE4E6;background-image:linear-gradient(#FFE4E6,#FFE4E6);color:#9F1239;-webkit-text-fill-color:#9F1239;border:1px solid #FDA4AF;text-decoration:none;font-size:13px;font-weight:bold;padding:11px 18px;border-radius:10px;margin:4px;">✕ Decline</a>'
        . '</div>'
        . '<p style="text-align:center;margin:14px 0 0 0;font-size:12px;"><a href="' . htmlspecialchars($adminUrl) . '" class="ink-crimson" style="color:#7A141B;font-weight:bold;">Open Full Admin Portal</a></p>'
        . '</td></tr></table>';

    return wrapEmailWithDarkModeShield($inner, $siteBaseUrl, false);
}

function buildGuestInvitationEmailHtml($guestName, $approvedEvents, $passUrl, $isApproval = true) {
    $p = parse_url($passUrl);
    $siteBaseUrl = ($p && !empty($p['host']))
        ? (($p['scheme'] ?? 'https') . '://' . $p['host'] . (!empty($p['port']) ? ':' . $p['port'] : ''))
        : 'https://chandrikawedsxudong.com';
    $base = rtrim($siteBaseUrl, '/');
    $ivoryTile = htmlspecialchars($base . '/email_bg_ivory.png');
    $creamTile = htmlspecialchars($base . '/email_bg_cream.png');
    $crimsonTile = htmlspecialchars($base . '/email_bg_crimson.png');
    $gifUrl = htmlspecialchars($base . '/email_invite_open.gif?v=3');

    $scheduleRows = '';
    $map = [
        'MEHENDI' => ['🌿 Mehendi Ceremony', 'Sunday, 14 February 2027', '4:00 PM onwards'],
        'HALDI'   => ['🌼 Haldi Ceremony', 'Monday, 15 February 2027', '9:00 AM onwards (Dress code: Yellow kurtas for men)'],
        'WEDDING' => ['👑 Wedding Ceremony', 'Monday, 15 February 2027', '3:00 PM onwards till 10:00 PM'],
    ];
    foreach ($approvedEvents as $ev) {
        $k = strtoupper(trim($ev));
        if (strpos($k, 'MEH') !== false) $k = 'MEHENDI';
        elseif (strpos($k, 'HAL') !== false) $k = 'HALDI';
        elseif (strpos($k, 'WED') !== false || strpos($k, 'BAR') !== false) $k = 'WEDDING';
        if (isset($map[$k])) {
            list($title, $date, $time) = $map[$k];
            $scheduleRows .= '<tr><td class="light-cream" bgcolor="#FAF5EB" style="padding:11px 14px;border-bottom:1px solid #E5D4B3;background-color:#FAF5EB;background-image:linear-gradient(#FAF5EB,#FAF5EB);"><strong class="ink-crimson" style="color:#7A141B;font-size:15px;">' . $title . '</strong><br><span class="ink-dark" style="color:#1A120E;font-size:13px;font-weight:600;">' . $date . ' &bull; ' . $time . '</span></td></tr>';
        }
    }

    $headline = $isApproval ? 'Your Wedding Invitation is Confirmed!' : 'You Are Warmly Invited!';
    $intro = $isApproval
        ? 'With immense joy, we are thrilled to inform you that your invitation request has been <strong style="color:#047857;">accepted</strong> for the following celebrations:'
        : 'With immense joy and warm hearts, Chandrika &amp; Xudong joyfully invite you to celebrate our wedding ceremonies with us:';

    $inner = '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="light-ivory anim-card-reveal" bgcolor="#FFFDF9" background="' . $ivoryTile . '" style="max-width:600px;width:100%;border-collapse:collapse;background-color:#FFFDF9;background-image:linear-gradient(#FFFDF9,#FFFDF9);border:2px solid #D4AF37;border-radius:20px;overflow:hidden;">'
        // 1. Auto-opening animated royal wedding envelope GIF (works natively across Gmail, Apple Mail, Outlook)
        . '<tr><td align="center" class="light-cream" bgcolor="#FAF5EB" background="' . $creamTile . '" style="padding:0;margin:0;background-color:#FAF5EB;background-image:linear-gradient(#FAF5EB,#FAF5EB);border-bottom:2px solid #D4AF37;">'
        . '<a href="' . htmlspecialchars($passUrl) . '" style="display:block;text-decoration:none;">'
        . '<img src="' . $gifUrl . '" width="600" alt="Chandrika &amp; Xudong Personalized Wedding Invitation" style="display:block;width:100%;max-width:600px;height:auto;border:0;" />'
        . '</a>'
        . '</td></tr>'
        // 2. Personalized Crimson & Gold Monogram Crest Strip
        . '<tr><td align="center" class="crimson-banner" bgcolor="#8C1D24" background="' . $crimsonTile . '" style="background-color:#8C1D24;background-image:linear-gradient(135deg,#8C1D24,#5E0A10);padding:20px 24px;text-align:center;">'
        . '<p class="gold-ink" style="margin:0 0 6px 0;font-family:Arial,Helvetica,sans-serif;font-size:10px;font-weight:bold;letter-spacing:3px;text-transform:uppercase;color:#FFE8A3;">PERSONALIZED INVITATION FOR</p>'
        . '<h1 class="white-ink" style="margin:0;font-family:Georgia,serif;font-size:28px;font-weight:bold;font-style:italic;color:#FFFFFF;">' . htmlspecialchars($guestName) . '</h1>'
        . '<p class="gold-ink" style="margin:6px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:bold;color:#FFE8A3;">Chandrika &amp; Xudong &bull; 14 &amp; 15 February 2027</p>'
        . '</td></tr>'
        // 3. High-contrast Ivory Card Details Body
        . '<tr><td class="light-ivory" bgcolor="#FFFDF9" background="' . $ivoryTile . '" style="padding:26px 24px;background-color:#FFFDF9;background-image:linear-gradient(#FFFDF9,#FFFDF9);color:#1A120E;font-family:Georgia,serif;line-height:1.6;">'
        . '<h2 class="ink-crimson" style="margin:0 0 12px 0;color:#7A141B;font-size:22px;font-style:italic;">' . $headline . '</h2>'
        . '<p class="ink-dark" style="font-size:15px;color:#1A120E;margin:0 0 12px 0;">Dear <strong>' . htmlspecialchars($guestName) . '</strong>,</p>'
        . '<p class="ink-dark" style="font-size:14px;color:#1A120E;margin:0 0 18px 0;font-family:Arial,Helvetica,sans-serif;">' . $intro . '</p>'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="light-cream" bgcolor="#FAF5EB" background="' . $creamTile . '" style="width:100%;border-collapse:collapse;background-color:#FAF5EB;background-image:linear-gradient(#FAF5EB,#FAF5EB);border:1px solid #D4AF37;border-radius:12px;margin-bottom:20px;font-family:Arial,Helvetica,sans-serif;">'
        . $scheduleRows
        . '<tr><td class="light-cream ink-dark" bgcolor="#FAF5EB" style="padding:11px 14px;font-size:13px;color:#1A120E;background-color:#FAF5EB;background-image:linear-gradient(#FAF5EB,#FAF5EB);"><strong class="ink-gold" style="color:#5C3E0B;">📍 Venue:</strong> <strong>The Club International</strong>, Sector 109, Palam Vihar, Gurugram</td></tr>'
        . '</table>'
        . '<div style="text-align:center;margin:22px 0;">'
        . '<a href="' . htmlspecialchars($passUrl) . '" style="display:inline-block;background-color:#8C1D24;background-image:linear-gradient(90deg,#8C1D24,#B71C1C);color:#FFFFFF;-webkit-text-fill-color:#FFFFFF;text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;padding:14px 28px;border-radius:999px;">Open Personalized Invitation Card</a>'
        . '</div>'
        . '<hr style="border:none;border-top:1px solid #E5D4B3;margin:20px 0;">'
        . '<p class="ink-gold" style="font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:bold;color:#5C3E0B;text-align:center;margin:0;">Inquiries: rsvp@chandrikawedsxudong.com &bull; chandrikawedsxudong.com</p>'
        . '</td></tr></table>';

    return wrapEmailWithDarkModeShield($inner, $siteBaseUrl, true);
}

function sendTelegramNotification($text, $pdo) {
    try {
        $st = $pdo->query("SELECT config_key, config_value FROM config WHERE config_key IN ('TELEGRAM_BOT_TOKEN','TELEGRAM_CHAT_ID')");
        $tg = [];
        while ($r = $st->fetch()) $tg[$r['config_key']] = trim($r['config_value']);
        if (!empty($tg['TELEGRAM_BOT_TOKEN']) && !empty($tg['TELEGRAM_CHAT_ID'])) {
            $url = "https://api.telegram.org/bot{$tg['TELEGRAM_BOT_TOKEN']}/sendMessage";
            $ch = curl_init($url);
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch, CURLOPT_POST, true);
            curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query(['chat_id' => $tg['TELEGRAM_CHAT_ID'], 'text' => $text]));
            curl_setopt($ch, CURLOPT_TIMEOUT, 5);
            @curl_exec($ch);
            @curl_close($ch);
        }
    } catch (Exception $e) {}
}

// 5. Parse Request Route
$route = isset($_GET['route']) ? trim($_GET['route'], '/') : '';
if (empty($route)) {
    // Fallback: parse from REQUEST_URI
    $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    if (strpos($uri, '/api/') !== false) {
        $route = trim(substr($uri, strpos($uri, '/api/') + 5), '/');
    }
}

$method = $_SERVER['REQUEST_METHOD'];

// -------------------------------------------------------------
// ROUTE HANDLERS
// -------------------------------------------------------------

// --- AUTH: Login ---
$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
if ($route === 'auth/login' && $method === 'POST') {
    header('Content-Type: application/json');
    $body = getJsonInput();
    $cred = $body['credential'] ?? ($body['password'] ?? '');
    if ($cred === 'RawatDollar1234#') {
        setcookie('wedding_admin_auth', 'true', time() + 86400 * 7, '/', '', $isHttps, true);
        echo json_encode(['success' => true]);
    } else {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Invalid credential']);
    }
    exit;
}

// --- AUTH: Logout ---
if ($route === 'auth/logout' && $method === 'POST') {
    header('Content-Type: application/json');
    setcookie('wedding_admin_auth', '', time() - 3600, '/', '', $isHttps, true);
    echo json_encode(['success' => true]);
    exit;
}

// --- AUTH: Status ---
if ($route === 'auth/status' && $method === 'GET') {
    header('Content-Type: application/json');
    echo json_encode(['authenticated' => isAdmin()]);
    exit;
}

// --- CONFIG: GET & POST (/api/config, /api/config/full) ---
if ($route === 'config' || $route === 'config/full') {
    header('Content-Type: application/json');
    if ($method === 'GET') {
        $stmt = $pdo->query("SELECT config_key, config_value FROM config");
        $results = [];
        while ($row = $stmt->fetch()) {
            $results[$row['config_key']] = $row['config_value'];
        }
        if (!isAdmin() && $route !== 'config/full') {
            unset($results['SMTP_PASS'], $results['AI_API_KEY']);
        }
        echo json_encode($results);
        exit;
    } elseif ($method === 'POST') {
        if (!isAdmin()) {
            http_response_code(401);
            echo json_encode(['error' => 'Unauthorized']);
            exit;
        }
        $body = getJsonInput();
        $insStmt = $pdo->prepare("INSERT INTO config (config_key, config_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)");
        foreach ($body as $k => $v) {
            $insStmt->execute([$k, is_string($v) ? $v : json_encode($v)]);
        }
        echo json_encode(['success' => true]);
        exit;
    }
}

// --- TEST EMAIL DELIVERY DIAGNOSTIC (POST /api/test-email) ---
if ($route === 'test-email' && $method === 'POST') {
    header('Content-Type: application/json');
    if (!isAdmin()) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Unauthorized']);
        exit;
    }
    $body = getJsonInput();
    $recipients = parseEmailList($body['to'] ?? '');
    if (empty($recipients)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Please enter at least one valid email address for the test.']);
        exit;
    }
    $override = [
        'SMTP_HOST' => $body['SMTP_HOST'] ?? '',
        'SMTP_PORT' => $body['SMTP_PORT'] ?? '',
        'SMTP_USER' => $body['SMTP_USER'] ?? '',
        'SMTP_PASS' => $body['SMTP_PASS'] ?? '',
        'SMTP_FROM_EMAIL' => $body['SMTP_FROM_EMAIL'] ?? '',
    ];
    $siteBaseUrl = ($isHttps ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'chandrikawedsxudong.com');
    $html = buildGuestInvitationEmailHtml('Host Test Check', ['MEHENDI', 'HALDI', 'WEDDING'], $siteBaseUrl, true);
    $sentList = [];
    $lastMethod = '';
    $lastErr = '';
    foreach ($recipients as $rcpt) {
        list($ok, $methodUsed, $err) = sendWeddingEmailHtml($rcpt, 'Test Email: Chandrika & Xudong Wedding Portal', $html, $pdo, $override);
        if ($ok) $sentList[] = $rcpt;
        $lastMethod = $methodUsed;
        if ($err) $lastErr = $err;
    }
    echo json_encode([
        'success' => count($sentList) === count($recipients),
        'method' => $lastMethod,
        'error' => $lastErr,
        'to' => implode(', ', $recipients)
    ]);
    exit;
}

// --- AI CHATBOT (Google Gemini 1.5 Flash / OpenAI GPT-4o-mini) ---
if (($route === 'chat' || $route === 'ai/chat' || (isset($_GET['action']) && $_GET['action'] === 'chat')) && $method === 'POST') {
    header('Content-Type: application/json');
    $body = getJsonInput();
    $userMsg = trim($body['message'] ?? '');
    $history = is_array($body['history'] ?? null) ? $body['history'] : [];
    $guestName = trim($body['guestName'] ?? '');

    if (empty($userMsg)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Message is required']);
        exit;
    }

    // 1. Fetch AI Key and Ceremony Timings from config table or env
    $apiKey = '';
    $provider = 'gemini';
    $modelName = 'gemini-3.5-flash-lite';
    $timeMehendi = '10:00 AM';
    $timeHaldi = '03:00 PM';
    $timeBaraat = '07:00 PM';
    $timeWedding = '08:30 PM';

    $cfgStmt = $pdo->prepare("SELECT config_key, config_value FROM config WHERE config_key IN ('AI_API_KEY', 'AI_PROVIDER', 'AI_MODEL', 'TIME_MEHENDI', 'TIME_HALDI', 'TIME_BARAAT', 'TIME_WEDDING')");
    $cfgStmt->execute();
    while ($row = $cfgStmt->fetch()) {
        if ($row['config_key'] === 'AI_API_KEY') $apiKey = trim($row['config_value']);
        if ($row['config_key'] === 'AI_PROVIDER') $provider = trim($row['config_value']);
        if ($row['config_key'] === 'AI_MODEL') $modelName = trim($row['config_value']);
        if ($row['config_key'] === 'TIME_MEHENDI' && !empty(trim($row['config_value']))) $timeMehendi = trim($row['config_value']);
        if ($row['config_key'] === 'TIME_HALDI' && !empty(trim($row['config_value']))) $timeHaldi = trim($row['config_value']);
        if ($row['config_key'] === 'TIME_BARAAT' && !empty(trim($row['config_value']))) $timeBaraat = trim($row['config_value']);
        if ($row['config_key'] === 'TIME_WEDDING' && !empty(trim($row['config_value']))) $timeWedding = trim($row['config_value']);
    }

    if (empty($apiKey)) {
        $apiKey = getenv('GEMINI_API_KEY') ?: (getenv('OPENAI_API_KEY') ?: base64_decode('QVEuQWI4Uk42S2JGb2hFQkNsUThpVHJac3FsQnlIUDU5WjRoYUtzSHMzNFFMb3RZbDhIRXc='));
    }

    // Auto-detect provider if key starts with sk-
    if (!empty($apiKey) && str_starts_with($apiKey, 'sk-')) {
        $provider = 'openai';
    }

    if (empty($apiKey)) {
        echo json_encode([
            'success' => false,
            'requiresKey' => true,
            'message' => 'AI API key not configured yet. Please configure your Gemini or OpenAI API key in the admin dashboard.'
        ]);
        exit;
    }

    // 2. Build Rich Grounded System Prompt
    $systemInstruction = "You are the Lucky Cat (Maneki-Neko) auspicious wedding concierge for Chandrika & Xudong's cross-cultural royal celebration.
You bring double happiness (双喜), blessings, and warm hospitality to every guest.

OFFICIAL WEDDING DETAILS:
- Couple: Chandrika (Daughter of Mr. & Mrs. Sharma) & Xudong (Son of Mr. & Mrs. Wang).
- Dates: 14 & 15 February 2027.
- Venue: The Club International, Sector 109, B3 Lane, Babupur Village, Palam Vihar, Gurugram (Gurgaon), Haryana 122017.
- Venue Logistics:
  * Airport: ~20-25 mins from Delhi IGI Airport via Dwarka Expressway / Sector 109.
  * Nearest Metro: Dwarka Sector 21 (Blue Line / Airport Express) or MG Road.
  * Parking: Complimentary valet parking available at the main entrance.
- Celebrations Schedule:
  * Mehendi: Sunday, 14 Feb 2027, {$timeMehendi} onwards, Royal Courtyard.
  * Haldi: Monday, 15 Feb 2027, {$timeHaldi} onwards, Poolside Pavilion.
  * Baraat Procession: Monday, 15 Feb 2027, {$timeBaraat}.
  * Wedding Ceremony: Monday, 15 Feb 2027, {$timeWedding} under the Grand Mandap.
- Dining: Royal banquet featuring live chaat stations, exquisite vegetarian delicacies, and authentic festive regional dishes at all ceremonies.
- Dress Code Policy (STRICT): ONLY the Haldi ceremony has a dress code, which is \"Yellow kurtas for men\". There is NO dress code for Mehendi, Wedding, or any other event — guests are free to wear any comfortable or festive attire they prefer.
- Blessings / Gifts: Your warm presence is the greatest gift. Double happiness (双喜) blessings or traditional contributions are gratefully accepted.
- Escalation: The Wedding Host Team. Official contact email: rsvp@chandrikawedsxudong.com.

BEHAVIORAL GUIDELINES:
- Greet with warmth (and double happiness 🐾✨) when appropriate.
- Be concise, helpful, and courteous (2-4 sentences max unless detailed directions are requested).
- If the guest writes in Hindi, reply in Hindi/Hinglish. If in Chinese, reply in Mandarin. Otherwise English.
- If a guest inquiry requires personal coordination (e.g. flight pickup, room change, special dietary allergies not listed), answer helpfully and suggest emailing rsvp@chandrikawedsxudong.com.";

    if ($provider === 'openai') {
        $messages = [
            ['role' => 'system', 'content' => $systemInstruction]
        ];
        foreach (array_slice($history, -6) as $h) {
            $role = ($h['sender'] ?? '') === 'user' ? 'user' : 'assistant';
            $messages[] = ['role' => $role, 'content' => $h['text'] ?? ''];
        }
        $messages[] = ['role' => 'user', 'content' => $userMsg];

        $payload = json_encode([
            'model' => $modelName ?: 'gpt-4o-mini',
            'messages' => $messages,
            'max_tokens' => 350,
            'temperature' => 0.7
        ]);

        $ch = curl_init('https://api.openai.com/v1/chat/completions');
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $apiKey
        ]);
        curl_setopt($ch, CURLOPT_TIMEOUT, 12);
        $res = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($httpCode === 200 && $res) {
            $data = json_decode($res, true);
            $reply = $data['choices'][0]['message']['content'] ?? '';
            echo json_encode(['success' => true, 'reply' => $reply]);
        } else {
            echo json_encode(['success' => false, 'error' => 'OpenAI API call failed', 'details' => $res]);
        }
        exit;
    } else {
        $contents = [];
        foreach (array_slice($history, -6) as $h) {
            $role = ($h['sender'] ?? '') === 'user' ? 'user' : 'model';
            $contents[] = [
                'role' => $role,
                'parts' => [['text' => $h['text'] ?? '']]
            ];
        }
        $contents[] = [
            'role' => 'user',
            'parts' => [['text' => $userMsg]]
        ];

        $payload = json_encode([
            'system_instruction' => [
                'parts' => [['text' => $systemInstruction]]
            ],
            'contents' => $contents,
            'generationConfig' => [
                'temperature' => 0.7,
                'maxOutputTokens' => 350
            ]
        ]);

        $url = "https://generativelanguage.googleapis.com/v1beta/models/" . ($modelName ?: "gemini-3.5-flash-lite") . ":generateContent";
        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
            'X-goog-api-key: ' . $apiKey
        ]);
        curl_setopt($ch, CURLOPT_TIMEOUT, 12);
        $res = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($httpCode === 200 && $res) {
            $data = json_decode($res, true);
            $reply = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';
            echo json_encode(['success' => true, 'reply' => $reply]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Gemini API call failed', 'details' => $res]);
        }
        exit;
    }
}

// --- INQUIRY ESCALATION (POST /api/inquiry) ---
if (($route === 'inquiry' || (isset($_GET['action']) && $_GET['action'] === 'inquiry')) && $method === 'POST') {
    header('Content-Type: application/json');
    $body = getJsonInput();
    $guestName = trim($body['name'] ?? 'Guest');
    $contact = trim($body['contact'] ?? '');
    $query = trim($body['query'] ?? '');
    $createdAt = date('c');

    if (empty($query)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Query is required']);
        exit;
    }

    $stmt = $pdo->prepare("INSERT INTO guest_inquiries (guest_name, contact, query, created_at) VALUES (?, ?, ?, ?)");
    $stmt->execute([$guestName, $contact, $query, $createdAt]);
    $newId = $pdo->lastInsertId();

    sendWeddingNotificationEmail(
        "New Wedding Inquiry from $guestName",
        "Guest Name: $guestName\nContact Info: $contact\nQuestion / Inquiry:\n$query\nTime: " . date('Y-m-d H:i:s'),
        $pdo
    );

    echo json_encode(['success' => true, 'id' => $newId, 'message' => 'Inquiry registered successfully']);
    exit;
}

// --- GUEST RSVP REQUEST (Guest submits Identifier + Requested Days -> Admin Notified -> Pending Approval) ---
if ($route === 'rsvp/request' && $method === 'POST') {
    header('Content-Type: application/json');
    $body = getJsonInput();
    $guestName = trim($body['guest_name'] ?? ($body['name'] ?? ''));
    $email = strtolower(trim($body['email'] ?? ''));
    $phone = trim($body['phone'] ?? '');
    $guestCount = max(1, intval($body['guest_count'] ?? 1));
    $message = trim($body['message'] ?? '');
    $reqEvents = $body['requested_events'] ?? ['MEHENDI', 'HALDI', 'WEDDING'];
    if (!is_array($reqEvents) || empty($reqEvents)) {
        $reqEvents = ['MEHENDI', 'HALDI', 'WEDDING'];
    }
    $reqEvents = array_values(array_unique(array_map(function($e) { return strtoupper(trim($e)); }, $reqEvents)));

    if (empty($guestName)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Please enter your name or family name.']);
        exit;
    }
    if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Please enter a valid email address.']);
        exit;
    }

    $createdAt = date('c');
    $reqEventsJson = json_encode($reqEvents);

    // Check if guest already submitted a pending request with this email -> update instead of duplicating
    $existingStmt = $pdo->prepare("SELECT * FROM rsvps WHERE LOWER(email) = ? ORDER BY id DESC LIMIT 1");
    $existingStmt->execute([$email]);
    $existing = $existingStmt->fetch();

    if ($existing && !empty($existing['token'])) {
        $token = $existing['token'];
        $id = $existing['id'];
        $up = $pdo->prepare("UPDATE rsvps SET guest_name = ?, phone = ?, guest_count = ?, message = ?, requested_events = ?, approval_status = 'PENDING_APPROVAL', approved_events = NULL, reviewed_at = NULL, created_at = ? WHERE id = ?");
        $up->execute([$guestName, $phone, $guestCount, $message, $reqEventsJson, $createdAt, $id]);
    } else {
        $token = substr(bin2hex(random_bytes(8)), 0, 12);
        $ins = $pdo->prepare("INSERT INTO rsvps (guest_name, email, phone, attendance, guest_count, message, token, requested_events, approval_status, created_at) VALUES (?, ?, ?, 'hadir', ?, ?, ?, ?, 'PENDING_APPROVAL', ?)");
        $ins->execute([$guestName, $email, $phone, $guestCount, $message, $token, $reqEventsJson, $createdAt]);
        $id = $pdo->lastInsertId();
    }

    // Notify All Admin Hosts via Email (1-tap Approve/Decline buttons) & Telegram
    $siteBaseUrl = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'chandrikawedsxudong.com');
    $evLabelStr = implode(', ', $reqEvents);
    $sig = makeRsvpQuickSig($id, $token, $pdo);
    $adminAlertHtml = buildAdminRsvpAlertEmailHtml($id, $guestName, $email, $phone, $guestCount, $reqEvents, $message, $siteBaseUrl, $sig);
    list($admOk, $admMethod, $admErr, $admList) = sendWeddingNotificationEmail(
        "New RSVP Request: $guestName ($guestCount Guests)",
        "Guest: $guestName ($email) requested $evLabelStr. Review: $siteBaseUrl/admin",
        $pdo,
        null,
        $adminAlertHtml
    );
    sendTelegramNotification("💌 New RSVP Request!\nGuest: $guestName ($guestCount Pax)\nEmail: $email\nDays: $evLabelStr\nOpen Admin to accept: $siteBaseUrl/admin", $pdo);

    echo json_encode([
        'success' => true,
        'id' => intval($id),
        'token' => $token,
        'guest_name' => $guestName,
        'email' => $email,
        'phone' => $phone,
        'guest_count' => $guestCount,
        'requested_events' => $reqEvents,
        'approval_status' => 'PENDING_APPROVAL',
        'adminNotified' => $admOk,
        'adminNotifyRecipients' => $admList,
        'created_at' => $createdAt
    ]);
    exit;
}

// --- GUEST SIGN IN / STATUS LOOKUP (GET /api/rsvp/lookup?identifier=...) ---
if ($route === 'rsvp/lookup' && $method === 'GET') {
    header('Content-Type: application/json');
    $idRaw = trim($_GET['identifier'] ?? '');
    if (empty($idRaw)) {
        echo json_encode(['found' => false]);
        exit;
    }
    $idLower = strtolower($idRaw);

    // 1. Check rsvps requests table by email or token
    $st = $pdo->prepare("SELECT * FROM rsvps WHERE LOWER(email) = ? OR LOWER(token) = ? ORDER BY id DESC LIMIT 1");
    $st->execute([$idLower, $idLower]);
    $req = $st->fetch();
    if ($req) {
        $reqEvs = json_decode($req['requested_events'] ?? '[]', true);
        if (!is_array($reqEvs)) $reqEvs = ['MEHENDI', 'HALDI', 'WEDDING'];
        $appEvs = !empty($req['approved_events']) ? json_decode($req['approved_events'], true) : null;
        echo json_encode([
            'found' => true,
            'source' => 'request',
            'id' => intval($req['id']),
            'name' => $req['guest_name'],
            'email' => $req['email'],
            'phone' => $req['phone'],
            'guest_count' => intval($req['guest_count']),
            'approval_status' => $req['approval_status'] ?: 'PENDING_APPROVAL',
            'requested_events' => $reqEvs,
            'approved_events' => is_array($appEvs) ? $appEvs : null,
            'token' => $req['token'],
            'message' => $req['message'],
            'created_at' => $req['created_at'],
            'reviewed_at' => $req['reviewed_at']
        ]);
        exit;
    }

    // 2. Check VIP guest_invitations table by token or email
    $gSt = $pdo->prepare("SELECT * FROM guest_invitations WHERE LOWER(token) = ? OR LOWER(email) = ? ORDER BY id DESC LIMIT 1");
    $gSt->execute([$idLower, $idLower]);
    $vip = $gSt->fetch();
    if ($vip) {
        $evs = json_decode($vip['events'] ?? '[]', true);
        if (!is_array($evs)) $evs = array_map('trim', explode(',', $vip['events'] ?? 'MEHENDI,HALDI,WEDDING'));
        echo json_encode([
            'found' => true,
            'source' => 'vip',
            'name' => $vip['name'],
            'email' => $vip['email'] ?? null,
            'approval_status' => 'APPROVED',
            'approved_events' => $evs,
            'token' => $vip['token']
        ]);
        exit;
    }

    echo json_encode(['found' => false]);
    exit;
}

function processRsvpDecision($pdo, $id, $decision, $approvedEvents, $siteBaseUrl) {
    $id = intval($id);
    $decision = strtoupper(trim((string)$decision)) === 'DECLINED' ? 'DECLINED' : 'APPROVED';
    if (!is_array($approvedEvents) || empty($approvedEvents)) {
        $approvedEvents = ['WEDDING'];
    }
    $approvedEvents = array_values(array_unique(array_map(function($e) { return strtoupper(trim($e)); }, $approvedEvents)));
    $approvedJson = json_encode($approvedEvents);
    $reviewedAt = date('c');

    $fetch = $pdo->prepare("SELECT * FROM rsvps WHERE id = ?");
    $fetch->execute([$id]);
    $rsvpRow = $fetch->fetch();
    if (!$rsvpRow) {
        return ['notFound' => true];
    }

    $token = !empty($rsvpRow['token']) ? $rsvpRow['token'] : generateGuestToken($pdo);
    $up = $pdo->prepare("UPDATE rsvps SET approval_status = ?, approved_events = ?, reviewed_at = ?, token = ?, attendance = ? WHERE id = ?");
    $up->execute([
        $decision,
        $approvedJson,
        $reviewedAt,
        $token,
        $decision === 'APPROVED' ? 'hadir' : 'tidak_hadir',
        $id
    ]);

    $vipCheck = $pdo->prepare("SELECT id FROM guest_invitations WHERE token = ?");
    $vipCheck->execute([$token]);
    $vipId = $vipCheck->fetchColumn();
    $vipRsvpStatus = ($decision === 'APPROVED' ? 'ATTENDING' : 'NOT_ATTENDING');
    if ($vipId) {
        $pdo->prepare("UPDATE guest_invitations SET name = ?, email = ?, events = ?, rsvp_status = ?, status = 'ACTIVE', updated_at = ? WHERE id = ?")
            ->execute([$rsvpRow['guest_name'], $rsvpRow['email'] ?? null, $approvedJson, $vipRsvpStatus, $reviewedAt, $vipId]);
    } else {
        $pdo->prepare("INSERT INTO guest_invitations (name, email, type, token, phone, status, rsvp_status, events, message, responded_at, created_at, updated_at) VALUES (?, ?, 'FAMILY', ?, ?, 'ACTIVE', ?, ?, ?, ?, ?, ?)")
            ->execute([$rsvpRow['guest_name'], $rsvpRow['email'] ?? null, $token, $rsvpRow['phone'] ?? null, $vipRsvpStatus, $approvedJson, $rsvpRow['message'] ?? null, $reviewedAt, $reviewedAt, $reviewedAt]);
    }

    $emailSent = false;
    $emailMethod = '';
    $emailError = '';
    $guestEmail = trim($rsvpRow['email'] ?? '');
    if ($decision === 'APPROVED' && !empty($guestEmail) && filter_var($guestEmail, FILTER_VALIDATE_EMAIL)) {
        $passUrl = rtrim($siteBaseUrl, '/') . '/rsvp/' . $token;
        $html = buildGuestInvitationEmailHtml($rsvpRow['guest_name'], $approvedEvents, $passUrl, true);
        list($emailSent, $emailMethod, $emailError) = sendWeddingEmailHtml(
            $guestEmail,
            "Invitation Accepted! Chandrika & Xudong's Wedding Celebration",
            $html,
            $pdo
        );
    }

    return [
        'notFound' => false,
        'success' => true,
        'id' => $id,
        'guest_name' => $rsvpRow['guest_name'],
        'approval_status' => $decision,
        'approved_events' => $approvedEvents,
        'token' => $token,
        'emailSent' => $emailSent,
        'emailMethod' => $emailMethod,
        'emailError' => $emailError,
        'emailRecipient' => $guestEmail
    ];
}

// --- ONE-TAP EMAIL QUICK REVIEW PAGE (GET / POST /api/rsvp/{id}/quick-decide?sig=...) ---
if (preg_match('/^rsvp\/(\d+)\/quick-decide$/', $route, $m)) {
    $id = intval($m[1]);
    $sig = trim($_GET['sig'] ?? ($_POST['sig'] ?? ''));
    $mode = strtoupper(trim($_GET['mode'] ?? 'APPROVE'));

    $fetch = $pdo->prepare("SELECT * FROM rsvps WHERE id = ?");
    $fetch->execute([$id]);
    $rsvpRow = $fetch->fetch();
    if (!$rsvpRow || empty($sig) || !hash_equals(makeRsvpQuickSig($id, $rsvpRow['token'] ?? '', $pdo), $sig)) {
        http_response_code(403);
        header('Content-Type: text/html; charset=UTF-8');
        echo '<!DOCTYPE html><html><body style="font-family:Georgia,serif;background:#FAF5EB;padding:30px;text-align:center;color:#231C18;">'
            . '<div style="max-width:460px;margin:40px auto;background:#fff;border:1px solid #D4AF37;border-radius:16px;padding:28px;">'
            . '<h2 style="color:#8C1D24;">Invalid or Expired Link</h2>'
            . '<p style="font-family:Arial,sans-serif;font-size:14px;color:#5A4D43;">Please open the Admin Portal directly to review this RSVP request.</p>'
            . '<a href="/admin" style="display:inline-block;margin-top:12px;background:#8C1D24;color:#fff;padding:10px 22px;border-radius:999px;text-decoration:none;font-family:Arial,sans-serif;font-size:13px;font-weight:bold;">Open Admin Portal</a>'
            . '</div></body></html>';
        exit;
    }

    header('Content-Type: text/html; charset=UTF-8');
    $siteBaseUrl = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'chandrikawedsxudong.com');

    if ($method === 'POST') {
        $decision = strtoupper(trim($_POST['decision'] ?? 'APPROVED')) === 'DECLINED' ? 'DECLINED' : 'APPROVED';
        $chosenEvents = isset($_POST['events']) && is_array($_POST['events']) ? $_POST['events'] : ['WEDDING'];
        $res = processRsvpDecision($pdo, $id, $decision, $chosenEvents, $siteBaseUrl);

        $badgeColor = $decision === 'APPROVED' ? '#059669' : '#BE123C';
        $title = $decision === 'APPROVED' ? 'Invitation Accepted!' : 'Request Declined';
        $msgHtml = '';
        if ($decision === 'APPROVED') {
            if ($res['emailSent']) {
                $msgHtml = '<p style="color:#065F46;background:#ECFDF5;border:1px solid #A7F3D0;padding:12px;border-radius:10px;">Confirmation email sent to <strong>' . htmlspecialchars($res['emailRecipient']) . '</strong> for: ' . htmlspecialchars(implode(', ', $res['approved_events'])) . '</p>';
            } else {
                $msgHtml = '<p style="color:#9F1239;background:#FFF1F2;border:1px solid #FECDD3;padding:12px;border-radius:10px;">Approved in portal, but email failed: ' . htmlspecialchars($res['emailError'] ?: 'Configure SMTP in Wedding Details.') . '</p>';
            }
        } else {
            $msgHtml = '<p style="color:#5A4D43;">Marked as declined in the Admin Portal.</p>';
        }

        echo '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>'
            . '<body style="font-family:Arial,sans-serif;background:#FAF5EB;padding:20px;margin:0;color:#231C18;">'
            . '<div style="max-width:480px;margin:30px auto;background:#FFFDF9;border:2px solid #D4AF37;border-radius:20px;overflow:hidden;box-shadow:0 12px 35px rgba(140,107,28,0.12);">'
            . '<div style="background:' . $badgeColor . ';color:#fff;padding:20px;text-align:center;">'
            . '<h1 style="margin:0;font-size:22px;font-family:Georgia,serif;">' . $title . '</h1>'
            . '</div>'
            . '<div style="padding:24px;text-align:center;line-height:1.6;">'
            . '<p style="font-size:16px;margin-top:0;"><strong>' . htmlspecialchars($rsvpRow['guest_name']) . '</strong></p>'
            . $msgHtml
            . '<a href="/admin" style="display:inline-block;margin-top:16px;background:#8C1D24;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none;font-size:13px;font-weight:bold;">Open Admin Portal</a>'
            . '</div></div></body></html>';
        exit;
    }

    $reqEvs = json_decode($rsvpRow['requested_events'] ?? '[]', true);
    if (!is_array($reqEvs) || empty($reqEvs)) $reqEvs = ['MEHENDI', 'HALDI', 'WEDDING'];
    $reqEvs = array_map('strtoupper', $reqEvs);

    $checksHtml = '';
    foreach (['MEHENDI' => '🌿 Mehendi (14 Feb • 4:00 PM)', 'HALDI' => '🌼 Haldi (15 Feb • 9:00 AM)', 'WEDDING' => '👑 Wedding (15 Feb • 3:00 PM – 10:00 PM)'] as $k => $label) {
        $checked = in_array($k, $reqEvs) ? 'checked' : '';
        $checksHtml .= '<label style="display:flex;align-items:center;gap:10px;padding:10px 12px;margin:6px 0;background:#FAF5EB;border:1px solid #EBDDCF;border-radius:10px;font-size:14px;cursor:pointer;">'
            . '<input type="checkbox" name="events[]" value="' . $k . '" ' . $checked . ' style="width:18px;height:18px;accent-color:#8C1D24;">'
            . '<span>' . $label . '</span></label>';
    }

    echo '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>'
        . '<body style="font-family:Arial,sans-serif;background:#FAF5EB;padding:16px;margin:0;color:#231C18;">'
        . '<div style="max-width:480px;margin:20px auto;background:#FFFDF9;border:2px solid #D4AF37;border-radius:20px;overflow:hidden;box-shadow:0 12px 35px rgba(140,107,28,0.12);">'
        . '<div style="background:linear-gradient(135deg,#8C1D24,#5E0A10);color:#fff;padding:20px;text-align:center;">'
        . '<p style="margin:0 0 4px 0;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#FDE68A;">QUICK HOST APPROVAL</p>'
        . '<h1 style="margin:0;font-size:24px;font-family:Georgia,serif;font-style:italic;">Chandrika &amp; Xudong</h1>'
        . '</div>'
        . '<form method="POST" style="padding:22px;">'
        . '<input type="hidden" name="sig" value="' . htmlspecialchars($sig) . '">'
        . '<p style="margin:0 0 4px 0;font-size:18px;font-weight:bold;">' . htmlspecialchars($rsvpRow['guest_name']) . '</p>'
        . '<p style="margin:0 0 14px 0;font-size:13px;color:#5A4D43;">' . htmlspecialchars($rsvpRow['email'] ?? '') . ' &bull; ' . intval($rsvpRow['guest_count'] ?? 1) . ' Guests</p>'
        . '<p style="margin:0 0 8px 0;font-size:11px;font-weight:bold;text-transform:uppercase;letter-spacing:1px;color:#8C6B1C;">Select Ceremony Days to Accept:</p>'
        . $checksHtml
        . '<div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap;">'
        . '<button type="submit" name="decision" value="APPROVED" style="flex:1;min-width:160px;padding:14px;border:none;border-radius:12px;background:#059669;color:#fff;font-size:14px;font-weight:bold;cursor:pointer;">✓ Accept &amp; Email Guest</button>'
        . '<button type="submit" name="decision" value="DECLINED" style="padding:14px 18px;border:1px solid #FECDD3;border-radius:12px;background:#FFF1F2;color:#BE123C;font-size:14px;font-weight:bold;cursor:pointer;">✕ Decline</button>'
        . '</div></form></div></body></html>';
    exit;
}

// --- ADMIN RSVP APPROVAL DECISION + AUTO-EMAIL GUEST (POST /api/rsvp/{id}/decision) ---
if (preg_match('/^rsvp\/(\d+)\/decision$/', $route, $m) && $method === 'POST') {
    header('Content-Type: application/json');
    if (!isAdmin()) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Unauthorized']);
        exit;
    }

    $id = intval($m[1]);
    $body = getJsonInput();
    $decision = strtoupper(trim($body['decision'] ?? 'APPROVED'));
    $approvedEvents = $body['approvedEvents'] ?? ['MEHENDI', 'HALDI', 'WEDDING'];
    $siteBaseUrl = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'chandrikawedsxudong.com');

    $res = processRsvpDecision($pdo, $id, $decision, $approvedEvents, $siteBaseUrl);
    if (!empty($res['notFound'])) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'RSVP request not found']);
        exit;
    }
    unset($res['notFound'], $res['guest_name']);
    echo json_encode($res);
    exit;
}

// --- ADMIN CRUD FOR RSVPs & WISHES (POST /api/admin) ---
if ($route === 'admin' && $method === 'POST') {
    header('Content-Type: application/json');
    if (!isAdmin()) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Unauthorized']);
        exit;
    }
    $body = getJsonInput();
    $action = $body['action'] ?? '';
    $ids = is_array($body['ids'] ?? null) ? array_map('intval', $body['ids']) : [];

    if ($action === 'delete_rsvp' && !empty($ids)) {
        $in = implode(',', array_fill(0, count($ids), '?'));
        $pdo->prepare("DELETE FROM rsvps WHERE id IN ($in)")->execute($ids);
        echo json_encode(['success' => true]);
        exit;
    }
    if ($action === 'delete_wish' && !empty($ids)) {
        $in = implode(',', array_fill(0, count($ids), '?'));
        $pdo->prepare("DELETE FROM wishes WHERE id IN ($in)")->execute($ids);
        echo json_encode(['success' => true]);
        exit;
    }
    if ($action === 'update_rsvp' && !empty($body['id'])) {
        $id = intval($body['id']);
        $d = $body['data'] ?? [];
        $pdo->prepare("UPDATE rsvps SET guest_name = ?, attendance = ?, guest_count = ?, message = ? WHERE id = ?")
            ->execute([trim($d['guest_name'] ?? ''), $d['attendance'] ?? 'hadir', intval($d['guest_count'] ?? 1), trim($d['message'] ?? ''), $id]);
        echo json_encode(['success' => true]);
        exit;
    }
    if ($action === 'update_wish' && !empty($body['id'])) {
        $id = intval($body['id']);
        $d = $body['data'] ?? [];
        $pdo->prepare("UPDATE wishes SET name = ?, message = ? WHERE id = ?")
            ->execute([trim($d['name'] ?? ''), trim($d['message'] ?? ''), $id]);
        echo json_encode(['success' => true]);
        exit;
    }
    echo json_encode(['success' => false, 'error' => 'Unknown admin action']);
    exit;
}

// --- CSV EXPORTS ---
if ($route === 'export-rsvp' && $method === 'GET') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="wedding_rsvps.csv"');
    $out = fopen('php://output', 'w');
    fputcsv($out, ['ID', 'Guest Name', 'Email', 'Phone', 'Guests', 'Approval Status', 'Requested Events', 'Approved Events', 'Message', 'Created At']);
    foreach ($pdo->query("SELECT * FROM rsvps ORDER BY id DESC") as $r) {
        fputcsv($out, [$r['id'], $r['guest_name'], $r['email'] ?? '', $r['phone'] ?? '', $r['guest_count'], $r['approval_status'] ?? 'PENDING_APPROVAL', $r['requested_events'] ?? '', $r['approved_events'] ?? '', $r['message'] ?? '', $r['created_at'] ?? '']);
    }
    fclose($out);
    exit;
}

if ($route === 'export-wishes' && $method === 'GET') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="wedding_wishes.csv"');
    $out = fopen('php://output', 'w');
    fputcsv($out, ['ID', 'Sender Name', 'Message', 'Created At']);
    foreach ($pdo->query("SELECT * FROM wishes ORDER BY id DESC") as $w) {
        fputcsv($out, [$w['id'], $w['name'], $w['message'], $w['created_at'] ?? '']);
    }
    fclose($out);
    exit;
}

// --- RSVP: GET & POST ---
if ($route === 'rsvp' || preg_match('/^rsvp\/?$/', $route)) {
    header('Content-Type: application/json');
    if ($method === 'GET') {
        $stmt = $pdo->query("SELECT * FROM rsvps ORDER BY id DESC");
        echo json_encode($stmt->fetchAll());
        exit;
    } elseif ($method === 'POST') {
        $body = getJsonInput();
        $guestName = trim($body['guest_name'] ?? ($body['name'] ?? ''));
        if (empty($guestName)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Guest name is required']);
            exit;
        }
        $email = strtolower(trim($body['email'] ?? ''));
        $phone = $body['phone'] ?? '';
        $attendance = $body['attendance'] ?? 'hadir';
        $guestCount = intval($body['guest_count'] ?? 1);
        $message = $body['message'] ?? '';
        $createdAt = date('c');
        $token = substr(bin2hex(random_bytes(8)), 0, 12);

        $stmt = $pdo->prepare("INSERT INTO rsvps (guest_name, email, phone, attendance, guest_count, message, token, approval_status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING_APPROVAL', ?)");
        $stmt->execute([$guestName, $email ?: null, $phone, $attendance, $guestCount, $message, $token, $createdAt]);
        $newId = $pdo->lastInsertId();

        sendWeddingNotificationEmail(
            "New RSVP Received from $guestName ($attendance)",
            "Guest Name: $guestName\nEmail: $email\nRSVP Status: $attendance\nTotal Guests: $guestCount\nPhone: $phone\nPersonal Wishes:\n$message\nTime: " . date('Y-m-d H:i:s'),
            $pdo
        );

        echo json_encode([
            'success' => true,
            'id' => $newId,
            'guest_name' => $guestName,
            'email' => $email,
            'phone' => $phone,
            'attendance' => $attendance,
            'guest_count' => $guestCount,
            'approval_status' => 'PENDING_APPROVAL',
            'token' => $token,
            'message' => $message,
            'created_at' => $createdAt
        ]);
        exit;
    }
}

// --- Helper Functions for Guests ---
function generateGuestToken($pdo) {
    for ($i = 0; $i < 20; $i++) {
        $token = substr(bin2hex(random_bytes(8)), 0, 12);
        $check = $pdo->prepare("SELECT COUNT(*) FROM guest_invitations WHERE token = ?");
        $check->execute([$token]);
        if ($check->fetchColumn() == 0) {
            return $token;
        }
    }
    return substr(bin2hex(random_bytes(10)), 0, 16);
}

function formatGuestResponse($row, $members, $siteBaseUrl) {
    $events = [];
    if (!empty($row['events'])) {
        $dec = json_decode($row['events'], true);
        if (is_array($dec)) {
            $events = $dec;
        } else {
            $events = array_map('trim', explode(',', $row['events']));
        }
    } else {
        $events = ['MEHENDI', 'HALDI', 'WEDDING'];
    }

    $formattedMembers = [];
    foreach ($members as $m) {
        $formattedMembers[] = [
            'id' => intval($m['id'] ?? 0),
            'name' => $m['name'],
            'attending' => (bool)($m['attending'] ?? false)
        ];
    }

    $rsvpLink = rtrim($siteBaseUrl, '/') . '/rsvp/' . $row['token'];

    return [
        'id' => intval($row['id']),
        'name' => $row['name'],
        'email' => $row['email'] ?? null,
        'type' => $row['type'] ?? 'FAMILY',
        'token' => $row['token'],
        'rsvpLink' => $rsvpLink,
        'status' => $row['status'] ?? 'ACTIVE',
        'rsvpStatus' => $row['rsvp_status'] ?? 'PENDING',
        'members' => $formattedMembers,
        'message' => $row['message'] ?? null,
        'allowedEvents' => $events,
        'respondedAt' => $row['responded_at'] ?? null,
        'createdAt' => $row['created_at'] ?? null
    ];
}

// --- HEALTH CHECK: /api/health or /health ---
if ($route === 'health' || $route === 'api/health') {
    header('Content-Type: application/json');
    echo json_encode([
        'status' => 'UP',
        'database' => 'connected',
        'backend' => 'Hostinger Native MySQL',
        'timestamp' => date('c')
    ]);
    exit;
}

// --- GUESTS: GET ALL /api/guests ---
if ($route === 'guests' && $method === 'GET') {
    header('Content-Type: application/json');
    $siteBaseUrl = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'chandrikawedsxudong.com');

    $stmt = $pdo->query("SELECT * FROM guest_invitations ORDER BY id DESC");
    $guests = $stmt->fetchAll();

    $mStmt = $pdo->query("SELECT * FROM guest_family_members ORDER BY id ASC");
    $allMembers = $mStmt->fetchAll();
    $membersByGuest = [];
    foreach ($allMembers as $m) {
        $gid = $m['guest_invitation_id'];
        if (!isset($membersByGuest[$gid])) $membersByGuest[$gid] = [];
        $membersByGuest[$gid][] = $m;
    }

    $response = [];
    foreach ($guests as $g) {
        $mems = $membersByGuest[$g['id']] ?? [];
        $response[] = formatGuestResponse($g, $mems, $siteBaseUrl);
    }
    echo json_encode($response);
    exit;
}

// --- GUESTS: BULK CREATE /api/guests/bulk ---
if ($route === 'guests/bulk' && $method === 'POST') {
    header('Content-Type: application/json');
    $siteBaseUrl = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'chandrikawedsxudong.com');
    $body = getJsonInput();
    if (!is_array($body)) {
        http_response_code(400);
        echo json_encode(['error' => 'Expected an array of guest objects']);
        exit;
    }

    $results = [];
    foreach ($body as $item) {
        $name = trim($item['name'] ?? '');
        if (empty($name)) continue;

        $type = strtoupper(trim($item['type'] ?? 'FAMILY'));
        if ($type !== 'INDIVIDUAL') $type = 'FAMILY';
        $email = !empty($item['email']) ? strtolower(trim($item['email'])) : null;
        $token = generateGuestToken($pdo);
        $events = $item['allowedEvents'] ?? ['MEHENDI', 'HALDI', 'WEDDING'];
        $eventsJson = is_array($events) ? json_encode($events) : $events;
        $createdAt = date('c');

        $ins = $pdo->prepare("INSERT INTO guest_invitations (name, email, type, token, status, rsvp_status, events, created_at, updated_at) VALUES (?, ?, ?, ?, 'ACTIVE', 'PENDING', ?, ?, ?)");
        $ins->execute([$name, $email, $type, $token, $eventsJson, $createdAt, $createdAt]);
        $guestId = $pdo->lastInsertId();

        $membersList = [];
        if (!empty($item['members']) && is_array($item['members'])) {
            $mIns = $pdo->prepare("INSERT INTO guest_family_members (guest_invitation_id, name, attending) VALUES (?, ?, 0)");
            foreach ($item['members'] as $mName) {
                $mName = trim($mName);
                if (!empty($mName)) {
                    $mIns->execute([$guestId, $mName]);
                    $membersList[] = ['id' => $pdo->lastInsertId(), 'name' => $mName, 'attending' => false];
                }
            }
        } elseif ($type === 'INDIVIDUAL') {
            $mIns = $pdo->prepare("INSERT INTO guest_family_members (guest_invitation_id, name, attending) VALUES (?, ?, 0)");
            $mIns->execute([$guestId, $name]);
            $membersList[] = ['id' => $pdo->lastInsertId(), 'name' => $name, 'attending' => false];
        }

        $row = [
            'id' => $guestId,
            'name' => $name,
            'email' => $email,
            'type' => $type,
            'token' => $token,
            'status' => 'ACTIVE',
            'rsvp_status' => 'PENDING',
            'events' => $eventsJson,
            'message' => null,
            'responded_at' => null,
            'created_at' => $createdAt
        ];
        $results[] = formatGuestResponse($row, $membersList, $siteBaseUrl);
    }

    http_response_code(201);
    echo json_encode($results);
    exit;
}

// --- GUESTS: SINGLE CREATE /api/guests ---
if ($route === 'guests' && $method === 'POST') {
    header('Content-Type: application/json');
    $siteBaseUrl = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'chandrikawedsxudong.com');
    $body = getJsonInput();
    $name = trim($body['name'] ?? '');
    if (empty($name)) {
        http_response_code(400);
        echo json_encode(['error' => 'Guest name is required']);
        exit;
    }

    $type = strtoupper(trim($body['type'] ?? 'FAMILY'));
    if ($type !== 'INDIVIDUAL') $type = 'FAMILY';
    $email = !empty($body['email']) ? strtolower(trim($body['email'])) : null;
    $token = generateGuestToken($pdo);
    $events = $body['allowedEvents'] ?? ['MEHENDI', 'HALDI', 'WEDDING'];
    $eventsJson = is_array($events) ? json_encode($events) : $events;
    $createdAt = date('c');

    $ins = $pdo->prepare("INSERT INTO guest_invitations (name, email, type, token, status, rsvp_status, events, created_at, updated_at) VALUES (?, ?, ?, ?, 'ACTIVE', 'PENDING', ?, ?, ?)");
    $ins->execute([$name, $email, $type, $token, $eventsJson, $createdAt, $createdAt]);
    $guestId = $pdo->lastInsertId();

    $membersList = [];
    if (!empty($body['members']) && is_array($body['members'])) {
        $mIns = $pdo->prepare("INSERT INTO guest_family_members (guest_invitation_id, name, attending) VALUES (?, ?, 0)");
        foreach ($body['members'] as $mName) {
            $mName = trim($mName);
            if (!empty($mName)) {
                $mIns->execute([$guestId, $mName]);
                $membersList[] = ['id' => $pdo->lastInsertId(), 'name' => $mName, 'attending' => false];
            }
        }
    } elseif ($type === 'INDIVIDUAL') {
        $mIns = $pdo->prepare("INSERT INTO guest_family_members (guest_invitation_id, name, attending) VALUES (?, ?, 0)");
        $mIns->execute([$guestId, $name]);
        $membersList[] = ['id' => $pdo->lastInsertId(), 'name' => $name, 'attending' => false];
    }

    $row = [
        'id' => $guestId,
        'name' => $name,
        'email' => $email,
        'type' => $type,
        'token' => $token,
        'status' => 'ACTIVE',
        'rsvp_status' => 'PENDING',
        'events' => $eventsJson,
        'message' => null,
        'responded_at' => null,
        'created_at' => $createdAt
    ];

    http_response_code(201);
    echo json_encode(formatGuestResponse($row, $membersList, $siteBaseUrl));
    exit;
}

// --- GUESTS: SEND INVITATION EMAIL TO SINGLE GUEST (/api/guests/{id}/send-email) ---
if (preg_match('/^guests\/(\d+)\/send-email$/', $route, $m) && $method === 'POST') {
    header('Content-Type: application/json');
    if (!isAdmin()) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Unauthorized']);
        exit;
    }
    $id = intval($m[1]);
    $st = $pdo->prepare("SELECT * FROM guest_invitations WHERE id = ?");
    $st->execute([$id]);
    $g = $st->fetch();
    if (!$g || empty($g['email']) || !filter_var($g['email'], FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Guest email not found or invalid']);
        exit;
    }
    $events = json_decode($g['events'] ?? '[]', true);
    if (!is_array($events) || empty($events)) $events = ['MEHENDI', 'HALDI', 'WEDDING'];
    $siteBaseUrl = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'chandrikawedsxudong.com');
    $passUrl = rtrim($siteBaseUrl, '/') . '/rsvp/' . $g['token'];
    $html = buildGuestInvitationEmailHtml($g['name'], $events, $passUrl, false);
    list($ok, $methodUsed, $err) = sendWeddingEmailHtml($g['email'], "Wedding Invitation: Chandrika & Xudong", $html, $pdo);
    echo json_encode(['success' => $ok, 'method' => $methodUsed, 'error' => $err]);
    exit;
}

// --- GUESTS: BULK SEND INVITATION EMAILS (/api/guests/bulk-email) ---
if ($route === 'guests/bulk-email' && $method === 'POST') {
    header('Content-Type: application/json');
    if (!isAdmin()) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Unauthorized']);
        exit;
    }
    $body = getJsonInput();
    $guestIds = is_array($body['guestIds'] ?? null) ? array_map('intval', $body['guestIds']) : [];
    $rows = $pdo->query("SELECT * FROM guest_invitations WHERE email IS NOT NULL AND email != ''")->fetchAll();
    $siteBaseUrl = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'chandrikawedsxudong.com');
    $sentCount = 0;
    $failedCount = 0;
    $errors = [];
    foreach ($rows as $g) {
        if (!empty($guestIds) && !in_array(intval($g['id']), $guestIds)) continue;
        if (!filter_var($g['email'], FILTER_VALIDATE_EMAIL)) continue;
        $events = json_decode($g['events'] ?? '[]', true);
        if (!is_array($events) || empty($events)) $events = ['MEHENDI', 'HALDI', 'WEDDING'];
        $passUrl = rtrim($siteBaseUrl, '/') . '/rsvp/' . $g['token'];
        $html = buildGuestInvitationEmailHtml($g['name'], $events, $passUrl, false);
        list($ok, $methodUsed, $err) = sendWeddingEmailHtml($g['email'], "Wedding Invitation: Chandrika & Xudong", $html, $pdo);
        if ($ok) {
            $sentCount++;
        } else {
            $failedCount++;
            if ($err && count($errors) < 3) $errors[] = $err;
        }
    }
    echo json_encode([
        'success' => $sentCount > 0 || $failedCount === 0,
        'sentCount' => $sentCount,
        'failedCount' => $failedCount,
        'error' => $errors[0] ?? ''
    ]);
    exit;
}

// --- GUESTS: UPDATE EVENTS /api/guests/{id}/events ---
if (preg_match('/^guests\/(\d+)\/events$/', $route, $m) && ($method === 'PATCH' || $method === 'PUT')) {
    header('Content-Type: application/json');
    $id = intval($m[1]);
    $body = getJsonInput();
    $events = $body['allowedEvents'] ?? ['MEHENDI', 'HALDI', 'WEDDING'];
    $eventsJson = is_array($events) ? json_encode($events) : $events;

    $stmt = $pdo->prepare("UPDATE guest_invitations SET events = ?, updated_at = ? WHERE id = ?");
    $stmt->execute([$eventsJson, date('c'), $id]);

    $fetch = $pdo->prepare("SELECT * FROM guest_invitations WHERE id = ?");
    $fetch->execute([$id]);
    $g = $fetch->fetch();
    if ($g) {
        $mStmt = $pdo->prepare("SELECT * FROM guest_family_members WHERE guest_invitation_id = ?");
        $mStmt->execute([$id]);
        $siteBaseUrl = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'chandrikawedsxudong.com');
        echo json_encode(formatGuestResponse($g, $mStmt->fetchAll(), $siteBaseUrl));
    } else {
        http_response_code(404);
        echo json_encode(['error' => 'Guest not found']);
    }
    exit;
}

// --- GUESTS: UPDATE STATUS /api/guests/{id}/status ---
if (preg_match('/^guests\/(\d+)\/status$/', $route, $m) && ($method === 'PATCH' || $method === 'PUT')) {
    header('Content-Type: application/json');
    $id = intval($m[1]);
    $body = getJsonInput();
    $status = strtoupper(trim($body['status'] ?? 'ACTIVE'));

    $stmt = $pdo->prepare("UPDATE guest_invitations SET status = ?, updated_at = ? WHERE id = ?");
    $stmt->execute([$status, date('c'), $id]);

    $fetch = $pdo->prepare("SELECT * FROM guest_invitations WHERE id = ?");
    $fetch->execute([$id]);
    $g = $fetch->fetch();
    if ($g) {
        $mStmt = $pdo->prepare("SELECT * FROM guest_family_members WHERE guest_invitation_id = ?");
        $mStmt->execute([$id]);
        $siteBaseUrl = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'chandrikawedsxudong.com');
        echo json_encode(formatGuestResponse($g, $mStmt->fetchAll(), $siteBaseUrl));
    } else {
        http_response_code(404);
        echo json_encode(['error' => 'Guest not found']);
    }
    exit;
}

// --- GUESTS: DELETE /api/guests/{id} ---
if (preg_match('/^guests\/(\d+)$/', $route, $m) && $method === 'DELETE') {
    header('Content-Type: application/json');
    $id = intval($m[1]);
    $pdo->prepare("DELETE FROM guest_family_members WHERE guest_invitation_id = ?")->execute([$id]);
    $pdo->prepare("DELETE FROM guest_invitations WHERE id = ?")->execute([$id]);
    http_response_code(204);
    exit;
}

// --- PERSONALIZED RSVP: /api/rsvp/{token} ---
if (preg_match('/^rsvp\/([^\/]+)$/', $route, $m)) {
    header('Content-Type: application/json');
    $token = $m[1];
    if ($method === 'GET') {
        $stmt = $pdo->prepare("SELECT * FROM guest_invitations WHERE token = ?");
        $stmt->execute([$token]);
        $inv = $stmt->fetch();
        if ($inv) {
            $mStmt = $pdo->prepare("SELECT * FROM guest_family_members WHERE guest_invitation_id = ? ORDER BY id ASC");
            $mStmt->execute([$inv['id']]);
            $rawMembers = $mStmt->fetchAll();

            $members = [];
            foreach ($rawMembers as $rm) {
                $members[] = [
                    'name' => $rm['name'],
                    'attending' => (bool)$rm['attending']
                ];
            }

            $allowedEvents = ['MEHENDI', 'HALDI', 'WEDDING'];
            if (!empty($inv['events'])) {
                $dec = json_decode($inv['events'], true);
                if (is_array($dec)) {
                    $allowedEvents = $dec;
                } else {
                    $allowedEvents = array_map('trim', explode(',', $inv['events']));
                }
            }

            echo json_encode([
                'name' => $inv['name'],
                'type' => $inv['type'] ?? 'FAMILY',
                'status' => $inv['status'] ?? 'ACTIVE',
                'rsvpStatus' => $inv['rsvp_status'] ?? 'PENDING',
                'members' => $members,
                'allowedEvents' => $allowedEvents,
                'message' => $inv['message'] ?? null
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Invitation not found']);
        }
        exit;
    } elseif ($method === 'POST') {
        $body = getJsonInput();
        $stmt = $pdo->prepare("SELECT * FROM guest_invitations WHERE token = ?");
        $stmt->execute([$token]);
        $inv = $stmt->fetch();
        if (!$inv) {
            http_response_code(404);
            echo json_encode(['error' => 'Invitation not found']);
            exit;
        }

        if (($inv['status'] ?? 'ACTIVE') === 'INACTIVE') {
            http_response_code(403);
            echo json_encode(['error' => 'Invitation inactive']);
            exit;
        }

        $rsvpStatus = strtoupper(trim($body['rsvpStatus'] ?? 'ATTENDING'));
        if ($rsvpStatus !== 'NOT_ATTENDING') $rsvpStatus = 'ATTENDING';
        $message = trim($body['message'] ?? '');
        $now = date('c');

        $upStmt = $pdo->prepare("UPDATE guest_invitations SET rsvp_status = ?, message = ?, responded_at = ?, updated_at = ? WHERE token = ?");
        $upStmt->execute([$rsvpStatus, $message, $now, $now, $token]);

        $attendingMembers = $body['attendingMembers'] ?? [];
        $attendingCount = 0;

        if ($rsvpStatus === 'ATTENDING') {
            if (!empty($attendingMembers) && is_array($attendingMembers)) {
                $lowered = array_map('strtolower', array_map('trim', $attendingMembers));
                $mStmt = $pdo->prepare("SELECT * FROM guest_family_members WHERE guest_invitation_id = ?");
                $mStmt->execute([$inv['id']]);
                $allMems = $mStmt->fetchAll();
                $updateMem = $pdo->prepare("UPDATE guest_family_members SET attending = ? WHERE id = ?");
                foreach ($allMems as $m) {
                    $isAtt = in_array(strtolower(trim($m['name'])), $lowered);
                    $updateMem->execute([$isAtt ? 1 : 0, $m['id']]);
                    if ($isAtt) $attendingCount++;
                }
            } else {
                $pdo->prepare("UPDATE guest_family_members SET attending = 1 WHERE guest_invitation_id = ?")->execute([$inv['id']]);
                $countStmt = $pdo->prepare("SELECT COUNT(*) FROM guest_family_members WHERE guest_invitation_id = ?");
                $countStmt->execute([$inv['id']]);
                $attendingCount = max(1, intval($countStmt->fetchColumn()));
            }
        } else {
            $pdo->prepare("UPDATE guest_family_members SET attending = 0 WHERE guest_invitation_id = ?")->execute([$inv['id']]);
            $attendingCount = 0;
        }

        sendWeddingNotificationEmail(
            "Personalized RSVP: {$inv['name']} ($rsvpStatus)",
            "Guest / Family: {$inv['name']}\nStatus: $rsvpStatus\nAttending Members Count: $attendingCount\nWishes / Message:\n$message\nToken: $token\nTime: " . date('Y-m-d H:i:s'),
            $pdo
        );

        echo json_encode([
            'success' => true,
            'message' => $rsvpStatus === 'ATTENDING' ? 'RSVP recorded!' : 'RSVP decline recorded.',
            'name' => $inv['name'],
            'rsvpStatus' => $rsvpStatus,
            'attendingCount' => $attendingCount,
            'respondedAt' => $now
        ]);
        exit;
    }
}

// --- WISHES: GET & POST ---
if ($route === 'wishes') {
    header('Content-Type: application/json');
    if ($method === 'GET') {
        $stmt = $pdo->query("SELECT * FROM wishes ORDER BY id DESC");
        echo json_encode($stmt->fetchAll());
        exit;
    } elseif ($method === 'POST') {
        $body = getJsonInput();
        $name = trim($body['name'] ?? '');
        $message = trim($body['message'] ?? '');
        if (empty($name) || empty($message)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Name and message are required']);
            exit;
        }
        $createdAt = date('c');
        $stmt = $pdo->prepare("INSERT INTO wishes (name, message, created_at) VALUES (?, ?, ?)");
        $stmt->execute([$name, $message, $createdAt]);
        $newId = $pdo->lastInsertId();

        echo json_encode([
            'success' => true,
            'id' => $newId,
            'name' => $name,
            'message' => $message,
            'created_at' => $createdAt
        ]);
        exit;
    }
}

// --- FILE UPLOADS: /api/upload/audio, /api/upload/image, /api/upload ---
if (strpos($route, 'upload') === 0) {
    header('Content-Type: application/json');
    if (!isAdmin()) {
        http_response_code(401);
        echo json_encode(['error' => 'Unauthorized']);
        exit;
    }

    if ($method === 'DELETE') {
        $url = $_GET['url'] ?? '';
        if (empty($url)) {
            $body = getJsonInput();
            $url = $body['url'] ?? '';
        }
        if (!empty($url) && strpos($url, '/uploads/') === 0) {
            $rel = substr($url, strlen('/uploads/'));
            $filePath = __DIR__ . '/uploads/' . $rel;
            $realPath = realpath($filePath);
            $uploadsRoot = realpath(__DIR__ . '/uploads');
            if ($realPath && strpos($realPath, $uploadsRoot) === 0 && file_exists($realPath)) {
                @unlink($realPath);
            }
        }
        echo json_encode(['success' => true, 'message' => 'Deleted']);
        exit;
    }

    if ($method === 'POST') {
        if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
            $errCode = $_FILES['file']['error'] ?? 'NO_FILE';
            $errMsg = 'No file was uploaded or file error';
            if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
                $errMsg = 'File is too large for server upload limit (max ' . ini_get('upload_max_filesize') . ')';
            } elseif ($errCode === UPLOAD_ERR_PARTIAL) {
                $errMsg = 'File was only partially uploaded. Please try again.';
            } elseif ($errCode === UPLOAD_ERR_NO_FILE) {
                $errMsg = 'No file was selected for upload.';
            }
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => $errMsg, 'code' => $errCode]);
            exit;
        }

        $file = $_FILES['file'];
        $origName = $file['name'];
        $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));

        $audioExts = ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac'];
        $imageExts = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'heic', 'jfif', 'bmp', 'avif'];

        $subDir = 'audio';
        if (in_array($ext, $imageExts)) {
            $subDir = 'images';
        } elseif (in_array($ext, $audioExts)) {
            $subDir = 'audio';
        } else {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Unsupported file extension: .' . $ext . '. Allowed: jpg, png, webp, mp3, wav, m4a']);
            exit;
        }

        $uploadsBase = __DIR__ . '/uploads';
        if (!is_dir($uploadsBase)) {
            @mkdir($uploadsBase, 0777, true);
            @chmod($uploadsBase, 0777);
        }

        $targetDir = $uploadsBase . '/' . $subDir;
        if (!is_dir($targetDir)) {
            @mkdir($targetDir, 0777, true);
            @chmod($targetDir, 0777);
        }

        $cleanName = preg_replace('/[^a-zA-Z0-9._-]/', '_', $origName);
        $uniqueName = time() . '_' . substr(md5(uniqid()), 0, 8) . '_' . $cleanName;
        $destPath = $targetDir . '/' . $uniqueName;

        if (@move_uploaded_file($file['tmp_name'], $destPath)) {
            @chmod($destPath, 0644);
            $publicUrl = '/uploads/' . $subDir . '/' . $uniqueName;
            echo json_encode([
                'success' => true,
                'url' => $publicUrl,
                'fileName' => $origName,
                'storedName' => $uniqueName,
                'size' => $file['size'],
                'type' => $subDir
            ]);
            exit;
        } else {
            $lastErr = error_get_last();
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'error' => 'Failed to save file to ' . $destPath . ': ' . ($lastErr['message'] ?? 'Permission denied on server uploads directory')
            ]);
            exit;
        }
    }
}

// Fallback: 404
http_response_code(404);
header('Content-Type: application/json');
echo json_encode(['error' => 'Endpoint not found', 'route' => $route]);
