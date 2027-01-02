# AI Book Reader — Üçlü Ekip İş Akışı

Bu dosya ChatGPT, Gemini ve Claude arasındaki görev devrini GitHub üzerinden düzenler. GitHub ortak çalışma alanıdır; ajanlar birbirlerinin sohbetlerine doğrudan mesaj göndermez. Her ajan kendi sohbetinde bu depodaki güncel dosyaları okuyarak çalışır.

## Değişmez kurallar
- Bütçe: 0 TL. Ücretli API, abonelik, sunucu veya servis eklenmez.
- Ücretsiz plan limitleri aşılırsa beklenir veya ücretsiz alternatif kullanılır.
- Kullanıcı onayı olmadan ücret doğurabilecek hiçbir hizmet etkinleştirilmez.
- Görev açıkça izin vermedikçe dosya değiştirilmez veya silinmez.
- Var olan dosya okunmadan üzerine yazılmaz.
- Gizli anahtarlar, parolalar ve erişim belirteçleri depoya eklenmez.

## Roller
- ChatGPT: proje yöneticisi; görevleri tanımlar, entegrasyonu ve son kontrolü yapar.
- Gemini: kendisine verilen kapsamda uygulama/kodlama yapar ve rapor sunar.
- Claude: bağımsız kod denetimi yapar; görev verilmedikçe dosya değiştirmez.

## Dal ve PR yönetimi
- Yeni PR açmak varsayılan yöntem değildir; olağan görevler tek aktif geliştirme dalında yürütülür.
- Her ajan işe başlamadan önce aktif dalı, açık PR'ları, dosya/commit farklarını ve bağımlılıkları kontrol eder.
- Aynı dosyada paralel değişiklik yapılmaz; dosya sahipliği ve görev sırası koordine edilir.
- Bitmemiş işler kaybolmadan aktif dalda birleştirilir ve son tasarım kararları korunur.
- Eski PR içerikleri güvenceye alınmadan kapatılmaz; kapatma, merge, dal silme ve yeni PR açma gibi yapısal işlemler için kullanıcı onayı alınır.

## Test, önizleme ve APK
- Testler entegrasyon dalında çalıştırılır ve gerçek sonuçları raporlanır.
- APK öncesinde ekran önizlemesi kullanıcıya gösterilir; tarayıcı önizlemesi ile gerçek Android testi birbirinden açıkça ayrılır.
- APK yalnızca testleri geçen, kullanıcıya SHA'sı bildirilen ve kullanıcının açıkça onayladığı commit'ten üretilir. Her APK derlemesi için ayrıca açık onay gerekir.

## Görev akışı
1. ChatGPT, görevi kapsamı, izin verilen dosyaları ve kabul ölçütleriyle yazar.
2. Gemini yalnızca izin verilen kapsamda çalışır; değişiklik yapmadan önce talimattaki onay koşullarını kontrol eder.
3. Gemini değişiklikleri ve test sonuçlarını raporlar.
4. Claude aynı commit/branch veya dosyaları bağımsız inceler; bulgularını raporlar.
5. ChatGPT raporları değerlendirir ve bir sonraki adımı belirler.
6. Ajanlar birbirleriyle otomatik konuşuyor varsayılmaz. Gerekli görev/rapor metni kullanıcı tarafından ilgili sohbete taşınır veya GitHub'da okunabilir bir dosyada paylaşılır.

## Rapor şablonu
- Değiştirilen/eklenen dosyalar
- Yapılan işin özeti
- Testler ve sonuçları
- Doğrulanamayan noktalar
- Bilinen riskler/sorunlar
- Sonraki önerilen tek adım

## İlk inceleme durumu
İlk incelemede index.html, manifest.json, css/style.css, js/parser.js, js/tts.js ve AI_INSTRUCTIONS.md bulundu. Mevcut depo içeriğinde js/ dizini yalnızca parser.js ve tts.js dosyalarını içermektedir; index.html ise js/app.js dosyasını referans vermesine rağmen bu dosya depoda mevcut değildir. Bu nedenle uygulamanın ana mantık dosyası eksiktir.

Bu dosya iş akışını tanımlar; tek başına ajanlar arasında otomatik mesajlaşma veya otomatik görev çalıştırma sağlamaz.

## Kaynak ve görsel bütünlüğü
- Görsel veya JavaScript dosyasına dokunmadan önce `PROJECT_SOURCE_OF_TRUTH.md` ve `assets/source-registry.json` okunur.
- Eski PR/branch içinde bulunması bir dosyayı onaylı yapmaz.
- Yeni/değişen görsel için orijinal kaynak, rol, kullanıcı onayı ve SHA-256 gerekir; yeni/değişen JS için kaynak/çağıran/test incelemesi ve kayıt gerekir.
- CI kaynak doğrulayıcısı atlanamaz. Kayıt dışı dosyalar geri getirilemez.
- Şüpheli/eski dosyalar bu süreçte silinmez; silme için ayrıca kullanıcı onayı gerekir.
