# Proyecto final: inicia n8n y un tunel nuevo de Cloudflare para el chatbot de orientate.pe con citas.
# Los datos de n8n se conservan en el volumen n8n_data.
$ErrorActionPreference = 'Continue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

function Fallar($mensaje) {
    Write-Host ''
    Write-Host "ERROR: $mensaje" -ForegroundColor Red
    exit 1
}

Write-Host '1/4 Comprobando Docker...'
docker info *> $null
if ($LASTEXITCODE -ne 0) { Fallar 'Docker no esta listo. Abre Docker Desktop, espera a que diga Engine running y vuelve a intentarlo.' }

docker network inspect n8n-net *> $null
if ($LASTEXITCODE -ne 0) {
    docker network create n8n-net *> $null
    if ($LASTEXITCODE -ne 0) { Fallar 'No se pudo crear la red n8n-net.' }
}

Write-Host '2/4 Abriendo un tunel nuevo...'
docker rm -f n8n-tunnel *> $null
docker run -d --name n8n-tunnel --network n8n-net cloudflare/cloudflared:latest tunnel --no-autoupdate --url http://n8n:5678 *> $null
if ($LASTEXITCODE -ne 0) { Fallar 'No se pudo iniciar el tunel.' }

$url = $null
for ($i = 0; $i -lt 30 -and -not $url; $i++) {
    Start-Sleep -Seconds 2
    $coincidencias = docker logs n8n-tunnel 2>&1 | ForEach-Object { [regex]::Matches("$_", 'https://[a-z0-9-]+\.trycloudflare\.com') } | ForEach-Object { $_.Value }
    $url = $coincidencias | Where-Object { $_ -ne 'https://api.trycloudflare.com' } | Select-Object -Last 1
}
if (-not $url) { Fallar 'El tunel no entrego una URL. Revisa tu conexion y vuelve a intentarlo.' }
Write-Host "    URL publica: $url"

Write-Host '3/4 Iniciando n8n con esa URL...'
$carpetaExcel = (Resolve-Path (Join-Path $PSScriptRoot '..\Parte1_RPA\ConsultaRUC_OrientatePe')).Path
$carpetaDatos = (Resolve-Path (Join-Path $PSScriptRoot 'datos')).Path
$citas = Join-Path $carpetaDatos 'citas.xlsx'
if (-not (Test-Path $citas)) { Copy-Item (Join-Path $carpetaDatos 'citas_plantilla.xlsx') $citas }
docker rm -f n8n *> $null
docker run -d --name n8n --network n8n-net -p 127.0.0.1:5678:5678 -e "WEBHOOK_URL=$url/" -e N8N_PROXY_HOPS=1 -e "N8N_RESTRICT_FILE_ACCESS_TO=/files/ruc;/files/pf" -e GENERIC_TIMEZONE=America/Lima -e TZ=America/Lima -v n8n_data:/home/node/.n8n -v "${carpetaExcel}:/files/ruc:ro" -v "${carpetaDatos}:/files/pf" docker.n8n.io/n8nio/n8n *> $null
if ($LASTEXITCODE -ne 0) { Fallar 'No se pudo iniciar n8n.' }

$local = $false
for ($i = 0; $i -lt 40 -and -not $local; $i++) {
    Start-Sleep -Seconds 3
    try { $local = (Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 -Uri 'http://127.0.0.1:5678/healthz').StatusCode -eq 200 } catch { }
}
if (-not $local) { Fallar 'n8n no respondio en localhost. Revisa con: docker logs n8n' }

Write-Host '    Iniciando el panel de Streamlit...'
docker image inspect orientate-dashboard:latest *> $null
if ($LASTEXITCODE -ne 0) {
    docker build -t orientate-dashboard:latest (Join-Path $PSScriptRoot 'dashboard') *> $null
    if ($LASTEXITCODE -ne 0) { Fallar 'No se pudo construir la imagen del panel.' }
}
docker rm -f orientate-dashboard *> $null
docker run -d --name orientate-dashboard --network n8n-net -p 127.0.0.1:8501:8501 -v "${carpetaExcel}:/datos/socios:ro" -v "${carpetaDatos}:/datos/pf:ro" orientate-dashboard:latest *> $null
if ($LASTEXITCODE -ne 0) { Write-Host 'Aviso: el panel no inicio. Revisa con: docker logs orientate-dashboard' -ForegroundColor Yellow }

Write-Host '4/4 Comprobando la URL publica...'
$publico = $false
for ($i = 0; $i -lt 20 -and -not $publico; $i++) {
    try { $publico = (Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 -Uri "$url/healthz").StatusCode -eq 200 } catch { Start-Sleep -Seconds 3 }
}

Write-Host ''
Write-Host 'n8n y el tunel estan encendidos.' -ForegroundColor Green
if (-not $publico) { Write-Host 'Aviso: tu PC aun no alcanza la URL publica. Puede tardar unos minutos.' -ForegroundColor Yellow }
Write-Host ''
Write-Host 'FALTA UN PASO: en la pagina que se abrira, entra al flujo "orientate.pe - Chatbot con citas (PF)", despublicalo y vuelve a pulsar Publish.'
Write-Host 'Mientras el tunel este abierto, n8n es accesible desde internet.'
Write-Host 'Panel de citas y socios: http://localhost:8501'
Start-Process 'http://localhost:5678'
Start-Process 'http://localhost:8501'
