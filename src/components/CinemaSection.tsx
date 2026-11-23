import {
  AlertTriangle,
  Armchair,
  Building2,
  CalendarPlus,
  ChevronDown,
  ChevronRight,
  DoorOpen,
  Info,
  LoaderCircle,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  deleteAdminCinema,
  deleteAdminRoom,
  deleteAdminSeat,
  fetchActiveCinemas,
  fetchRoomsByCinemaId,
  fetchSeatsByRoomId,
} from '../lib/cinema-api'
import type { Cinema, Room, Seat } from '../types/cinema'
import { CinemaFormDialog } from './CinemaFormDialog'
import { RoomFormDialog } from './RoomFormDialog'
import { SeatFormDialog } from './SeatFormDialog'
import { ShowtimeFormDialog } from './ShowtimeFormDialog'
import type { Showtime } from '../types/showtime'
import type { Movie } from '../types/movie'

interface CinemaSectionProps {
  onShowToast: (message: string) => void
}

export function CinemaSection({ onShowToast }: CinemaSectionProps) {
  const { isAdmin, accessToken } = useAuth()

  const [cinemas, setCinemas] = useState<Cinema[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')

  // Selected Cinema & Room expansion states
  const [expandedCinemaId, setExpandedCinemaId] = useState<number | null>(null)
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null)

  // Dynamically loaded rooms and seats
  const [localRooms, setLocalRooms] = useState<Record<number, Room[]>>({})
  const [localSeats, setLocalSeats] = useState<Record<number, Seat[]>>({})
  const [isLoadingRooms, setIsLoadingRooms] = useState<Record<number, boolean>>({})
  const [isLoadingSeats, setIsLoadingSeats] = useState<Record<number, boolean>>({})

  // Dialog States
  const [cinemaDialogOpen, setCinemaDialogOpen] = useState(false)
  const [cinemaDialogMode, setCinemaDialogMode] = useState<'create' | 'edit'>('create')
  const [selectedCinema, setSelectedCinema] = useState<Cinema | null>(null)

  const [roomDialogOpen, setRoomDialogOpen] = useState(false)
  const [roomDialogMode, setRoomDialogMode] = useState<'create' | 'edit'>('create')
  const [targetCinemaForRoom, setTargetCinemaForRoom] = useState<Cinema | null>(null)
  const [roomToEdit, setRoomToEdit] = useState<Room | null>(null)

  const [seatDialogOpen, setSeatDialogOpen] = useState(false)
  const [seatDialogMode, setSeatDialogMode] = useState<'create' | 'edit'>('create')
  const [targetRoomForSeat, setTargetRoomForSeat] = useState<Room | null>(null)
  const [seatToEdit, setSeatToEdit] = useState<Seat | null>(null)

  const [showtimeDialogOpen, setShowtimeDialogOpen] = useState(false)
  const [targetRoomForShowtime, setTargetRoomForShowtime] = useState<Room | null>(null)
  const [targetCinemaForShowtime, setTargetCinemaForShowtime] = useState<Cinema | null>(null)

  // Generic delete confirmation
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    type: 'cinema' | 'room' | 'seat'
    id: number
    name: string
  } | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  // Load Cinemas
  useEffect(() => {
    const controller = new AbortController()
    setIsLoading(true)
    setError(null)

    fetchActiveCinemas(controller.signal)
      .then((data) => {
        setCinemas(data)
        if (data.length > 0 && expandedCinemaId === null) {
          setExpandedCinemaId(data[0].id)
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Không thể tải danh sách cụm rạp.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [retryKey])

  // Load Rooms when a cinema is expanded
  useEffect(() => {
    if (!expandedCinemaId) return
    if (localRooms[expandedCinemaId]) return

    setIsLoadingRooms((prev) => ({ ...prev, [expandedCinemaId]: true }))
    fetchRoomsByCinemaId(expandedCinemaId)
      .then((rooms) => {
        setLocalRooms((prev) => ({ ...prev, [expandedCinemaId]: rooms }))
      })
      .catch(() => {
        // Fallback to empty if any error
        setLocalRooms((prev) => ({ ...prev, [expandedCinemaId]: [] }))
      })
      .finally(() => {
        setIsLoadingRooms((prev) => ({ ...prev, [expandedCinemaId]: false }))
      })
  }, [expandedCinemaId, localRooms])

  // Load Seats when a room is selected
  useEffect(() => {
    if (!selectedRoom) return
    const roomId = selectedRoom.id
    if (localSeats[roomId]) return

    setIsLoadingSeats((prev) => ({ ...prev, [roomId]: true }))
    fetchSeatsByRoomId(roomId)
      .then((seats) => {
        setLocalSeats((prev) => ({ ...prev, [roomId]: seats }))
      })
      .catch(() => {
        setLocalSeats((prev) => ({ ...prev, [roomId]: [] }))
      })
      .finally(() => {
        setIsLoadingSeats((prev) => ({ ...prev, [roomId]: false }))
      })
  }, [selectedRoom, localSeats])

  // Filtered Cinemas
  const filteredCinemas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return cinemas
    return cinemas.filter(
      (c) => c.name.toLowerCase().includes(q) || c.address.toLowerCase().includes(q),
    )
  }, [cinemas, searchQuery])

  // Handlers for Cinema CRUD
  const handleOpenCreateCinema = () => {
    setCinemaDialogMode('create')
    setSelectedCinema(null)
    setCinemaDialogOpen(true)
  }

  const handleOpenEditCinema = (cinema: Cinema) => {
    setCinemaDialogMode('edit')
    setSelectedCinema(cinema)
    setCinemaDialogOpen(true)
  }

  const handleCinemaSuccess = (savedCinema: Cinema) => {
    setRetryKey((k) => k + 1)
    setExpandedCinemaId(savedCinema.id)
    onShowToast(
      cinemaDialogMode === 'create'
        ? `Đã thêm cụm rạp “${savedCinema.name}” thành công!`
        : `Đã cập nhật cụm rạp “${savedCinema.name}” thành công!`,
    )
  }

  // Handlers for Room CRUD
  const handleOpenCreateRoom = (cinema: Cinema) => {
    setTargetCinemaForRoom(cinema)
    setRoomToEdit(null)
    setRoomDialogMode('create')
    setRoomDialogOpen(true)
  }

  const handleOpenEditRoom = (room: Room) => {
    setRoomToEdit(room)
    setRoomDialogMode('edit')
    setRoomDialogOpen(true)
  }

  const handleRoomSuccess = (savedRoom: Room) => {
    const cId = savedRoom.cinemaId
    setLocalRooms((prev) => {
      const current = prev[cId] || []
      const index = current.findIndex((r) => r.id === savedRoom.id)
      if (index >= 0) {
        const next = [...current]
        next[index] = savedRoom
        return { ...prev, [cId]: next }
      }
      return { ...prev, [cId]: [...current, savedRoom] }
    })
    setSelectedRoom(savedRoom)
    onShowToast(
      roomDialogMode === 'create'
        ? `Đã thêm phòng chiếu “${savedRoom.name}” thành công!`
        : `Đã cập nhật phòng chiếu “${savedRoom.name}” thành công!`,
    )
  }

  // Handlers for Seat CRUD
  const handleOpenCreateSeat = (room: Room) => {
    setTargetRoomForSeat(room)
    setSeatToEdit(null)
    setSeatDialogMode('create')
    setSeatDialogOpen(true)
  }

  const handleOpenCreateShowtime = (cinema: Cinema, room: Room) => {
    setTargetCinemaForShowtime(cinema)
    setTargetRoomForShowtime(room)
    setShowtimeDialogOpen(true)
  }

  const handleShowtimeSuccess = (_showtime: Showtime, movie: Movie) => {
    onShowToast(`Đã tạo suất chiếu “${movie.title}” tại ${targetRoomForShowtime?.name ?? 'phòng chiếu'}!`)
  }

  const handleOpenEditSeat = (seat: Seat) => {
    setSeatToEdit(seat)
    setSeatDialogMode('edit')
    setSeatDialogOpen(true)
  }

  const handleSeatSuccess = (savedSeat: Seat) => {
    const rId = savedSeat.roomId
    setLocalSeats((prev) => {
      const current = prev[rId] || []
      const index = current.findIndex((s) => s.id === savedSeat.id)
      if (index >= 0) {
        const next = [...current]
        next[index] = savedSeat
        return { ...prev, [rId]: next }
      }
      return { ...prev, [rId]: [...current, savedSeat] }
    })
    onShowToast(
      seatDialogMode === 'create'
        ? `Đã thêm ghế “${savedSeat.seatCode}” thành công!`
        : `Đã cập nhật ghế “${savedSeat.seatCode}” thành công!`,
    )
  }

  // Generic Delete Handler
  const handleExecuteDelete = async () => {
    if (!deleteConfirmation || !accessToken) return
    setIsDeleting(true)
    setDeleteError(null)

    try {
      if (deleteConfirmation.type === 'cinema') {
        await deleteAdminCinema(accessToken, deleteConfirmation.id)
        setRetryKey((k) => k + 1)
        onShowToast(`Đã xóa cụm rạp “${deleteConfirmation.name}” thành công!`)
      } else if (deleteConfirmation.type === 'room') {
        await deleteAdminRoom(accessToken, deleteConfirmation.id)
        setLocalRooms((prev) => {
          const updated: Record<number, Room[]> = {}
          for (const key of Object.keys(prev)) {
            const numKey = Number(key)
            updated[numKey] = prev[numKey].filter((r) => r.id !== deleteConfirmation.id)
          }
          return updated
        })
        if (selectedRoom?.id === deleteConfirmation.id) {
          setSelectedRoom(null)
        }
        onShowToast(`Đã xóa phòng chiếu “${deleteConfirmation.name}” thành công!`)
      } else if (deleteConfirmation.type === 'seat') {
        await deleteAdminSeat(accessToken, deleteConfirmation.id)
        setLocalSeats((prev) => {
          const updated: Record<number, Seat[]> = {}
          for (const key of Object.keys(prev)) {
            const numKey = Number(key)
            updated[numKey] = prev[numKey].filter((s) => s.id !== deleteConfirmation.id)
          }
          return updated
        })
        onShowToast(`Đã xóa ghế “${deleteConfirmation.name}” thành công!`)
      }
      setDeleteConfirmation(null)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Không thể xóa mục đã chọn.')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <section id="cinemas-section" className="py-12 sm:py-16" aria-labelledby="cinemas-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="surface-panel mb-8 flex flex-col gap-5 rounded-3xl p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
          <div>
            <div className="flex items-center gap-2.5">
              <p className="section-kicker">Hệ thống rạp chiếu</p>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-bold text-primary">
                  <ShieldCheck size={13} /> Quản trị rạp & phòng chiếu
                </span>
              )}
            </div>
            <h2 id="cinemas-heading" className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Khám phá cụm rạp CineVault
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {isLoading ? 'Đang tải danh sách rạp…' : `${cinemas.length} cụm rạp đang hoạt động`}
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <label htmlFor="cinema-search" className="sr-only">Tìm cụm rạp theo tên hoặc địa chỉ</label>
            <div className="input-shell w-full sm:min-w-64">
              <Search aria-hidden="true" size={17} className="shrink-0 text-muted-foreground" />
              <input
                id="cinema-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm rạp hoặc địa chỉ…"
                className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground/70"
              />
            </div>

            {/* Admin Add Cinema Button */}
            {isAdmin && (
              <button
                type="button"
                onClick={handleOpenCreateCinema}
                className="btn-primary min-h-11 text-xs py-2 px-4 shadow-md"
              >
                <Plus size={18} />
                Thêm cụm rạp mới
              </button>
            )}
          </div>
        </div>

        {/* Content list */}
        {error ? (
          <div role="alert" className="rounded-2xl border border-destructive/25 bg-red-50 px-6 py-10 text-center">
            <Building2 aria-hidden="true" className="mx-auto text-destructive" size={36} strokeWidth={1.5} />
            <h2 className="mt-4 text-lg font-bold">Chưa thể tải danh sách cụm rạp</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-red-800">{error}</p>
            <button type="button" onClick={() => setRetryKey((k) => k + 1)} className="btn-primary mt-5">
              <RotateCcw aria-hidden="true" size={17} /> Thử lại
            </button>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-44 rounded-2xl bg-muted/60" />
            ))}
          </div>
        ) : filteredCinemas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center shadow-sm">
            <Building2 aria-hidden="true" className="mx-auto text-primary/60" size={40} strokeWidth={1.4} />
            <h3 className="mt-4 text-xl font-bold">Không tìm thấy cụm rạp phù hợp</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              {searchQuery ? 'Thử tìm kiếm với từ khóa khác.' : 'Chưa có cụm rạp nào được thêm vào hệ thống.'}
            </p>
            {isAdmin && !searchQuery && (
              <button type="button" onClick={handleOpenCreateCinema} className="btn-primary mt-5">
                <Plus size={17} /> Thêm cụm rạp đầu tiên
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {filteredCinemas.map((cinema) => {
              const isExpanded = expandedCinemaId === cinema.id
              const rooms = localRooms[cinema.id] || []

              return (
                <div
                  key={cinema.id}
                  className={`overflow-hidden rounded-3xl border transition-[border-color,box-shadow] duration-200 ${
                    isExpanded
                      ? 'border-primary/50 bg-card shadow-lg ring-1 ring-primary/20'
                      : 'border-border bg-card shadow-sm hover:border-primary/30'
                  }`}
                >
                  {/* Cinema Card Header */}
                  <div className="flex flex-col justify-between gap-4 bg-linear-to-r from-card to-muted/30 p-5 sm:flex-row sm:items-center sm:p-6">
                    <div className="flex items-start gap-4">
                      <div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary shrink-0">
                        <Building2 size={24} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-bold text-card-foreground">{cinema.name}</h3>
                          {isAdmin && <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">#{cinema.id}</span>}
                        </div>
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                          <MapPin size={15} className="shrink-0 text-primary" />
                          <span>{cinema.address}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenCreateRoom(cinema)}
                            className="btn-secondary text-xs min-h-9 px-3 py-1.5"
                            title="Thêm phòng chiếu"
                          >
                            <Plus size={15} /> Thêm phòng
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditCinema(cinema)}
                            className="grid size-11 place-items-center rounded-xl border border-border text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            title="Sửa thông tin rạp"
                            aria-label="Sửa thông tin rạp"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirmation({
                                type: 'cinema',
                                id: cinema.id,
                                name: cinema.name,
                              })
                            }
                            className="grid size-11 place-items-center rounded-xl border border-destructive/20 text-destructive transition-colors hover:border-destructive hover:bg-destructive hover:text-on-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            title="Xóa rạp"
                            aria-label="Xóa rạp"
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpandedCinemaId(isExpanded ? null : cinema.id)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-muted px-3 text-xs font-bold text-foreground transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-expanded={isExpanded}
                      >
                        {isExpanded ? (
                          <>
                            <span>Ẩn phòng</span>
                            <ChevronDown size={16} />
                          </>
                        ) : (
                          <>
                            <span>Xem phòng chiếu</span>
                            <ChevronRight size={16} />
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Section: Room & Seat Management */}
                  {isExpanded && (
                    <div className="border-t border-border/80 p-5 sm:p-6 bg-muted/20">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <DoorOpen size={18} className="text-primary" />
                          <h4 className="font-bold text-foreground">Danh sách phòng chiếu</h4>
                          <span className="text-xs text-muted-foreground">({rooms.length} phòng)</span>
                        </div>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleOpenCreateRoom(cinema)}
                            className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-bold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Plus size={14} /> Thêm phòng mới
                          </button>
                        )}
                      </div>

                      {isLoadingRooms[cinema.id] ? (
                        <div className="flex items-center justify-center py-8 text-sm text-muted-foreground gap-2">
                          <LoaderCircle size={18} className="animate-spin text-primary" />
                          <span>Đang tải danh sách phòng chiếu…</span>
                        </div>
                      ) : rooms.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
                          <p>Chưa có phòng chiếu nào được thêm cho rạp này.</p>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleOpenCreateRoom(cinema)}
                              className="btn-secondary mt-3 text-xs"
                            >
                              <Plus size={14} /> Thêm phòng chiếu đầu tiên
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {rooms.map((room) => {
                            const isRoomSelected = selectedRoom?.id === room.id
                            const seats = localSeats[room.id] || []

                            return (
                              <div
                                key={room.id}
                                className={`rounded-2xl border bg-card p-4 transition-[border-color,box-shadow] ${
                                  isRoomSelected
                                    ? 'border-primary shadow-md ring-1 ring-primary/30'
                                    : 'border-border hover:border-primary/40'
                                }`}
                              >
                                <div className="flex items-start justify-between">
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-bold text-base text-foreground">{room.name}</span>
                                      {isAdmin && <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">#{room.id}</span>}
                                    </div>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                      {seats.length} ghế đã cấu hình
                                    </p>
                                  </div>

                                  {isAdmin && (
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditRoom(room)}
                                        className="grid size-10 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                        title="Sửa tên phòng"
                                        aria-label={`Sửa phòng ${room.name}`}
                                      >
                                        <Pencil size={13} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDeleteConfirmation({
                                            type: 'room',
                                            id: room.id,
                                            name: room.name,
                                          })
                                        }
                                        className="grid size-10 place-items-center rounded-lg text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                        title="Xóa phòng"
                                        aria-label={`Xóa phòng ${room.name}`}
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {/* Room Action buttons */}
                                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedRoom(isRoomSelected ? null : room)}
                                    className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 font-bold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  >
                                    <Armchair size={14} />
                                    {isRoomSelected ? 'Đóng sơ đồ ghế' : isAdmin ? 'Quản lý ghế' : 'Xem sơ đồ ghế'}
                                  </button>
                                  {isAdmin && (
                                    <div className="flex flex-wrap items-center justify-end gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleOpenCreateShowtime(cinema, room)}
                                        className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                      >
                                        <CalendarPlus aria-hidden="true" size={14} /> Tạo suất chiếu
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenCreateSeat(room)}
                                        className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                      >
                                        <Plus aria-hidden="true" size={14} /> Thêm ghế
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {/* Visual Seat Layout Drawer inside Room Card */}
                                {isRoomSelected && (
                                  <div className="mt-4 pt-4 border-t border-border/80">
                                    <div className="flex items-center justify-between mb-3">
                                      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                        Sơ đồ ghế ({seats.length})
                                      </span>
                                      {isAdmin && (
                                        <button
                                          type="button"
                                          onClick={() => handleOpenCreateSeat(room)}
                                          className="inline-flex min-h-9 items-center rounded-lg px-2 text-xs font-bold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                        >
                                          + Thêm ghế
                                        </button>
                                      )}
                                    </div>

                                    {/* Screen illustration */}
                                    <div className="mb-4 rounded bg-muted/80 py-1 text-center text-[10px] font-bold uppercase text-muted-foreground shadow-inner">
                                      MÀN HÌNH CHIẾU
                                    </div>

                                    {isLoadingSeats[room.id] ? (
                                      <div className="flex items-center justify-center py-6 text-xs text-muted-foreground gap-2">
                                        <LoaderCircle size={16} className="animate-spin text-primary" />
                                        <span>Đang tải sơ đồ ghế…</span>
                                      </div>
                                    ) : seats.length === 0 ? (
                                      <div className="text-center py-4 text-xs text-muted-foreground">
                                        Chưa có ghế trong phòng này.
                                      </div>
                                    ) : (
                                      <div className="flex flex-wrap gap-1.5 justify-center max-h-48 overflow-y-auto p-1">
                                        {seats.map((seat) => {
                                          const seatClass = `inline-flex min-h-9 min-w-10 items-center justify-center rounded-lg border px-2 text-[11px] font-bold shadow-xs transition-colors ${
                                            seat.seatType === 'VIP'
                                              ? 'border-amber-500/40 bg-amber-500/20 text-amber-900'
                                              : seat.seatType === 'COUPLE'
                                                ? 'border-rose-500/40 bg-rose-500/20 text-rose-900'
                                                : 'border-primary/30 bg-primary/15 text-primary'
                                          }`

                                          return isAdmin ? (
                                            <div key={seat.id} className="flex items-center overflow-hidden rounded-lg border border-border bg-card shadow-xs">
                                              <button
                                                type="button"
                                                onClick={() => handleOpenEditSeat(seat)}
                                                className={`${seatClass} rounded-r-none border-0 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                                                aria-label={`Sửa ghế ${seat.seatCode}, loại ${seat.seatType}`}
                                              >
                                                {seat.seatCode}
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => setDeleteConfirmation({ type: 'seat', id: seat.id, name: seat.seatCode })}
                                                className="grid min-h-9 w-8 place-items-center border-l border-border text-destructive transition-colors hover:bg-red-50 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                aria-label={`Xóa ghế ${seat.seatCode}`}
                                              >
                                                <Trash2 aria-hidden="true" size={12} />
                                              </button>
                                            </div>
                                          ) : (
                                            <span key={seat.id} className={seatClass} title={`${seat.seatCode} (${seat.seatType})`}>
                                              {seat.seatCode}
                                            </span>
                                          )
                                        })}
                                      </div>
                                    )}

                                    {/* Legend */}
                                    <div className="mt-3 pt-2 border-t border-border flex items-center justify-center gap-3 text-[10px] text-muted-foreground">
                                      <span className="flex items-center gap-1">
                                        <span className="size-2 rounded-full bg-primary" /> Thường
                                      </span>
                                      <span className="flex items-center gap-1">
                                        <span className="size-2 rounded-full bg-amber-500" /> VIP
                                      </span>
                                      <span className="flex items-center gap-1">
                                        <span className="size-2 rounded-full bg-rose-500" /> Couple
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Dialogs */}
      <CinemaFormDialog
        open={cinemaDialogOpen}
        mode={cinemaDialogMode}
        initialCinema={selectedCinema}
        onClose={() => setCinemaDialogOpen(false)}
        onSuccess={handleCinemaSuccess}
      />

      <RoomFormDialog
        open={roomDialogOpen}
        mode={roomDialogMode}
        cinemaId={targetCinemaForRoom?.id || 0}
        cinemaName={targetCinemaForRoom?.name}
        initialRoom={roomToEdit}
        onClose={() => setRoomDialogOpen(false)}
        onSuccess={handleRoomSuccess}
      />

      <SeatFormDialog
        open={seatDialogOpen}
        mode={seatDialogMode}
        roomId={targetRoomForSeat?.id || 0}
        roomName={targetRoomForSeat?.name}
        initialSeat={seatToEdit}
        onClose={() => setSeatDialogOpen(false)}
        onSuccess={handleSeatSuccess}
      />

      <ShowtimeFormDialog
        open={showtimeDialogOpen}
        room={targetRoomForShowtime}
        cinemaName={targetCinemaForShowtime?.name}
        onClose={() => setShowtimeDialogOpen(false)}
        onSuccess={handleShowtimeSuccess}
      />

      {/* Generic Delete Confirmation Dialog */}
      {deleteConfirmation && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 cursor-default bg-foreground/55 backdrop-blur-sm"
            onClick={() => { if (!isDeleting) { setDeleteConfirmation(null); setDeleteError(null) } }}
            aria-label="Đóng hộp thoại xác nhận"
          />
          <dialog
            open
            aria-modal="true"
            aria-labelledby="management-delete-title"
            className="login-dialog fixed inset-0 z-50 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border border-border bg-card p-0 text-card-foreground shadow-2xl"
          >
          <div className="relative overflow-hidden rounded-3xl">
            <div className="h-2 bg-destructive" aria-hidden="true" />
            <div className="p-6 sm:p-8 text-left">
              <div className="flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-2xl bg-destructive/15 text-destructive">
                  <AlertTriangle size={24} />
                </span>
                <div>
                  <h3 id="management-delete-title" className="text-xl font-bold tracking-tight text-foreground">
                    Xác nhận xóa {deleteConfirmation.type === 'cinema' ? 'cụm rạp' : deleteConfirmation.type === 'room' ? 'phòng chiếu' : 'ghế'}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">Hành động này không thể hoàn tác.</p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-border bg-muted/40 p-4 text-sm leading-6">
                <p className="font-semibold text-foreground">
                  Bạn có chắc muốn xóa {deleteConfirmation.type === 'cinema' ? 'cụm rạp' : deleteConfirmation.type === 'room' ? 'phòng chiếu' : 'ghế'}{' '}
                  <span className="text-primary font-bold">“{deleteConfirmation.name}”</span> (ID: #{deleteConfirmation.id})?
                </p>
              </div>

              {deleteError && (
                <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/25 bg-red-50 p-3 text-sm font-medium text-destructive">
                  <Info size={18} className="shrink-0 mt-0.5" />
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="mt-6 flex justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => {
                    setDeleteConfirmation(null)
                    setDeleteError(null)
                  }}
                  disabled={isDeleting}
                  className="btn-secondary"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleExecuteDelete}
                  disabled={isDeleting}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-destructive px-5 text-sm font-bold text-on-destructive shadow-md hover:bg-destructive/90 transition-colors disabled:opacity-50"
                >
                  {isDeleting ? (
                    <>
                      <LoaderCircle size={18} className="animate-spin" />
                      Đang xóa…
                    </>
                  ) : (
                    <>
                      <Trash2 size={18} />
                      Xác nhận xóa
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
          </dialog>
        </>
      )}
    </section>
  )
}
