param(
    [Parameter(Mandatory=$true)][string]$WebUrl,
    [Parameter(Mandatory=$true)][string]$AIUrl
)
# Run only on an explicitly approved protected candidate. Secrets are already
# in environment variables; never provide bypass secrets in URLs or chat.
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) { throw 'Requires PowerShell 7.' }
if ($WebUrl -notmatch '^https://[a-z0-9-]+\.vercel\.app$' -or $AIUrl -notmatch '^https://[a-z0-9-]+\.vercel\.app$') { throw 'Use immutable Vercel candidate origins.' }
if (-not $env:DSN_WEB_BYPASS -or -not $env:DSN_AI_BYPASS) { throw 'Missing approved bypass secrets.' }
$webHeaders = @{'x-vercel-protection-bypass'=$env:DSN_WEB_BYPASS}
$aiHeaders = @{'x-vercel-protection-bypass'=$env:DSN_AI_BYPASS}
function Check([string]$Label, [string]$Url, [hashtable]$Headers, [int]$Expected) {
    $r = Invoke-WebRequest -Uri $Url -Headers $Headers -SkipHttpErrorCheck -MaximumRedirection 0 -TimeoutSec 30
    if ($r.StatusCode -ne $Expected) { throw "FAILED: $Label HTTP $($r.StatusCode)" }
    Write-Host "PASS: $Label"
    return $r
}
foreach ($route in @('/','/work','/work/software','/work/photography','/work/video','/education','/certifications')) {
    $r = Check "SPA $route" "$WebUrl$route" $webHeaders 200
    if ($r.Content -notmatch '<app-root' -or $r.Headers['Content-Type'] -notmatch 'text/html') {
        throw "Wrong SPA HTML: $route"
    }
}
$null = Check 'Unknown API remains JSON 404' "$WebUrl/api/v1/not-a-route" $webHeaders 404
$null = Check 'Swagger disabled' "$WebUrl/api-docs" $webHeaders 404
$null = Check 'FastAPI docs disabled' "$AIUrl/docs" $aiHeaders 404
$bad = Invoke-WebRequest -Uri "$AIUrl/api/v1/chat" -Method Post -ContentType application/json -Body '{"question":"Hello"}' -Headers $aiHeaders -SkipHttpErrorCheck -MaximumRedirection 0
if ($bad.StatusCode -ne 401) { throw 'Direct unauthenticated AI request was not rejected.' }
Write-Host 'PASS: Direct AI auth requirement'
$badOrigin = @{'x-vercel-protection-bypass'=$env:DSN_WEB_BYPASS; Origin='https://unapproved.example'}
$r = Invoke-WebRequest -Uri "$WebUrl/api/v1/profile" -Headers $badOrigin -SkipHttpErrorCheck -MaximumRedirection 0
if ($r.StatusCode -ne 403) { throw 'Unapproved origin was not rejected.' }
Write-Host 'PASS: Unapproved Origin rejected'
Write-Host 'Protected HTTP smoke complete; browser/cross-browser and screenshot review still required.'
