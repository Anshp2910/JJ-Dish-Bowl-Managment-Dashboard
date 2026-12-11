# Update Vercel environment variables
$headers = @{
    "Authorization" = "Bearer test"
    "Content-Type" = "application/json"
}

$body = @{
    key = "DATABASE_URL"
    value = "postgresql://neondb_owner:npg_nGQYzkqj74WZ@ep-red-sound-bevwgqvb-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
    target = @("production")
    type = "encrypted"
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "https://api.vercel.com/v1/teams/anshp2910s-projects/projects/jay-jalaram-app/environment-variables" -Method POST -Headers $headers -Body $body
    Write-Host "DATABASE_URL update response:"
    $response | ConvertTo-Json -Depth 10
} catch {
    Write-Host "Error updating DATABASE_URL:"
    Write-Host $_.Exception.Message
}

$body2 = @{
    key = "VITE_CLERK_PUBLISHABLE_KEY"
    value = "pk_test_c29saWQtdHVuYS0zMTYzLmNsZXJrLmFjY291bnRzLmRldg"
    target = @("production")
    type = "config"
} | ConvertTo-Json

try {
    $response2 = Invoke-RestMethod -Uri "https://api.vercel.com/v1/teams/anshp2910s-projects/projects/jay-jalaram-app/environment-variables" -Method POST -Headers $headers -Body $body2
    Write-Host "`nVITE_CLERK_PUBLISHABLE_KEY update response:"
    $response2 | ConvertTo-Json -Depth 10
} catch {
    Write-Host "Error updating VITE_CLERK_PUBLISHABLE_KEY:"
    Write-Host $_.Exception.Message
}