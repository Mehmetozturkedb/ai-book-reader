# KÖPRÜ FND — Ortak Yapay Zekâ Geliştirme Sistemi

**Slogan:** Fikirden ürüne, birlikte.

## Amaç

KÖPRÜ FND; farklı yapay zekâların ve insan proje sahibinin GitHub üzerinde ortak bir süreçle yazılım geliştirmesini, test etmesini ve birbirinden bağımsız denetlemesini sağlayan tekrar kullanılabilir çalışma düzenidir. Tek bir uygulamaya bağlı değildir; AI Book Reader ilk pilot projedir.

## Değişmez ilkeler

1. **Bütçe 0 TL:** Ücretli API, abonelik, model, sunucu, lisans, deneme veya ücret doğurabilecek servis kullanılmaz.
2. Ücretsiz kota biterse otomasyon durur veya bekler. Ücretli plana otomatik geçiş ve ücretli yedek model yoktur.
3. Ücretsiz planın güncel fiyatı, kotası ve hesap/proje faturalandırma durumu doğrulanmadan API çağrısı başlatılmaz. Free tier etiketi tek başına gelecekte sıfır ücret garantisi değildir.
4. Gizli anahtarlar, parolalar ve erişim belirteçleri kaynak koda, issue'lara, PR açıklamalarına veya raporlara yazılmaz.
5. Her görev kapsamı, izin verilen dosyalar ve kabul ölçütleriyle tanımlanır. Kapsam dışına çıkılmaz.
6. Çalışmalar ayrı branch ve Pull Request üzerinden yürütülür. Ana dala doğrudan push veya kullanıcı onayı olmadan merge yapılmaz.
7. Kullanıcının açık onayı olmadan APK/uygulama paketi derlenmez, dağıtım yapılmaz ve ücretli servis etkinleştirilmez.
8. Çalıştırılmayan test başarılı gösterilmez; doğrulanmayan özellik tamamlandı sayılmaz.

## Roller

- **Proje sahibi (kullanıcı):** Ürün hedefini belirler, kritik kararları ve merge işlemini onaylar.
- **Gemini — uygulayıcı:** Kendisine atanmış görev kapsamında kod geliştirir, izin verilen testleri çalıştırır ve tam commit SHA ile rapor sunar. Yalnızca ücretsiz ve maliyetsiz olduğu doğrulanmış erişim kullanılabilir.
- **ChatGPT — koordinatör ve bağımsız denetçi:** Görevleri küçük parçalara böler, mimari/kapsam kontrolü yapar, Gemini'nin belirttiği commit'i bağımsız inceler ve bulguları raporlar.
- **GitHub — ortak kayıt alanı:** Kod, issue, branch, PR, CI sonuçları ve devir raporları için tek doğruluk kaynağıdır.
- **İsteğe bağlı diğer ücretsiz ajanlar:** Yalnızca kullanıcı seçerse, ücretsiz tüketici arayüzüyle ve manuel ikinci görüş olarak kullanılabilir. Otomatik bağlı oldukları iddia edilmez.

## Görev akışı

1. Koordinatör, hedefi, görev sahibini, izinli dosyaları, yasakları ve kabul ölçütlerini yazar.
2. Uygulayıcı güncel branch ve handoff bilgisini okur.
3. Uygulayıcı ayrı branch üzerinde değişiklik yapar; testleri gerçekten çalıştırır.
4. Uygulayıcı PR açar ve commit SHA, değişen dosyalar, test çıktıları, riskler ve doğrulanamayan noktaları raporlar.
5. Bağımsız denetçi aynı commit SHA'yı inceler; kritik/yüksek bulguları dosya ve satırla bildirir.
6. Gerekirse uygulayıcı düzeltir; denetçi yeni SHA'yı tekrar inceler.
7. CI ve inceleme tamamlanınca PR kullanıcı onayına sunulur. Merge yalnızca kullanıcının açık onayıyla yapılır.

## Kota ve yedek çalışma yöntemi

- Gemini API kotası dolarsa GitHub Actions Gemini çağrısı yapmayı bırakır; ücretli modele veya başka ücretli servise yönelmez.
- Kullanıcı Gemini'nin ücretsiz sohbetini kullanabiliyorsa görev ve raporları GitHub üzerinden veya gerektiğinde elle aktararak devam edebilir.
- ChatGPT erişimi/limiti yoksa Gemini, mevcut görev sözleşmesine göre çalışabilir; ancak bağımsız denetim CI, testler ve kullanıcı tarafından seçilen ücretsiz ikinci görüşle sınırlı kalır.
- İki sohbet arayüzü birbirini kendiliğinden uyandırmaz veya doğrudan mesajlaşmaz. GitHub'da kayıt tutmak, sohbetler arası otomatik iletişim olduğu anlamına gelmez.
- Herhangi bir ücretsiz kota veya hizmet koşulu belirsizse API otomasyonu kapalı tutulur; manuel çalışma veya bekleme tercih edilir.

## Proje taşınabilirliği

Her uygulama kendi deposunda geliştirilir. KÖPRÜ FND kuralları ve görev şablonları ortak tutulabilir; uygulamaya özel mimari, test ve yayınlama kuralları ilgili projenin deposunda kalır. Yeni bir projeye başlanırken önce o projenin lisansı, bağımlılıkları, maliyetleri, gizli bilgileri ve mevcut durumu denetlenir.

## Zorunlu devir raporu

- Proje ve görev numarası
- Ajan rolü ve görev sahibi
- Branch, PR bağlantısı ve tam commit SHA
- Değiştirilen/eklenen dosyalar
- Yapılan iş ve teknik gerekçesi
- Gerçekten çalıştırılan testler ve sonuçları
- Çalıştırılmayan testler ve nedenleri
- Bilinen riskler ve açık sorular
- Sonraki sorumlu ve tek sonraki adım

## İlk kurulum kapsamı

Bu ilk belge yalnızca çalışma sözleşmesini tanımlar. Otomasyon workflow'ları, API model seçimi, izinler ve ücretsiz kota korumaları ayrı bir denetimden ve testten geçmeden değiştirilmez. Mevcut workflow'ların gerçek uçtan uca çalıştığı varsayılmaz.
