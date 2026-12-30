$ErrorActionPreference = 'Stop'
if (Test-Path Variable:PSNativeCommandUseErrorActionPreference) { $PSNativeCommandUseErrorActionPreference = $false }
function Invoke-Checked {
    param([string]$Command, [string[]]$Arguments)
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Validation failed: $Command (exit $LASTEXITCODE)" }
}
$root = (& git rev-parse --show-toplevel).Trim()
if ($LASTEXITCODE -ne 0) { throw 'Run inside DSN.' }
Set-Location -LiteralPath $root
$node = (& node --version).Trim()
if ([version]($node.TrimStart('v')) -lt [version]'24.15.0' -or $node -notmatch '^v24\.') {
    throw 'Use Node 24 LTS >=24.15.0 for both frontend and backend (Vercel runtime parity).'
}
$npm = if ($env:OS -eq 'Windows_NT') { 'npm.cmd' } else { 'npm' }
$py = Join-Path $root 'ai-service/.venv/Scripts/python.exe'
if (-not (Test-Path -LiteralPath $py)) { throw 'Existing Windows AI virtual environment required.' }
$pythonVersion = (& $py --version).Trim()
if ($pythonVersion -notmatch '^Python 3\.14\.') { throw 'Python 3.14 required.' }

# Generate a Linux-specific lock once, constrained by the existing exact lock.
# Output must be reviewed and committed by the Git chat; CI never regenerates it.
$linuxLock = Join-Path $root 'ai-service/requirements-linux.lock'
if (-not (Test-Path -LiteralPath $linuxLock)) {
    if (-not (Get-Command uv -ErrorAction SilentlyContinue)) {
        throw 'Install an approved uv release (free) or generate the Linux lock in a trusted Linux Python 3.14 environment, then rerun.'
    }
    Invoke-Checked 'uv' @('pip','compile','deployment/ai/requirements.in',
        '--constraint','ai-service/requirements.lock','--python-version','3.14',
        '--python-platform','x86_64-unknown-linux-gnu','--only-binary',':all:',
        '--no-header','--no-annotate','--output-file',$linuxLock)
}

Push-Location frontend
try {
    Invoke-Checked $npm @('ci','--no-audit','--no-fund')
    Invoke-Checked $npm @('test','--','--watch=false')
    Invoke-Checked $npm @('run','build','--','--configuration','production')
    Invoke-Checked $npm @('audit','--audit-level=high')
} finally { Pop-Location }
Push-Location backend
try {
    Invoke-Checked $npm @('ci','--no-audit','--no-fund')
    Invoke-Checked $npm @('run','typecheck')
    Invoke-Checked $npm @('test')
    Invoke-Checked $npm @('run','build')
    Invoke-Checked $npm @('audit','--audit-level=high')
} finally { Pop-Location }
Push-Location ai-service
try {
    Invoke-Checked $py @('-m','pip','check')
    Invoke-Checked $py @('-m','pytest','-q')
    Invoke-Checked $py @('-m','pip_audit','-r','requirements-linux.lock','--strict')
} finally { Pop-Location }

$stage = '.deployment-stage-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
Invoke-Checked 'node' @('scripts/stage-phase9.mjs',$stage,$linuxLock)
$report = Join-Path $env:TEMP ('DSN-phase9-audit-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.json')
Invoke-Checked $py @('scripts/audit-phase9.py','--history','--report',$report)
Write-Host "REVIEW REQUIRED: $report"
Write-Host "Staged local release: $stage"
Write-Host 'Local build and regression validation completed. Linux CI, quota SQL, account checks, public-content audit, RLS, and protected candidate tests remain required.'
Write-Host 'No database changes, staging/commits/pushes, or deployments were performed.'
