import { useLocation, useNavigate } from 'react-router';
import { useToast } from '@components/ui';
import { bookingUrl } from '@constants/areas';

interface BookedState {
  booked: { id: string; message: string };
}

export function useBookedRedirect<B extends { id: string }>(message: (booked: B) => string) {
  const navigate = useNavigate();
  const { show } = useToast();
  return (booked: B) => {
    const text = message(booked);
    show({ message: text, tone: 'success' });
    const state: BookedState = { booked: { id: booked.id, message: text } };
    void navigate(bookingUrl(booked.id), { state });
  };
}

export function useBookedConfirmation(bookingId: string | undefined): string | undefined {
  const booked = (useLocation().state as Partial<BookedState> | null)?.booked;
  return bookingId !== undefined && booked?.id === bookingId ? booked.message : undefined;
}
