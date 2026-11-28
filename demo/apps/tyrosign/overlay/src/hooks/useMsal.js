// DEMO: gerçek Entra/Graph yok. Oturum hep açık (Ömer Gümüş, kurgusal); profil, yönetici ve
// e-posta gönderimi yerel sahtelerle döner. Hiçbir ağ isteği dışarı çıkmaz.
import { useState, useEffect, useCallback } from 'react';

const MSAL_ENABLED = true;

// Kurgusal kişi (ana demonun persona.js'iyle aynı)
const PERSONA = {
  firstName: 'Ömer',
  lastName: 'Gümüş',
  titleTR: 'Satış Yöneticisi',
  titleEN: 'Sales Manager',
  email: 'omer.gumus@tyrotech.example',
  gsm: '+90 555 010 20 30',
  companyId: 'tyro-tech',
  officeId: 'ist-maslak',
};

const ACCOUNT = {
  homeAccountId: 'demo-omer-gumus',
  localAccountId: 'demo-omer-gumus',
  username: PERSONA.email,
  name: 'Ömer Gümüş',
};

const MANAGER = { name: 'Selin Aydın', email: 'selin.aydin@tyrotech.example' };

const PHOTO_URL = (import.meta.env.BASE_URL || '/') + 'persona/omer-gumus.jpg';

const wait = (ms) => new Promise(r => setTimeout(r, ms));

export function useMsal({ setForm }) {
  const [profilePhoto, setProfilePhoto] = useState(null);

  // Profil alanlarını kurgusal kişiyle doldur (yalnız boş alanlar)
  useEffect(() => {
    setForm(prev => {
      const next = { ...prev };
      for (const [k, v] of Object.entries(PERSONA)) if (!next[k]) next[k] = v;
      return next;
    });
    let alive = true;
    // Fotoğraf yerel dosyadan data URL olarak (kartvizit dışa aktarımı için)
    fetch(PHOTO_URL)
      .then(r => (r.ok ? r.blob() : null))
      .then(blob => {
        if (!blob || !alive) return;
        const reader = new FileReader();
        reader.onloadend = () => { if (alive) setProfilePhoto(reader.result); };
        reader.readAsDataURL(blob);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [setForm]);

  const handleLogin = useCallback(() => {}, []);
  const handleLogout = useCallback(() => { window.location.href = '/'; }, []);

  const fetchManager = useCallback(async () => {
    await wait(300);
    return MANAGER;
  }, []);

  // Sahte gönderim: kısa bekleme, her zaman başarılı
  const sendMail = useCallback(async () => {
    await wait(700);
    return true;
  }, []);

  return {
    MSAL_ENABLED, msalReady: true, msalAccount: ACCOUNT, authLoading: false,
    handleLogin, handleLogout, fetchManager, sendMail, profilePhoto,
  };
}
