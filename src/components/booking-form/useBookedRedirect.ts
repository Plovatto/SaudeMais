import { useLocation, useNavigate } from 'react-router';
import { bookingUrl } from '@constants/areas';

interface BookedState {
  booked: { id: string; message: string };
}

export function useBookedRedirect<B extends { id: string }>(message: (booked: B) => string) {
  const navigate = useNavigate();
  return (booked: B) => {
    const state: BookedState = { booked: { id: booked.id, message: message(booked) } };
    void navigate(bookingUrl(booked.id), { state });
  };
}

export function useBookedConfirmation(bookingId: string | undefined): string | undefined {
  const booked = (useLocation().state as Partial<BookedState> | null)?.booked;
  return bookingId !== undefined && booked?.id === bookingId ? booked.message : undefined;
}
