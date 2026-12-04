import React, { useState, useEffect } from 'react';
import BudgetAnalyzerApp from './budget-analyzer';
import SignInScreen from './SignInScreen';

const USER_STORAGE_KEY = 'naijabudget_user_v2';

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const origRemoveItem = localStorage.removeItem.bind(localStorage);
    localStorage.removeItem = (key) => {
      origRemoveItem(key);
      if (key === USER_STORAGE_KEY) {
        setUser(null);
      }
    };
    return () => {
      localStorage.removeItem = origRemoveItem;
    };
  }, []);

  const handleSignIn = (profile) => {
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
    setUser(profile);
  };

  if (!user) {
    return <SignInScreen onSignIn={handleSignIn} />;
  }

  return <BudgetAnalyzerApp />;
}
