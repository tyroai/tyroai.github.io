// Kişi yüzü: fotoğraf varsa fotoğraf, yoksa baş harfler
const initials = (name) => (name || '').split(/\s+/).filter(Boolean).map((x) => x[0]).join('').slice(0, 2).toLocaleUpperCase('tr');

export const Avatar = ({ user }) => <span className="ts-avatar" aria-hidden="true">{user.photo ? <img src={user.photo} alt="" /> : initials(user.name)}</span>;
