param(
    [Parameter(Mandatory = $true)]
    [string]$Backup,
    [string]$Database = "database/database.sqlite"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $Backup)) {
    throw "Backup not found: $Backup"
}

if (Test-Path $Database) {
    $safety = "$Database.before-restore"
    Copy-Item -Path $Database -Destination $safety -Force
    Write-Output "Safety copy: $safety"
}

Copy-Item -Path $Backup -Destination $Database -Force
Write-Output "Restored $Backup -> $Database"
