[CmdletBinding()]
param(
    [switch]$Live,
    [switch]$LiveGemini,
    [switch]$SkipAudits
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Run-Native([string]$label, [string]$exe, [string[]]$arguments) {
    Write-Host "`n=== $label ===" -ForegroundColor Cyan
    & $exe @arguments
    if ($LASTEXITCODE -ne 0) { throw "$label failed (exit $LASTEXITCODE)." }
    Write-Host "PASS: $label" -ForegroundColor Green
}

if ((git branch --show-current) -ne 'feature/full-stack-integration') { throw 'Incorrect branch.' }
if ((git rev-parse HEAD) -ne '5c6eee847f9e804c98b8b406028838492146416b') { throw 'Incorrect Phase 7 baseline.' }
if ((git rev-parse main) -ne '3f26c80b718943a85b46091bfb9f67634388c279') { throw 'Unexpected main baseline.' }
if (git diff --cached --name-only) { throw 'Unexpected staged files. Do not stage here.' }

$changed = (@(git diff --name-only) + @(git ls-files --others --exclude-standard)) |
    Sort-Object -Unique | Where-Object { $_ }
$secretPatterns = @(
    'AIza[A-Za-z0-9_-]{30,}', 'sb_(secret|publishable)_[A-Za-z0-9_-]{20,}',
    'eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}',
    '(?<![A-Za-z0-9_])re_[A-Za-z0-9_-]{25,}', '-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----',
    'postgres(ql)?://[^\s:/]+:[^\s@]+@'
)
foreach ($file in $changed) {
    if ($file -notmatch '^(frontend/(src/|angular\.json$|proxy\.conf\.json$)|backend/(src/|tests/|\.env\.example$)|ai-service/(app/|tests/|\.env\.example$|docs/PHASE7-CHATBOT-ENHANCEMENT\.md$|scripts/phase7_chat_audit\.py$)|scripts/|docs/|README\.md$)') {
        throw "Unexpected changed file: $file"
    }
    $leaf = Split-Path -Leaf $file
    if ($leaf -match '^\.env' -and $leaf -ne '.env.example') { throw "Private environment file changed: $file" }
    if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw "Unexpected deletion: $file" }
    $content = [IO.File]::ReadAllText((Join-Path $root $file))
    foreach ($pattern in $secretPatterns) {
        if ($content -cmatch $pattern) { throw "Potential credential pattern in $file; inspect locally." }
    }
    if ($content -match '(?m)[ \t]+\r?$') { throw "Trailing whitespace in $file." }
}
foreach ($path in @('backend/.env','ai-service/.env','ai-service/.venv/Scripts/python.exe','ai-service/.phase6-work/usage.sqlite3')) {
    git check-ignore -q -- $path
    if ($LASTEXITCODE -ne 0) { throw "Private local path not ignored: $path" }
}
Run-Native 'Git whitespace scan' 'git' @('diff','--check')
Write-Host "PASS: scope, credentials and local private paths ($($changed.Count) changed files)" -ForegroundColor Green

Push-Location (Join-Path $root 'frontend')
try {
    Run-Native 'Frontend typecheck' '.\node_modules\.bin\tsc.cmd' @('--noEmit','-p','tsconfig.app.json')
    Run-Native 'Angular unit and HTTP/component regression' 'npm.cmd' @('test','--','--watch=false')
    Run-Native 'Angular production build' 'npm.cmd' @('run','build')
    if (!$SkipAudits) { Run-Native 'Frontend dependency audit (high severity gate)' 'npm.cmd' @('audit','--audit-level=high') }
} finally { Pop-Location }

Push-Location (Join-Path $root 'backend')
try {
    Run-Native 'Backend typecheck' 'npm.cmd' @('run','typecheck')
    Run-Native 'Backend regression and AI proxy coverage' 'npm.cmd' @('run','test:coverage')
    Run-Native 'Backend production build' 'npm.cmd' @('run','build')
    if (!$SkipAudits) { Run-Native 'Backend dependency audit (high severity gate)' 'npm.cmd' @('audit','--audit-level=high') }
} finally { Pop-Location }

Push-Location (Join-Path $root 'ai-service')
try {
    $python = '.\.venv\Scripts\python.exe'
    Run-Native 'Python dependency consistency' $python @('-m','pip','check')
    Run-Native 'Python compilation' $python @('-m','compileall','-q','app','tests','scripts')
    Run-Native 'Ruff lint' $python @('-m','ruff','check','app','tests','scripts')
    Run-Native 'Python regression and coverage' $python @('-m','pytest','tests','-q','--cov=app','--cov-report=term-missing')
    if (!$SkipAudits) { Run-Native 'Python dependency audit' $python @('-m','pip_audit') }
} finally { Pop-Location }

if ($Live -or $LiveGemini) {
    Write-Host "`n=== LOCAL FULL-STACK HTTP ACCEPTANCE ===" -ForegroundColor Cyan
    $base = 'http://localhost:4200/api/v1'
    $null = Invoke-RestMethod 'http://127.0.0.1:8000/health'
    $null = Invoke-RestMethod 'http://127.0.0.1:3000/health'
    foreach ($route in @('profile','projects','skills','experience','education','certifications')) {
        $result = Invoke-RestMethod -Uri "$base/$route" -Method Get -TimeoutSec 20
        if ($result.success -ne $true -or !$result.requestId -or $null -eq $result.data) {
            throw "Invalid API envelope through Angular proxy: $route"
        }
        Write-Host "PASS: Angular proxy /$route" -ForegroundColor Green
    }
    $projects = Invoke-RestMethod -Uri "$base/projects"
    if (@($projects.data).Count -eq 0) { throw 'Expected baseline project records.' }
    $slug = $projects.data[0].id
    $detail = Invoke-RestMethod -Uri "$base/projects/$slug"
    if ($detail.data.id -ne $slug) { throw 'Project detail mismatch.' }
    Write-Host 'PASS: project details' -ForegroundColor Green

    # Deterministic fallback travels through Angular/Express/FastAPI, no Gemini generation.
    $contactBody = @{question='How can I contact Dhanush?'; previous_questions=@(); needs_contact=$true} | ConvertTo-Json -Compress
    $contact = Invoke-RestMethod -Uri "$base/chat" -Method Post -ContentType 'application/json' -Body $contactBody -TimeoutSec 30
    if ($contact.data.status -ne 'contact' -or $contact.data.action.target -ne 'contact') {
        throw 'Chat contact fallback mismatch.'
    }
    Write-Host 'PASS: authenticated chat contact fallback (no Gemini call)' -ForegroundColor Green

    if ($LiveGemini) {
        # Exactly one user-approved live RAG request, no retries.
        $chatBody = @{question='What is the DSN Beyond the Code project?'; previous_questions=@(); needs_contact=$false} | ConvertTo-Json -Compress
        $chat = Invoke-RestMethod -Uri "$base/chat" -Method Post -ContentType 'application/json' -Body $chatBody -TimeoutSec 125
        if ($chat.data.status -ne 'answered' -or @($chat.data.sources).Count -lt 1) {
            throw 'Live RAG did not produce a grounded answer; inspect provider/quota/retrieval locally. No automatic retry.'
        }
        Write-Host "PASS: one grounded live RAG answer ($(@($chat.data.sources).Count) citations)" -ForegroundColor Green
    }
}
Write-Host "`nLocal automated verification finished. Manual browser checks remain mandatory." -ForegroundColor Green
if ($SkipAudits) { Write-Warning 'Dependency audits were intentionally skipped; final acceptance remains incomplete.' }
if (!$LiveGemini) { Write-Warning 'Live Gemini acceptance was not executed.' }
Write-Host "`nChanged-file inventory:"
$changed | ForEach-Object { Write-Host $_ }
