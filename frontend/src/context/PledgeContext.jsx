import { createContext, useContext, useEffect, useState } from "react";

const PledgeContext = createContext(null);
const STORAGE_KEY = "cc_pledge_basket";

function loadItems() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

// The pledge basket works like a shopping cart: donors collect items, then submit them as one pledge
export function PledgeProvider({ children }) {
  const [items, setItems] = useState(loadItems);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Storage can be unavailable, the basket still works for this visit
    }
  }, [items]);

  function addToPledge(need, quantity = 1) {
    if (quantity < 1 || need.remaining < 1) return;

    setItems((current) => {
      const existing = current.find((item) => item.id === need.id);
      if (existing) {
        return current.map((item) =>
          item.id === need.id
            ? { ...item, remaining: need.remaining, quantity: Math.min(item.quantity + quantity, need.remaining) }
            : item
        );
      }
      return [
        ...current,
        {
          id: need.id,
          item_name: need.item_name,
          unit: need.unit,
          category_slug: need.category_slug,
          remaining: need.remaining,
          quantity: Math.min(quantity, need.remaining),
        },
      ];
    });
  }

  function updateQuantity(id, quantity) {
    if (quantity < 1) {
      removeFromPledge(id);
      return;
    }
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, quantity: Math.min(quantity, item.remaining) } : item))
    );
  }

  function removeFromPledge(id) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  function clearPledge() {
    setItems([]);
  }

  const pledgeCount = items.length;

  return (
    <PledgeContext.Provider value={{ items, addToPledge, updateQuantity, removeFromPledge, clearPledge, pledgeCount }}>
      {children}
    </PledgeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePledge() {
  const context = useContext(PledgeContext);
  if (!context) throw new Error("usePledge must be used inside PledgeProvider");
  return context;
}
