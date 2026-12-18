import Link from 'next/link'
import React from 'react'

export const StatsNote = () => (
  <div className="gtk-note">
    <strong>Experience statistics</strong> are managed in <Link href="/admin/collections/statistics">Company Statistics</Link>.
    A figure only appears on the website once an Administrator sets its status to <em>Approved for publication</em>.
  </div>
)
