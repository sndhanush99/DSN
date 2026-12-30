param([Parameter(Mandatory=$true)][string]$StageDirectory)
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) { throw 'Use PowerShell 7 (pwsh); no deployment performed.' }
if ($env:DSN_DEPLOY_CONFIRMATION -cne 'APPROVE PROTECTED CANDIDATE') { throw 'Explicit protected deployment approval required.' }
$target = $env:DSN_TARGET
if ($target -notin @('preview','production-candidate')) { throw 'Invalid target.' }
$expected = if ($target -eq 'preview') { 'develop' } else { 'main' }
$branch = if ($env:GITHUB_REF) { $env:GITHUB_REF -replace '^refs/heads/','' } else { (& git branch --show-current).Trim() }
if ($branch -ne $expected) { throw "Release requires branch $expected." }
$dirty = @(& git status --porcelain=v1 --untracked-files=all)
if ($LASTEXITCODE -ne 0 -or $dirty.Count -ne 0) { throw 'Release checkout must be clean.' }
if (-not $env:VERCEL_TOKEN -or -not $env:VERCEL_SCOPE -or $env:VERCEL_TEAM_ID -notmatch '^team_[A-Za-z0-9]+$' -or
    $env:VERCEL_CLI_VERSION -notmatch '^\d+\.\d+\.\d+$' -or -not $env:DSN_WEB_BYPASS -or -not $env:DSN_AI_BYPASS) { throw 'Missing validated Vercel release configuration.' }
if ($env:DSN_WEB_PROJECT_ID -eq $env:DSN_AI_PROJECT_ID) { throw 'Web and AI project IDs must differ.' }

# Check project protection before sending source code. No Git link, implicit
# project creation or protection setting changes are permitted.
function Assert-ProtectedProject([string]$projectId) {
    if ($projectId -notmatch '^prj_[A-Za-z0-9]+$') { throw 'Invalid Vercel project ID.' }
    $uri = "https://api.vercel.com/v9/projects/$projectId" + '?teamId=' + $env:VERCEL_TEAM_ID
    try {
        $project = Invoke-RestMethod -Uri $uri -Headers @{ Authorization = "Bearer $env:VERCEL_TOKEN" } -MaximumRedirection 0 -TimeoutSec 20
    } catch { throw 'Vercel project verification failed; nothing uploaded.' }
    if ($project.id -ne $projectId -or $project.ssoProtection.deploymentType -ne 'all' -or $project.link) {
        throw 'Project must already exist, be unlinked from Git, and have All Deployments Vercel Authentication.'
    }
    if ($project.optionsAllowlist -and $project.optionsAllowlist.paths.Count -gt 0) {
        throw 'Remove deployment protection OPTIONS exceptions before protected candidate testing.'
    }
}
Assert-ProtectedProject $env:DSN_AI_PROJECT_ID
Assert-ProtectedProject $env:DSN_WEB_PROJECT_ID

$stage = (Resolve-Path -LiteralPath $StageDirectory).Path
$cli = if ($IsWindows) { 'npx.cmd' } else { 'npx' }
function Invoke-ProtectedDeploy([string]$directory, [string]$projectId, [string[]]$extra) {
    $arguments = @('--yes', "--package=vercel@$env:VERCEL_CLI_VERSION", '--', 'vercel', 'deploy',
        '--cwd', $directory, '--project', $projectId, '--scope', $env:VERCEL_SCOPE,
        '--token', $env:VERCEL_TOKEN, '--yes')
    if ($target -eq 'production-candidate') { $arguments += @('--prod','--skip-domain') }
    else { $arguments += @('--target','preview') }
    $arguments += $extra
    $result = @(& $cli @arguments)
    if ($LASTEXITCODE -ne 0) { throw 'Protected Vercel deployment failed; not promoted.' }
    $urls = @($result | Where-Object { $_ -match '^https://[a-z0-9-]+\.vercel\.app/?$' })
    if ($urls.Count -ne 1) { throw 'Could not verify immutable deployment URL.' }
    return $urls[0].TrimEnd('/')
}
function Assert-Private([string]$url) {
    $r = Invoke-WebRequest -Uri "$url/health" -SkipHttpErrorCheck -MaximumRedirection 0 -TimeoutSec 20
    if ($r.StatusCode -notin @(401,403,302,303,307,308)) { throw 'Protection probe did not reject unauthenticated access; STOP and secure project.' }
}
function Invoke-Health([string]$url, [string]$bypass) {
    $r = Invoke-RestMethod -Uri "$url/health" -Headers @{ 'x-vercel-protection-bypass' = $bypass } -MaximumRedirection 0 -TimeoutSec 30
    if (-not $r) { throw 'Health probe failed.' }
    return $r
}
# AI generation remains disabled even on a regular protected preview candidate.
$aiUrl = Invoke-ProtectedDeploy (Join-Path $stage 'ai') $env:DSN_AI_PROJECT_ID @('--env','APP_ENV=production','--env','SEMANTIC_MODE=disabled')
Assert-Private $aiUrl
$aiHealth = Invoke-Health $aiUrl $env:DSN_AI_BYPASS
if ($aiHealth.status -ne 'healthy') { throw 'AI liveness response invalid.' }
$webUrl = Invoke-ProtectedDeploy (Join-Path $stage 'web') $env:DSN_WEB_PROJECT_ID @('--env', "AI_SERVICE_URL=$aiUrl", '--env', 'AI_ENABLED=true')
Assert-Private $webUrl
$webHealth = Invoke-Health $webUrl $env:DSN_WEB_BYPASS
if (-not $webHealth.success -or $webHealth.data.status -ne 'ok') { throw 'Web liveness response invalid.' }
$h = @{'x-vercel-protection-bypass' = $env:DSN_WEB_BYPASS}
foreach ($name in @('profile','projects','skills','experience','education','certifications')) {
    $r = Invoke-RestMethod -Uri "$webUrl/api/v1/$name" -Headers $h -MaximumRedirection 0 -TimeoutSec 30
    if (-not $r.success) { throw "Portfolio readiness check failed: $name" }
}
$greeting = Invoke-RestMethod -Uri "$webUrl/api/v1/chat" -Method Post -ContentType 'application/json' -Body '{"question":"Hello"}' -Headers $h -MaximumRedirection 0 -TimeoutSec 90
if (-not $greeting.success -or $greeting.data.status -ne 'answered') { throw 'DOT readiness check failed.' }

Write-Host "Protected web candidate: $webUrl"
Write-Host "Protected AI candidate: $aiUrl"
Write-Host 'Protected liveness and bounded readiness smoke checks passed. No public promotion performed.'
