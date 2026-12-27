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
# Whether the mouse button went down on the first button, while it was on.
$script:pressed = $false
# A key raises Click, but never MouseDown or MouseClick (D-237).
$first.add_MouseDown({
    param($from, $mouse)
    $script:pressed = $from.Enabled -and $mouse.Button -eq 'Left'
  })
$first.add_MouseClick({
    param($from, $mouse)
    if ($script:pressed -and $mouse.Button -eq 'Left') {
      $script:clicked = $true
      $form.Close()
    }
  })
$cancel.add_Click({ $form.Close() })

# Whether the window is the one the owner works in. Form.ActiveForm asks Windows.
function Test-Focus { [System.Windows.Forms.Form]::ActiveForm -eq $form }

# The first button comes on 1.5 seconds after the window got the focus, and goes off when it loses it (D-234).
$script:focused = $false
$script:away = $false
$delay = [System.Windows.Forms.Timer]::new()
$delay.Interval = 1500
$delay.add_Tick({
    if (-not $script:focused) { return }
    # A window can be its program's active one while another program has the focus.
    # Once the focus is there, one whole delay is counted again.
    if (-not (Test-Focus)) { $script:away = $true }
    elseif ($script:away) { $script:away = $false }
    else {
      $delay.Stop()
      $first.Enabled = $true
    }
  })
$form.add_Activated({
    $script:focused = $true
    $script:away = -not (Test-Focus)
    $first.Enabled = $false
    $delay.Stop()
    $delay.Start()
  })
$form.add_Deactivate({
    $script:focused = $false
    $script:pressed = $false
    $delay.Stop()
    $first.Enabled = $false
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
function Invoke-Mouse($name, $button) {
  Invoke-Handler $first $name ([System.Windows.Forms.MouseEventArgs]::new($button, 1, 0, 0, 0))
}
function Invoke-Click($button) {
  Invoke-Mouse 'OnMouseDown' $button
  Invoke-Mouse 'OnMouseClick' $button
}
function Invoke-Key($key) {
  Invoke-Handler $first 'OnKeyDown' ([System.Windows.Forms.KeyEventArgs]::new($key))
  Invoke-Handler $first 'OnKeyUp' ([System.Windows.Forms.KeyEventArgs]::new($key))
}
# The delay timer runs out, or the window gets or loses the focus.
function Invoke-Tick { Invoke-Handler $delay 'OnTick' ([System.EventArgs]::Empty) }
function Invoke-Focus($name) { Invoke-Handler $form $name ([System.EventArgs]::Empty) }
function Get-State { [ordered]@{ on = $first.Enabled; running = $delay.Enabled } }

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
$steps = [ordered]@{ realFocus = Test-Focus; opened = Get-State }
# No window is shown, so from here on the tests say whether it has the focus.
function Test-Focus { $script:pretend }
$script:pretend = $true
Invoke-Tick
$steps.tickBeforeAnyFocus = Get-State
Invoke-Focus 'OnActivated'
$steps.activated = Get-State
Invoke-Tick
$steps.afterDelay = Get-State
Invoke-Focus 'OnDeactivate'
$steps.deactivated = Get-State
Invoke-Tick
$steps.tickAfterDeactivate = Get-State
Invoke-Focus 'OnActivated'
$steps.back = Get-State
Invoke-Click 'Left'
$steps.clickThatBringsItBack = $script:clicked
Invoke-Tick
$steps.backAfterDelay = Get-State
Invoke-Mouse 'OnMouseDown' 'Left'
Invoke-Focus 'OnDeactivate'
Invoke-Focus 'OnActivated'
Invoke-Tick
Invoke-Mouse 'OnMouseClick' 'Left'
$steps.pressedAcrossSwitch = $script:clicked
$script:pretend = $false
Invoke-Focus 'OnDeactivate'
Invoke-Focus 'OnActivated'
Invoke-Tick
$steps.elsewhere = Get-State
$script:pretend = $true
Invoke-Tick
$steps.firstTickBack = Get-State
Invoke-Tick
$steps.secondTickBack = Get-State
$script:pretend = $false
Invoke-Focus 'OnDeactivate'
Invoke-Focus 'OnActivated'
$script:pretend = $true
Invoke-Tick
$steps.focusDuringDelay = Get-State
Invoke-Tick
$steps.fullDelayWithFocus = Get-State

# The button is on now.
$seen = [ordered]@{ atStart = $script:clicked }
Invoke-Handler $first 'OnClick' ([System.EventArgs]::Empty)
$seen.afterKey = $script:clicked
Invoke-Key ([System.Windows.Forms.Keys]::Space)
$seen.afterSpace = $script:clicked
Invoke-Key ([System.Windows.Forms.Keys]::Enter)
$seen.afterEnter = $script:clicked
Invoke-Click 'Right'
$seen.afterRight = $script:clicked
Invoke-Click 'Left'
$seen.afterLeft = $script:clicked
Invoke-Handler $limit 'OnTick' ([System.EventArgs]::Empty)
$seen.afterLimit = $script:clicked
$parts.clicked = $seen
$parts.steps = $steps
$parts.places = $places
$parts.widest = $widest
$parts.view = $view

$out = Microsoft.PowerShell.Utility\ConvertTo-Json -InputObject $parts -Compress -Depth 6
[System.Console]::Out.Write([System.Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($out)))
exit 3
