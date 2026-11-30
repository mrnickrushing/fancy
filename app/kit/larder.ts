import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bakehouse } from './bakehouse';
import { useDoor } from './keyring';

// What the app keeps on hand from the server, one shelf per kind of thing.
export type Shelf = 'book' | 'fare' | 'closures' | 'regulars' | 'praise' | 'house' | 'who';

export const useBook = () => useQuery({ queryKey: ['book'], queryFn: bakehouse.book.all });
export const useFare = () => useQuery({ queryKey: ['fare'], queryFn: bakehouse.fare.all });
export const useClosures = () => useQuery({ queryKey: ['closures'], queryFn: bakehouse.closures.all });
export const useRegulars = () => useQuery({ queryKey: ['regulars'], queryFn: bakehouse.regulars.all });
export const usePraise = () => useQuery({ queryKey: ['praise'], queryFn: bakehouse.praise.all });
export const useHouse = () => useQuery({ queryKey: ['house'], queryFn: bakehouse.house.read });

// One order, read out of the whole book, which already holds every one of
// them in full. `looking` stays true while a refetch might still bring it.
export function useTicket(n: number) {
  const book = useBook();
  const ticket = book.data?.find((t) => t.id === n);
  return { ticket, looking: book.isLoading || (!ticket && book.isFetching), book };
}

// Asked only once signed in, so the question can never trip the turned-away
// handler on the sign-in page.
export function useWho() {
  const { open } = useDoor();
  return useQuery({ queryKey: ['who'], queryFn: bakehouse.who, enabled: open, staleTime: 300000 });
}

// The App Review account sees sample orders and may change nothing, so the
// buttons that would change something are not offered to it.
export function useLookOnly(): boolean {
  return useWho().data?.readOnly === true;
}

// A change to the server, and the shelves it leaves out of date. Customers
// are built from orders, so a change to an order names both.
export function useChange<A, R>(run: (arg: A) => Promise<R>, ...stale: Shelf[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => {
      for (const s of stale) qc.invalidateQueries({ queryKey: [s] });
    },
  });
}
