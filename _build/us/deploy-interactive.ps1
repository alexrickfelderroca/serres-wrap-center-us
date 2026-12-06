# deploy-interactive.ps1 - publish to Hostinger without the FTP login ever being stored.
#
# Asks for host, user and password in the terminal (the password is read as a
# SecureString, not echoed, not written anywhere), lists the server first, finds the
# folder that really holds this site, and only then uploads.
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File _build\us\deploy-interactive.ps1
#   ... -Only .html                      # just the pages
#   ... -Only .html,assets/serres-us.css # pages + one asset
#
# Default -Only = what the 2026-12-06 commits changed ("studio is open", then the US
# line + WhatsApp): every HTML page plus the three contact scripts in assets/.
# ASCII only on purpose: PowerShell 5.1 mangles non-ASCII in .ps1 files.
#
# Host and user are not secret (hPanel > Websites > serreswrapcenter.com > Files >
# FTP Accounts shows them); pass them to skip those prompts. The password is always asked.
param(
  [string[]]$Only = @('.html', 'assets/business.js', 'assets/quote-form.js', 'assets/serres-enhance.js'),
  [string]$FtpHost = '',
  [string]$FtpUser = ''
)
$ErrorActionPreference = 'Continue'
Set-Location (Resolve-Path (Join-Path $PSScriptRoot '..\..'))

Write-Host ''
Write-Host 'SERRES US - upload to Hostinger over FTP'
Write-Host 'The login is used for this run only and is not saved anywhere.'
Write-Host ''
$h = $FtpHost
$u = $FtpUser
if (-not $h) { $h = Read-Host 'FTP host (hPanel > Files > FTP Accounts)' } else { Write-Host ('FTP host: ' + $h) }
if (-not $u) { $u = Read-Host 'FTP user' } else { Write-Host ('FTP user: ' + $u) }
$s = Read-Host 'FTP password (the one set in hPanel > FTP Accounts)' -AsSecureString
$b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
try {
  $p = [Runtime.InteropServices.Marshal]::PtrToStringAuto($b)

  Write-Host ''
  Write-Host 'Looking at the server first (nothing is uploaded yet)...'
  $l = & node _build/us/deploy-hostinger.js --list --host $h --user $u --pass $p
  $l | ForEach-Object { Write-Host $_ }

  # Parse the listing into sections and pick the folder that holds THIS site.
  $sections = @{}
  $cur = $null
  foreach ($line in $l) {
    if ($line -match '^/') { $cur = $line.Trim(); $sections[$cur] = @() }
    elseif ($cur -and $line -match '^\s{3}\S') { $sections[$cur] += $line }
  }
  $dir = $null
  foreach ($cand in @('/', '/public_html/', '/domains/serreswrapcenter.com/public_html/')) {
    if ($sections.ContainsKey($cand)) {
      $rows = $sections[$cand] -join "`n"
      if (($rows -match 'index\.html') -and ($rows -match 'contact')) { $dir = $cand; break }
    }
  }
  if (-not $dir) {
    Write-Host ''
    Write-Host 'STOP: no folder on this FTP account looks like the live site. Nothing uploaded.'
    Write-Host 'Check the host and user, or that this is the serreswrapcenter.com account.'
    exit 1
  }
  Write-Host ''
  Write-Host ('Site folder on the server: ' + $dir)

  $failed = 0
  foreach ($o in $Only) {
    Write-Host ''
    Write-Host ('Uploading: ' + $o)
    & node _build/us/deploy-hostinger.js --host $h --user $u --pass $p --dir $dir --only $o
    if ($LASTEXITCODE -ne 0) { $failed++ }
  }
  Write-Host ''
  if ($failed) {
    Write-Host ('DEPLOY FAILED for ' + $failed + ' group(s). Re-run: it overwrites, so it is safe.')
    exit 1
  }
  Write-Host 'DEPLOY OK - all files uploaded.'
}
finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b)
  $p = $null
  $s = $null
}
