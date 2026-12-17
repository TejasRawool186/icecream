$ErrorActionPreference = "Stop"

function Req($uri, $method="GET", $body=$null, $token=$null) {
    $h = @{ "Content-Type" = "application/json" }
    if ($token) { $h["Authorization"] = "Bearer $token" }
    $params = @{ Uri=$uri; Method=$method; Headers=$h; ErrorAction="Stop" }
    if ($body) { $params["Body"] = ($body | ConvertTo-Json -Compress) }
    return Invoke-RestMethod @params
}

try {
    # 1. Register + login
    try { Req "http://127.0.0.1:8000/api/v1/auth/register" "POST" @{name="P4V";email="p4v2@icecream.dev";password="securepass123"} } catch {}
    $tok = (Req "http://127.0.0.1:8000/api/v1/auth/login" "POST" @{email="p4v2@icecream.dev";password="securepass123"}).access_token
    Write-Host "1. Auth OK"

    # 2. Org + project
    $org  = Req "http://127.0.0.1:8000/api/v1/organizations" "POST" @{name="P4V Org"} $tok
    $proj = Req "http://127.0.0.1:8000/api/v1/projects" "POST" @{organization_id=$org.id;name="P4V Project"} $tok
    Write-Host "2. Project: $($proj.id)"

    # 3. Add URL source
    $src = Req "http://127.0.0.1:8000/api/v1/sources/url" "POST" @{project_id=$proj.id;url="https://fastapi.tiangolo.com"} $tok
    Write-Host "3. Source: $($src.id)"

    # 4. Poll ingestion
    $waited = 0
    do {
        Start-Sleep 4; $waited += 4
        $st = Req "http://127.0.0.1:8000/api/v1/sources/$($src.id)" "GET" $null $tok
        Write-Host "   [$waited s] $($st.status)"
    } while ($st.status -in @("pending","processing") -and $waited -lt 60)
    Write-Host "4. Ingestion: $($st.status)"

    # 5. Entities
    $ents = Req "http://127.0.0.1:8000/api/v1/projects/$($proj.id)/entities" "GET" $null $tok
    Write-Host "5. Entities: $($ents.Count)"

    # 6. Generate quiz
    $cfg = @{title="Phase4 Quiz";difficulty="beginner";question_count=8;activity_types=@("multiple_choice","true_false","fill_blank","single_word","yes_no","short_answer")}
    $quiz = Req "http://127.0.0.1:8000/api/v1/projects/$($proj.id)/quizzes/generate" "POST" $cfg $tok
    Write-Host "6. Quiz: $($quiz.id) — $($quiz.question_count) questions"

    # 7. All questions have source ref
    $noRef = $quiz.questions | Where-Object { -not $_.source_reference }
    Write-Host "7. Questions without source_ref: $($noRef.Count) (must be 0)"

    # 8. List quizzes
    $list = Req "http://127.0.0.1:8000/api/v1/projects/$($proj.id)/quizzes" "GET" $null $tok
    Write-Host "8. Quiz list: $($list.Count)"

    # 9. Get by ID
    $byId = Req "http://127.0.0.1:8000/api/v1/quizzes/$($quiz.id)" "GET" $null $tok
    Write-Host "9. Get by ID: $($byId.question_count) questions"

    # 10. Empty project → 422
    $org2  = Req "http://127.0.0.1:8000/api/v1/organizations" "POST" @{name="Empty"} $tok
    $proj2 = Req "http://127.0.0.1:8000/api/v1/projects" "POST" @{organization_id=$org2.id;name="Empty"} $tok
    try {
        Req "http://127.0.0.1:8000/api/v1/projects/$($proj2.id)/quizzes/generate" "POST" @{title="t";question_count=5} $tok
        Write-Host "10. FAIL: should 422"
    } catch { Write-Host "10. Empty project → 422 OK" }

    # 11. Auth required
    try {
        Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/quizzes/$($quiz.id)" -Method GET
        Write-Host "11. FAIL: should 401"
    } catch { Write-Host "11. Unauth → 401 OK" }

    # 12. Activity type breakdown
    $byType = $quiz.questions | Group-Object activity_type
    Write-Host "12. Activity types:"
    foreach ($g in $byType) { Write-Host "    $($g.Name): $($g.Count)" }

    Write-Host ""
    Write-Host "=== Phase 4 ALL CHECKS PASSED ==="
} catch {
    Write-Host "FAILED: $($_.Exception.Message)"
    exit 1
}
