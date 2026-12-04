# VHS Terminal Recording Recipe for HarnessArmor
# Output: assets/demo.gif
Output assets/demo.gif

Set FontSize 14
Set FontFamily "JetBrains Mono"
Set Width 1200
Set Height 600
Set Padding 20
Set Theme "Catppuccin Mocha"

Type "npx @aroucadi/harness-armor audit ."
Sleep 500ms
Enter

Sleep 3s

Type "npm run example:custody"
Sleep 500ms
Enter

Sleep 5s
