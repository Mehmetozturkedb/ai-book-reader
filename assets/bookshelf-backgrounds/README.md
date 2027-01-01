# Pro Kitaplık Arka Planları

Bu klasör, Pro sürümünde seçilebilir kitaplık arka planlarını barındırır.

## Kurallar
- Yeni arka planlar bu klasöre eklenir ve `catalog.json` içine kaydedilir.
- Görseller yalnızca kitaplık/boş kitaplık arka planını etkiler; kitap kartlarının ölçülerini, raf sayısını, raf yerleşimini veya sıralamasını değiştirmez.
- İlk seçili tasarım: **Sıcak Klasik Kütüphane**.
- Kullanıcı seçimi cihazda saklanır; çevrimdışı kullanımda paketlenmiş görseller kullanılabilir.
- Galeri ve görsel seçimi Pro yetkisiyle sınırlandırılmalıdır. Pro yetkisi doğrulanmadan ücretsiz sürümde kilitli alanın işlevsel hale getirilmemesi gerekir.

## Görsel biçimi
WebP tercih edilir. Mobil cihazlar için yaklaşık 640–1080 px genişlik, optimize edilmiş dosya boyutu ve dikey ekranlarda dengeli kırpma önerilir.


## Mevcut uygulamayla entegrasyon notları

- Aktif tam ekran kitaplık, `js/bookshelf-moon-redesign.js` tarafından hazırlanır. Eski `js/bookshelf-ui.js` içindeki özel arka plan yükleme akışı, `moon-fullscreen-library` sınıfı bulunduğunda devre dışı kalır. Pro galeri eski yükleme alanına bağlanmamalıdır.
- Galeri yalnızca aktif Moon kitaplık görünümünün arka plan katmanına uygulanmalıdır. Kitap kartları, raf DOM yapısı, raf sayısı, kitap ölçüleri ve sıralama değiştirilmemelidir.
- İncelenen mevcut ayar/uygulama kodunda doğrulanmış bir Pro lisansı veya entitlement API'si tespit edilmedi. Bu nedenle yalnızca istemci tarafında bir `isPro` değişkeni ya da gizli bir buton güvenlik sınırı kabul edilemez.
- Pro dağıtım/yetkilendirme modeli belirlenmeden galeriye sahte bir lisans kontrolü eklenmemelidir. Tamamen ücretsiz ve açık kaynak şartını koruyan seçenekler değerlendirilmelidir. Ayrı Pro APK/uygulama paketi seçilirse bunun gerçek erişim kontrolü değil, ayrı dağıtım kanalı olduğu açıkça belirtilmelidir.
- Onaylanmış kütüphane önizlemesinin gerçek WebP dosyası henüz depoda bulunmuyor. `catalog.json` içindeki kayıt şimdilik katalog şemasıdır; dosya eklenip doğrulanmadan aktif arka plan olarak seçilmemelidir.

## Entegrasyon öncesi kabul kontrolleri

1. Seçilen arka plan kimliği cihazda kalıcı olarak saklanmalı ve uygulama yeniden açıldığında geri yüklenmelidir.
2. Görsel dosyaları uygulama paketinden yüklenmeli; ağ bağlantısı olmadan da galeri çalışmalıdır.
3. Geçersiz/kayıp görselde güvenli varsayılan arka plana dönülmelidir.
4. Galeri açma ve seçim işlemleri gerçek Pro yetkilendirmesiyle korunmalıdır.
5. Mevcut kitaplık yerleşimi ve okuma/TTS ekranları değişmeden kalmalıdır.
