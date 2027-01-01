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


## Pro sürümü için yetkilendirme kararı

Mevcut proje Capacitor tabanlı tek Android uygulama kimliğiyle hazırlanıyor (`com.mehmetozturk.aibookreader`). Depoda doğrulanmış bir satın alma, lisans doğrulama veya sunucu tarafı entitlement akışı bulunmadığından şu aşamada gerçek Pro lisansı varmış gibi davranılmayacak.

### Seçeneklerin dürüst değerlendirmesi

- **Ayrı Pro APK / ayrı uygulama kimliği:** Ücretsiz araçlarla ayrı bir derleme kanalı oluşturulabilir. Ancak APK içindeki istemci kodu incelenebilir ve yeniden paketlenebilir; bu yöntem tek başına ücretli lisans veya korsan kullanıma karşı güvenli koruma sağlamaz.
- **Yalnızca yerel `isPro` ayarı / gizli buton:** Yetkilendirme değildir; kullanıcı tarafından değiştirilebilir. Kullanılmayacak.
- **Sunucu tarafı lisans/entitlement:** Güçlü doğrulama için güvenilir sunucu ve işletim maliyeti/işletimi gerekir. Şu anki 0 TL ve tamamen ücretsiz-açık kaynak şartıyla hazır bir hizmet varsayılmayacak.
- **Uygulama mağazası satın alma doğrulaması:** Mağazanın faturalandırma altyapısına ve yayın koşullarına bağlıdır; mevcut depoda entegre değildir. Mağaza ve dağıtım kararı verilmeden eklenmeyecek.

### Güvenli uygulama sırası

1. Önce kullanıcı Pro sürümünü nasıl dağıtacağını kararlaştırmalı: ayrı APK mı, mağaza içi satın alma mı?
2. Bu karar verilene kadar arka plan koleksiyonu ve katalog altyapısı hazırlanabilir; ancak Pro kilidi/ödeme kontrolü tamamlandı diye sunulamaz.
3. Galeri, yetkilendirme adaptöründen gelen açık bir `proAccess` sonucu olmadan açılmamalı. Adaptör henüz gerçek bir doğrulayıcıya bağlanmadıysa özellik geliştirme/test modunda kalmalı ve son kullanıcıya Pro koruması varmış gibi gösterilmemeli.
4. Kitaplık arka planı seçimi ve kalıcılığı ayrı bir modül olmalı; kitap kartları ve raf düzeniyle aynı DOM/ayar verisini değiştirmemeli.
