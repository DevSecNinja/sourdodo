import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/apiClient';
import { getStoredPerson, setStoredPerson } from '../lib/identity';

// Small top bar: greets the signed-in household member and, in the local demo,
// lets you switch who you are so feedings/bakes are attributed correctly.
export default function IdentityBar() {
  const queryClient = useQueryClient();
  const meQuery = useQuery({ queryKey: ['me'], queryFn: api.me });
  const [chosen, setChosen] = useState<string | null>(getStoredPerson());

  const people = meQuery.data?.people ?? ['JP', 'Ly'];
  const current = chosen ?? meQuery.data?.current ?? people[0];

  function switchTo(name: string) {
    setStoredPerson(name);
    setChosen(name);
    // Refresh identity-dependent data.
    queryClient.invalidateQueries({ queryKey: ['me'] });
  }

  return (
    <div className="identity-bar">
      <span className="identity-greeting">Hi {current} 👋</span>
      <div className="identity-switch" role="group" aria-label="Who are you?">
        {people.map((p) => (
          <button
            key={p}
            type="button"
            className={`chip${p === current ? ' chip-active' : ''}`}
            onClick={() => switchTo(p)}
            aria-pressed={p === current}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}
