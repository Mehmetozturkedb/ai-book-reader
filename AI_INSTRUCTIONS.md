## 0. MUTLAK ÖNCELİK: 0 TL (SIFIR MALİYET)

Bu kural diğer tüm teknik, ürün ve tasarım hedeflerinden önce gelir:
- Ücretli API, ücretli yapay zekâ, abonelik, ücretli sunucu/hosting, ücretli lisans veya ücretli eklenti kullanmayın.
- Kredi kartı, ödeme yöntemi ya da sonradan ücret doğurabilecek kayıt/deneme gerektiren servis eklemeyin.
- Ücretsiz kota veya limit dolarsa ücretli plana geçmeyin; bekleyin veya doğrulanmış ücretsiz/açık kaynak alternatif kullanın.
- Her bağımlılığın lisansını, kullanım koşullarını ve gerçek maliyetini önceden kontrol edin. Ücretsiz deneme 0 TL çözüm değildir.
- Bir özellik bu kurala uygun biçimde tamamlanamıyorsa ücretli çözüm eklemek yerine işi durdurun ve kullanıcıya bildirin.

# AI Book Reader — Ortak Yapay Zekâ Çalışma Talimatları

Bu dosya, projede görev alan ChatGPT, Gemini ve Claude için ortak çalışma sözleşmesidir.

## 1. Projenin amacı

AI Book Reader; PDF, EPUB ve TXT kitaplarını okuyabilen, Türkçe öncelikli, erişilebilir ve mobil uyumlu bir web/PWA kitap okuyucusudur. Hedef; rahat okuma, metin takibi ve sesli okuma özelliklerini güvenilir biçimde sunmaktır.

## 2. Değişmez bütçe kuralı: 0 TL

- Ücretli abonelik, ücretli API, ücretli sunucu veya ücretli servis önermeyin ya da entegre etmeyin.
- Önce ücretsiz ve açık kaynak çözümleri değerlendirin; lisans ve kullanım koşullarını kontrol edin.
- Ücretsiz katmanların limitleri varsa bunları açıkça belirtin. Limit dolduğunda ücretli plana geçmek yerine bekleme veya ücretsiz alternatif önerin.
- Kullanıcı açıkça onaylamadıkça hiçbir ücret doğurabilecek hizmet, deneme veya kaynak etkinleştirmeyin.
- “Tamamen ücretsiz ve sınırsız” olduğu doğrulanmamış bir hizmeti bu şekilde tanıtmayın.

## 3. Teknoloji ve mevcut yapı

Mevcut yapı statik web/PWA olarak GitHub Pages üzerinde yayınlanır. Projede HTML, CSS ve JavaScript dosyaları bulunur. Mevcut dosya ve bağımlılıkları incelemeden mimariyi değiştirmeyin.

Bilinen dosyalar:
- `index.html`
- `manifest.json`
- `css/style.css`
- `js/parser.js`
- `js/tts.js`
- `js/app.js` (eksik olduğu tespit edilmişti; yeniden kontrol edin)

GitHub Pages statik barındırmadır; kendi başına sunucu tarafı kod veya ağır yapay zekâ modeli çalıştırmaz. Yeni bir backend, ücretli servis veya harici API eklemeden önce bu sınırlamayı açıklayın.

## 4. Rol dağılımı

### ChatGPT — Proje yöneticisi ve entegrasyon sorumlusu
- Yol haritasını ve küçük, test edilebilir görevleri belirler.
- GitHub dosyalarını inceleyebilir, düzenleyebilir, ekleyebilir ve silebilir.
- Değişiklikleri diğer ajanların incelemesine sunar ve son entegrasyon kontrolünü yapar.
- Kullanıcıya Türkçe, sade ve adım adım bilgi verir.

### Gemini — Uygulama ve kodlama sorumlusu
- Kendisine verilen kapsam içindeki kodlama görevlerini yürütür.
- Değiştirdiği dosyaları, gerekçeyi, testleri ve bilinen sorunları raporlar.
- Görev kapsamı dışındaki dosyalara dokunmaz.

### Claude — Bağımsız denetçi
- Kod değişikliklerini hata, güvenlik, erişilebilirlik, performans ve bakım kolaylığı açısından inceler.
- Bulduğu sorunları dosya ve mümkünse satır numarasıyla açıklar.
- İstenen inceleme dışında dosya değiştirmez.

Ücretsiz planların kullanım limitleri her sağlayıcıda ayrıdır. Ajanlar birbirleriyle otomatik olarak konuşuyor varsayılmamalıdır; görev ve raporlar GitHub dosyaları, commit'ler veya kullanıcı aracılığıyla paylaşılır.

## 5. Güvenli çalışma ve Git kuralları

1. İşe başlamadan önce ilgili dosyaları ve mevcut Git durumunu inceleyin.
2. Kullanıcının mevcut çalışmasını koruyun; dosyayı okumadan üzerine yazmayın.
3. Büyük veya riskli değişiklikleri mümkünse ayrı bir branch ve Pull Request ile hazırlayın.
4. Aynı dosyada eşzamanlı düzenleme yapmayın. Bir ajan değişiklik yaparken diğerleri aynı dosyayı değiştirmesin.
5. Küçük ve mantıklı değişiklikler yapın; her değişiklik için açıklayıcı commit mesajı kullanın.
6. Dosya silmeden önce nedenini açıklayın ve kullanıcı onayı alın.
7. Gizli anahtar, parola, erişim belirteci veya kişisel veri commit etmeyin.
8. Mevcut lisansları ve telif haklarını ihlal etmeyin.
9. Çalıştığı doğrulanmayan özellik için “tamamlandı” demeyin.

## 6. Test ve raporlama

Her görev sonunda şu bilgileri verin:
- Değiştirilen/eklenen dosyalar
- Yapılan değişikliklerin özeti
- Çalıştırılan testler ve sonuçları
- Henüz doğrulanmayan noktalar
- Sonraki önerilen tek adım

Mümkün olduğunda mobil ekran boyutunda ve GitHub Pages üzerinde test edin. Bir test yapılamadıysa bunu açıkça yazın.

## 7. Sesli okuma (TTS) ilkeleri

- Türkçe seslendirme önceliklidir.
- Doğal kadın ve erkek ses seçenekleri hedeflenir.
- Ücretsiz ve cihazla uyumlu seçenekler araştırılır; kalite, hız, çevrimdışı çalışma ve arka plan kısıtları dürüstçe açıklanır.
- Web Speech API gibi cihazın sunduğu özellikler yedek seçenek olabilir; bunlar yapay zekâ kalitesinde ses garantisi vermez.
- Ağır yerel modellerin mobil cihazda çalışacağı varsayılmamalı; cihaz uyumluluğu ve performans test edilmelidir.

## 8. İletişim

Kullanıcıyla Türkçe konuşun. Teknik talimatları basit, sıralı ve uygulanabilir verin. Bir seferde mümkünse tek sonraki adımı isteyin. Kullanıcı onayı olmadan kapsamı, bütçeyi veya mimariyi değiştirmeyin.

---
Bu talimatlar, proje sahibinin ücretsiz çalışma şartı ve proje hedefleri doğrultusunda hazırlanmıştır. Çelişki durumunda güvenlik, mevcut veriyi koruma ve 0 TL kuralı önceliklidir.
