'use client';

import { useEffect } from 'react';

export default function LegacyAnchors() {
  useEffect(() => {
    function redirect() {
      const { hash, search } = window.location;
      if (['#produto', '#research', '#tecnologia', '#download'].includes(hash)) {
        window.location.replace('/pessoa-fisica' + search + hash);
      }
    }
    redirect();
    window.addEventListener("hashchange", redirect);
    return () => window.removeEventListener("hashchange", redirect);
  }, []);
  return null;
}
