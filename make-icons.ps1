# Regenerates the PWA app icons from the globe-and-Bible church logo.
# Run: powershell -File .\make-icons.ps1
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$srcPath = Join-Path $root "images\logo-book.png"
$src = [System.Drawing.Image]::FromFile($srcPath)

foreach ($size in 192, 512) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $pad = [int]($size * 0.06)
  $target = $size - (2 * $pad)
  $scale = [Math]::Min($target / $src.Width, $target / $src.Height)
  $w = [int]($src.Width * $scale)
  $h = [int]($src.Height * $scale)
  $x = [int](($size - $w) / 2)
  $y = [int](($size - $h) / 2)
  $g.DrawImage($src, (New-Object System.Drawing.Rectangle($x, $y, $w, $h)))
  $g.Dispose()
  $out = Join-Path $root "images\icon-$size.png"
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Host "Updated $out"
}
$src.Dispose()
Write-Host "Done. Reload the site (or bump CACHE in sw.js) to see the new icon."
