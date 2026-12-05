param(
    [string]$Database = "database/database.sqlite",
    [string]$Target = "storage/backups"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $Database)) {
    throw "Database not found: $Database"
}

New-Item -ItemType Directory -Force -Path $Target | Out-Null

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = Join-Path $Target "ventra-$stamp.sqlite"

Copy-Item -Path $Database -Destination $backup -Force

Write-Output $backup
