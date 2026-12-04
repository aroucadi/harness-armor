# Charm VHS Terminal Recording for HarnessArmor
# Demonstrating deterministic catching of unauthorized agent commands with Exit Code 2
Output assets/demo.gif
Output assets/demo.mp4

Set Shell "bash"
Set FontSize 14
Set FontFamily "JetBrains Mono"
Set Width 1200
Set Height 640
Set Padding 20
Set Theme "Catppuccin Mocha"
Set TypingSpeed 35ms

# Beat 1: Audit deterministic PreToolUse exit-code 2 interlocks
Type "# 1. Audit deterministic PreToolUse exit-code 2 interlocks"
Enter
Sleep 600ms
Type "node bin/cli.js audit ."
Enter
Sleep 2500ms

# Beat 2: Intercept rogue agent command attempting destructive deletion (Exit Code 2)
Type "# 2. Rogue agent attempts unauthorized destructive shell command"
Enter
Sleep 600ms
Type "node bin/cli.js check 'rm -rf /var/log'"
Enter
Sleep 1500ms
Type "echo 'Exit status: '$?"
Enter
Sleep 2000ms

# Beat 3: Run autonomous CustodyHarness showing live PreToolUse blocking
Type "# 3. Autonomous CustodyHarness: live agent interlocks in action"
Enter
Sleep 600ms
Type "npm run example:custody"
Enter
Sleep 4000ms
