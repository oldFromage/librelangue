#Requires -Version 5.1
<#
.SYNOPSIS
    Creates a Desktop shortcut that launches librelangue with pythonw.exe
    (no console window).

.DESCRIPTION
    All paths are derived from this script's location, so re-running it
    after moving the project folder recreates a working shortcut.

    Prerequisite: the Windows venv exists at .venv\Scripts\pythonw.exe
    (see README "Setup").
#>

$ErrorActionPreference = 'Stop'

$ProjectDir = $PSScriptRoot
$PythonW    = Join-Path $ProjectDir '.venv\Scripts\pythonw.exe'
$AppPy      = Join-Path $ProjectDir 'app.py'

if (-not (Test-Path -LiteralPath $PythonW)) {
    throw "pythonw.exe not found at '$PythonW'. Set up the venv first (see README 'Setup')."
}

if (-not (Test-Path -LiteralPath $AppPy)) {
    throw "app.py not found at '$AppPy'."
}

$Desktop = [Environment]::GetFolderPath('Desktop')

if (-not $Desktop -or -not (Test-Path -LiteralPath $Desktop)) {
    throw "Could not determine the Desktop folder."
}

$ShortcutPath = Join-Path $Desktop 'librelangue.lnk'

$Shell             = New-Object -ComObject WScript.Shell
$Shortcut          = $Shell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath       = $PythonW
$Shortcut.Arguments        = '"{0}"' -f $AppPy
$Shortcut.WorkingDirectory = $ProjectDir
$Shortcut.IconLocation     = "$PythonW,0"
$Shortcut.Description      = 'librelangue : quiz de langues'
$Shortcut.Save()

Write-Host "Created shortcut: $ShortcutPath"
Write-Host "Target:           $PythonW `"$AppPy`""
Write-Host "Working folder:   $ProjectDir"
