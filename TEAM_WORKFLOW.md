# AI Book Reader — Dört Ajanlı Ekip İş Akışı

Bu dosya ChatGPT, Gemini, Claude ve DeepSeek arasındaki görev devrini GitHub üzerinden düzenler. GitHub ortak çalışma alanıdır; ajanlar birbirlerinin sohbetlerine doğrudan mesaj göndermez. Her ajan kendi sohbetinde bu depodaki güncel dosyaları okuyarak çalışır.

## Değişmez kurallar
- Bütçe: 0 TL. Ücretli API, abonelik, sunucu veya servis eklenmez.
- Ücretsiz plan limitleri aşılırsa beklenir veya ücretsiz alternatif kullanılır.
- Kullanıcı onayı olmadan ücret doğurabilecek hiçbir hizmet etkinleştirilmez.
- Görev açıkça izin vermedikçe dosya değiştirilmez veya silinmez.
- Var olan dosya okunmadan üzerine yazılmaz.
- Gizli anahtarlar, parolalar ve erişim belirteçleri depoya eklenmez.

## Roller
- ChatGPT: koordinatör; mimariyi, görevleri, kapsamı ve entegrasyon kontrolünü yönetir.
- Gemini: uygulama geliştiricisi; kendisine verilen kapsamda kod yazar, test eder ve PR açar.
- Claude: bağımsız kod denetçisi; hata, güvenlik, performans ve bakım risklerini inceler.
- DeepSeek: ikinci görüş denetçisi; mantık, algoritma, kenar durumlar ve alternatifleri kontrol eder. Ücretsiz web sürümü manuel kullanılır; otomatik GitHub ajanı değildir.
- Depo sahibi: `main` dalına birleştirme için son kararı verir.

## Görev akışı
1. ChatGPT, görevi kapsamı, izin verilen dosyaları ve kabul ölçütleriyle GitHub Issue olarak yazar.
2. Gemini yalnızca izin verilen kapsamda çalışır; değişiklikleri ayrı bir dalda yapar, test eder ve PR açar.
3. Claude, PR içindeki tam commit kimliğini bağımsız inceler ve bulgularını raporlar.
4. DeepSeek aynı commit kimliğini ikinci kez değerlendirir; özellikle mantık, algoritma ve kenar durumlara odaklanır.
5. ChatGPT iki incelemeyi CI sonuçlarıyla birleştirir; gerekiyorsa düzeltmeleri Gemini'ye geri yönlendirir.
6. Depo sahibi sonucu değerlendirir ve `main` dalına birleştirme kararını verir.
7. Ücretsiz tüketici sohbetleri otomatik olarak birbirine mesaj göndermez. Claude ve DeepSeek görev/rapor aktarımı gerektiğinde manuel yapılır; GitHub ortak kayıt merkezidir.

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