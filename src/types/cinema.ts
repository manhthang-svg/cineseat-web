export interface Province {
  code: string
  name: string
  fullName: string
  unitType?: string
}

export interface District {
  code: string
  name: string
  fullName: string
  unitType?: string
  provinceCode: string
}

export interface Ward {
  code: string
  name: string
  fullName: string
  unitType?: string
  districtCode: string
}

export interface Cinema {
  id: number
  name: string
  provinceCode?: string
  provinceName?: string
  districtCode?: string
  districtName?: string
  wardCode?: string
  wardName?: string
  detailAddress?: string
  address: string
  createdAt?: string
  updatedAt?: string
}

export interface CreateCinemaPayload {
  name: string
  provinceCode: string
  districtCode: string
  wardCode: string
  detailAddress: string
}

export interface UpdateCinemaPayload {
  name: string
  provinceCode: string
  districtCode: string
  wardCode: string
  detailAddress: string
}

export interface Room {
  id: number
  name: string
  cinemaId: number
  cinemaName?: string
  createdAt?: string
  updatedAt?: string
}

export interface CreateRoomPayload {
  name: string
}

export interface UpdateRoomPayload {
  name: string
}

export type SeatType = 'REGULAR' | 'VIP' | 'COUPLE'

export interface Seat {
  id: number
  roomId: number
  rowLabel: string
  seatNumber: number
  seatCode: string
  seatType: SeatType
  createdAt?: string
  updatedAt?: string
}

export interface CreateSeatPayload {
  rowLabel: string
  seatNumber: number
  seatType: SeatType
}

export interface UpdateSeatPayload {
  rowLabel: string
  seatNumber: number
  seatType: SeatType
}
