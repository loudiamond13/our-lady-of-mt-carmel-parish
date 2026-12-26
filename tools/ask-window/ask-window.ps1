# The window of ask-window.mjs: the lines of a script and two buttons (D-224).
# Only a left click of the mouse on the first button answers yes.
# With any argument the window is built and never shown, for the tests, and the answer is never a yes.
# Keep this file ASCII: Windows PowerShell reads a file with no BOM as ANSI.
$describe = $args.Count -gt 0
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
trap {
  [System.Console]::Error.WriteLine($_.Exception.Message)
  exit 2
}
# Modules are loaded only from the folder of PowerShell itself, and each of their commands is named with its module.
$env:PSModulePath = [System.IO.Path]::Combine($PSHOME, 'Modules')

[void][System.Reflection.Assembly]::Load('System.Windows.Forms, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b77a5c561934e089')
[void][System.Reflection.Assembly]::Load('System.Drawing, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b03f5f7f11d50a3a')
[System.Windows.Forms.Application]::EnableVisualStyles()

# Text from outside is only ever data.
$json = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String($env:OLMCP_ASK))
$data = Microsoft.PowerShell.Utility\ConvertFrom-Json -InputObject $json

$form = [System.Windows.Forms.Form]::new()
$form.Text = $data.title
$form.StartPosition = 'Manual'
$form.TopMost = $true
$form.MinimizeBox = $false

$text = [System.Windows.Forms.TextBox]::new()
$text.Multiline = $true
$text.ReadOnly = $true
$text.WordWrap = $false
$text.ScrollBars = 'Both'
$text.Dock = 'Fill'
$text.Font = [System.Drawing.Font]::new('Consolas', 10)
$text.Text = $data.rows -join "`r`n"

$first = [System.Windows.Forms.Button]::new()
$first.Text = $data.button
$first.AutoSize = $true
$first.TabStop = $false
$first.Enabled = $false

$cancel = [System.Windows.Forms.Button]::new()
$cancel.Text = 'Cancel'
$cancel.AutoSize = $true

$panel = [System.Windows.Forms.FlowLayoutPanel]::new()
$panel.Dock = 'Bottom'
$panel.FlowDirection = 'RightToLeft'
$panel.Height = 44
$panel.Controls.Add($cancel)
$panel.Controls.Add($first)

# The box that fills the rest is added first.
$form.Controls.Add($text)
$form.Controls.Add($panel)
# Esc is Cancel. There is no accept button, and the focus starts on Cancel.
$form.CancelButton = $cancel
$form.ActiveControl = $cancel

# Keeps the whole window inside the working area, so both buttons can be seen on a small screen too.
function Set-Place($area) {
  $form.ClientSize = [System.Drawing.Size]::new(900, 520)
  $width = [System.Math]::Min($form.Width, $area.Width)
  $height = [System.Math]::Min($form.Height, $area.Height)
  $left = $area.X + [int](($area.Width - $width) / 2)
  $top = $area.Y + [int](($area.Height - $height) / 2)
  $form.Bounds = [System.Drawing.Rectangle]::new($left, $top, $width, $height)
}
# The screen with the mouse pointer.
$area = [System.Windows.Forms.Screen]::FromPoint([System.Windows.Forms.Cursor]::Position).WorkingArea
Set-Place $area

$script:clicked = $false
# A key raises Click, but never MouseClick.
$first.add_MouseClick({
    param($from, $mouse)
    if ($mouse.Button -eq 'Left') {
      $script:clicked = $true
      $form.Close()
    }
  })
$cancel.add_Click({ $form.Close() })

# The first button is off for a moment, so a click meant for another program cannot land on it.
$delay = [System.Windows.Forms.Timer]::new()
$delay.Interval = 1500
$delay.add_Tick({
    $delay.Stop()
    $first.Enabled = $true
  })
# No answer in 10 minutes is a no.
$limit = [System.Windows.Forms.Timer]::new()
$limit.Interval = 600000
$limit.add_Tick({
    $limit.Stop()
    $script:clicked = $false
    $form.Close()
  })
$form.add_Shown({
    $form.Activate()
    [void]$cancel.Focus()
    $delay.Start()
    $limit.Start()
  })

# Writes the exact bytes of the answer, with no line end.
function Send-Answer($word, $code) {
  $bytes = [System.Text.Encoding]::ASCII.GetBytes($word + ':' + $data.nonce)
  $output = [System.Console]::OpenStandardOutput()
  $output.Write($bytes, 0, $bytes.Length)
  $output.Flush()
  exit $code
}

if (-not $describe) {
  [void]$form.ShowDialog()
  if ($script:clicked) { Send-Answer 'yes' 0 }
  Send-Answer 'no' 1
}

# From here on only for the tests. Nothing was shown, and nothing here answers.
function Invoke-Handler($target, $name, $argument) {
  $flags = [System.Reflection.BindingFlags]'Instance, NonPublic'
  [void]$target.GetType().GetMethod($name, $flags).Invoke($target, [object[]]@($argument))
}
function Invoke-Mouse($button) {
  Invoke-Handler $first 'OnMouseClick' ([System.Windows.Forms.MouseEventArgs]::new($button, 1, 0, 0, 0))
}

function Get-Box($x, $y, $width, $height) {
  [ordered]@{ x = $x; y = $y; width = $width; height = $height }
}
# Where the window and its buttons are now.
function Get-Place($within) {
  $form.PerformLayout()
  $panel.PerformLayout()
  [ordered]@{
    area    = Get-Box $within.X $within.Y $within.Width $within.Height
    window  = Get-Box $form.Left $form.Top $form.Width $form.Height
    client  = Get-Box 0 0 $form.ClientSize.Width $form.ClientSize.Height
    buttons = @(foreach ($button in @($first, $cancel)) {
        Get-Box ($panel.Left + $button.Left) ($panel.Top + $button.Top) $button.Width $button.Height
      })
  }
}

$places = [ordered]@{ screen = Get-Place $area }
# The width of the widest row, and the room for it beside the scroll bar.
$flags = [System.Windows.Forms.TextFormatFlags]'NoPadding, NoPrefix, SingleLine'
$room = [System.Drawing.Size]::new(100000, 100)
$widest = 0
foreach ($row in $data.rows) {
  $widest = [System.Math]::Max($widest, [System.Windows.Forms.TextRenderer]::MeasureText($row, $text.Font, $room, $flags).Width)
}
$view = $text.Width - [System.Windows.Forms.SystemInformation]::VerticalScrollBarWidth - 8
$small = [System.Drawing.Rectangle]::new(100, 50, 911, 512)
Set-Place $small
$places.small = Get-Place $small

$parts = [ordered]@{
  title             = $form.Text
  text              = $text.Text
  multiline         = $text.Multiline
  readOnly          = $text.ReadOnly
  scrollBars        = $text.ScrollBars.ToString()
  wordWrap          = $text.WordWrap
  topMost           = $form.TopMost
  buttons           = @($first.Text, $cancel.Text)
  focus             = $form.ActiveControl.Text
  cancelButton      = $form.CancelButton.Text
  hasAcceptButton   = $null -ne $form.AcceptButton
  firstTabStop      = $first.TabStop
  firstEnabled      = $first.Enabled
  delayMilliseconds = $delay.Interval
  limitMilliseconds = $limit.Interval
}
$seen = [ordered]@{ atStart = $script:clicked }
Invoke-Handler $first 'OnClick' ([System.EventArgs]::Empty)
$seen.afterKey = $script:clicked
Invoke-Mouse 'Right'
$seen.afterRight = $script:clicked
Invoke-Mouse 'Left'
$seen.afterLeft = $script:clicked
Invoke-Handler $limit 'OnTick' ([System.EventArgs]::Empty)
$seen.afterLimit = $script:clicked
Invoke-Handler $delay 'OnTick' ([System.EventArgs]::Empty)
$parts.clicked = $seen
$parts.enabledAfterDelay = $first.Enabled
$parts.places = $places
$parts.widest = $widest
$parts.view = $view

$out = Microsoft.PowerShell.Utility\ConvertTo-Json -InputObject $parts -Compress -Depth 6
[System.Console]::Out.Write([System.Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($out)))
exit 3
