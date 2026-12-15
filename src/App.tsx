/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { DinasPortal } from './components/DinasPortal.tsx';
import { LoginView } from './components/LoginView.tsx';
import { SekolahPortal } from './components/SekolahPortal.tsx';
import type { AuthUser } from './shared/types.ts';
import { setAuthToken } from './utils/api.ts';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
  };

  if (!user) {
    return <LoginView onSuccess={setUser} />;
  }

  if (user.role === 'dinas') {
    return <DinasPortal user={user} onLogout={handleLogout} />;
  }

  return <SekolahPortal user={user} onLogout={handleLogout} />;
}
