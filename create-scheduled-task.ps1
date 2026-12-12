# Create Scheduled Task for Vercel Deployment
# Run as Administrator

$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument '-ExecutionPolicy Bypass -File "C:\Jay Jalaram Dashboard\deploy-scheduled.ps1"'
$trigger = New-ScheduledTaskTrigger -Daily -At '06:00'
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -RunOnlyIfNetworkAvailable

Register-ScheduledTask -TaskName 'Vercel Deploy - Jay Jalaram' -Action $action -Trigger $trigger -Settings $settings -User 'SYSTEM' -RunLevel Highest -Force

Write-Host "Scheduled task created successfully!" -ForegroundColor Green
Get-ScheduledTask -TaskName 'Vercel Deploy - Jay Jalaram'