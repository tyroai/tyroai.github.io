import { memo } from 'react';
import { C } from '../constants/theme';

// DEMO: kurgusal alt bilgi
const AppFooter = memo(() => (
  <footer className="app-footer" style={{ textAlign: 'center', padding: '0.75rem 2rem', marginTop: 'auto', borderTop: `1px solid ${C.borderSub}`, background: C.glassSolid }}>
    <p style={{ fontSize: '0.6rem', color: C.textM, margin: 0 }}>
      <span style={{ fontWeight: 700, color: C.text2 }}>tyro Sign</span>
      {' '}&middot;{' '}Demo · tüm kişi ve şirket verileri kurgusaldır
      {' '}&middot;{' '}&copy; {new Date().getFullYear()} TYRO Tech
    </p>
  </footer>
));

export default AppFooter;
