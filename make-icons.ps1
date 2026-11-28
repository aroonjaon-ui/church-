# Regenerates the PWA app icons from the globe-and-Bible church logo.
# Run: powershell -ExecutionPolicy Bypass -File .\make-icons.ps1
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$srcPath = Join-Path $root "images\logo-book.png"
$src = [System.Drawing.Image]::FromFile($srcPath)
$bg = [System.Drawing.Color]::FromArgb(246, 228, 243) # site theme pink

function New-Icon([int]$size, [double]$fraction, [string]$name) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear($bg)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $target = [int]($size * $fraction)
  $scale = [Math]::Min($target / $src.Width, $target / $src.Height)
  $w = [int]($src.Width * $scale)
  $h = [int]($src.Height * $scale)
  $x = [int](($size - $w) / 2)
  $y = [int](($size - $h) / 2)
  $g.DrawImage($src, (New-Object System.Drawing.Rectangle($x, $y, $w, $h)))
  $g.Dispose()
  $out = Join-Path $root ("images\" + $name)
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Host "Updated $out"
}

New-Icon 192 0.84 "icon-192.png"
New-Icon 512 0.84 "icon-512.png"
New-Icon 512 0.62 "icon-maskable-512.png"
$src.Dispose()
Write-Host "Done. Bump CACHE in sw.js to refresh installed apps."
