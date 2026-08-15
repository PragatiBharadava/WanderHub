# WanderHub Backend — Safe Startup Script
# Kills any process on port 5000 before starting the server

$port = 5000
$pids = (netstat -ano | Select-String ":$port " | ForEach-Object { ($_ -split '\s+')[-1] } | Sort-Object -Unique)

if ($pids) {
    foreach ($p in $pids) {
        try {
            Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
            Write-Host "✅ Killed process $p on port $port" -ForegroundColor Green
        } catch {}
    }
    Start-Sleep -Milliseconds 500
} else {
    Write-Host "✅ Port $port is free" -ForegroundColor Green
}

Write-Host "🚀 Starting WanderHub backend..." -ForegroundColor Cyan
node server.js
