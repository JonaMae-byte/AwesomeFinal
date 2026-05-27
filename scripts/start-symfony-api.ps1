# Run from PowerShell:  cd c:\Users\asus\Awesome  .\scripts\start-symfony-api.ps1

$project = "c:\Users\asus\test"
Set-Location $project

Write-Host "Stopping old server on port 8000..." -ForegroundColor Yellow
symfony server:stop 2>$null
Get-Process -Name "php","php-cgi" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

$pids = Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique
foreach ($pid in $pids) {
  if ($pid) { Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue }
}
Start-Sleep -Seconds 2

Write-Host "Warming cache (speeds up first API call)..." -ForegroundColor Cyan
php bin/console cache:warmup --no-debug 2>$null

Write-Host "Starting Symfony on 0.0.0.0:8000 (required for phone)..." -ForegroundColor Cyan
symfony server:start --no-tls --port=8000 --listen-ip=0.0.0.0

Write-Host ""
Write-Host "Status:" -ForegroundColor Green
symfony server:status

Write-Host ""
Write-Host "On your PHONE browser open:" -ForegroundColor Green
Write-Host "  http://192.168.254.118:8000/api/health" -ForegroundColor White
Write-Host "You must see JSON before login works in the app." -ForegroundColor Green
Write-Host "Update API_BASE_URL in src/config/api.ts if ipconfig shows a different Wi-Fi IP." -ForegroundColor Yellow
