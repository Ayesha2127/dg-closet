# DG Closet Admin Guide — Roman Urdu-English

Yeh guide DG Closet ki implemented admin workflow ke mutabiq hai. Is mein passwords, access keys, tokens ya bank details nahi likhi gayi hain.

## 1. Admin login aur dashboard

1. Browser mein `/admin` kholein.
2. Apna admin access key, full name aur authorised email enter karein.
3. **Activate Device** dabayein.
4. Access key kisi ko message, screenshot ya email mein share na karein.
5. Dashboard mein aapke role ke mutabiq Overview, Orders, Products, Collections, Team & Access, Audit log aur Settings nazar aayenge.

## 2. Collections banana aur edit karna

1. **Admin → Collections** kholein.
2. **Add New Collection** dabayein.
3. Collection name likhein.
4. Slug automatically generate hoga aur editable rahega.
5. Agar Urdu ya kisi non-Latin naam se valid slug na bane to English letters/numbers mein khud slug enter karein.
6. Optional description aur cover image URL add karein.
7. Agar collection ko homepage ke **Featured Collection** section mein dikhana hai to checkbox select karein.
8. **Save collection** dabayein.
9. Duplicate name ya slug aaye to existing collection check karein.
10. **Edit** se naam, slug, description, cover image aur featured setting update karein.
11. **Delete** sirf empty collection par kaam karega. Agar products assigned hain to pehle unki collection change karein.
12. **Collection out of stock** checkbox on karne se us collection ke saare products unavailable ho jate hain. Unki stored stock values change nahi hoti. Off karne par existing stock dobara available ho jati hai.

## 3. Add New Product

1. **Admin → Products → Add product** kholein.
2. Product name ek dafa enter karein.
3. Slug automatically banta hai. Zaroorat ho to edit karein. Purane product URLs current URL par redirect hote hain.
4. SKU/internal code blank chhorne par unique code generate hota hai. Manual SKU unique hona chahiye. Purane products bina SKU ke bhi kaam karte hain.
5. **Collection** dropdown mein existing collection select karein. Nayi collection pehle Collections page par banayein.
6. Price PKR enter karein. Positive price zaroori hai. Blank ya zero price TBA hai aur aisi product checkout se order nahi ho sakti.
7. Description enter karein.
8. **Published** on hai to product shop mein nazar aayegi. Off hai to draft rahegi.
9. **Featured** product catalogue sorting mein priority aur featured-collection cards mein use hoti hai.
10. **Homepage section** select karke product ko New Arrivals, Festive Collection ya Winter Collection mein dikhaya ja sakta hai.

## 4. Sizes, colours aur variant stock

1. Product mein available sizes select ya add karein.
2. Available actual dress colours enter karein.
3. **Variant inventory** mein do modes hain:
   - **Legacy product stock:** existing shared stock use hota hai. Koi invented variant quantity nahi hoti.
   - **Variant stock:** har valid size/colour combination ke liye exact quantity enter karein.
4. Strict variant inventory save karne ke liye har combination ki whole-number quantity zaroori hai.
5. Unavailable combinations product page aur cart edit dialog mein disabled milengi.
6. Stock values customers ki request ya proof upload par nahi badalti.

## 5. Images aur videos

1. **Upload images** se JPG, PNG ya WEBP upload karein, maximum 6 MB.
2. **Add image URL** se existing path bhi add kar sakte hain.
3. **↑ / ↓** se gallery order change hoti hai.
4. **Cover** se thumbnail select karein.
5. **Remove image** se galat image hata dein.
6. Optional MP4/WEBM video maximum 50 MB hai.

## 6. Fabric, Care aur size chart

1. Existing Fabric aur Care information product page par automatically show hoti hai.
2. Agar information blank ho to woh section hide rehta hai.
3. **Size chart image URL** enter karne par product gallery mein size chart available hota hai.
4. Missing business ya product details kabhi invent na karein.

## 7. Product edit, slug aur delete

1. Products list se **Edit** kholein.
2. Jo fields change nahi kiye woh save rehte hain.
3. Slug edit save hota hai aur purana URL new URL par redirect hota hai.
4. **Delete** confirmation ke baad product ko shop se hata deta hai. Purane orders ka recorded naam, variant aur price change nahi hota.

## 8. Orders aur payment verification

1. **Admin → Orders** kholein.
2. Order khol kar customer details, selected variants aur uploaded proof dekhein.
3. **View proof** sirf authorised `payment.verify` user use kar sakta hai. Proof private hai.
4. **Verify payment** ke liye readable proof zaroori hai.
5. Payment verify hone par stock atomically deduct hota hai.
6. Dobara Verify payment dabane par stock dobara deduct nahi hota.
7. Stock kam ho to payment verify nahi hoga aur clear conflict message aayega.
8. **Reject payment** se stock nahi badalta. Customer ko attention email process hota hai.
9. Rejected order ko valid proof ke baad dubara verify kiya ja sakta hai.
10. Order status changes aur courier/tracking details sirf genuine information ke saath enter karein.

## 9. Cancellation aur stock restoration

1. Pending ya rejected order cancel karne par koi stock restore nahi hota kyunki deduction hua hi nahi.
2. Verified order cancel karne par agar stock deduction ledger mojood hai to stock exactly once restore hota hai.
3. Dobara cancel karne par stock dobara restore nahi hota.

## 10. Customer tracking

1. Customer `/track` par order number aur checkout wala email enter karta hai.
2. Order number akela kaafi nahi hai.
3. Customer ko name, address, phone ya internal notes expose nahi hote.

## 11. Notifications aur email

1. New order notifications dashboard, configured email aur enabled push devices ke liye process hote hain.
2. Notification fail hone par order phir bhi saved rehta hai.
3. Failed notification/email work retry ke liye persist hota hai.
4. Push sirf us user/device/session par kaam karta hai jisne enable kiya ho aur jo revoked na ho.
5. Production email abhi disabled hai. Domain aur owner approval ke baghair enable na karein.

## 12. Team aur access

1. **Team & Access** mein users, roles, permissions aur active devices manage hote hain.
2. Manager aur Developer ko Owner-level access na dein.
3. Apni role, permissions ya active status change karne ki koshish na karein.
4. Sirf Owner Owner accounts aur activation-key security settings manage kar sakta hai.
5. Device revoke karne par us device ki session aur push subscription band ho jati hai.

## 13. Store settings aur customer privacy

1. Bank details sirf legitimate checkout instructions ke liye save hoti hain.
2. Bank values chat, screenshots, logs ya reports mein na bhejein.
3. Customer orders, addresses aur payment proofs sirf authorised work ke liye use karein.
4. Kisi customer ka data kisi aur customer ko share na karein.
5. Real payment proof ko kabhi public URL na banayein.

## 14. Role ke mutabiq access

- **Owner:** tamam existing admin permissions.
- **Manager:** orders, payment verification aur products.
- **Developer:** Manager ke existing permissions ke saath settings view aur audit view.
- **Team:** existing authorised access ke mutabiq orders view.

Jo option aapke role ko nahi milta, uska matlab permission nahi hai. Security ke liye sidebar visibility ke saath server bhi har request check karta hai.
