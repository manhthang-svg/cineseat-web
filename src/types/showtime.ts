export type ShowtimeSeatStatus = 'AVAILABLE' | 'HELD' | 'SOLD' | 'BLOCKED'
export type SeatType = 'REGULAR' | 'VIP' | 'COUPLE'

export interface Showtime {
  id: number
  movieId: number
  roomId: number
  startTime: string
  endTime: string
}

export interface CreateShowtimePayload {
  movieId: number
  roomId: number
  startTime: string
  endTime: string
}

export interface ShowtimeView {
  id: number
  startTime: string
  endTime: string
  roomId: number
  roomName: string
  cinemaId: number
  cinemaName: string
  cinemaAddress: string
}

export interface ShowtimeSeat {
  id: number
  seatId: number
  rowLabel: string
  seatNumber: number
  seatType: SeatType
  price: number
  status: ShowtimeSeatStatus
}

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED'

export type PaymentMethod = 'VNPAY' | 'E_WALLET' | 'CREDIT_CARD' | 'BANK_TRANSFER'

/**
 * Response of POST /bookings: the seats are held for this booking until `expiresAt`.
 * seatIds are ids of `seats` (ShowtimeSeat.seatId).
 */
export interface Booking {
  bookingId: number
  showtimeId: number
  status: BookingStatus
  seatIds: number[]
  totalAmount: number
  expiresAt: string
}

export interface ShowtimeSeatMap {
  showtimeId: number
  movieTitle: string
  cinemaName: string
  roomName: string
  startTime: string
  endTime: string
  totalSeats: number
  availableSeats: number
  seats: ShowtimeSeat[]
}

export interface BookedSeat {
  seatId: number
  rowLabel: string
  seatNumber: number
  seatType: SeatType
  price: number
}

export interface BookingDetail {
  bookingId: number
  status: BookingStatus
  totalAmount: number
  createdAt: string
  expiresAt: string
  showtimeId: number
  startTime: string
  endTime: string
  movieId: number
  movieTitle: string
  moviePosterUrl: string | null
  cinemaName: string
  cinemaAddress: string | null
  roomName: string
  seats: BookedSeat[]
  paymentMethod: PaymentMethod | null
  paidAt: string | null
}
