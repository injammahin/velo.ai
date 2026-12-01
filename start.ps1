# Start BanglaOS (Laravel Backend + Next.js Frontend)
$ErrorActionPreference = "Stop"

$php = "C:\laragon\bin\php\php-8.3.27\php.exe"
if (-not (Test-Path $php)) {
  $php = "php"
}

Write-Host "Starting BanglaOS Laravel API on http://127.0.0.1:8001 ..." -ForegroundColor Green
$backendJob = Start-Process -FilePath $php -ArgumentList "artisan", "serve", "--host=127.0.0.1", "--port=8001" -WorkingDirectory "$PSScriptRoot\backend" -PassThru

Write-Host "Starting BanglaOS Next.js Frontend on http://localhost:3000 ..." -ForegroundColor Cyan
Set-Location "$PSScriptRoot\frontend"
try {
  npm run start
} finally {
  if ($backendJob -and -not $backendJob.HasExited) {
    Stop-Process -Id $backendJob.Id -Force
  }
}
