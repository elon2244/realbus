# RealBus — Bakı Avtobus Marşrut & Tıxac İzləmə (Web + Android APK)

Real-time və hibrid tıxac analizi ilə işləyən minimalist avtobus marşrut izləmə tətbiqi.

## İçindəki Pulsuz və Ödənişsiz İşləyən API-lər (API Açarı Tələb Etmir)
1. **OpenStreetMap Tile API** (`tile.openstreetmap.org`) — Tam pulsuz Bakı xəritəsi.
2. **OSRM Public Routing API** (`router.project-osrm.org`) — Avtobus dayanacaqları arasında düz xətt yox, Bakı prospekt və küçələri ilə **real avtomobil marşrut cizgisi**, **məsafə (km)** və **normal yol müddəti**.
3. **Open-Meteo Live Weather API** (`api.open-meteo.com`) — Bakı üzrə canlı temperatur, yağış və külək məlumatı (yağışlı/küləkli havada tıxac gecikmə əmsalını avtomatik tənzimləyir).
4. **Google Maps & Waze Universal Deep Links** — Birbaşa marşrut və ya dayanacaq üzrə pulsuz naviqasiya keçidi.

## Əlavə (İstəyə bağlı) API
- **Google Maps Routes API** (`routes.googleapis.com/directions/v2:computeRoutes`) — Ayarlar bölməsindən `Google Maps API Key` daxil edildikdə aktivləşir (Google Cloud hər ay pulsuz $200 kredit verir). Açar daxil edilmədikdə tətbiq dayanmır, avtomatik yuxarıdakı **OSRM + Open-Meteo + Pik saat** rejimi ilə işləyir.
