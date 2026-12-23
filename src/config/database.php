<?php
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
$db = new mysqli('db', 'unibreak', '1234', 'bar_universitario');
$db->set_charset('utf8mb4');
