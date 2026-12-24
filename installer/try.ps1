# Install, look, open, uninstall, look again. Fails on the first thing that is wrong.
param([string]$Setup)
$ErrorActionPreference = 'Stop'
$url = 'https://kritz1723.github.io/teachkit/'
$dir = "$env:LOCALAPPDATA\Programs\ChalkLab"
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\ChalkLab'
$links = @((Join-Path ([Environment]::GetFolderPath('Programs')) 'ChalkLab.lnk'), (Join-Path ([Environment]::GetFolderPath('Desktop')) 'ChalkLab.lnk'))
$shell = New-Object -ComObject WScript.Shell
function Check($what, $ok) { if (-not $ok) { throw "FAILED: $what" }; Write-Host "ok  $what" }
$setupPath = (Resolve-Path $Setup).Path

foreach ($b in @(@('edge', 'msedge.exe'), @('chrome', 'chrome.exe'))) {
  $p = Start-Process $setupPath -ArgumentList '/S', "/BROWSER=$($b[0])" -Wait -PassThru
  Check "$($b[0]): setup finished" ($p.ExitCode -eq 0)
  foreach ($l in $links) {
    Check "$($b[0]): $l" (Test-Path $l)
    $s = $shell.CreateShortcut($l)
    Check "$($b[0]): opens with $($s.TargetPath)" ((Split-Path $s.TargetPath -Leaf) -eq $b[1] -and (Test-Path $s.TargetPath))
    Check "$($b[0]): opens the website" ($s.Arguments -eq "--app=$url")
  }
}
Check 'listed in Settings > Apps' ((Get-ItemProperty $key).DisplayName -eq 'ChalkLab')
Check 'icon is there' (Test-Path "$dir\chalklab.ico")

# Open it from the Start menu entry: a window called ChalkLab must appear.
Start-Process $links[0]
$title = ''
foreach ($i in 1..40) {
  Start-Sleep 1
  $title = (Get-Process chrome -ErrorAction SilentlyContinue | Where-Object MainWindowTitle | Select-Object -First 1).MainWindowTitle
  if ($title -like '*ChalkLab*') { break }
}
Check "window title: '$title'" ($title -like '*ChalkLab*')

$p = Start-Process "$dir\Uninstall.exe" -ArgumentList '/S' -Wait -PassThru
foreach ($i in 1..20) { if (-not (Test-Path $dir)) { break }; Start-Sleep 1 }
Check 'folder removed' (-not (Test-Path $dir))
Check 'shortcuts removed' (-not ($links | Where-Object { Test-Path $_ }))
Check 'no longer listed' (-not (Test-Path $key))
