[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

foreach ($path in @('frontend/node_modules', 'backend/node_modules', 'backend/.env', 'ai-service/.env', 'ai-service/.venv/Scripts/python.exe')) {
    if (!(Test-Path -LiteralPath (Join-Path $root $path))) { throw "Missing local prerequisite: $path" }
}
foreach ($port in @(4200, 3000, 8000)) {
    if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
        throw "Port $port is occupied. Stop the existing service before starting Phase 7."
    }
}

function Start-DevService([string]$directory, [string]$command) {
    $escaped = $directory.Replace("'", "''")
    $script = "Set-Location -LiteralPath '$escaped'; $command; if (`$LASTEXITCODE -ne 0) { Write-Host 'Service exited unsuccessfully' -ForegroundColor Red }"
    $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($script))
    Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoExit', '-EncodedCommand', $encoded) -PassThru
}

function Wait-Service([string]$name, [string]$url, [int]$seconds = 45) {
    $deadline = [DateTime]::UtcNow.AddSeconds($seconds)
    do {
        try {
            $response = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 3
            if ([int]$response.StatusCode -eq 200) {
                Write-Host "PASS: $name" -ForegroundColor Green
                return
            }
        } catch {
            # Startup polling only; no chat requests or provider calls.
        }
        Start-Sleep -Seconds 1
    } while ([DateTime]::UtcNow -lt $deadline)
    throw "$name did not become healthy. Inspect its terminal. Stop already-started services with Ctrl+C."
}

$overrides = @{
    NODE_ENV = 'development'
    PORT = '3000'
    APP_ENV = 'development'
    APP_HOST = '127.0.0.1'
    APP_PORT = '8000'
    PORTFOLIO_DATA_SOURCE = 'supabase'
    CONTACT_ENABLED = 'false'
    AI_ENABLED = 'true'
    AI_SERVICE_URL = 'http://127.0.0.1:8000'
    AI_TIMEOUT_MS = '90000'
    CORS_ORIGINS = 'http://localhost:4200,http://localhost:3000,http://127.0.0.1:3000'
}
# Generate a new local-only shared secret without printing or writing it to disk.
$bytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
$overrides['AI_PROXY_TOKEN'] = [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
$previous = @{}
try {
    foreach ($key in $overrides.Keys) {
        $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
        [Environment]::SetEnvironmentVariable($key, $overrides[$key], 'Process')
    }
    $ai = Start-DevService (Join-Path $root 'ai-service') '& .\.venv\Scripts\python.exe -m uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000 --no-proxy-headers'
    Wait-Service 'FastAPI health' 'http://127.0.0.1:8000/health'
    $backend = Start-DevService (Join-Path $root 'backend') 'npm.cmd run dev'
    Wait-Service 'Express health' 'http://127.0.0.1:3000/health'
    # Confirm database-backed process responds, before opening Angular.
    Wait-Service 'Portfolio API' 'http://127.0.0.1:3000/api/v1/profile'
    # The frontend dev server does not need any provider or proxy credentials.
    foreach ($key in @('AI_PROXY_TOKEN','GEMINI_API_KEY','SUPABASE_PUBLISHABLE_KEY','SUPABASE_SERVICE_ROLE_KEY','CONTACT_API_KEY')) {
        if (!$previous.ContainsKey($key)) {
            $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
        }
        [Environment]::SetEnvironmentVariable($key, $null, 'Process')
    }
    [Environment]::SetEnvironmentVariable("PORT", "4200", "Process")
    $frontend = Start-DevService (Join-Path $root 'frontend') 'npm.cmd start -- --host localhost --port 4200'
    Wait-Service 'Angular' 'http://localhost:4200/' 120
    Wait-Service 'Angular-to-Express API proxy' 'http://localhost:4200/api/v1/profile'
    $proxyProfile = Invoke-RestMethod 'http://localhost:4200/api/v1/profile' -TimeoutSec 20
    if ($proxyProfile.success -ne $true -or !$proxyProfile.data.name) { throw 'Angular proxy did not return a profile API envelope.' }
    Write-Host 'Start complete: http://localhost:4200' -ForegroundColor Green
    Write-Host 'Swagger: http://localhost:3000/api-docs/'
    Write-Host 'Stop all services using Ctrl+C in each of the three service terminals.'
} finally {
    foreach ($key in $previous.Keys) {
        [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process')
    }
}
