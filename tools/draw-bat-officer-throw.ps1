# Rebuild the normal shoulder-throw atlas from the original runner pixels and the new officer.
# Coordinates are in the original 1774�887 layout so the live animation keeps its pivots.
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$runnerPath = Join-Path $root 'CodexAsset/shoulder-throw-pair-v2.png'
$officerPath = Join-Path $root 'CodexAsset/pixelod/bat-officer-fullbody.sheet.png'
$outputPath = Join-Path $root 'CodexAsset/shoulder-throw-bat-officer.png'

# Runner masks trace the hair, hands and outfit where they overlap the retired officer.
$masks = @(
  '22,178 144,176 185,211 182,247 204,262 216,277 212,294 188,299 170,310 193,389 199,435 21,444',
  '436,216 484,221 484,209 510,208 511,226 535,243 532,280 555,296 553,332 581,379 602,420 606,438 433,441 427,370 438,325 444,285 427,265',
  '779,245 796,246 797,236 816,237 816,248 845,243 868,251 880,269 898,267 905,284 898,304 931,322 943,376 966,412 967,440 775,440 777,391 803,382 806,356 798,332 791,304 780,293',
  '1143,233 1162,234 1169,226 1198,225 1214,218 1252,213 1278,222 1287,244 1286,263 1308,280 1311,329 1342,393 1352,438 1155,438 1155,408 1179,387 1186,341 1188,305 1161,293 1147,276',
  '1528,295 1543,282 1536,263 1547,238 1563,234 1569,216 1607,196 1633,201 1641,225 1640,244 1650,263 1644,279 1673,302 1682,350 1720,401 1731,437 1526,439 1526,403 1552,381 1562,341 1542,316 1526,313',
  '137,686 140,662 157,640 174,623 198,605 236,607 254,630 256,654 275,658 288,672 279,694 284,708 300,759 330,807 338,840 125,841 130,812 154,784 164,747 145,754 139,745 144,725 154,718',
  '490,697 490,644 503,625 550,603 588,608 604,629 609,654 637,659 651,678 649,727 670,777 698,810 690,842 510,840 521,809 541,784 544,753 535,734 524,750 511,751 508,744 513,725',
  '867,633 885,619 932,606 971,616 989,647 986,664 1008,674 1020,695 1013,732 1016,767 1047,797 1051,842 959,842 957,808 924,804 906,787 903,777 903,753 881,764 868,761 860,743 870,733 886,714 864,694 857,674',
  '1250,623 1279,609 1331,605 1370,615 1391,648 1388,685 1396,699 1396,726 1370,743 1364,775 1383,811 1385,840 1288,841 1290,818 1285,797 1264,803 1259,788 1279,763 1268,741 1253,727 1249,702 1254,680',
  '1604,603 1640,591 1699,595 1734,609 1757,635 1765,675 1761,711 1721,746 1708,781 1706,806 1686,833 1612,842 1609,826 1624,802 1643,775 1620,764 1602,739 1601,705 1605,679'
)
# Atlas pose, registered hip x/y, clockwise rotation, scale, and horizontal reflection.
$poses = @(
  @(0,255,347,0,4.5,1),
  @(2,567,347,-7,4.5,1),
  @(11,899,235,-65,4.5,1),
  @(10,1231,175,-112,4.5,1),
  @(12,1571,146,-151,4.5,1),
  @(13,99,660,-164,4.5,1),
  @(15,454,748,-5,4.5,-1),
  @(16,821,751,0,4.5,-1),
  @(16,1171,751,0,4.5,-1),
  @(16,1538,751,0,4.5,-1)
)
# The captured sleeve stays connected to the runner's hand through the lift.
$grips = @(
  $null,
  '556,274 530,239 500,224',
  '833,231 799,239 807,259',
  '1176,227 1149,233 1164,253',
  '1553,266 1529,278 1545,299',
  '88,712 127,713 152,736',
  '478,781 493,751 523,735',
  '793,795 829,759 877,748',
  $null,
  $null
)
$ink = [Drawing.Pen]::new([Drawing.Color]::FromArgb(10,17,30),21)
$sleeve = [Drawing.Pen]::new([Drawing.Color]::FromArgb(34,57,80),13)
$stitch = [Drawing.Pen]::new([Drawing.Color]::FromArgb(68,103,126),4)

# Frame barriers match the measured layout in src/judo-layout.js.
$cuts = @(@(0,355,710,1064,1419,1774), @(0,340,697,1046,1402,1774))
$runner = [Drawing.Bitmap]::new($runnerPath)
$officer = [Drawing.Bitmap]::new($officerPath)
$sheet = [Drawing.Bitmap]::new(1774,887,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [Drawing.Graphics]::FromImage($sheet)
$graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$graphics.PixelOffsetMode = [Drawing.Drawing2D.PixelOffsetMode]::Half
try {
  for ($i = 0; $i -lt $poses.Count; $i++) {
    $row = [int][Math]::Floor($i / 5)
    $column = $i % 5
    $cellX = $cuts[$row][$column]
    $cellW = $cuts[$row][$column + 1] - $cellX
    $cellY = 444 * $row
    $cell = [Drawing.Rectangle]::new($cellX,$cellY,$cellW,443)
    $graphics.ResetClip()
    $graphics.SetClip($cell)
    $frame,$x,$y,$rotation,$scale,$flip = $poses[$i]
    $chip = [Drawing.Rectangle]::new(($frame % 9) * 66,[int][Math]::Floor($frame / 9) * 58,66,58)
    $graphics.TranslateTransform($x,$y)
    $graphics.RotateTransform($rotation)
    $graphics.ScaleTransform($scale * $flip,$scale)
    $graphics.DrawImage($officer,[Drawing.Rectangle]::new(-37,-36,66,58),$chip,[Drawing.GraphicsUnit]::Pixel)
    $graphics.ResetTransform()

    if ($grips[$i]) {
      $arm = [Drawing.Point[]]@($grips[$i].Split(' ') | ForEach-Object {
        $ax,$ay = $_.Split(',')
        [Drawing.Point]::new([int]$ax,[int]$ay)
      })
      $graphics.DrawLines($ink,$arm)
      $graphics.DrawLines($sleeve,$arm)
      $graphics.DrawLine($stitch,$arm[0],$arm[1])
    }

    $polygon = [Drawing.Point[]]@($masks[$i].Split(' ') | ForEach-Object {
      $px,$py = $_.Split(',')
      [Drawing.Point]::new([int]$px,[int]$py)
    })
    $path = [Drawing.Drawing2D.GraphicsPath]::new()
    try {
      $path.AddPolygon($polygon)
      $graphics.SetClip($path,[Drawing.Drawing2D.CombineMode]::Intersect)
      $graphics.DrawImageUnscaled($runner,0,0)
    } finally { $path.Dispose() }
  }
  $sheet.Save($outputPath,[Drawing.Imaging.ImageFormat]::Png)
} finally {
  $ink.Dispose(); $sleeve.Dispose(); $stitch.Dispose()
  $graphics.Dispose(); $sheet.Dispose(); $runner.Dispose(); $officer.Dispose()
}
