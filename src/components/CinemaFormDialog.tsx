import {
  Building2,
  ChevronDown,
  Info,
  LoaderCircle,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  createAdminCinema,
  fetchDistrictsByProvince,
  fetchProvinces,
  fetchWardsByDistrict,
  updateAdminCinema,
} from '../lib/cinema-api'
import type { Cinema, District, Province, Ward } from '../types/cinema'

interface CinemaFormDialogProps {
  open: boolean
  mode: 'create' | 'edit'
  initialCinema?: Cinema | null
  onClose: () => void
  onSuccess: (cinema: Cinema) => void
}

export function CinemaFormDialog({
  open,
  mode,
  initialCinema,
  onClose,
  onSuccess,
}: CinemaFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const { accessToken } = useAuth()

  // Form Fields
  const [name, setName] = useState('')
  const [provinceCode, setProvinceCode] = useState('')
  const [districtCode, setDistrictCode] = useState('')
  const [wardCode, setWardCode] = useState('')
  const [detailAddress, setDetailAddress] = useState('')

  // Administrative Master Data States
  const [provinces, setProvinces] = useState<Province[]>([])
  const [districts, setDistricts] = useState<District[]>([])
  const [wards, setWards] = useState<Ward[]>([])

  const [isLoadingProvinces, setIsLoadingProvinces] = useState(false)
  const [isLoadingDistricts, setIsLoadingDistricts] = useState(false)
  const [isLoadingWards, setIsLoadingWards] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load Provinces on mount or when dialog opens
  useEffect(() => {
    if (!open) return

    let isMounted = true
    setIsLoadingProvinces(true)

    fetchProvinces()
      .then((data) => {
        if (isMounted) {
          setProvinces(data)
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Không thể tải danh sách Tỉnh/Thành phố.')
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingProvinces(false)
      })

    return () => {
      isMounted = false
    }
  }, [open])

  // Initialize or reset form when dialog opens
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
      setError(null)

      if (mode === 'edit' && initialCinema) {
        setName(initialCinema.name)
        setDetailAddress(initialCinema.detailAddress || initialCinema.address || '')

        const pCode = initialCinema.provinceCode || ''
        const dCode = initialCinema.districtCode || ''
        const wCode = initialCinema.wardCode || ''

        setProvinceCode(pCode)
        setDistrictCode(dCode)
        setWardCode(wCode)

        // Preload districts and wards if edit cinema has codes
        if (pCode) {
          setIsLoadingDistricts(true)
          fetchDistrictsByProvince(pCode)
            .then((data) => {
              setDistricts(data)
              if (dCode) {
                setIsLoadingWards(true)
                return fetchWardsByDistrict(dCode).then((wData) => {
                  setWards(wData)
                })
              }
            })
            .catch((err) => {
              setError(err instanceof Error ? err.message : 'Không thể tải danh mục địa chỉ.')
            })
            .finally(() => {
              setIsLoadingDistricts(false)
              setIsLoadingWards(false)
            })
        } else {
          setDistricts([])
          setWards([])
        }
      } else {
        setName('')
        setProvinceCode('')
        setDistrictCode('')
        setWardCode('')
        setDetailAddress('')
        setDistricts([])
        setWards([])
      }

      requestAnimationFrame(() => nameInputRef.current?.focus())
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open, mode, initialCinema])

  // Handle Province change: Reset dependent district & ward, then fetch districts
  const handleProvinceChange = async (selectedCode: string) => {
    setProvinceCode(selectedCode)
    setDistrictCode('')
    setWardCode('')
    setDistricts([])
    setWards([])

    if (!selectedCode) return

    setIsLoadingDistricts(true)
    try {
      const data = await fetchDistrictsByProvince(selectedCode)
      setDistricts(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách Quận/Huyện.')
    } finally {
      setIsLoadingDistricts(false)
    }
  }

  // Handle District change: Reset dependent ward, then fetch wards
  const handleDistrictChange = async (selectedCode: string) => {
    setDistrictCode(selectedCode)
    setWardCode('')
    setWards([])

    if (!selectedCode) return

    setIsLoadingWards(true)
    try {
      const data = await fetchWardsByDistrict(selectedCode)
      setWards(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách Phường/Xã.')
    } finally {
      setIsLoadingWards(false)
    }
  }

  const handleClose = () => {
    if (isSubmitting) return
    setError(null)
    onClose()
  }

  // Live formatted full address preview
  const formattedAddressPreview = useMemo(() => {
    const selectedProvince = provinces.find((p) => p.code === provinceCode)
    const selectedDistrict = districts.find((d) => d.code === districtCode)
    const selectedWard = wards.find((w) => w.code === wardCode)

    const parts = [
      detailAddress.trim(),
      selectedWard?.fullName || selectedWard?.name,
      selectedDistrict?.fullName || selectedDistrict?.name,
      selectedProvince?.fullName || selectedProvince?.name,
    ].filter(Boolean)

    return parts.join(', ')
  }, [detailAddress, wardCode, districtCode, provinceCode, provinces, districts, wards])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!accessToken) {
      setError('Vui lòng đăng nhập với quyền Admin để thực hiện thao tác này.')
      return
    }

    if (!name.trim()) {
      setError('Tên rạp không được để trống.')
      return
    }

    if (!provinceCode) {
      setError('Vui lòng chọn Tỉnh / Thành phố.')
      return
    }

    if (!districtCode) {
      setError('Vui lòng chọn Quận / Huyện.')
      return
    }

    if (!wardCode) {
      setError('Vui lòng chọn Phường / Xã.')
      return
    }

    if (!detailAddress.trim()) {
      setError('Địa chỉ chi tiết (số nhà, tên đường, tòa nhà) không được để trống.')
      return
    }

    setIsSubmitting(true)
    setError(null)

    const payload = {
      name: name.trim(),
      provinceCode,
      districtCode,
      wardCode,
      detailAddress: detailAddress.trim(),
    }

    try {
      if (mode === 'create') {
        const created = await createAdminCinema(accessToken, payload)
        onSuccess(created)
      } else if (mode === 'edit' && initialCinema) {
        const updated = await updateAdminCinema(accessToken, initialCinema.id, payload)
        onSuccess(updated)
      }
      handleClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi khi lưu thông tin rạp.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cinema-form-title"
      className="login-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-3xl border border-border bg-card p-0 text-card-foreground shadow-2xl"
      onCancel={(event) => {
        event.preventDefault()
        handleClose()
      }}
      onClose={() => {
        if (open) onClose()
      }}
    >
      <div className="relative overflow-hidden rounded-3xl">
        <div className="login-dialog-accent" aria-hidden="true" />
        <button
          type="button"
          onClick={handleClose}
          disabled={isSubmitting}
          className="absolute right-4 top-4 z-10 grid size-11 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Đóng cửa sổ"
        >
          <X aria-hidden="true" size={20} />
        </button>

        <form onSubmit={handleSubmit} className="relative px-6 pb-7 pt-8 sm:px-8 sm:pb-8">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary text-on-primary shadow-lg shadow-primary/20">
              {mode === 'create' ? <Sparkles aria-hidden="true" size={22} /> : <Building2 aria-hidden="true" size={22} />}
            </span>
            <div>
              <h2 id="cinema-form-title" className="text-xl font-bold tracking-tight sm:text-2xl">
                {mode === 'create' ? 'Thêm cụm rạp mới' : `Chỉnh sửa rạp #${initialCinema?.id}`}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {mode === 'create' ? 'Thiết lập tên và địa chỉ cho cụm rạp.' : 'Cập nhật thông tin và địa chỉ cụm rạp.'}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4 text-left">
            {/* Cinema Name */}
            <div>
              <label htmlFor="cinema-name-input" className="mb-1.5 block text-sm font-semibold">
                Tên cụm rạp <span className="text-destructive">*</span>
              </label>
              <div className="input-shell">
                <Building2 aria-hidden="true" size={18} className="shrink-0 text-muted-foreground" />
                <input
                  ref={nameInputRef}
                  id="cinema-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={150}
                  required
                  placeholder="Ví dụ: CineVault Landmark 81"
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-muted-foreground/70"
                />
              </div>
            </div>

            {/* Hierarchical Address Selection */}
            <div className="rounded-2xl border border-border/70 bg-muted/20 p-4 space-y-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <MapPin aria-hidden="true" size={14} className="text-primary" />
                <span>Phân cấp địa chỉ rạp</span>
              </div>

              {/* Level 1: Province / City */}
              <div>
                <label htmlFor="cinema-province-select" className="mb-1 block text-xs font-medium text-foreground/80">
                  1. Tỉnh / Thành phố <span className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <select
                    id="cinema-province-select"
                    value={provinceCode}
                    onChange={(e) => handleProvinceChange(e.target.value)}
                    disabled={isLoadingProvinces || isSubmitting}
                    required
                    className="w-full appearance-none rounded-xl border border-border bg-card px-3.5 py-2.5 pr-10 text-sm font-medium transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">-- Chọn Tỉnh / Thành phố --</option>
                    {provinces.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.fullName || p.name}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground">
                    {isLoadingProvinces ? (
                      <LoaderCircle aria-hidden="true" size={16} className="animate-spin text-primary" />
                    ) : (
                      <ChevronDown aria-hidden="true" size={16} />
                    )}
                  </div>
                </div>
              </div>

              {/* Level 2 & 3: District and Ward (Two Columns on Desktop) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* District */}
                <div>
                  <label htmlFor="cinema-district-select" className="mb-1 block text-xs font-medium text-foreground/80">
                    2. Quận / Huyện <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <select
                      id="cinema-district-select"
                      value={districtCode}
                      onChange={(e) => handleDistrictChange(e.target.value)}
                      disabled={!provinceCode || isLoadingDistricts || isSubmitting}
                      required
                      className="w-full appearance-none rounded-xl border border-border bg-card px-3.5 py-2.5 pr-10 text-sm font-medium transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">
                        {!provinceCode ? '-- Chọn Tỉnh/TP trước --' : '-- Chọn Quận / Huyện --'}
                      </option>
                      {districts.map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.fullName || d.name}
                        </option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground">
                      {isLoadingDistricts ? (
                        <LoaderCircle aria-hidden="true" size={16} className="animate-spin text-primary" />
                      ) : (
                        <ChevronDown aria-hidden="true" size={16} />
                      )}
                    </div>
                  </div>
                </div>

                {/* Ward */}
                <div>
                  <label htmlFor="cinema-ward-select" className="mb-1 block text-xs font-medium text-foreground/80">
                    3. Phường / Xã <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <select
                      id="cinema-ward-select"
                      value={wardCode}
                      onChange={(e) => setWardCode(e.target.value)}
                      disabled={!districtCode || isLoadingWards || isSubmitting}
                      required
                      className="w-full appearance-none rounded-xl border border-border bg-card px-3.5 py-2.5 pr-10 text-sm font-medium transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">
                        {!districtCode ? '-- Chọn Quận/Huyện trước --' : '-- Chọn Phường / Xã --'}
                      </option>
                      {wards.map((w) => (
                        <option key={w.code} value={w.code}>
                          {w.fullName || w.name}
                        </option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground">
                      {isLoadingWards ? (
                        <LoaderCircle aria-hidden="true" size={16} className="animate-spin text-primary" />
                      ) : (
                        <ChevronDown aria-hidden="true" size={16} />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Level 4: Specific Detail Address */}
              <div>
                <label htmlFor="cinema-detail-address-input" className="mb-1 block text-xs font-medium text-foreground/80">
                  4. Địa chỉ chi tiết (Số nhà, tên đường, tòa nhà, tầng) <span className="text-destructive">*</span>
                </label>
                <div className="input-shell">
                  <MapPin aria-hidden="true" size={16} className="shrink-0 text-muted-foreground" />
                  <input
                    id="cinema-detail-address-input"
                    type="text"
                    value={detailAddress}
                    onChange={(e) => setDetailAddress(e.target.value)}
                    maxLength={255}
                    required
                    placeholder="Ví dụ: Tầng B1, Vincom Center Landmark 81"
                    className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground/70"
                  />
                </div>
              </div>

              {/* Full Address Preview */}
              {formattedAddressPreview && (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs">
                  <span className="font-semibold text-primary">Địa chỉ hiển thị tổng hợp:</span>
                  <p className="mt-1 font-medium text-foreground leading-relaxed">
                    {formattedAddressPreview}
                  </p>
                </div>
              )}
            </div>
          </div>

          {error && (
            <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/25 bg-red-50 p-3 text-sm font-medium text-destructive">
              <Info aria-hidden="true" size={18} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6 flex justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="btn-secondary"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary min-w-32"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle aria-hidden="true" size={18} className="animate-spin" />
                  Đang lưu…
                </>
              ) : mode === 'create' ? (
                'Thêm rạp'
              ) : (
                'Cập nhật'
              )}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}
