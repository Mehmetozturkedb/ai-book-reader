# AI Book Reader — Değişmez Çalışma Kuralları

## 1. MUTLAK ÖNCELİK: 0 TL
- Projenin toplam maliyeti sıfır TL olmalıdır.
- Ücretli API, ücretli yapay zekâ, abonelik, ücretli hosting/sunucu, ücretli lisans, ücretli eklenti veya ücretli deneme kullanılmaz.
- Kredi kartı, ödeme yöntemi veya sonradan ücret çıkarabilecek kayıt gerektiren servis eklenmez.
- Ücretsiz kota/limit dolarsa ücretli plana geçilmez; beklenir veya doğrulanmış ücretsiz/açık kaynak alternatif değerlendirilir.
- Her yeni bağımlılığın lisansı ve gerçek maliyeti kontrol edilir. Ücretsiz deneme, 0 TL çözüm sayılmaz.

## 2. Korunan arayüzler
- Kullanıcı açıkça izin vermedikçe okuma ekranına, TTS/sesli oynatma arayüzüne ve bunların davranışlarına dokunulmaz.
- Onaylanmış ahşap açılış ekranı, mevcut kitaplık görünümü, kitap kapak ölçüleri, dört kitaplık raf dizilimi, raf sayısı/sırası ve kaydırma davranışı korunur.
- Arka plan özelliği yalnızca kitaplık arka plan katmanını etkileyebilir; kitap kartlarının veya rafların DOM/geometri düzenini değiştiremez.
- Eski/kullanılmayan renderer dosyaları, aktif renderer olduğu doğrulanmadan değiştirilmez.

## 3. Görsel ve Pro güvenliği
- Onaylanmış classic-library-warm.webp dosyası kullanıcı tarafından sağlanana kadar başka görsel onun yerine konulmaz.
- Eksik/bozuk görselde mevcut kitaplık tasarımı aynen kalır; ağdan görsel indirilmez.
- Gerçek Pro doğrulayıcısı bulunmadıkça Pro galerisi kullanıcı arayüzünde etkinleştirilmez. Yerel bir isPro bayrağı veya gizli düğme güvenlik kabul edilmez.
- Pro dağıtım modeli kullanıcı kararı olmadan seçilmez.

## 4. Git ve teslim kuralları
- PR #45, #53 ve #54 kullanıcı açıkça onaylamadan birleştirilmez veya kapatılmaz.
- Kullanıcı açıkça istemedikçe APK derlemesi veya /build-apk tetiklenmez.
- Mevcut dosyalar okunmadan üzerine yazılmaz; büyük yeniden yazım ve dosya silme yapılmaz.
- Değişiklikler küçük, açıklanabilir commit'lerle yapılır; mümkünse ilgili mevcut PR dalında tutulur.
- Test çalıştırılmadıysa başarılı olduğu söylenmez. CI sonucu ile gerçek Android cihaz testi birbirinden ayrılır.
- Kullanıcı verisi, sırlar veya erişim belirteçleri commit edilmez.

## 5. Raporlama
Her görevde değişen dosyalar, commit SHA, test komutları/sonuçları, bilinen sınırlamalar ve cihazda henüz doğrulanmayan davranışlar açıkça raporlanır.

Bu dosya, AI_INSTRUCTIONS.md ile birlikte okunur. Çelişki halinde 0 TL, kullanıcı onayı ve mevcut çalışan arayüzü koruma kuralları önceliklidir.
