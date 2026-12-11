# Update Vercel environment variables using Management API
# Project ID: prj_Bsx4kILMs3ZhhbFShsBYDwarRWwL

$projectId = "prj_Bsx4kILMs3ZhhbFShsBYDwarRWwL"
$orgId = "team_wRlQgfZ4Hk94hGppgJUC2cUB"

# Get CLI token for authentication
$tokenResponse = npx vercel tokens ls --json 2>&1 | ConvertFrom-Json
Write-Host "Tokens available: $($tokenResponse.Count)"

# Try to make API calls
$baseUri = "https://api.vercel.com/v1/projects/$projectId"

# Update DATABASE_URL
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
    $url = "https://api.vercel.com/v1/projects/$projectId/environment-variables"
    Write-Host "Updating DATABASE_URL via: $url"
    
    $response = Invoke-RestMethod -Uri $url -Method POST -Headers $headers -Body $body -ErrorAction Stop
    Write-Host "Success: DATABASE_URL updated"
    Write-Host ($response | ConvertTo-Json -Depth 10)
} catch {
    Write-Host "Error: $($_.Exception.Message)"
    
    # Try to get more details
    Write-Host "Status: $($_.Exception.Response.StatusCode)"
}

# Update VITE_CLERK_PUBLISHABLE_KEY
$body2 = @{
    key = "VITE_CLERK_PUBLISHABLE_KEY"
    value = "pk_test_c29saWQtdHVuYS0zMTYzLmNsZXJrLmFjY291bnRzLmRldg"
    target = @("production")
    type = "config"
} | ConvertTo-Json

try {
    $url = "https://api.vercel.com/v1/projects/$projectId/environment-variables"
    Write-Host "`nUpdating VITE_CLERK_PUBLISHABLE_KEY via: $url"
    
    $response2 = Invoke-RestMethod -Uri $url -Method POST -Headers $headers -Body $body2 -ErrorAction Stop
    Write-Host "Success: VITE_CLERK_PUBLISHABLE_KEY updated"
    Write-Host ($response2 | ConvertTo-Json -Depth 10)
} catch {
    Write-Host "Error: $($_.Exception.Message)"
    Write-Host "Status: $($_.Exception.Response.StatusCode)"
}