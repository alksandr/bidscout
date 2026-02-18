'use client'

interface SortDropdownProps {
  currentSort?: string
}

export default function SortDropdown({ currentSort }: SortDropdownProps) {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const url = new URL(window.location.href)
    if (e.target.value) {
      url.searchParams.set('sort', e.target.value)
    } else {
      url.searchParams.delete('sort')
    }
    window.location.href = url.toString()
  }

  return (
    <select
      defaultValue={currentSort || ''}
      onChange={handleChange}
      className="border border-gray-300 rounded-md px-3 py-2 text-sm"
    >
      <option value="">Sort: Newest</option>
      <option value="price_asc">Price: Low to High</option>
      <option value="price_desc">Price: High to Low</option>
      <option value="date_asc">Sale Date: Soonest</option>
      <option value="year_desc">Year: Newest</option>
    </select>
  )
}
