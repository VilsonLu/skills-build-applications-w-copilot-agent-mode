import { useEffect, useState, type ReactNode } from 'react';

type Props<T> = {
  title: string;
  description: string;
  loadItems: () => Promise<T[]>;
  emptyText: string;
  renderItems: (items: T[]) => ReactNode;
};

export function CapabilityCard<T>({
  title,
  description,
  loadItems,
  emptyText,
  renderItems,
}: Props<T>) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setItems(null);
    setError('');

    loadItems()
      .then((results) => {
        if (active) setItems(results);
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Unable to load data');
        }
      });

    return () => {
      active = false;
    };
  }, [loadItems]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {items === null && !error && <p role="status">Loading {title.toLowerCase()}...</p>}
        {error && <p role="alert">Unable to load {title.toLowerCase()}: {error}</p>}
        {items !== null && !error && items.length === 0 && <p>{emptyText}</p>}
        {items !== null && !error && items.length > 0 && renderItems(items)}
      </div>
    </section>
  );
}
