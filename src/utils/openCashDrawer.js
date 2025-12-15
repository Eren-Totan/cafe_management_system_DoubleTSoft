export const openCashDrawer = () => {
    // Gerçek bir POS sisteminde burada yazıcıya özel bir hex kodu gönderilir.
    // Web tarayıcısında bunu simüle edeceğiz.
    console.log("Kasa açma sinyali gönderildi!");

    // Sesli geri bildirim (Kasa sesi)
    const audio = new Audio('https://actions.google.com/sounds/v1/cartoon/clank_car_crash.ogg'); // Örnek ses
    // audio.play().catch(e => console.log("Ses çalınamadı (tarayıcı politikası)"));

    alert("KASA AÇILDI REİS! 💵");
};
