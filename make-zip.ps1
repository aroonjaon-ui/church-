# Builds a shareable zip WITHOUT the secret .env file.
# Run: powershell -File .\make-zip.ps1
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$parent = Split-Path -Parent $root
$zip = Join-Path $parent "greater-light-mission-admin.zip"
$stage = Join-Path $env:TEMP "glm-zip-stage"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Path (Join-Path $stage "greater-light-mission") -Force | Out-Null
Copy-Item -Path (Join-Path $root "*") -Destination (Join-Path $stage "greater-light-mission") -Recurse -Force
$secret = Join-Path $stage "greater-light-mission\.env"
if (Test-Path $secret) { Remove-Item $secret -Force }
if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path (Join-Path $stage "greater-light-mission") -DestinationPath $zip -CompressionLevel Optimal
Remove-Item $stage -Recurse -Force
Write-Host "Created: $zip  (.env excluded - keep your API key private)"
